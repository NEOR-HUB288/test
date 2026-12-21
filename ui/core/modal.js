(() => {
    const TW = (window.TW = window.TW || {});
    const { doc, mk, mkGear, icon } = TW;
    const { openSelects, hideTip, getJobsRoot } = TW._uiHelpers || {
        openSelects: new Set(),
        hideTip: () => {},
        getJobsRoot: () => {}
    };

    const oldOverlay = doc.getElementById("dt-overlay");
    if (oldOverlay) oldOverlay.remove();

    const tabDefs = [];
    const tabButtons = {};
    const tabsBar = mk("div", { className: "dt-tabs" });
    const modalBody = mk("div", { id: "dt-body" });
    let currentTab = "painel";

    function switchTab(id) {
        currentTab = id;
        hideTip();
        for (const sel of [...openSelects]) sel.close();
        Object.entries(tabButtons).forEach(([k, btn]) => btn.classList.toggle("active", k === id));
        const def = tabDefs.find((t) => t.id === id) || tabDefs[0];
        if (def) {
            if (!modalBody.contains(def.el)) {
                modalBody.innerHTML = "";
                modalBody.appendChild(def.el);
            }
            if (def.onOpen) def.onOpen();
        }
    }

    function registerTab(def) {
        if (!def || !def.id || !def.el) return;
        const idx = tabDefs.findIndex((t) => t.id === def.id);
        if (idx >= 0) {
            tabDefs[idx] = def;
            if (tabButtons[def.id]) tabButtons[def.id].textContent = def.label || def.id;
            return;
        }
        tabDefs.push(def);
        const btn = mk("button", { className: "dt-tab", type: "button" }, [def.label || def.id]);
        btn.onclick = () => switchTab(def.id);
        tabButtons[def.id] = btn;
        tabsBar.appendChild(btn);
        if (tabDefs.length === 1) {
            switchTab(def.id);
        }
    }

    const closeBtn = mk("button", { id: "dt-close", type: "button", title: "Fechar" }, [
        mk("span", { innerHTML: icon ? icon("x", 18) : "✕" })
    ]);

    const header = mk("div", { id: "dt-head" }, [
        mk("div", { className: "dt-head-top" }, [
            mk("h2", {}, [mkGear ? mkGear() : "", mk("span", {}, ["TacyWeb"])]),
            closeBtn
        ]),
        tabsBar
    ]);

    const modal = mk("div", { id: "dt-modal" }, [header, modalBody]);
    const overlay = mk("div", { id: "dt-overlay" }, [modal]);
    doc.body.appendChild(overlay);
    getJobsRoot();

    const openModal = (ev) => {
        if (ev) {
            ev.preventDefault();
            ev.stopPropagation();
        }
        if (!overlay.isConnected) doc.body.appendChild(overlay);
        hideTip();
        for (const sel of [...openSelects]) sel.close();
        overlay.classList.add("open");
        const def = tabDefs.find((t) => t.id === currentTab) || tabDefs[0];
        if (def) {
            switchTab(def.id);
        }
    };

    const closeModal = () => {
        hideTip();
        for (const sel of [...openSelects]) sel.close();
        overlay.classList.remove("open");
    };

    closeBtn.onclick = closeModal;
    overlay.onclick = (ev) => {
        if (ev.target === overlay) closeModal();
    };

    window.addEventListener("keydown", (e) => {
        if (e.key !== "Escape" || !overlay.classList.contains("open")) return;
        if (doc.getElementById("dt-modalbg") || doc.querySelector(".dt-dd")) return;
        closeModal();
    });

    TW.overlay = overlay;
    TW.modal = modal;
    TW.registerTab = registerTab;
    TW.switchTab = switchTab;
    TW.openModal = openModal;
    TW.closeModal = closeModal;
    TW.getCurrentTab = () => currentTab;
})();