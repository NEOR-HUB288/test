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

    function applyTacyIcon(svgEl) {
        if (!svgEl) return;
        svgEl.setAttribute("viewBox", "0 0 24 24");
        while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);

        const poly = doc.createElementNS(SVG_NS, "polygon");
        poly.setAttribute("points", "13 2 3 14 12 14 11 22 21 10 12 10 13 2");
        poly.setAttribute("fill", "currentColor");
        svgEl.appendChild(poly);
    }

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

    // Copia as medidas reais do menu nativo ("Conta" + "Informações da conta") via DOM
    // Copia a posição horizontal, recuo de texto e cor exatos da linha guia de "Conta"
    function copyNativeMetrics(accountBtn) {
        if (!navGroupEl || !accountBtn) return;
        const accGroup = findAccountGroupContainer(accountBtn);
        if (!accGroup || accGroup === accountBtn || accGroup.children.length < 2) return;

        const nativeList = accGroup.children[1];
        const nativeFirstItem = nativeList.children[0];
        if (!nativeFirstItem) return;

        const groupRect = accGroup.getBoundingClientRect();
        const listRect = nativeList.getBoundingClientRect();
        const itemRect = nativeFirstItem.getBoundingClientRect();
        const listStyle = getComputedStyle(nativeList);
        const itemStyle = getComputedStyle(nativeFirstItem);
        const beforeStyle = getComputedStyle(nativeList, "::before");

        // Soma o deslocamento da lista com a posição real do ::before ou border-left nativo
        const beforeLeft = beforeStyle && beforeStyle.content !== "none"
            ? (parseFloat(beforeStyle.left) || 0)
            : 0;
        const lineX = Math.max(0, Math.round(listRect.left - groupRect.left + beforeLeft));

        // Distância exata entre a linha guia e o início do texto ("Informações da conta")
        const textStart = itemRect.left + (parseFloat(itemStyle.paddingLeft) || 0);
        const lineAbsoluteX = groupRect.left + lineX;
        const textPadLeft = Math.max(12, Math.round(textStart - lineAbsoluteX));

        navGroupEl.style.setProperty("--tw-line-x", lineX + "px");
        navGroupEl.style.setProperty("--tw-text-pad", textPadLeft + "px");
        navGroupEl.style.setProperty("--tw-font-size", itemStyle.fontSize || "14px");
        navGroupEl.style.setProperty("--tw-font-weight", itemStyle.fontWeight || "500");

        // Copia a cor e espessura exatas da linha cinza nativa
        if (beforeStyle && beforeStyle.content !== "none") {
            const topVal = parseFloat(beforeStyle.top);
            const botVal = parseFloat(beforeStyle.bottom);
            const lineW = parseFloat(beforeStyle.width);
            if (!isNaN(topVal)) navGroupEl.style.setProperty("--tw-line-top", topVal + "px");
            if (!isNaN(botVal)) navGroupEl.style.setProperty("--tw-line-bottom", botVal + "px");
            if (lineW > 0 && lineW < 10) navGroupEl.style.setProperty("--tw-line-w", lineW + "px");
            if (beforeStyle.backgroundColor && beforeStyle.backgroundColor !== "rgba(0, 0, 0, 0)") {
                navGroupEl.style.setProperty("--tw-line-color", beforeStyle.backgroundColor);
            }
        } else if (listStyle.borderLeftWidth && parseFloat(listStyle.borderLeftWidth) > 0) {
            navGroupEl.style.setProperty("--tw-line-top", "0px");
            navGroupEl.style.setProperty("--tw-line-bottom", "0px");
            navGroupEl.style.setProperty("--tw-line-w", listStyle.borderLeftWidth);
            if (listStyle.borderLeftColor && listStyle.borderLeftColor !== "rgba(0, 0, 0, 0)") {
                navGroupEl.style.setProperty("--tw-line-color", listStyle.borderLeftColor);
            }
        }

        // Copia a altura e largura exatas da barrinha branca ativa nativa
        const nativeActive = nativeList.querySelector('[aria-selected="true"], [class*="selected"], [class*="active"]') || nativeFirstItem;
        const barStyle = getComputedStyle(nativeActive, "::before");
        if (barStyle && barStyle.content !== "none") {
            const barW = parseFloat(barStyle.width);
            const barH = parseFloat(barStyle.height);
            if (barW > 0 && barW < 10) navGroupEl.style.setProperty("--tw-bar-w", barW + "px");
            if (barH > 0 && barH < 40) navGroupEl.style.setProperty("--tw-bar-h", barH + "px");
        }
    }

    function buildClonedBlock(accountBtn) {
        const anchorGroup = findAccountGroupContainer(accountBtn);
        const stateApi = TW.settingsState;
        const subcats = stateApi ? stateApi.getSubcategories() : [];
        subButtons = new Map();

        catBtnEl = accountBtn.cloneNode(true);
        catBtnEl.removeAttribute("id");
        catBtnEl.classList.add("tw-native-cat");
        setNativeText(catBtnEl, "TacyWeb");
        applyTacyIcon(catBtnEl.querySelector("svg"));

        catBtnEl.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (TW.settingsState) TW.settingsState.openCategory();
        };

        subnavEl = doc.createElement("div");
        subnavEl.className = "tw-tree-list";

        for (const item of subcats) {
            const subBtn = doc.createElement("button");
            subBtn.type = "button";
            subBtn.className = "tw-tree-item";
            subBtn.textContent = item.label;
            subBtn.dataset.twTab = item.id;

            subBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (TW.settingsState) TW.settingsState.selectTab(item.id);
            };

            subButtons.set(item.id, subBtn);
            subnavEl.appendChild(subBtn);
        }

        navGroupEl = doc.createElement("div");
        navGroupEl.id = "tw-nav-group";
        navGroupEl.className = "tw-native-clone";
        navGroupEl.appendChild(catBtnEl);
        navGroupEl.appendChild(subnavEl);

        return { block: navGroupEl, anchor: anchorGroup };
    }

    function syncVisualState(snapshot) {
        if (!navGroupEl || !catBtnEl) return;
        const current = snapshot || (TW.settingsState && TW.settingsState.getState());
        if (!current) return;

        const isOpen = Boolean(current.isCategoryOpen);
        const accountBtn = findAccountButton();

        if (accountBtn) copyNativeMetrics(accountBtn);

        catBtnEl.classList.toggle("active", isOpen);
        catBtnEl.setAttribute("aria-selected", String(isOpen));

        if (subnavEl) subnavEl.style.display = isOpen ? "flex" : "none";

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
        copyNativeMetrics(accountBtn);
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
