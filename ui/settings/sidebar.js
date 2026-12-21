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
    } = TW;

    let navGroupEl = null;
    let catBtnEl = null;
    let subnavEl = null;
    let subButtons = new Map();
    let unsubscribe = null;
    let boundSidebarEl = null;
    let cachedActiveClasses = [];

    // Localiza apenas o botão/aba principal "Conta" sem pegar nós filhos ou pais errados
    function findAccountAnchor(sidebarRoot) {
        const root = sidebarRoot || doc;
        const candidates = root.querySelectorAll('[role="tab"], [class*="item"], button, div');

        for (const el of candidates) {
            if (el.closest("#tw-nav-group")) continue;
            if (el.children.length > 3) continue;
            const txt = (el.textContent || "").trim().toLowerCase();
            if (txt === "conta" || txt === "minha conta" || txt === "my account") {
                return el;
            }
        }
        return null;
    }

    // Troca o texto interno mantendo spans e classes nativas intactas
    function replaceNodeLabel(rootEl, newText) {
        const walker = doc.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null);
        let replaced = false;
        let node;
        while ((node = walker.nextNode())) {
            if (node.nodeValue && node.nodeValue.trim()) {
                if (!replaced) {
                    node.nodeValue = newText;
                    replaced = true;
                } else {
                    node.nodeValue = "";
                }
            }
        }
        if (!replaced) {
            rootEl.textContent = newText;
        }
    }

    // Clona um elemento nativo da sidebar sem carregar classes de seleção ou atributos residuais
    function cloneNativeNavItem(templateEl, label, iconName, extraClass) {
        const cloned = templateEl.cloneNode(true);
        cloned.removeAttribute("id");
        cloned.removeAttribute("aria-selected");
        cloned.removeAttribute("aria-current");

        if (extraClass) cloned.classList.add(extraClass);
        replaceNodeLabel(cloned, label);

        const oldSvg = cloned.querySelector("svg");
        if (oldSvg && typeof createSvgEl === "function") {
            const w = Number(oldSvg.getAttribute("width")) || 18;
            const newSvg = createSvgEl(iconName, w);
            if (oldSvg.getAttribute("class")) {
                newSvg.setAttribute("class", oldSvg.getAttribute("class"));
            }
            oldSvg.replaceWith(newSvg);
        }

        // Limpa classes de estado ativo tanto no item quanto nos filhos clonados
        const allNodes = [cloned, ...cloned.querySelectorAll("*")];
        for (const node of allNodes) {
            for (const cls of [...node.classList]) {
                if (/selected|active|focused/i.test(cls) && cls !== extraClass) {
                    node.classList.remove(cls);
                }
            }
        }

        return cloned;
    }

    // Monta o grupo clonado com a mesma estética nativa da categoria "Conta"
    function buildClonedNavGroup(accountEl) {
        const stateApi = TW.settingsState;
        const subcats = stateApi ? stateApi.getSubcategories() : [];
        subButtons = new Map();

        cachedActiveClasses = [...accountEl.classList].filter((c) => /selected|active/i.test(c));

        catBtnEl = cloneNativeNavItem(accountEl, "TacyWeb", "zap", "tw-cloned-cat");
        catBtnEl.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (TW.settingsState) {
                TW.settingsState.openCategory();
            }
        };

        subnavEl = mk("div", { className: "tw-subnav" });

        for (const item of subcats) {
            const btn = cloneNativeNavItem(accountEl, item.label, item.icon || "compass", "tw-subitem");
            btn.dataset.twTab = item.id;
            btn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (TW.settingsState) {
                    TW.settingsState.selectTab(item.id);
                }
            };

            subButtons.set(item.id, btn);
            subnavEl.appendChild(btn);
        }

        navGroupEl = mk("div", {
            id: "tw-nav-group",
            className: "tw-nav-group tw-cloned-mode"
        }, [catBtnEl, subnavEl]);

        return navGroupEl;
    }

    // Sincroniza apenas o estado visual do #tw-nav-group e do item "Conta", sem tocar nos demais itens nativos
    function syncVisualState(snapshot) {
        if (!navGroupEl || !catBtnEl) return;
        const current = snapshot || (TW.settingsState && TW.settingsState.getState());
        if (!current) return;

        const isOpen = Boolean(current.isCategoryOpen);
        const accountEl = findAccountAnchor();

        if (accountEl && cachedActiveClasses.length === 0) {
            cachedActiveClasses = [...accountEl.classList].filter((c) => /selected|active/i.test(c));
        }

        catBtnEl.classList.toggle("active", isOpen);
        catBtnEl.setAttribute("aria-selected", String(isOpen));

        if (subnavEl) {
            subnavEl.classList.toggle("collapsed", !isOpen);
        }

        for (const cls of cachedActiveClasses) {
            catBtnEl.classList.toggle(cls, isOpen);
            if (accountEl && isOpen) {
                accountEl.classList.remove(cls);
                accountEl.setAttribute("aria-selected", "false");
            }
        }

        for (const [id, btn] of subButtons.entries()) {
            const isTabActive = isOpen && current.activeTab === id;
            btn.classList.toggle("active", isTabActive);
            btn.setAttribute("aria-selected", String(isTabActive));
        }
    }

    // Fecha TacyWeb somente ao clicar em outro item real da navegação nativa
    function bindNativeSidebarClicks(sidebarContainer) {
        if (!sidebarContainer || boundSidebarEl === sidebarContainer) return;
        boundSidebarEl = sidebarContainer;

        sidebarContainer.addEventListener("click", (e) => {
            const target = e.target;
            if (!target || target.closest("#tw-nav-group")) return;

            const clickedTab = target.closest('[role="tab"], [class*="item"]');
            if (clickedTab && sidebarContainer.contains(clickedTab) && TW.settingsState) {
                TW.settingsState.closeCategory();
            }
        }, true);
    }

    // Injeta "TacyWeb" acima de "Conta" e abre automaticamente no lugar dela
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

        const group = buildClonedNavGroup(anchor);
        const parent = anchor.parentElement;
        parent.insertBefore(group, anchor);

        bindNativeSidebarClicks(explicitSidebar || parent);

        if (unsubscribe) {
            unsubscribe();
            unsubscribe = null;
        }
        unsubscribe = stateApi.subscribe(syncVisualState);

        stateApi.openCategory("perfil");
        return true;
    }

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

    TW.settingsSidebar = {
        mount,
        syncVisualState,
        destroy
    };
})();
