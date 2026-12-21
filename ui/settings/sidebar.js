(() => {
    const TW = (window.TW = window.TW || {});
    const doc = TW.doc || document;
    const SVG_NS = "http://w3.org";

    let navGroupEl = null;
    let catBtnEl = null;
    let subnavEl = null;
    let subButtons = new Map();
    let unsubscribe = null;
    let boundSidebarEl = null;
    let nativeSyncTimer = null;

    // Localiza o botão "Conta" na sidebar nativa
    function findAccountButton(sidebarRoot) {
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

    // Sobe até o bloco pai que agrupa [Botão Conta + Lista de Subcategorias]
    function findAccountGroupContainer(accountBtn) {
        if (!accountBtn) return null;
        const parent = accountBtn.parentElement;
        if (parent && parent.children.length >= 2) {
            const secondChild = parent.children[1];
            if (secondChild && secondChild.querySelectorAll("div, button, [role='tab']").length >= 2) {
                return parent;
            }
        }
        return accountBtn;
    }

    // Troca o texto preservando a estrutura exata de spans e classes do Discord
    function setNativeText(el, text) {
        const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
        let done = false;
        let node;
        while ((node = walker.nextNode())) {
            if (node.nodeValue && node.nodeValue.trim()) {
                if (!done) {
                    node.nodeValue = text;
                    done = true;
                } else {
                    node.nodeValue = "";
                }
            }
        }
        if (!done) el.textContent = text;
    }

    // Substitui o desenho interno do SVG nativo pelo raio do TacyWeb sem perder classes/cores
    function applyTacyIcon(svgEl) {
        if (!svgEl) return;
        svgEl.setAttribute("viewBox", "0 0 24 24");
        while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);

        const poly = doc.createElementNS(SVG_NS, "polygon");
        poly.setAttribute("points", "13 2 3 14 12 14 11 22 21 10 12 10 13 2");
        poly.setAttribute("fill", "currentColor");
        svgEl.appendChild(poly);
    }

    // Limpa classes de seleção/foco herdadas do clone
    function stripActiveClasses(el) {
        if (!el) return;
        for (const cls of [...el.classList]) {
            if (/selected|active|focused/i.test(cls)) {
                el.classList.remove(cls);
            }
        }
        el.removeAttribute("aria-selected");
        el.removeAttribute("aria-current");
    }

    // Clona o bloco completo de "Conta" e adapta para TacyWeb -> [Perfil, AutoQuest]
    function buildClonedBlock(accountBtn) {
        const groupContainer = findAccountGroupContainer(accountBtn);
        const stateApi = TW.settingsState;
        const subcats = stateApi ? stateApi.getSubcategories() : [];
        subButtons = new Map();

        // Caso o container pai tenha [Botão Conta + Sublista], clona o bloco inteiro
        if (groupContainer !== accountBtn && groupContainer.children.length >= 2) {
            navGroupEl = groupContainer.cloneNode(true);
            navGroupEl.id = "tw-nav-group";
            navGroupEl.classList.add("tw-native-clone");

            catBtnEl = navGroupEl.children[0];
            subnavEl = navGroupEl.children[1];

            setNativeText(catBtnEl, "TacyWeb");
            applyTacyIcon(catBtnEl.querySelector("svg"));

            // Pega o primeiro subitem ("Informações da conta") como molde de texto puro
            const rawSubItems = [...subnavEl.children];
            const subTemplate = rawSubItems[0];
            subnavEl.innerHTML = "";

            for (const item of subcats) {
                const subBtn = subTemplate ? subTemplate.cloneNode(true) : doc.createElement("div");
                stripActiveClasses(subBtn);
                subBtn.classList.add("tw-native-subitem");
                setNativeText(subBtn, item.label);
                subBtn.dataset.twTab = item.id;

                subBtn.onclick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (TW.settingsState) TW.settingsState.selectTab(item.id);
                };

                subButtons.set(item.id, subBtn);
                subnavEl.appendChild(subBtn);
            }
        } else {
            // Fallback se a estrutura da sidebar for plana
            catBtnEl = accountBtn.cloneNode(true);
            setNativeText(catBtnEl, "TacyWeb");
            applyTacyIcon(catBtnEl.querySelector("svg"));

            subnavEl = doc.createElement("div");
            subnavEl.className = "tw-subnav";

            for (const item of subcats) {
                const btn = doc.createElement("button");
                btn.type = "button";
                btn.className = "tw-subitem tw-native-subitem";
                btn.textContent = item.label;
                btn.dataset.twTab = item.id;
                btn.onclick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (TW.settingsState) TW.settingsState.selectTab(item.id);
                };
                subButtons.set(item.id, btn);
                subnavEl.appendChild(btn);
            }

            navGroupEl = doc.createElement("div");
            navGroupEl.id = "tw-nav-group";
            navGroupEl.className = "tw-native-clone";
            navGroupEl.appendChild(catBtnEl);
            navGroupEl.appendChild(subnavEl);
        }

        catBtnEl.classList.add("tw-native-cat");
        catBtnEl.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (TW.settingsState) TW.settingsState.openCategory();
        };

        return { block: navGroupEl, anchor: groupContainer };
    }

    // Sincroniza estado ativo e remove o destaque de "Conta" enquanto TacyWeb estiver aberto
    function syncVisualState(snapshot) {
        if (!navGroupEl || !catBtnEl) return;
        const current = snapshot || (TW.settingsState && TW.settingsState.getState());
        if (!current) return;

        const isOpen = Boolean(current.isCategoryOpen);
        catBtnEl.classList.toggle("active", isOpen);
        catBtnEl.setAttribute("aria-selected", String(isOpen));

        if (subnavEl) {
            subnavEl.style.display = isOpen ? "" : "none";
        }

        // Remove o destaque nativo de "Conta" e "Informações da conta" enquanto TacyWeb está ativo
        const accountBtn = findAccountButton();
        if (accountBtn && isOpen) {
            const accGroup = findAccountGroupContainer(accountBtn);
            const activeClassList = [...accountBtn.classList].filter((c) => /selected|active/i.test(c));
            for (const cls of activeClassList) {
                catBtnEl.classList.add(cls);
                accountBtn.classList.remove(cls);
            }
            if (accGroup && accGroup !== accountBtn) {
                accGroup.querySelectorAll('[aria-selected="true"], [class*="selected"], [class*="active"]').forEach((n) => {
                    stripActiveClasses(n);
                });
            }
        }

        for (const [id, btn] of subButtons.entries()) {
            const isTabActive = isOpen && current.activeTab === id;
            btn.classList.toggle("active", isTabActive);
            btn.setAttribute("aria-selected", String(isTabActive));
        }
    }

    // Detecta cliques nas abas nativas para devolver o controle ao Discord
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

    function mount(explicitSidebar) {
        const stateApi = TW.settingsState;
        if (!stateApi || !stateApi.isDesktopPC()) return false;

        const existing = doc.getElementById("tw-nav-group");
        if (existing && existing.isConnected) {
            syncVisualState();
            return true;
        }

        const accountBtn = findAccountButton(explicitSidebar);
        if (!accountBtn || !accountBtn.parentElement) return false;

        const { block, anchor } = buildClonedBlock(accountBtn);
        anchor.parentElement.insertBefore(block, anchor);

        bindNativeSidebarClicks(explicitSidebar || anchor.parentElement);

        if (unsubscribe) {
            unsubscribe();
            unsubscribe = null;
        }
        unsubscribe = stateApi.subscribe(syncVisualState);

        // Abre TacyWeb + Perfil automaticamente e reforça por 400ms contra o re-render inicial do React
        stateApi.openCategory("perfil");
        clearInterval(nativeSyncTimer);
        let ticks = 0;
        nativeSyncTimer = setInterval(() => {
            syncVisualState();
            if (++ticks >= 8) clearInterval(nativeSyncTimer);
        }, 60);

        return true;
    }

    function destroy() {
        clearInterval(nativeSyncTimer);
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
