(() => {
    const TW = (window.TW = window.TW || {});
    const {
    doc = document,
    mk = (tag, props = {}, kids = []) => {
        const n = document.createElement(tag);
        Object.assign(n, props);
        for (const c of [].concat(kids)) {
            if (c != null) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
        }
        return n;
    },
    createSvgEl = () => document.createElementNS("http://w3.org", "svg")
} = TW || {};


    let navGroupEl = null;
    let catBtnEl = null;
    let subnavEl = null;
    let subButtons = new Map();
    let unsubscribe = null;
    let boundSidebarEl = null;

    // Localiza o botão/item "Conta" na sidebar de configurações para inserir acima dele
    function findAccountAnchor(sidebarRoot) {
        const root = sidebarRoot || doc;
        const candidates = root.querySelectorAll('[role="tab"], [class*="item"], button, div');

        for (const el of candidates) {
            if (el.closest("#tw-nav-group")) continue;
            const txt = (el.textContent || "").trim().toLowerCase();
            if (txt === "conta" || txt === "minha conta" || txt === "my account") {
                return el;
            }
        }
        return null;
    }

    // Cria o bloco visual da categoria TacyWeb e suas subcategorias
    function buildNavGroup() {
        const stateApi = TW.settingsState;
        const subcats = stateApi ? stateApi.getSubcategories() : [];

        subButtons = new Map();

        const catIcon = mk("span", { className: "tw-cat-ico" }, [
            typeof createSvgEl === "function" ? createSvgEl("zap", 17) : "⚡"
        ]);
        const catTitle = mk("span", {}, ["TacyWeb"]);
        const catBadge = mk("span", { className: "tw-cat-badge" }, ["PC"]);

        catBtnEl = mk("button", {
            type: "button",
            className: "tw-nav-cat"
        }, [catIcon, catTitle, catBadge]);

        catBtnEl.onclick = () => {
            if (TW.settingsState) {
                TW.settingsState.openCategory();
            }
        };

        subnavEl = mk("div", { className: "tw-subnav" });

        for (const item of subcats) {
            const ico = typeof createSvgEl === "function"
                ? createSvgEl(item.icon || "compass", 15)
                : "•";

            const btn = mk("button", {
                type: "button",
                className: "tw-subitem"
            }, [ico, mk("span", {}, [item.label])]);

            btn.dataset.twTab = item.id;
            btn.onclick = () => {
                if (TW.settingsState) {
                    TW.settingsState.selectTab(item.id);
                }
            };

            subButtons.set(item.id, btn);
            subnavEl.appendChild(btn);
        }

        navGroupEl = mk("div", {
            id: "tw-nav-group",
            className: "tw-nav-group"
        }, [catBtnEl, subnavEl]);

        return navGroupEl;
    }

    // Atualiza o destaque visual da categoria e da subcategoria ativa
    function syncVisualState(snapshot) {
        if (!navGroupEl) return;
        const current = snapshot || (TW.settingsState && TW.settingsState.getState());
        if (!current) return;

        const isOpen = Boolean(current.isCategoryOpen);
        catBtnEl.classList.toggle("active", isOpen);

        for (const [id, btn] of subButtons.entries()) {
            const isTabActive = isOpen && current.activeTab === id;
            btn.classList.toggle("active", isTabActive);
        }
    }

    // Detecta cliques nas abas originais do Discord (Conta, Perfis, etc.) para desmarcar TacyWeb
    function bindNativeSidebarClicks(sidebarContainer) {
        if (!sidebarContainer || boundSidebarEl === sidebarContainer) return;
        boundSidebarEl = sidebarContainer;

        sidebarContainer.addEventListener("click", (e) => {
            const target = e.target;
            if (!target || target.closest("#tw-nav-group")) return;

            const clickedTab = target.closest('[role="tab"], [class*="item"], button, a');
            if (clickedTab && TW.settingsState) {
                TW.settingsState.closeCategory();
            }
        }, true);
    }

    // Injeta a categoria TacyWeb exatamente acima de "Conta" (somente no PC)
    function mount(explicitSidebar) {
        const stateApi = TW.settingsState;
        if (!stateApi || !stateApi.isDesktopPC()) return false;

        const existing = doc.getElementById("tw-nav-group");
        if (existing && existing.isConnected) {
            syncVisualState();
            return true;
        }

        const anchor = findAccountAnchor(explicitSidebar);
        if (!anchor || !anchor.parentElement) return false;

        const group = buildNavGroup();
        const parent = anchor.parentElement;
        parent.insertBefore(group, anchor);

        bindNativeSidebarClicks(explicitSidebar || parent);

        if (unsubscribe) {
            unsubscribe();
            unsubscribe = null;
        }
        unsubscribe = stateApi.subscribe(syncVisualState);
        syncVisualState(stateApi.getState());
        return true;
    }

    // Limpeza ao fechar as configurações
    function destroy() {
        if (unsubscribe) {
            unsubscribe();
            unsubscribe = null;
        }
        if (navGroupEl && navGroupEl.isConnected) {
            navGroupEl.remove();
        }
        navGroupEl = null;
        catBtnEl = null;
        subnavEl = null;
        subButtons.clear();
        boundSidebarEl = null;
    }

    // ---- Exportação no TW ----
    TW.settingsSidebar = {
        mount,
        syncVisualState,
        destroy
    };
})();
