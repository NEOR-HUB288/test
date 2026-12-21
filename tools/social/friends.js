// 15. tools/social/friends.js (aba Amigos: busca, remover amizade e limpar mensagens da DM)

(() => {
    const TW = (window.TW = window.TW || {});
    const { mk, apiReq, sl } = TW;
    const CDN = "https://discordapp.com";

    // Tipos de mensagem que o próprio usuário pode deletar na DM
    const DELETABLE_TYPES = new Set([0, 19, 20]);

    let cleaningUserId = null;
    let cancelClean = false;

    async function getMyId() {
        if (TW._myUserId) return TW._myUserId;
        const me = await apiReq("/users/@me").catch(() => null);
        if (me && me.ok && me.data && me.data.id) {
            TW._myUserId = me.data.id;
            return me.data.id;
        }
        return null;
    }

    async function resolveDmChannelId(userId) {
        // Tenta abrir/recuperar o canal de DM existente com o usuário
        const chRes = await apiReq("/users/@me/channels", "POST", { recipient_id: userId }).catch(() => null);
        if (chRes && chRes.ok && chRes.data && chRes.data.id) {
            return chRes.data.id;
        }

        // Fallback: busca na lista de canais abertos do usuário
        const listRes = await apiReq("/users/@me/channels").catch(() => null);
        if (listRes && listRes.ok && Array.isArray(listRes.data)) {
            const found = listRes.data.find(
                (c) => c.type === 1 && Array.isArray(c.recipients) && c.recipients.some((r) => r.id === userId)
            );
            if (found) return found.id;
        }

        return null;
    }

    async function clearDmMessages(userId, name, setStatus) {
        if (cleaningUserId) {
            setStatus("Já existe uma limpeza de DM em andamento.", "dt-loading");
            return { ok: false, deleted: 0 };
        }

        const myId = await getMyId();
        if (!myId) {
            setStatus("Não foi possível identificar seu usuário.", "dt-error");
            return { ok: false, deleted: 0 };
        }

        cleaningUserId = userId;
        cancelClean = false;
        let deleted = 0;

        try {
            setStatus(`Abrindo DM com ${name}...`, "dt-loading");
            const channelId = await resolveDmChannelId(userId);
            if (!channelId) {
                setStatus(`Não foi possível abrir a DM com ${name}.`, "dt-error");
                return { ok: false, deleted: 0 };
            }

            let before = null;
            let scanned = 0;

            while (!cancelClean) {
                const qs = before ? `?limit=100&before=${before}` : "?limit=100";
                const msgRes = await apiReq(`/channels/${channelId}/messages${qs}`).catch(() => null);

                if (!msgRes) {
                    setStatus("Falha de rede ao buscar mensagens.", "dt-error");
                    break;
                }

                if (msgRes.status === 429) {
                    const wait = Math.ceil(((msgRes.data && msgRes.data.retry_after) || 3) * 1000);
                    setStatus(`Limite de requisições. Aguardando ${Math.ceil(wait / 1000)}s...`, "dt-loading");
                    await sl(wait);
                    continue;
                }

                if (!msgRes.ok || !Array.isArray(msgRes.data) || !msgRes.data.length) {
                    break;
                }

                const batch = msgRes.data;
                before = batch[batch.length - 1].id;
                scanned += batch.length;

                const mine = batch.filter(
                    (m) => m.author && m.author.id === myId && DELETABLE_TYPES.has(m.type)
                );

                setStatus(`Verificando DM com ${name} (${scanned} lidas, ${deleted} apagadas)...`, "dt-loading");

                for (let i = 0; i < mine.length && !cancelClean; ) {
                    const msg = mine[i];
                    const del = await apiReq(`/channels/${channelId}/messages/${msg.id}`, "DELETE").catch(() => null);

                    if (del && del.status === 429) {
                        const wait = Math.ceil(((del.data && del.data.retry_after) || 3) * 1000);
                        setStatus(`Rate limit ao apagar. Pausando ${Math.ceil(wait / 1000)}s...`, "dt-loading");
                        await sl(wait);
                        continue; // Repete a mesma mensagem sem pular o índice i
                    }

                    if (del && (del.ok || del.status === 204)) {
                        deleted++;
                        setStatus(`Limpando DM com ${name}: ${deleted} mensagens apagadas...`, "dt-loading");
                    }

                    i++;
                    await sl(1150);
                }

                if (batch.length < 100) break;
            }

            if (cancelClean) {
                setStatus(`Limpeza cancelada (${deleted} mensagens apagadas).`, "");
            } else {
                setStatus(`DM com ${name} limpa! Total apagado: ${deleted}.`, "dt-success");
            }

            return { ok: true, deleted };
        } catch (err) {
            setStatus("Erro ao limpar DM: " + err.message, "dt-error");
            return { ok: false, deleted };
        } finally {
            cleaningUserId = null;
            cancelClean = false;
        }
    }

    async function render(listWrap, setStatus) {
        const r = await apiReq("/users/@me/relationships").catch(() => null);
        const friends = r && r.ok && Array.isArray(r.data) ? r.data.filter((x) => x.type === 1) : [];
        listWrap.innerHTML = "";

        if (!friends.length) {
            listWrap.appendChild(mk("div", { className: "tw-empty" }, ["Nenhum amigo encontrado."]));
            return;
        }

        // Ordena alfabeticamente pelo nome exibido
        friends.sort((a, b) => {
            const na = (a.user.global_name || a.user.username || "").toLowerCase();
            const nb = (b.user.global_name || b.user.username || "").toLowerCase();
            return na.localeCompare(nb);
        });

        friends.forEach((f) => {
            const u = f.user;
            const nm = u.global_name || u.username;
            const tag = u.username && u.username !== nm ? `@${u.username} • ${u.id}` : u.id;
            const avUrl = u.avatar ? `${CDN}/avatars/${u.id}/${u.avatar}.png?size=64` : "";

            const cleanBtn = mk(
                "button",
                { className: "dt-btn secondary", style: "width:auto;padding:6px 10px;font-size:12px" },
                ["Limpar DM"]
            );

            const rmBtn = mk(
                "button",
                { className: "dt-btn danger", style: "width:auto;padding:6px 10px;font-size:12px" },
                ["Remover"]
            );

            cleanBtn.onclick = async () => {
                if (cleaningUserId === u.id) {
                    cancelClean = true;
                    cleanBtn.disabled = true;
                    cleanBtn.textContent = "Parando...";
                    return;
                }

                if (cleaningUserId) {
                    setStatus("Aguarde a limpeza atual terminar ou cancele-a primeiro.", "dt-loading");
                    return;
                }

                if (!confirm(`Apagar todas as suas mensagens na DM com ${nm}?`)) return;

                cleanBtn.textContent = "Parar";
                cleanBtn.className = "dt-btn danger";
                rmBtn.disabled = true;

                await clearDmMessages(u.id, nm, setStatus);

                cleanBtn.disabled = false;
                cleanBtn.textContent = "Limpar DM";
                cleanBtn.className = "dt-btn secondary";
                rmBtn.disabled = false;
            };

            rmBtn.onclick = async () => {
                if (!confirm(`Remover ${nm} dos seus amigos?`)) return;
                rmBtn.disabled = true;
                cleanBtn.disabled = true;

                const del = await apiReq(`/users/@me/relationships/${u.id}`, "DELETE").catch(() => null);
                if (del && (del.ok || del.status === 204)) {
                    card.remove();
                    setStatus(`Amigo "${nm}" removido.`, "dt-success");
                } else {
                    rmBtn.disabled = false;
                    cleanBtn.disabled = false;
                    setStatus("Erro ao remover: " + (del ? del.status : "rede"), "dt-error");
                }
            };

            const card = mk("div", { className: "tw-card" }, [
                avUrl
                    ? mk("img", {
                          className: "tw-thumb round",
                          src: avUrl,
                          onerror: function () {
                              this.style.display = "none";
                          }
                      })
                    : mk("div", { className: "tw-thumb round" }, [nm.slice(0, 2).toUpperCase()]),
                mk("div", { className: "tw-info" }, [
                    mk("div", { className: "tw-name", title: nm }, [nm]),
                    mk("div", { className: "tw-sub" }, [tag])
                ]),
                mk("div", { style: "display:flex;gap:6px;flex:0 0 auto" }, [cleanBtn, rmBtn])
            ]);

            card.dataset.search = `${nm} ${u.username || ""} ${u.id}`.toLowerCase();
            listWrap.appendChild(card);
        });
    }

    TW.socialFriends = {
        render,
        clearDmMessages,
        get isCleaning() {
            return Boolean(cleaningUserId);
        },
        cancelClean() {
            cancelClean = true;
        }
    };
})();