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

    // Localiza o item/botão "Conta" na sidebar nativa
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

    // Troca apenas o texto interno preservando spans, ícones e classes nativas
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

    // Clona o botão nativo de "Conta" para herdar 100% da estética original
    function cloneCategoryButton(accountEl) {
        const cloned = accountEl.cloneNode(true);
        cloned.removeAttribute("id");
        cloned.classList.add("tw-cloned-cat");
        replaceNodeLabel(cloned, "TacyWeb");

        // Se o item clonado tiver um SVG nativo, troca pelo ícone do TacyWeb mantendo o tamanho
        const oldSvg = cloned.querySelector("svg");
        if (oldSvg && typeof createSvgEl === "function") {
            const w = Number(oldSvg.getAttribute("width")) || 18;
            const newSvg = createSvgEl("zap", w);
            if (oldSvg.getAttribute("class")) {
                newSvg.setAttribute("class", oldSvg.getAttribute("class"));
            }
            oldSvg.replaceWith(newSvg);
        }

        cloned.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (TW.settingsState) {
                TW.settingsState.openCategory();
            }
        };

        return cloned;
    }

    // Monta o grupo clonado (Categoria "TacyWeb" + Subcategorias "Perfil" e "AutoQuest")
    function buildClonedNavGroup(accountEl) {
        const stateApi = TW.settingsState;
        const subcats = stateApi ? stateApi.getSubcategories() : [];
        subButtons = new Map();

        catBtnEl = cloneCategoryButton(accountEl);
        subnavEl = mk("div", { className: "tw-subnav" });

        for (const item of subcats) {
            const ico = createSvgEl(item.icon || "compass", 15);
            const btn = mk("button", {
                type: "button",
                className: "tw-subitem"
            }, [ico, mk("span", {}, [item.label])]);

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

    // Sincroniza o estado visual ativo entre o clone e o item nativo "Conta"
    function syncVisualState(snapshot) {
        if (!navGroupEl || !catBtnEl) return;
        const current = snapshot || (TW.settingsState && TW.settingsState.getState());
        if (!current) return;

        const isOpen = Boolean(current.isCategoryOpen);
        catBtnEl.classList.toggle("active", isOpen);
        catBtnEl.setAttribute("aria-selected", String(isOpen));

        // Se o item "Conta" tiver alguma classe de selecionado no tema, espelha quando TacyWeb abrir
        const accountEl = findAccountAnchor();
        if (accountEl && isOpen) {
            const activeClasses = [...accountEl.classList].filter((c) => /selected|active/i.test(c));
            for (const cls of activeClasses) {
                catBtnEl.classList.add(cls);
                accountEl.classList.remove(cls);
            }
        }

        for (const [id, btn] of subButtons.entries()) {
            const isTabActive = isOpen && current.activeTab === id;
            btn.classList.toggle("active", isTabActive);
        }
    }

    // Detecta cliques nas abas nativas (Conta, etc.) para desmarcar TacyWeb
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

    // Injeta a categoria clonada logo acima de "Conta" (apenas no PC)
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
        syncVisualState(stateApi.getState());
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
