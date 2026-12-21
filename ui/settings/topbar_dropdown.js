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

    let topbarEl = null;
    let btnEl = null;
    let icoWrapEl = null;
    let labelEl = null;
    let menuEl = null;
    let optionButtons = new Map();
    let isOpen = false;
    let unsubscribe = null;

    // Fecha o menu dropdown
    function closeMenu() {
        if (!isOpen) return;
        isOpen = false;
        if (btnEl) {
            btnEl.classList.remove("open");
            btnEl.setAttribute("aria-expanded", "false");
        }
        if (menuEl) {
            menuEl.classList.remove("open");
        }
    }

    // Abre ou fecha o menu dropdown
    function toggleMenu() {
        if (isOpen) {
            closeMenu();
            return;
        }
        isOpen = true;
        if (btnEl) {
            btnEl.classList.add("open");
            btnEl.setAttribute("aria-expanded", "true");
        }
        if (menuEl) {
            menuEl.classList.add("open");
        }
    }

    // Atualiza o ícone, o texto do botão e o item marcado na lista
    function syncVisualState(snapshot) {
        if (!topbarEl) return;
        const stateApi = TW.settingsState;
        const current = snapshot || (stateApi && stateApi.getState());
        if (!current || !current.currentItem) return;

        const item = current.currentItem;

        if (labelEl) {
            labelEl.textContent = item.label;
        }
        if (icoWrapEl) {
            icoWrapEl.innerHTML = "";
            icoWrapEl.appendChild(createSvgEl(item.icon || "compass", 15));
        }

        for (const [id, optBtn] of optionButtons.entries()) {
            optBtn.classList.toggle("active", id === item.id);
        }
    }

    // Constrói a estrutura da topbar com o dropdown
    function buildTopbar() {
        const stateApi = TW.settingsState;
        const subcats = stateApi ? stateApi.getSubcategories() : [];
        optionButtons = new Map();

        const brand = mk("div", { className: "tw-topbar-brand" }, [
            createSvgEl("zap", 15),
            mk("span", {}, ["TacyWeb"])
        ]);

        const sep = mk("span", { className: "tw-topbar-sep" }, ["/"]);

        icoWrapEl = mk("span", { className: "tw-topdd-ico" });
        labelEl = mk("span", { className: "tw-topdd-label" }, ["Perfil"]);
        const chev = mk("span", { className: "tw-topdd-chev" }, [
            createSvgEl("chevron", 15)
        ]);

        btnEl = mk("button", {
            type: "button",
            className: "tw-topdd-btn"
        }, [icoWrapEl, labelEl, chev]);
        btnEl.setAttribute("aria-haspopup", "listbox");
        btnEl.setAttribute("aria-expanded", "false");
        btnEl.onclick = (e) => {
            e.stopPropagation();
            toggleMenu();
        };

        menuEl = mk("div", { className: "tw-topdd-menu" });
        menuEl.setAttribute("role", "listbox");

        for (const item of subcats) {
            const optIco = mk("span", { className: "tw-opt-ico" }, [
                createSvgEl(item.icon || "compass", 15)
            ]);
            const optLabel = mk("span", {}, [item.label]);
            const optCheck = mk("span", { className: "tw-opt-check" }, [
                createSvgEl("check", 14)
            ]);

            const optBtn = mk("button", {
                type: "button",
                className: "tw-topdd-opt"
            }, [optIco, optLabel, optCheck]);
            optBtn.setAttribute("role", "option");

            optBtn.onclick = (e) => {
                e.stopPropagation();
                closeMenu();
                if (TW.settingsState) {
                    TW.settingsState.selectTab(item.id);
                }
            };

            optionButtons.set(item.id, optBtn);
            menuEl.appendChild(optBtn);
        }

        const ddWrap = mk("div", { className: "tw-topdd-wrap" }, [btnEl, menuEl]);
        const leftGroup = mk("div", { className: "tw-topbar-left" }, [brand, sep, ddWrap]);

        topbarEl = mk("div", {
            id: "tw-settings-topbar",
            className: "tw-topbar"
        }, [leftGroup]);

        return topbarEl;
    }

    // Listeners globais para fechar o dropdown ao clicar fora ou apertar ESC
    function bindGlobalCloseEvents() {
        if (TW.__twTopddBound) return;
        TW.__twTopddBound = true;

        doc.addEventListener("pointerdown", (e) => {
            if (!isOpen || !topbarEl) return;
            const wrap = topbarEl.querySelector(".tw-topdd-wrap");
            if (wrap && !wrap.contains(e.target)) {
                closeMenu();
            }
        }, true);

        doc.addEventListener("keydown", (e) => {
            if (isOpen && e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                closeMenu();
                if (btnEl) btnEl.focus();
            }
        }, true);
    }

    // Monta o cabeçalho no topo do #tw-settings-host (antes da área de scroll)
    function mount(hostEl, scrollEl) {
        if (!hostEl) return null;

        if (!topbarEl || !topbarEl.isConnected) {
            topbarEl = doc.getElementById("tw-settings-topbar") || buildTopbar();
            if (scrollEl && scrollEl.parentElement === hostEl) {
                hostEl.insertBefore(topbarEl, scrollEl);
            } else {
                hostEl.prepend(topbarEl);
            }
        }

        bindGlobalCloseEvents();

        if (unsubscribe) {
            unsubscribe();
            unsubscribe = null;
        }
        if (TW.settingsState && typeof TW.settingsState.subscribe === "function") {
            unsubscribe = TW.settingsState.subscribe(syncVisualState);
            syncVisualState(TW.settingsState.getState());
        }

        return topbarEl;
    }

    // Limpeza ao desmontar
    function destroy() {
        closeMenu();
        if (unsubscribe) {
            unsubscribe();
            unsubscribe = null;
        }
        if (topbarEl && topbarEl.isConnected) {
            topbarEl.remove();
        }
        topbarEl = null;
        btnEl = null;
        icoWrapEl = null;
        labelEl = null;
        menuEl = null;
        optionButtons.clear();
    }

    // ---- Exportação no TW ----
    TW.settingsTopbar = {
        mount,
        closeMenu,
        destroy
    };
})();
