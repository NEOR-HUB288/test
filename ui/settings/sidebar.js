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
    let unsubscribe = null;
    let boundSidebarEl = null;
    let nativeSyncTimer = null;

    // Localiza o botão nativo "Conta" na barra lateral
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

    // Localiza a sublista nativa que fica logo abaixo de "Conta" (ex: "Informações da conta")
    function findNativeAccountSublist(accountBtn) {
        if (!accountBtn) return null;
        const next = accountBtn.nextElementSibling;
        if (next && /informações da conta|my account|senha/i.test(next.textContent || "")) {
            return next;
        }
        const parentNext = accountBtn.parentElement && accountBtn.parentElement.nextElementSibling;
        if (parentNext && /informações da conta|my account|senha/i.test(parentNext.textContent || "")) {
            return parentNext;
        }
        return null;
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

    // Troca o desenho interno do SVG nativo com o namespace W3C válido
    function applyTacyIcon(svgEl) {
        if (!svgEl) return;
        svgEl.setAttribute("viewBox", "0 0 24 24");
        while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);

        const poly = doc.createElementNS(SVG_NS, "polygon");
        poly.setAttribute("points", "13 2 3 14 12 14 11 22 21 10 12 10 13 2");
        poly.setAttribute("fill", "currentColor");
        svgEl.appendChild(poly);
    }

    // Constrói o bloco [Botão TacyWeb clonado] + [Árvore Perfil / AutoQuest]
    function buildNavBlock(accountBtn) {
        const stateApi = TW.settingsState;
        const subcats = stateApi ? stateApi.getSubcategories() : [];
        subButtons = new Map();

        activeCatClasses = accountBtn.className;
        inactiveCatClasses = [...accountBtn.classList]
            .filter((c) => !/selected|active/i.test(c))
            .join(" ");

        catBtnEl = accountBtn.cloneNode(true);
        catBtnEl.removeAttribute("id");
        catBtnEl.classList.add("tw-cat-btn");
        setNativeText(catBtnEl, "TacyWeb");
        applyTacyIcon(catBtnEl.querySelector("svg"));

        catBtnEl.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (TW.settingsState) TW.settingsState.openCategory();
        };

        subnavEl = doc.createElement("div");
        subnavEl.className = "tw-sublist";

        for (const item of subcats) {
            const btn = doc.createElement("button");
            btn.type = "button";
            btn.className = "tw-subitem";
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
        navGroupEl.appendChild(catBtnEl);
        navGroupEl.appendChild(subnavEl);

        return navGroupEl;
    }

    // Sincroniza estado ativo entre TacyWeb e a aba nativa Conta
    function syncVisualState(snapshot) {
        if (!navGroupEl || !catBtnEl) return;
        const current = snapshot || (TW.settingsState && TW.settingsState.getState());
        if (!current) return;

        const isOpen = Boolean(current.isCategoryOpen);
        const accountBtn = findAccountButton();
        const nativeSublist = findNativeAccountSublist(accountBtn);

        if (isOpen) {
            if (activeCatClasses) catBtnEl.className = activeCatClasses + " tw-cat-btn active";
            catBtnEl.setAttribute("aria-selected", "true");
            if (subnavEl) subnavEl.style.display = "flex";

            if (accountBtn && inactiveCatClasses) {
                accountBtn.className = inactiveCatClasses;
                accountBtn.setAttribute("aria-selected", "false");
            }
            if (nativeSublist) {
                nativeSublist.style.display = "none";
            }
        } else {
            if (inactiveCatClasses) catBtnEl.className = inactiveCatClasses + " tw-cat-btn";
            catBtnEl.setAttribute("aria-selected", "false");
            if (subnavEl) subnavEl.style.display = "none";

            if (nativeSublist) {
                nativeSublist.style.display = "";
            }
        }

        for (const [id, btn] of subButtons.entries()) {
            const isTabActive = isOpen && current.activeTab === id;
            btn.classList.toggle("active", isTabActive);
            btn.setAttribute("aria-selected", String(isTabActive));
        }
    }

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

        const anchor = accountBtn.parentElement.children.length <= 2 && accountBtn.parentElement.parentElement
            ? accountBtn.parentElement
            : accountBtn;

        const block = buildNavBlock(accountBtn);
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
        const accountBtn = findAccountButton();
        const nativeSublist = findNativeAccountSublist(accountBtn);
        if (nativeSublist) nativeSublist.style.display = "";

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
