(() => {
    const TW = (window.TW = window.TW || {});
    const { doc, mk, apiReq, getToken, sl } = TW;

    const tabCleanerContent = mk("div", {});
    let stopDel = false;
    let isRunning = false;

    function renderCleanerTab() {
        tabCleanerContent.innerHTML = "";

        if (!getToken()) {
            tabCleanerContent.appendChild(
                mk("div", { className: "tw-empty" }, ["Token não capturado. Verifique a aba Geral."])
            );
            return;
        }

        const cidInp = mk("input", {
            className: "dt-input",
            type: "text",
            placeholder: "ID do Canal (Channel ID)"
        });
        const delBtn = mk("button", { className: "dt-btn danger" }, ["Apagar Minhas Mensagens"]);
        const delStatus = mk("div", { className: "dt-status" });

        delBtn.onclick = async () => {
            if (isRunning) {
                stopDel = true;
                delBtn.disabled = true;
                delBtn.textContent = "Parando...";
                return;
            }

            const cid = cidInp.value.trim();
            if (!/^\d{15,21}$/.test(cid)) {
                delStatus.textContent = "Informe um ID de canal válido (apenas números).";
                delStatus.className = "dt-status dt-error";
                return;
            }

            if (!getToken()) {
                delStatus.textContent = "Token não capturado.";
                delStatus.className = "dt-status dt-error";
                return;
            }

            delBtn.disabled = true;
            delStatus.textContent = "Identificando sua conta...";
            delStatus.className = "dt-status dt-loading";

            let myId = null;
            try {
                const meRes = await apiReq("/users/@me");
                if (!meRes.ok || !meRes.data || !meRes.data.id) {
                    throw new Error("Não foi possível identificar sua conta.");
                }
                myId = meRes.data.id;
            } catch (err) {
                delBtn.disabled = false;
                delStatus.textContent = err.message;
                delStatus.className = "dt-status dt-error";
                return;
            }

            stopDel = false;
            isRunning = true;
            delBtn.disabled = false;
            delBtn.textContent = "Parar Limpeza";
            delStatus.textContent = "Buscando mensagens no canal...";
            delStatus.className = "dt-status dt-loading";

            let deleted = 0;
            let scanned = 0;
            let before = null;

            try {
                while (!stopDel) {
                    const query = `/channels/${cid}/messages?limit=100` + (before ? `&before=${before}` : "");
                    const res = await apiReq(query);

                    if (res.status === 429) {
                        const waitSec = (res.data && res.data.retry_after) ? Number(res.data.retry_after) : 4;
                        delStatus.textContent = `Limite atingido. Aguardando ${Math.ceil(waitSec)}s...`;
                        await sl(Math.ceil(waitSec * 1000) + 300);
                        continue;
                    }

                    if (!res.ok || !Array.isArray(res.data) || !res.data.length) {
                        break;
                    }

                    scanned += res.data.length;

                    for (const m of res.data) {
                        if (stopDel) break;
                        if (m.author && m.author.id === myId) {
                            let d = await apiReq(`/channels/${cid}/messages/${m.id}`, "DELETE");
                            if (d.status === 429) {
                                const ra = (d.data && d.data.retry_after) ? Number(d.data.retry_after) : 4;
                                delStatus.textContent = `Limite atingido. Retomando em ${Math.ceil(ra)}s...`;
                                await sl(Math.ceil(ra * 1000) + 300);
                                d = await apiReq(`/channels/${cid}/messages/${m.id}`, "DELETE");
                            }
                            if (d.ok || d.status === 204) {
                                deleted++;
                                delStatus.textContent = `${deleted} mensagem(ns) apagada(s) (${scanned} verificadas)...`;
                            }
                            await sl(450);
                        }
                    }

                    before = res.data[res.data.length - 1].id;
                    if (res.data.length < 100) break;
                }

                delStatus.textContent = stopDel
                    ? `Limpeza interrompida. ${deleted} mensagem(ns) apagada(s).`
                    : `Concluído: ${deleted} mensagem(ns) apagada(s).`;
                delStatus.className = "dt-status dt-success";
            } catch (err) {
                delStatus.textContent = "Erro: " + err.message;
                delStatus.className = "dt-status dt-error";
            } finally {
                isRunning = false;
                stopDel = false;
                delBtn.disabled = false;
                delBtn.textContent = "Apagar Minhas Mensagens";
            }
        };

        tabCleanerContent.appendChild(
            mk("div", { className: "dt-group" }, [
                mk("label", { className: "dt-label" }, ["Limpar Minhas Mensagens por Canal"]),
                mk("div", { className: "tw-sub", style: "margin-bottom:10px" }, [
                    "Apaga apenas as suas mensagens enviadas no canal informado (DMs ou servidores). Essa ação não pode ser desfeita."
                ]),
                cidInp,
                delBtn,
                delStatus
            ])
        );
    }

    if (TW.registerTab) {
        TW.registerTab({
            id: "cleaner",
            label: "Limpeza",
            el: tabCleanerContent,
            onOpen: renderCleanerTab
        });
    }
})();
