// tools/social/manager.js (controlador da aba Social: pílulas Amigos/Servidores, busca e status)

(() => {
    const TW = (window.TW = window.TW || {});
    const { mk, getToken } = TW;

    const tabSocialContent = mk("div", {});
    let socialView = "friends";

    function isAnyCleaningActive() {
        return Boolean(
            (TW.socialFriends && TW.socialFriends.isCleaning) ||
            (TW.socialGuilds && TW.socialGuilds.isCleaning)
        );
    }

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

        const setStatus = (text, kind = "") => {
            statusEl.textContent = text;
            statusEl.className = "dt-status " + kind;
        };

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
                if (socialView === k) return;
                if (isAnyCleaningActive()) {
                    setStatus("Pare ou aguarde a limpeza atual antes de trocar de aba.", "dt-loading");
                    return;
                }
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
            if (TW.socialFriends && typeof TW.socialFriends.render === "function") {
                await TW.socialFriends.render(listWrap, setStatus);
            } else {
                listWrap.innerHTML = "";
                listWrap.appendChild(mk("div", { className: "tw-empty" }, ["Módulo friends.js não carregado."]));
            }
        } else if (socialView === "guilds") {
            if (TW.socialGuilds && typeof TW.socialGuilds.render === "function") {
                await TW.socialGuilds.render(listWrap, setStatus);
            } else {
                listWrap.innerHTML = "";
                listWrap.appendChild(mk("div", { className: "tw-empty" }, ["Módulo guilds.js não carregado."]));
            }
        }

        searchInp.oninput = () => {
            const q = searchInp.value.toLowerCase();
            listWrap.querySelectorAll(".tw-card").forEach((c) => {
                c.style.display = (c.dataset.search || "").includes(q) ? "" : "none";
            });
        };
    }

    TW.socialUI = {
        render: renderSocialTab
    };

    if (TW.registerTab) {
        TW.registerTab({
            id: "social",
            label: "Social",
            el: tabSocialContent,
            onOpen: renderSocialTab
        });
    }
})();