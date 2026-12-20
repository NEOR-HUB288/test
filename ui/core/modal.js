(() => {
    const TW = (window.TW = window.TW || {});
    const { doc, mk, mkGear } = TW;

    // Remove instância anterior se existir
    const oldOverlay = doc.getElementById("dt-overlay");
    if (oldOverlay) oldOverlay.remove();

    const tabDefs = [];
    const tabButtons = {};
    const tabsBar = mk("div", { className: "dt-tabs" });
    const modalBody = mk("div", { id: "dt-body" });
    let currentTab = "geral";

    function switchTab(id) {
        currentTab = id;
        Object.entries(tabButtons).forEach(([k, btn]) => btn.classList.toggle("active", k === id));
        const def = tabDefs.find((t) => t.id === id) || tabDefs[0];
        if (!def) return;
        modalBody.innerHTML = "";
        modalBody.appendChild(def.el);
        if (def.onOpen) def.onOpen();
    }

    function registerTab({ id, label, el, onOpen }) {
        const idx = tabDefs.findIndex((t) => t.id === id);
        const entry = { id, label, el, onOpen };
        if (idx >= 0) {
            tabDefs[idx] = entry;
            tabButtons[id].textContent = label;
        } else {
            tabDefs.push(entry);
            const btn = mk("button", { className: "dt-tab" + (tabDefs.length === 1 ? " active" : ""), type: "button" }, [label]);
            btn.onclick = () => switchTab(id);
            tabButtons[id] = btn;
            tabsBar.appendChild(btn);
        }
        if (currentTab === id) switchTab(id);
    }

    // Registra a aba Geral vinda do auth.js
    if (TW.tabGeralContent) {
        registerTab({
            id: "geral",
            label: "Geral",
            el: TW.tabGeralContent
        });
    }

    const closeBtn = mk("button", { id: "dt-close", title: "Fechar" }, ["×"]);
    const overlay = mk("div", { id: "dt-overlay" }, [
        mk("div", { id: "dt-modal" }, [
            mk("div", { id: "dt-header" }, [
                mk("div", { className: "dt-head-top" }, [
                    mk("h2", {}, [mkGear(), mk("span", {}, ["TacyWeb"])]),
                    closeBtn
                ]),
                tabsBar
            ]),
            modalBody
        ])
    ]);

    doc.body.appendChild(overlay);

    const openModal = (ev) => {
        if (ev) {
            ev.preventDefault();
            ev.stopPropagation();
        }
        if (!overlay.isConnected) doc.body.appendChild(overlay);
        overlay.classList.add("open");
        const def = tabDefs.find((t) => t.id === currentTab);
        if (def && def.onOpen) def.onOpen();
    };

    const closeModal = () => overlay.classList.remove("open");

    closeBtn.onclick = closeModal;
    overlay.onclick = (ev) => {
        if (ev.target === overlay) closeModal();
    };

    // Exporta no namespace global TW
    TW.overlay = overlay;
    TW.registerTab = registerTab;
    TW.switchTab = switchTab;
    TW.openModal = openModal;
    TW.closeModal = closeModal;
    TW.getCurrentTab = () => currentTab;
})();