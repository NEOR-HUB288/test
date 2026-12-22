(() => {
    const TW = (window.TW = window.TW || {});
    const { doc, el, icon, openSelects, hideTip } = TW;

    // O mesmo raio do TacyWeb nas Configurações (sidebar.js)
    const BOLT = '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" fill="currentColor"/>';

    // Criado pelo parser de HTML: o namespace SVG sai correto sem escrever a URL
    function boltSvg() {
        const tpl = doc.createElement("template");
        tpl.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24">' + BOLT + "</svg>";
        return tpl.content.firstChild;
    }

    // Remove instâncias anteriores se recarregado
    TW.__navObserver?.disconnect();
    ["du-panel", "dt-overlay", "du-nav-item", "du-nav-style"].forEach((id) => doc.getElementById(id)?.remove());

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
        el("span", { className: "du-g" }, [boltSvg()]),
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
        const label = (def.icon && icon ? icon(def.icon, 14) : "") + "<span>" + (def.label || def.id) + "</span>";
        const idx = tabDefs.findIndex((t) => t.id === def.id);
        if (idx >= 0) {
            tabDefs[idx] = def;
            if (tabButtons[def.id]) tabButtons[def.id].innerHTML = label;
            return;
        }
        tabDefs.push(def);
        const btn = el("button", { className: "du-tab", type: "button" });
        btn.innerHTML = label;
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
        syncNavItem();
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

    // ---- Botão "TacyWeb" na navegação: cópia do item nativo "Missões" ----
    const QUEST_LABELS = ["missões", "missôes", "missions", "quests"];

    // Normal e hover são 100% nativos; o CSS abaixo cuida só do selecionado
    const style = el("style", { id: "du-nav-style" });
    style.textContent = `
        #du-nav-item { cursor: pointer; }
        #du-nav-item :focus:not(:focus-visible) { outline: none !important; box-shadow: none !important; }
        #du-nav-item[data-du-row].du-on, #du-nav-item.du-on [data-du-row] {
            background: var(--background-modifier-selected, var(--background-mod-strong, rgba(151, 151, 159, 0.24))) !important;
        }
        #du-nav-item.du-on, #du-nav-item.du-on * {
            color: var(--interactive-active, var(--interactive-text-active, #fff)) !important;
        }`;
    doc.head.appendChild(style);

    function findQuestRow() {
        const byRoute = doc.querySelector('nav a[href*="quest" i], nav [data-list-item-id*="quest" i]');
        const node = byRoute || [...doc.querySelectorAll('nav a, nav li, [class*="channel_"]')]
            .find((n) => QUEST_LABELS.includes((n.textContent || "").trim().toLowerCase()));
        return node && (node.closest("li") || node.closest('[class*="channel_"]') || node);
    }

    // Com o mouse em cima, o elemento com fundo é o que o Discord pinta:
    // o estado selecionado passa para ele e fica com o mesmo tamanho
    function adoptNativeBox(item) {
        if (item.classList.contains("du-on")) return;
        const painted = [item, ...item.querySelectorAll("*")].find((node) => {
            const color = getComputedStyle(node).backgroundColor;
            return color && color !== "transparent" && !/(,|\/)\s*0\)$/.test(color);
        });
        if (!painted) return;
        item.removeAttribute("data-du-row");
        item.querySelector("[data-du-row]")?.removeAttribute("data-du-row");
        painted.setAttribute("data-du-row", "");
    }

    function createNavItem(row) {
        const item = row.cloneNode(true);
        const all = [item, ...item.querySelectorAll("*")];
        for (const node of all) {
            // Tira rota, ids e estado "selecionado" herdados de Missões
            for (const { name } of [...node.attributes]) {
                if (name === "id" || name === "href" || name.startsWith("data-") || name.startsWith("aria-")) node.removeAttribute(name);
            }
            for (const c of [...node.classList]) {
                if (/[Ss]elected|(^|_)active|Active/.test(c)) node.classList.remove(c);
            }
        }
        item.querySelectorAll('[class*="badge" i]').forEach((badge) => badge.remove());
        item.id = "du-nav-item";

        const svg = item.querySelector("svg");
        if (svg) {
            // Mantém classe e tamanho do ícone nativo; troca só o desenho
            svg.setAttribute("viewBox", "0 0 24 24");
            svg.innerHTML = BOLT;
        }

        const walker = doc.createTreeWalker(item, NodeFilter.SHOW_TEXT);
        let text;
        let done = false;
        while ((text = walker.nextNode())) {
            if (text.parentElement.closest("svg") || !text.nodeValue.trim()) continue;
            text.nodeValue = done ? "" : "TacyWeb";
            done = true;
        }

        const target = item.querySelector('[class*="interactive" i]') || item.querySelector("a") || item;
        target.setAttribute("data-du-row", ""); // padrão até o primeiro clique com o mouse
        target.setAttribute("role", "button");
        target.setAttribute("tabindex", "0");
        const run = (e) => {
            e.preventDefault();
            e.stopPropagation();
            adoptNativeBox(item);
            togglePanel();
        };
        item.addEventListener("click", run);
        item.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") run(e);
        });
        return item;
    }

    function syncNavItem() {
        const item = doc.getElementById("du-nav-item");
        if (!item) return;
        const open = panel.classList.contains("open");
        item.classList.toggle("du-on", open);
        item.querySelector('[role="button"]')?.setAttribute("aria-pressed", String(open));
    }

    function bindSidebarButton() {
        if (doc.getElementById("du-nav-item")) return;
        const row = findQuestRow();
        if (!row || !row.parentNode) return;
        row.parentNode.insertBefore(createNavItem(row), row.nextSibling);
        syncNavItem();
    }

    bindSidebarButton();
    TW.__navObserver = new MutationObserver(bindSidebarButton);
    TW.__navObserver.observe(doc.body, { childList: true, subtree: true });

    TW.panel = panel;
    TW.modal = panel;
    TW.registerTab = registerTab;
    TW.switchTab = switchTab;
    TW.openModal = () => togglePanel(true);
    TW.closeModal = () => togglePanel(false);
    TW.togglePanel = togglePanel;
    TW.getCurrentTab = () => currentTab;
})();