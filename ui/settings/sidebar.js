(() => {
    const TW = (window.TW = window.TW || {});
    const doc = TW.doc || document;
    const SVG_NS = "http://w3.org";

    let navGroupEl = null;
    let catBtnEl = null;
    let subnavEl = null;
    let subButtons = new Map();
    let activeCatClasses = "";
    let inactiveCatClasses = "";
    let activeSubClasses = "";
    let inactiveSubClasses = "";
    let unsubscribe = null;
    let boundSidebarEl = null;
    let nativeSyncTimer = null;

    // Localiza o botão nativo "Conta"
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

    // Sobe até o bloco pai que agrupa [Botão Conta + Sublista nativa]
    function findAccountGroupContainer(accountBtn) {
        if (!accountBtn) return null;
        const parent = accountBtn.parentElement;
        if (parent && parent.children.length >= 2) {
            const secondChild = parent.children[1];
            if (secondChild && secondChild.children.length >= 2) {
                return parent;
            }
        }
        return accountBtn;
    }

    // Troca o texto preservando spans e estrutura interna nativa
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

    // Troca apenas o desenho interno do SVG nativo sem alterar classes/tamanho
    function applyTacyIcon(svgEl) {
        if (!svgEl) return;
        svgEl.setAttribute("viewBox", "0 0 24 24");
        while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);

        const poly = doc.createElementNS(SVG_NS, "polygon");
        poly.setAttribute("points", "13 2 3 14 12 14 11 22 21 10 12 10 13 2");
        poly.setAttribute("fill", "currentColor");
        svgEl.appendChild(poly);
    }

    // Clona o bloco inteiro de "Conta" mantendo as classes nativas dos subitens
    function buildNativeClone(accountBtn) {
        const accGroup = findAccountGroupContainer(accountBtn);
        const stateApi = TW.settingsState;
        const subcats = stateApi ? stateApi.getSubcategories() : [];
        subButtons = new Map();

        // Clona o bloco completo de Conta (cabeçalho + sublista nativa)
        navGroupEl = accGroup.cloneNode(true);
        navGroupEl.id = "tw-nav-group";

        catBtnEl = navGroupEl.children[0] || navGroupEl;
        subnavEl = navGroupEl.children[1] || null;

        // Salva as classes nativas de categoria ativa/inativa
        activeCatClasses = catBtnEl.className;
        inactiveCatClasses = [...catBtnEl.classList]
            .filter((c) => !/selected|active/i.test(c))
            .join(" ");

        setNativeText(catBtnEl, "TacyWeb");
        applyTacyIcon(catBtnEl.querySelector("svg"));
        catBtnEl.style.cursor = "pointer";

        catBtnEl.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (TW.settingsState) TW.settingsState.openCategory();
        };

        if (subnavEl && subnavEl.children.length >= 2) {
            const nativeFirst = subnavEl.children[0];
            const nativeSecond = subnavEl.children[1];

            // Captura as classes exatas de "Informações da conta" (ativo) e "Senha e segurança" (inativo)
            activeSubClasses = nativeFirst.className;
            inactiveSubClasses = nativeSecond.className;

            const templateNode = nativeSecond.cloneNode(true);
            subnavEl.innerHTML = "";

            subcats.forEach((item, index) => {
                const subEl = index === 0 ? nativeFirst : templateNode.cloneNode(true);
                subEl.removeAttribute("id");
                subEl.style.cursor = "pointer";
                setNativeText(subEl, item.label);
                subEl.dataset.twTab = item.id;

                subEl.onclick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (TW.settingsState) TW.settingsState.selectTab(item.id);
                };

                subButtons.set(item.id, subEl);
                subnavEl.appendChild(subEl);
            });
        }

        return { block: navGroupEl, anchor: accGroup };
    }

    // Alterna apenas as classes nativas capturadas (sem CSS customizado na sidebar)
    function syncVisualState(snapshot) {
        if (!navGroupEl || !catBtnEl) return;
        const current = snapshot || (TW.settingsState && TW.settingsState.getState());
        if (!current) return;

        const isOpen = Boolean(current.isCategoryOpen);
        const accountBtn = findAccountButton();

        if (isOpen) {
            if (activeCatClasses) catBtnEl.className = activeCatClasses;
            catBtnEl.setAttribute("aria-selected", "true");
            if (subnavEl) subnavEl.style.display = "";

            // Remove o destaque visual de "Conta" original enquanto TacyWeb está aberto
            if (accountBtn && inactiveCatClasses) {
                accountBtn.className = inactiveCatClasses;
                accountBtn.setAttribute("aria-selected", "false");
            }
        } else {
            if (inactiveCatClasses) catBtnEl.className = inactiveCatClasses;
            catBtnEl.setAttribute("aria-selected", "false");
            if (subnavEl) subnavEl.style.display = "none";
        }

        for (const [id, btn] of subButtons.entries()) {
            const isTabActive = isOpen && current.activeTab === id;
            if (activeSubClasses && inactiveSubClasses) {
                btn.className = isTabActive ? activeSubClasses : inactiveSubClasses;
            }
            btn.setAttribute("aria-selected", String(isTabActive));
        }
    }

    // Devolve o foco ao menu nativo quando você clica em Conta ou outra aba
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

        const { block, anchor } = buildNativeClone(accountBtn);
        anchor.parentElement.insertBefore(block, anchor);

        bindNativeSidebarClicks(explicitSidebar || anchor.parentElement);

        if (unsubscribe) {
            unsubscribe();
            unsubscribe = null;
        }
        unsubscribe = stateApi.subscribe(syncVisualState);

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
        if (navGroupEl && navGroupEl.isConnected) navGroupEl.remove();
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
