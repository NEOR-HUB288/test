(() => {
    const TW = (window.TW = window.TW || {});
    const { doc, el, icon, mkGear, openSelects, hideTip } = TW;

    // Remove instâncias anteriores se recarregado
    ["du-panel", "dt-overlay"].forEach((id) => {
        const old = doc.getElementById(id);
        if (old) old.remove();
    });

    const tabDefs = [];
    const tabButtons = {};
    const tabsBar = el("div", { className: "du-tabs" });
    const panelBody = el("div", { className: "du-body" });
    let currentTab = "painel";
    let positioned = false;

    const panel = el("div", { id: "du-panel" });

    const closeBtn = el("button", { className: "du-x", type: "button", title: "Fechar" });
    closeBtn.innerHTML = icon ? icon("x", 16) : "✕";

    const brand = el("div", { className: "du-brand" }, [
        el("span", { className: "du-g" }, [mkGear ? mkGear() : ""]),
        el("div", { className: "du-title" }, ["TacyWeb"])
    ]);

    const head = el("div", { className: "du-head" }, [brand, closeBtn]);
    panel.appendChild(head);
    panel.appendChild(tabsBar);
    panel.appendChild(panelBody);
    doc.body.appendChild(panel);

    function placePanel() {
        const w = panel.offsetWidth || Math.min(440, window.innerWidth - 24);
        const h = panel.offsetHeight || Math.min(540, window.innerHeight * 0.84);
        const x = Math.max(12, Math.round((window.innerWidth - w) / 2));
        const y = Math.max(12, Math.round((window.innerHeight - h) / 2));
        panel.style.transform = "none";
        panel.style.left = x + "px";
        panel.style.top = y + "px";
    }

    function clampPanel() {
        if (!panel.classList.contains("open")) return;
        const w = panel.offsetWidth, h = panel.offsetHeight;
        const maxX = Math.max(6, window.innerWidth - w - 6);
        const maxY = Math.max(6, window.innerHeight - h - 6);
        panel.style.left = Math.max(6, Math.min(maxX, parseFloat(panel.style.left) || 0)) + "px";
        panel.style.top = Math.max(6, Math.min(maxY, parseFloat(panel.style.top) || 0)) + "px";
    }

    // Arrastar pela barra superior
    let dragging = false, ox = 0, oy = 0;
    head.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".du-x")) return;
        dragging = true;
        const r = panel.getBoundingClientRect();
        ox = e.clientX - r.left;
        oy = e.clientY - r.top;
        panel.style.transition = "none";
        try { head.setPointerCapture(e.pointerId); } catch (_) { }
    });
    head.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const w = panel.offsetWidth, h = panel.offsetHeight;
        panel.style.left = Math.max(6, Math.min(window.innerWidth - w - 6, e.clientX - ox)) + "px";
        panel.style.top = Math.max(6, Math.min(window.innerHeight - h - 6, e.clientY - oy)) + "px";
    });
    const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        panel.style.transition = "";
    };
    head.addEventListener("pointerup", endDrag);
    head.addEventListener("pointercancel", endDrag);

    function switchTab(id) {
        currentTab = id;
        if (hideTip) hideTip();
        if (openSelects) for (const sel of [...openSelects]) sel.close();
        Object.entries(tabButtons).forEach(([k, btn]) => btn.classList.toggle("active", k === id));
        const def = tabDefs.find((t) => t.id === id) || tabDefs[0];
        if (def) {
            if (!panelBody.contains(def.el)) {
                panelBody.innerHTML = "";
                panelBody.appendChild(def.el);
            }
            if (def.onOpen) def.onOpen(panelBody);
        }
        requestAnimationFrame(clampPanel);
    }

    function registerTab(def) {
        if (!def || !def.id || !def.el) return;
        const idx = tabDefs.findIndex((t) => t.id === def.id);
        if (idx >= 0) {
            tabDefs[idx] = def;
            if (tabButtons[def.id]) {
                tabButtons[def.id].innerHTML = (def.icon && icon ? icon(def.icon, 14) : "") + "<span>" + (def.label || def.id) + "</span>";
            }
            return;
        }
        tabDefs.push(def);
        const btn = el("button", { className: "du-tab", type: "button" });
        btn.innerHTML = (def.icon && icon ? icon(def.icon, 14) : "") + "<span>" + (def.label || def.id) + "</span>";
        btn.onclick = () => switchTab(def.id);
        tabButtons[def.id] = btn;
        tabsBar.appendChild(btn);
        if (tabDefs.length === 1) switchTab(def.id);
    }

    function togglePanel(force) {
        if (!panel.isConnected) doc.body.appendChild(panel);
        const open = force != null ? force : !panel.classList.contains("open");
        if (hideTip) hideTip();
        if (openSelects) for (const sel of [...openSelects]) sel.close();
        panel.classList.toggle("open", open);
        if (open) {
            if (!positioned) {
                placePanel();
                positioned = true;
            }
            const def = tabDefs.find((t) => t.id === currentTab) || tabDefs[0];
            if (def) switchTab(def.id);
            requestAnimationFrame(clampPanel);
        }
    }

    closeBtn.onclick = () => togglePanel(false);

    window.addEventListener("keydown", (e) => {
        if (e.key !== "Escape" || !panel.classList.contains("open")) return;
        if (doc.getElementById("du-modalbg") || doc.querySelector(".du-dd")) return;
        togglePanel(false);
    });
    window.addEventListener("resize", clampPanel);

    // Conecta o botão "TacyWeb" na barra lateral do Discord
    function bindSidebarButton() {
        const existing = doc.getElementById("du-nav-item");
        if (existing) {
            existing.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                togglePanel();
            };
            return;
        }
        const nodes = doc.querySelectorAll('[class*="channel_"], [class*="link_"], nav a, nav li');
        for (const node of nodes) {
            const t = (node.textContent || "").trim();
            if (t === "TacyWeb") {
                const row = node.closest("li") || node.closest("a") || node;
                row.onclick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    togglePanel();
                };
                return;
            }
            if (["Missões", "Missôes", "Missions", "Quests"].includes(t)) {
                const row = node.closest("li") || node.closest("a") || node;
                if (row && row.parentNode && !doc.getElementById("du-nav-item")) {
                    const item = el("div", { id: "du-nav-item" });
                    item.setAttribute("role", "button");
                    item.setAttribute("tabindex", "0");
                    item.style.cssText = "display:flex;align-items:center;height:42px;padding:0 8px;margin:1px 0;border-radius:8px;cursor:pointer;color:var(--channels-default,#949ba4);font-weight:700";
                    item.innerHTML = '<div class="du-ico" style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;margin-right:12px">' + (icon ? icon("gear", 18) : "") + '</div><div class="du-lbl">TacyWeb</div>';
                    item.onclick = (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        togglePanel();
                    };
                    row.parentNode.insertBefore(item, row.nextSibling);
                }
                return;
            }
        }
    }

    bindSidebarButton();
    if (!TW.__navObserver) {
        TW.__navObserver = new MutationObserver(() => bindSidebarButton());
        TW.__navObserver.observe(doc.body, { childList: true, subtree: true });
    }

    TW.panel = panel;
    TW.modal = panel;
    TW.registerTab = registerTab;
    TW.switchTab = switchTab;
    TW.openModal = () => togglePanel(true);
    TW.closeModal = () => togglePanel(false);
    TW.togglePanel = togglePanel;
    TW.getCurrentTab = () => currentTab;
})();