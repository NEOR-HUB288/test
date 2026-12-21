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
    }
} = TW || {};

    let hostEl = null;
    let scrollEl = null;
    let contentRegionEl = null;
    let hiddenNativeNodes = [];
    let unsubscribe = null;

    // Localiza a coluna direita da tela de configurações do Discord
    function findContentRegion(explicitRegion) {
        if (explicitRegion && explicitRegion.isConnected) {
            contentRegionEl = explicitRegion;
            return contentRegionEl;
        }
        if (contentRegionEl && contentRegionEl.isConnected) {
            return contentRegionEl;
        }

        const selectors = [
            '[class*="contentRegion"]',
            '[class*="contentColumn"]',
            'main[class*="content"]',
            '.tw-settings-content-region'
        ];

        for (const sel of selectors) {
            const found = doc.querySelector(sel);
            if (found) {
                contentRegionEl = found;
                return contentRegionEl;
            }
        }
        return null;
    }

    // Cria a estrutura base do host: [Topbar fixa + Dropdown] + [Área de scroll isolada]
    function ensureHostStructure(region) {
        if (!hostEl || !hostEl.isConnected) {
            hostEl = doc.getElementById("tw-settings-host");
            if (!hostEl) {
                scrollEl = mk("div", { id: "tw-view-scroll" });
                hostEl = mk("div", { id: "tw-settings-host" }, [scrollEl]);
            } else {
                scrollEl = hostEl.querySelector("#tw-view-scroll") || mk("div", { id: "tw-view-scroll" });
                if (!scrollEl.isConnected) hostEl.appendChild(scrollEl);
            }
        }

        // Injeta o dropdown do topo caso o módulo topbar_dropdown.js já esteja carregado
        if (TW.settingsTopbar && typeof TW.settingsTopbar.mount === "function") {
            TW.settingsTopbar.mount(hostEl, scrollEl);
        }

        if (hostEl.parentElement !== region) {
            region.appendChild(hostEl);
        }
        return { hostEl, scrollEl };
    }

    // Esconde as seções nativas do Discord (ex: "Conta") sem destruí-las
    function hideNativeContent(region) {
        for (const child of Array.from(region.children)) {
            if (child === hostEl) continue;
            if (child.dataset.twHiddenNative === "1") continue;

            child.dataset.twPrevDisplay = child.style.display || "";
            child.dataset.twHiddenNative = "1";
            child.style.display = "none";
            hiddenNativeNodes.push(child);
        }
    }

    // Restaura o conteúdo nativo quando o usuário sai de "TacyWeb" para outra aba
    function restoreNativeContent() {
        if (hostEl) {
            hostEl.style.display = "none";
        }
        for (const node of hiddenNativeNodes) {
            if (!node || !node.isConnected) continue;
            node.style.display = node.dataset.twPrevDisplay || "";
            delete node.dataset.twHiddenNative;
            delete node.dataset.twPrevDisplay;
        }
        hiddenNativeNodes = [];
    }

    // Renderiza somente a subcategoria ativa e reinicia o scroll no topo
    function renderActiveView(snapshot) {
        const stateApi = TW.settingsState;
        if (!stateApi || !stateApi.isDesktopPC()) return;

        const current = snapshot || stateApi.getState();
        if (!current.isCategoryOpen) {
            restoreNativeContent();
            return;
        }

        const region = findContentRegion();
        if (!region) return;

        hideNativeContent(region);
        const { hostEl: host, scrollEl: scroll } = ensureHostStructure(region);
        host.style.display = "flex";

        // Limpa apenas o conteúdo anterior e monta a view selecionada
        scroll.innerHTML = "";
        scroll.scrollTop = 0;

        const views = TW.settingsViews || {};
        const renderFn = views[current.activeTab];

        if (typeof renderFn === "function") {
            renderFn(scroll);
        } else {
            const label = current.currentItem ? current.currentItem.label : current.activeTab;
            scroll.appendChild(
                mk("div", { className: "tw-view-inner" }, [
                    mk("h2", { className: "tw-section-title" }, [label]),
                    mk("p", { className: "tw-section-desc" }, [
                        "View ainda não carregada para esta subcategoria."
                    ])
                ])
            );
        }
    }

    // Inicializa o observador de estado
    function init(explicitRegion) {
        if (explicitRegion) {
            contentRegionEl = explicitRegion;
        }
        if (unsubscribe) {
            unsubscribe();
            unsubscribe = null;
        }
        if (TW.settingsState && typeof TW.settingsState.subscribe === "function") {
            unsubscribe = TW.settingsState.subscribe(renderActiveView);
            renderActiveView(TW.settingsState.getState());
        }
    }

    // Limpeza ao fechar a tela de configurações
    function destroy() {
        if (unsubscribe) {
            unsubscribe();
            unsubscribe = null;
        }
        restoreNativeContent();
        if (hostEl && hostEl.isConnected) {
            hostEl.remove();
        }
        hostEl = null;
        scrollEl = null;
        contentRegionEl = null;
    }

    // ---- Exportação no TW ----
    TW.settingsViewLoader = {
        init,
        renderActiveView,
        restoreNativeContent,
        destroy
    };
})();
