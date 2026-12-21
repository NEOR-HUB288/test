// 16. tools/social/guilds.js (aba Servidores: busca, dono, sair, silenciar e limpar mensagens no servidor)

(() => {
    const TW = (window.TW = window.TW || {});
    const { mk, apiReq, sl } = TW;
    const CDN = "https://discordapp.com";

    // Tipos de mensagem que o próprio usuário pode apagar
    const DELETABLE_TYPES = new Set([0, 19, 20]);

    let cleaningGuildId = null;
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

    async function clearGuildMessages(guildId, guildName, setStatus) {
        if (cleaningGuildId) {
            setStatus("Já existe uma limpeza de servidor em andamento.", "dt-loading");
            return { ok: false, deleted: 0 };
        }

        const myId = await getMyId();
        if (!myId) {
            setStatus("Não foi possível identificar seu usuário.", "dt-error");
            return { ok: false, deleted: 0 };
        }

        cleaningGuildId = guildId;
        cancelClean = false;
        let deleted = 0;

        try {
            let maxId = null;
            let emptyPasses = 0;

            while (!cancelClean) {
                const qs = new URLSearchParams({
                    author_id: myId,
                    include_nsfw: "true"
                });
                if (maxId) qs.set("max_id", maxId);

                setStatus(`Buscando suas mensagens em "${guildName}"...`, "dt-loading");
                const searchRes = await apiReq(`/guilds/${guildId}/messages/search?${qs.toString()}`).catch(() => null); //

                if (!searchRes) {
                    setStatus("Falha de rede ao buscar mensagens no servidor.", "dt-error");
                    break;
                }

                // Servidor ainda indexando a busca (HTTP 202) ou Rate Limit (429)
                if (searchRes.status === 202 || searchRes.status === 429) {
                    const wait = Math.ceil(((searchRes.data && searchRes.data.retry_after) || 3) * 1000);
                    setStatus(`Aguardando índice/limite do Discord (${Math.ceil(wait / 1000)}s)...`, "dt-loading");
                    await sl(wait);
                    continue;
                }

                if (!searchRes.ok || !searchRes.data || !Array.isArray(searchRes.data.messages)) {
                    setStatus(`Não foi possível buscar mensagens (${searchRes.status}).`, "dt-error");
                    break;
                }

                const groups = searchRes.data.messages;
                if (!groups.length) break;

                // Extrai os hits reais enviados pelo próprio usuário
                const hits = [];
                let lowestId = null;

                for (const group of groups) {
                    if (!Array.isArray(group)) continue;
                    for (const item of group) {
                        if (!lowestId || BigInt(item.id) < BigInt(lowestId)) {
                            lowestId = item.id;
                        }
                        if (
                            item.hit === true &&
                            item.author &&
                            item.author.id === myId &&
                            DELETABLE_TYPES.has(item.type)
                        ) {
                            hits.push(item);
                        }
                    }
                }

                if (!hits.length) {
                    if (!lowestId || lowestId === maxId || ++emptyPasses >= 3) break;
                    maxId = (BigInt(lowestId) - 1n).toString();
                    await sl(1000);
                    continue;
                }

                emptyPasses = 0;

                for (let i = 0; i < hits.length && !cancelClean;) {
                    const msg = hits[i];
                    const del = await apiReq(`/channels/${msg.channel_id}/messages/${msg.id}`, "DELETE").catch(() => null); //

                    if (del && del.status === 429) {
                        const wait = Math.ceil(((del.data && del.data.retry_after) || 3) * 1000);
                        setStatus(`Rate limit ao apagar. Pausando ${Math.ceil(wait / 1000)}s...`, "dt-loading");
                        await sl(wait);
                        continue; // Tenta apagar a mesma mensagem novamente
                    }

                    if (del && (del.ok || del.status === 204)) { //
                        deleted++;
                        setStatus(`Limpando "${guildName}": ${deleted} mensagens apagadas...`, "dt-loading");
                    }

                    i++;
                    await sl(1250);
                }

                if (lowestId) {
                    maxId = (BigInt(lowestId) - 1n).toString();
                } else {
                    break;
                }

                await sl(1000);
            }

            if (cancelClean) {
                setStatus(`Limpeza cancelada em "${guildName}" (${deleted} mensagens apagadas).`, "");
            } else {
                setStatus(`Limpeza concluída em "${guildName}"! Total apagado: ${deleted}.`, "dt-success");
            }

            return { ok: true, deleted };
        } catch (err) {
            setStatus("Erro ao limpar servidor: " + err.message, "dt-error");
            return { ok: false, deleted };
        } finally {
            cleaningGuildId = null;
            cancelClean = false;
        }
    }

    async function render(listWrap, setStatus) {
        const r = await apiReq("/users/@me/guilds?limit=200").catch(() => null);
        const guilds = r && r.ok && Array.isArray(r.data) ? r.data : [];
        listWrap.innerHTML = "";

        if (!guilds.length) {
            listWrap.appendChild(mk("div", { className: "tw-empty" }, ["Nenhum servidor encontrado."]));
            return;
        }

        // Ordena colocando servidores onde você é dono no final e alfabeticamente dentro de cada grupo
        guilds.sort((a, b) => {
            const ownerDiff = (a.owner ? 1 : 0) - (b.owner ? 1 : 0);
            if (ownerDiff !== 0) return ownerDiff;
            return (a.name || "").localeCompare(b.name || "");
        });

        guilds.forEach((g) => {
            const icUrl = g.icon ? `${CDN}/icons/${g.id}/${g.icon}.png?size=64` : "";

            const cleanBtn = mk(
                "button",
                { className: "dt-btn secondary", style: "width:auto;padding:6px 10px;font-size:12px" },
                ["Limpar Msgs"]
            );

            const muteBtn = mk(
                "button",
                { className: "dt-btn secondary", style: "width:auto;padding:6px 10px;font-size:12px" },
                ["Silenciar"]
            );

            let lvBtn = null;
            if (!g.owner) {
                lvBtn = mk(
                    "button",
                    { className: "dt-btn danger", style: "width:auto;padding:6px 10px;font-size:12px" },
                    ["Sair"]
                );
            }

            cleanBtn.onclick = async () => {
                if (cleaningGuildId === g.id) {
                    cancelClean = true;
                    cleanBtn.disabled = true;
                    cleanBtn.textContent = "Parando...";
                    return;
                }

                if (cleaningGuildId) {
                    setStatus("Aguarde a limpeza atual terminar ou cancele-a primeiro.", "dt-loading");
                    return;
                }

                if (!confirm(`Apagar todas as suas mensagens no servidor "${g.name}"?`)) return;

                cleanBtn.textContent = "Parar";
                cleanBtn.className = "dt-btn danger";
                if (lvBtn) lvBtn.disabled = true;

                await clearGuildMessages(g.id, g.name, setStatus);

                cleanBtn.disabled = false;
                cleanBtn.textContent = "Limpar Msgs";
                cleanBtn.className = "dt-btn secondary";
                if (lvBtn) lvBtn.disabled = false;
            };

            muteBtn.onclick = async () => {
                muteBtn.disabled = true;
                const res = await apiReq(`/users/@me/guilds/${g.id}/settings`, "PATCH", { //
                    muted: true,
                    mute_config: { selected_time_window: -1, end_time: null }
                }).catch(() => null);
                muteBtn.disabled = false;
                if (res && res.ok) {
                    setStatus(`Servidor "${g.name}" silenciado.`, "dt-success");
                } else {
                    setStatus("Erro ao silenciar: " + (res ? res.status : "rede"), "dt-error");
                }
            };

            const actions = [cleanBtn, muteBtn];

            if (lvBtn) {
                lvBtn.onclick = async () => {
                    if (!confirm(`Sair do servidor "${g.name}"?`)) return;
                    lvBtn.disabled = true;
                    cleanBtn.disabled = true;
                    muteBtn.disabled = true;

                    const res = await apiReq(`/users/@me/guilds/${g.id}`, "DELETE").catch(() => null);
                    if (res && (res.ok || res.status === 204)) {
                        card.remove();
                        setStatus(`Saiu do servidor "${g.name}".`, "dt-success");
                    } else {
                        lvBtn.disabled = false;
                        cleanBtn.disabled = false;
                        muteBtn.disabled = false;
                        setStatus("Erro ao sair: " + (res ? res.status : "rede"), "dt-error");
                    }
                };
                actions.push(lvBtn);
            }

            const card = mk("div", { className: "tw-card", style: "flex-wrap:wrap;gap:8px" }, [
                icUrl
                    ? mk("img", {
                        className: "tw-thumb",
                        src: icUrl,
                        onerror: function () {
                            this.style.display = "none";
                        }
                    })
                    : mk("div", { className: "tw-thumb" }, [g.name.slice(0, 2).toUpperCase()]),
                mk("div", { className: "tw-info" }, [
                    mk("div", { className: "tw-name", title: g.name }, [
                        g.name + (g.owner ? " (Dono)" : "")
                    ]),
                    mk("div", { className: "tw-sub" }, [g.id])
                ]),
                mk("div", { style: "display:flex;gap:6px;flex:0 0 auto;flex-wrap:wrap" }, actions)
            ]);
            card.dataset.search = $;{ g.name } $;{ g.id } $;{ g.owner ? "dono owner" : "" };toLowerCase();
            listWrap.appendChild(card);
        });
    }
    TW.socialGuilds = {
        render,
        clearGuildMessages,
        get isCleaning() {
            return Boolean(cleaningGuildId);
        },
        cancelClean() {
            cancelClean = true;
        }
    };
})();