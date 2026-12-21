// 17. tools/cleaner/messages.js (aba Diversos: apagar mensagens por ID de canal/usuário e ações em massa)

(() => {
    const TW = (window.TW = window.TW || {});
    const { mk, apiReq, getToken, sl } = TW;

    // Tipos de mensagens normais/respostas/comandos que o usuário pode apagar
    const DELETABLE_TYPES = new Set([0, 19, 20]);

    const tabMiscContent = mk("div", {});
    let stopTask = false;
    let isRunning = false;

    async function getMyId() {
        if (TW._myUserId) return TW._myUserId;
        const meRes = await apiReq("/users/@me").catch(() => null);
        if (!meRes || !meRes.ok || !meRes.data || !meRes.data.id) {
            throw new Error("Não foi possível identificar sua conta.");
        }
        TW._myUserId = meRes.data.id;
        return meRes.data.id;
    }

    async function resolveTargetChannelId(targetId, mode) {
        if (mode === "channel") return targetId;

        // Tenta abrir/recuperar DM pelo ID do usuário
        const dmRes = await apiReq("/users/@me/channels", "POST", { recipient_id: targetId }).catch(() => null);
        if (dmRes && dmRes.ok && dmRes.data && dmRes.data.id) {
            return dmRes.data.id;
        }

        // Fallback na lista de canais privados já abertos
        const listRes = await apiReq("/users/@me/channels").catch(() => null);
        if (listRes && listRes.ok && Array.isArray(listRes.data)) {
            const found = listRes.data.find(
                (c) => c.type === 1 && Array.isArray(c.recipients) && c.recipients.some((r) => r.id === targetId)
            );
            if (found) return found.id;
        }

        throw new Error("Não foi possível localizar um canal ou DM para este ID.");
    }

    function renderMiscTab() {
        tabMiscContent.innerHTML = "";

        if (!getToken()) {
            tabMiscContent.appendChild(
                mk("div", { className: "tw-empty" }, ["Token não capturado. Verifique a aba Geral."])
            );
            return;
        }

        // --- BLOCO 1: Apagar mensagens por ID de Canal ou Usuário ---
        const modeSelect = mk(
            "select",
            { className: "dt-input", style: "margin-bottom:8px" },
            [
                mk("option", { value: "channel" }, ["Por ID do Canal (Channel ID)"]),
                mk("option", { value: "user" }, ["Por ID do Usuário (DM com User ID)"])
            ]
        );

        const targetInp = mk("input", {
            className: "dt-input",
            type: "text",
            placeholder: "ID do Canal (17 a 20 dígitos)"
        });

        modeSelect.onchange = () => {
            targetInp.placeholder =
                modeSelect.value === "channel"
                    ? "ID do Canal (Channel ID)"
                    : "ID do Usuário (User ID para limpar DM)";
        };

        const delBtn = mk("button", { className: "dt-btn danger" }, ["Apagar Minhas Mensagens"]);
        const delStatus = mk("div", { className: "dt-status" });

        delBtn.onclick = async () => {
            if (isRunning) {
                stopTask = true;
                delBtn.disabled = true;
                delBtn.textContent = "Parando...";
                return;
            }

            const rawId = targetInp.value.trim();
            if (!/^\d{15,21}$/.test(rawId)) {
                delStatus.textContent = "Informe um ID válido (apenas números, 15 a 21 dígitos).";
                delStatus.className = "dt-status dt-error";
                return;
            }

            delBtn.disabled = true;
            delStatus.textContent = "Preparando limpeza...";
            delStatus.className = "dt-status dt-loading";

            let myId = null;
            let cid = null;
            try {
                myId = await getMyId();
                cid = await resolveTargetChannelId(rawId, modeSelect.value);
            } catch (err) {
                delBtn.disabled = false;
                delStatus.textContent = err.message;
                delStatus.className = "dt-status dt-error";
                return;
            }

            stopTask = false;
            isRunning = true;
            delBtn.disabled = false;
            delBtn.textContent = "Parar Limpeza";
            delStatus.textContent = "Buscando mensagens...";
            delStatus.className = "dt-status dt-loading";

            let deleted = 0;
            let scanned = 0;
            let before = null;

            try {
                while (!stopTask) {
                    const query = `/channels/${cid}/messages?limit=100` + (before ? `&before=${before}` : "");
                    const res = await apiReq(query).catch(() => null);

                    if (!res) {
                        throw new Error("Falha de rede ao buscar mensagens.");
                    }

                    if (res.status === 429) {
                        const waitSec = res.data && res.data.retry_after ? Number(res.data.retry_after) : 4;
                        delStatus.textContent = `Limite atingido. Aguardando ${Math.ceil(waitSec)}s...`;
                        await sl(Math.ceil(waitSec * 1000) + 300);
                        continue;
                    }

                    if (!res.ok) {
                        throw new Error(`Sem acesso ao canal (Erro ${res.status}).`);
                    }

                    if (!Array.isArray(res.data) || !res.data.length) {
                        break;
                    }

                    const batch = res.data;
                    scanned += batch.length;
                    before = batch[batch.length - 1].id;

                    const mine = batch.filter(
                        (m) => m.author && m.author.id === myId && DELETABLE_TYPES.has(m.type)
                    );

                    for (let i = 0; i < mine.length && !stopTask;) {
                        const m = mine[i];
                        const d = await apiReq(`/channels/${cid}/messages/${m.id}`, "DELETE").catch(() => null); //

                        if (d && d.status === 429) {
                            const ra = d.data && d.data.retry_after ? Number(d.data.retry_after) : 4;
                            delStatus.textContent = `Rate limit. Retomando em ${Math.ceil(ra)}s...`;
                            await sl(Math.ceil(ra * 1000) + 300);
                            continue;
                        }

                        if (d && (d.ok || d.status === 204)) { //
                            deleted++;
                            delStatus.textContent = `${deleted} mensagem(ns) apagada(s) (${scanned} verificadas)...`;
                        }

                        i++;
                        await sl(1100);
                    }

                    if (batch.length < 100) break;
                }

                delStatus.textContent = stopTask
                    ? `Limpeza interrompida. ${deleted} mensagem(ns) apagada(s).`
                    : `Concluído: ${deleted} mensagem(ns) apagada(s).`;
                delStatus.className = stopTask ? "dt-status" : "dt-status dt-success";
            } catch (err) {
                delStatus.textContent = "Erro: " + err.message;
                delStatus.className = "dt-status dt-error";
            } finally {
                isRunning = false;
                stopTask = false;
                delBtn.disabled = false;
                delBtn.textContent = "Apagar Minhas Mensagens";
            }
        };

        // --- BLOCO 2: Ações em Massa ---
        const massStatus = mk("div", { className: "dt-status" });

        const closeDmsBtn = mk(
            "button",
            { className: "dt-btn secondary", style: "margin-bottom:8px" },
            ["Fechar Todas as DMs Abertas"]
        );

        const clearReqsBtn = mk(
            "button",
            { className: "dt-btn secondary" },
            ["Cancelar Pedidos de Amizade Enviados"]
        );

        closeDmsBtn.onclick = async () => {
            if (isRunning) {
                massStatus.textContent = "Aguarde a tarefa atual terminar.";
                massStatus.className = "dt-status dt-loading";
                return;
            }
            if (!confirm("Fechar todas as conversas diretas (DMs) da sua lista lateral?")) return;

            isRunning = true;
            closeDmsBtn.disabled = true;
            clearReqsBtn.disabled = true;
            massStatus.textContent = "Buscando DMs abertas...";
            massStatus.className = "dt-status dt-loading";

            try {
                const res = await apiReq("/users/@me/channels").catch(() => null);
                const dms = res && res.ok && Array.isArray(res.data) ? res.data.filter((c) => c.type === 1) : [];

                if (!dms.length) {
                    massStatus.textContent = "Nenhuma DM aberta encontrada.";
                    massStatus.className = "dt-status";
                    return;
                }

                let closed = 0;
                for (let i = 0; i < dms.length;) {
                    const del = await apiReq(`/channels/${dms[i].id}`, "DELETE").catch(() => null);
                    if (del && del.status === 429) {
                        const ra = del.data && del.data.retry_after ? Number(del.data.retry_after) : 3;
                        await sl(Math.ceil(ra * 1000) + 300);
                        continue;
                    }
                    if (del && del.ok) {
                        closed++;
                        massStatus.textContent = `Fechando DMs: ${closed}/${dms.length}...`;
                    }
                    i++;
                    await sl(600);
                }

                massStatus.textContent = `${closed} DM(s) fechada(s) com sucesso.`;
                massStatus.className = "dt-status dt-success";
            } catch (err) {
                massStatus.textContent = "Erro: " + err.message;
                massStatus.className = "dt-status dt-error";
            } finally {
                isRunning = false;
                closeDmsBtn.disabled = false;
                clearReqsBtn.disabled = false;
            }
        };
        clearReqsBtn.onclick = async () => {
            if (isRunning) {
                massStatus.textContent = "Aguarde a tarefa atual terminar.";
                massStatus.className = "dt-status dt-loading";
                return;
            }
            if (!confirm("Cancelar todos os pedidos de amizade enviados pendentes?")) return;
            isRunning = true;
            closeDmsBtn.disabled = true;
            clearReqsBtn.disabled = true;
            massStatus.textContent = "Buscando pedidos pendentes...";
            massStatus.className = "dt-status dt-loading";
            try {
                const res = await apiReq("/users/@me/relationships").catch(() => null);
                // type === 4 representa solicitação enviada (Outgoing)
                const outgoing =
                    res && res.ok && Array.isArray(res.data) ? res.data.filter((x) => x.type === 4) : [];
                if (!outgoing.length) {
                    massStatus.textContent = "Nenhum pedido de amizade enviado pendente.";
                    massStatus.className = "dt-status";
                    return;
                }
                let removed = 0;
                for (let i = 0; i < outgoing.length;) {
                    const del = await apiReq(`/users/@me / relationships / ${ outgoing[i].id }, "DELETE").catch(() => null`);
                    if (del && del.status === 429) {
                        const ra = del.data && del.data.retry_after ? Number(del.data.retry_after) : 3;
                        await sl(Math.ceil(ra * 1000) + 300);
                        continue;
                    }
                    if (del && (del.ok || del.status === 204)) {
                        removed++;
                        massStatus.textContent = `Cancelando pedidos: ${removed}/${outgoing.length}...`;

                    }
                    i++;
                    await sl(600);
                }
                massStatus.textContent = $; { removed } pedido(s); cancelado(s).
                    massStatus.className = "dt-status dt-success";
            } catch (err) {
                massStatus.textContent = "Erro: " + err.message;
                massStatus.className = "dt-status dt-error";
            } finally {
                isRunning = false;
                closeDmsBtn.disabled = false;
                clearReqsBtn.disabled = false;
            }
        };
        tabMiscContent.appendChild(
            mk("div", { className: "dt-group" }, [
                mk("label", { className: "dt-label" }, ["Limpar Minhas Mensagens"]),
                mk("div", { className: "tw-sub", style: "margin-bottom:10px" }, [
                    "Apaga apenas as suas mensagens enviadas no canal ou DM do usuário informado. Essa ação não pode ser desfeita."
                ]),
                modeSelect,
                targetInp,
                delBtn,
                delStatus
            ])
        );
        tabMiscContent.appendChild(
            mk("div", { className: "dt-group", style: "margin-top:12px" }, [
                mk("label", { className: "dt-label" }, ["Ações em Massa"]),
                mk("div", { className: "tw-sub", style: "margin-bottom:10px" }, [
                    "Utilitários rápidos para organizar sua conta."
                ]),
                closeDmsBtn,
                clearReqsBtn,
                massStatus
            ])
        );
    }
    TW.cleanerUI = {
        render: renderMiscTab,
        get isRunning() {
            return isRunning;
        }
    };
    if (TW.registerTab) {
        TW.registerTab({
            id: "misc",
            label: "Diversos",
            el: tabMiscContent,
            onOpen: renderMiscTab
        });
    }
})();