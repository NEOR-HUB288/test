(() => {
    const TW = (window.TW = window.TW || {});
    const { mk, apiReq, getToken } = TW;
    const CDN = "https://discordapp.com";

    const tabSocialContent = mk("div", {});
    let socialView = "friends";

    async function renderSocialTab() {
        tabSocialContent.innerHTML = "";

        if (!getToken()) {
            tabSocialContent.appendChild(
                mk("div", { className: "tw-empty" }, ["Token não capturado. Verifique a aba Geral."])
            );
            return;
        }

        const pills = mk("div", { className: "tw-pills" });
        const searchInp = mk("input", {
            className: "dt-input",
            type: "text",
            placeholder: "Buscar por nome ou ID..."
        });
        const statusEl = mk("div", { className: "dt-status", style: "margin:0 0 8px" });
        const listWrap = mk("div", {});

        [
            ["friends", "Amigos"],
            ["guilds", "Servidores"]
        ].forEach(([k, lbl]) => {
            const p = mk(
                "button",
                { className: "tw-pill" + (socialView === k ? " on" : ""), type: "button" },
                [lbl]
            );
            p.onclick = () => {
                socialView = k;
                renderSocialTab();
            };
            pills.appendChild(p);
        });

        tabSocialContent.appendChild(pills);
        tabSocialContent.appendChild(searchInp);
        tabSocialContent.appendChild(statusEl);
        tabSocialContent.appendChild(listWrap);

        listWrap.appendChild(mk("div", { className: "tw-empty" }, ["Carregando..."]));

        if (socialView === "friends") {
            const r = await apiReq("/users/@me/relationships").catch(() => null);
            const friends = r && r.ok && Array.isArray(r.data) ? r.data.filter((x) => x.type === 1) : [];
            listWrap.innerHTML = "";

            if (!friends.length) {
                listWrap.appendChild(mk("div", { className: "tw-empty" }, ["Nenhum amigo encontrado."]));
                return;
            }

            friends.forEach((f) => {
                const u = f.user;
                const nm = u.global_name || u.username;
                const avUrl = u.avatar ? `${CDN}/avatars/${u.id}/${u.avatar}.png?size=64` : "";

                const rmBtn = mk(
                    "button",
                    { className: "dt-btn danger", style: "width:auto;padding:6px 10px;font-size:12px" },
                    ["Remover"]
                );
                rmBtn.onclick = async () => {
                    if (!confirm(`Remover ${nm} dos seus amigos?`)) return;
                    rmBtn.disabled = true;
                    const del = await apiReq(`/users/@me/relationships/${u.id}`, "DELETE");
                    if (del.ok || del.status === 204) {
                        card.remove();
                        statusEl.textContent = "Amigo removido.";
                        statusEl.className = "dt-status dt-success";
                    } else {
                        rmBtn.disabled = false;
                        statusEl.textContent = "Erro " + del.status;
                        statusEl.className = "dt-status dt-error";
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
                        mk("div", { className: "tw-name" }, [nm]),
                        mk("div", { className: "tw-sub" }, [u.id])
                    ]),
                    rmBtn
                ]);

                card.dataset.search = `${nm} ${u.username} ${u.id}`.toLowerCase();
                listWrap.appendChild(card);
            });
        } else {
            const r = await apiReq("/users/@me/guilds?limit=200").catch(() => null);
            const guilds = r && r.ok && Array.isArray(r.data) ? r.data : [];
            listWrap.innerHTML = "";

            if (!guilds.length) {
                listWrap.appendChild(mk("div", { className: "tw-empty" }, ["Nenhum servidor encontrado."]));
                return;
            }

            guilds.sort((a, b) => (a.owner ? 1 : 0) - (b.owner ? 1 : 0));

            guilds.forEach((g) => {
                const icUrl = g.icon ? `${CDN}/icons/${g.id}/${g.icon}.png?size=64` : "";

                const muteBtn = mk(
                    "button",
                    { className: "dt-btn secondary", style: "width:auto;padding:6px 10px;font-size:12px" },
                    ["Silenciar"]
                );
                muteBtn.onclick = async () => {
                    muteBtn.disabled = true;
                    const res = await apiReq(`/users/@me/guilds/${g.id}/settings`, "PATCH", {
                        muted: true,
                        mute_config: { selected_time_window: -1, end_time: null }
                    });
                    muteBtn.disabled = false;
                    if (res.ok) {
                        statusEl.textContent = `Servidor "${g.name}" silenciado.`;
                        statusEl.className = "dt-status dt-success";
                    } else {
                        statusEl.textContent = "Erro " + res.status;
                        statusEl.className = "dt-status dt-error";
                    }
                };

                const actions = [muteBtn];

                if (!g.owner) {
                    const lvBtn = mk(
                        "button",
                        { className: "dt-btn danger", style: "width:auto;padding:6px 10px;font-size:12px" },
                        ["Sair"]
                    );
                    lvBtn.onclick = async () => {
                        if (!confirm(`Sair do servidor "${g.name}"?`)) return;
                        lvBtn.disabled = true;
                        const res = await apiReq(`/users/@me/guilds/${g.id}`, "DELETE");
                        if (res.ok || res.status === 204) {
                            card.remove();
                            statusEl.textContent = "Saiu do servidor.";
                            statusEl.className = "dt-status dt-success";
                        } else {
                            lvBtn.disabled = false;
                            statusEl.textContent = "Erro " + res.status;
                            statusEl.className = "dt-status dt-error";
                        }
                    };
                    actions.push(lvBtn);
                }

                const card = mk("div", { className: "tw-card" }, [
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
                        mk("div", { className: "tw-name" }, [g.name + (g.owner ? " (Dono)" : "")]),
                        mk("div", { className: "tw-sub" }, [g.id])
                    ]),
                    mk("div", { style: "display:flex;gap:6px;flex:0 0 auto" }, actions)
                ]);

                card.dataset.search = `${g.name} ${g.id}`.toLowerCase();
                listWrap.appendChild(card);
            });
        }

        searchInp.oninput = () => {
            const q = searchInp.value.toLowerCase();
            listWrap.querySelectorAll(".tw-card").forEach((c) => {
                c.style.display = (c.dataset.search || "").includes(q) ? "" : "none";
            });
        };
    }

    if (TW.registerTab) {
        TW.registerTab({
            id: "social",
            label: "Social",
            el: tabSocialContent,
            onOpen: renderSocialTab
        });
    }
})();
