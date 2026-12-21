(() => {
    const TW = (window.TW = window.TW || {});

    // ---- 1. Lista de Subcategorias da Categoria "TacyWeb" ----
    // A primeira da lista ('perfil') abre automaticamente ao clicar em "TacyWeb"
    const SUBCATEGORIES = [
        {
            id: "perfil",
            label: "Perfil",
            icon: "user",
            description: "Configurações e personalização do perfil TacyWeb."
        },
        {
            id: "autoquest",
            label: "AutoQuest",
            icon: "rocket",
            description: "Automação, fila e execução de missões do Discord."
        }
    ];

    const DEFAULT_TAB = SUBCATEGORIES[0].id;

    // ---- 2. Estado Interno ----
    const state = {
        isCategoryOpen: false, // Se a categoria "TacyWeb" está selecionada nas configurações
        activeTab: DEFAULT_TAB, // Subcategoria ativa ('perfil' por padrão)
        isMenuExpanded: true // Controla se a árvore de subitens na sidebar está expandida
    };

    const listeners = new Set();

    // ---- 3. Checagem de Plataforma (Apenas PC) ----
    function isDesktopPC() {
        if (TW.platform && typeof TW.platform.isPC === "function") {
            return Boolean(TW.platform.isPC());
        }
        if (TW.platform && typeof TW.platform.isDesktop === "boolean") {
            return TW.platform.isDesktop;
        }
        if (typeof window.DiscordNative !== "undefined") {
            return true;
        }
        const ua = navigator.userAgent || "";
        return !/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
    }

    // ---- 4. Notificação de Mudanças ----
    function emit(reason) {
        const snapshot = {
            ...state,
            currentItem: getSubcategory(state.activeTab),
            reason
        };
        for (const fn of listeners) {
            try {
                fn(snapshot);
            } catch (err) {
                console.error("[TacyWeb][SettingsState]", err);
            }
        }
    }

    // ---- 5. API Pública de Navegação ----
    function getSubcategories() {
        return SUBCATEGORIES.slice();
    }

    function getSubcategory(id) {
        return SUBCATEGORIES.find((item) => item.id === id) || SUBCATEGORIES[0];
    }

    // Chamado ao clicar no botão principal "TacyWeb" na barra lateral
    function openCategory(initialTab) {
        const target = initialTab && SUBCATEGORIES.some((s) => s.id === initialTab)
            ? initialTab
            : DEFAULT_TAB;

        state.isCategoryOpen = true;
        state.isMenuExpanded = true;
        state.activeTab = target;
        emit("open-category");
    }

    // Chamado ao clicar em uma subcategoria (na sidebar ou no dropdown do topo)
    function selectTab(tabId) {
        const found = SUBCATEGORIES.find((item) => item.id === tabId);
        if (!found) return;

        const changed = !state.isCategoryOpen || state.activeTab !== found.id;
        state.isCategoryOpen = true;
        state.isMenuExpanded = true;
        state.activeTab = found.id;

        if (changed) {
            emit("select-tab");
        }
    }

    // Chamado quando o usuário clica em uma categoria nativa do Discord (ex: "Conta")
    function closeCategory() {
        if (!state.isCategoryOpen) return;
        state.isCategoryOpen = false;
        emit("close-category");
    }

    function subscribe(fn) {
        if (typeof fn !== "function") return () => {};
        listeners.add(fn);
        return () => listeners.delete(fn);
    }

    // ---- 6. Exportação no Objeto Global TW ----
    TW.settingsState = {
        isDesktopPC,
        getSubcategories,
        getSubcategory,
        getState: () => ({ ...state, currentItem: getSubcategory(state.activeTab) }),
        openCategory,
        selectTab,
        closeCategory,
        subscribe
    };
})();