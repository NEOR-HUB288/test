(() => {
    const TW = (window.TW = window.TW || {});
    const doc = TW.doc || document;
    const SVG_NS = "http://www.w3.org/2000/svg";
    const ACCOUNT_LABELS = ["conta", "minha conta", "account", "my account"];

    let navGroupEl = null;
    let catBtnEl = null;
    let subnavEl = null;
    let accountEl = null;
    let rootEl = null;
    let lastListEl = null;
    let observer = null;
    let unsubscribe = null;
    let frame = 0;
    let barTimer = 0;
    let measured = false;
    let baseClasses = "";
    let stateClasses = "";
    const subButtons = new Map();

    // Compara palavras inteiras: "interactive" não conta como "active"
    function isStateClass(name) {
        return name
            .replace(/([a-z])([A-Z])/g, "$1 $2")
            .split(/[\s_-]+/)
            .some((word) => /^(selected|active)$/i.test(word));
    }

    function isOurs(el) {
        return Boolean(el.closest("#tw-nav-group"));
    }

    function findAccountButton(sidebarRoot) {
        const root = sidebarRoot || doc;
        const matches = [...root.querySelectorAll('[role="tab"], [role="button"], [class*="item"], button, a, div')]
            .filter((el) => !isOurs(el)
                && ACCOUNT_LABELS.includes((el.textContent || "").trim().toLowerCase())
                && el.querySelector("svg"));
        const pick = (selector) => matches.find((el) => el.matches(selector));
        return pick('[role="tab"]')
            || pick('[role="button"], button, a')
            || pick('[class*="item"]')
            || matches[0]
            || null;
    }

    // Sublista nativa logo abaixo de "Conta" (ou do wrapper dela)
    function findNativeSublist(accountBtn) {
        let el = accountBtn;
        for (let depth = 0; el && depth < 2; depth++, el = el.parentElement) {
            const next = el.nextElementSibling;
            if (next && !isOurs(next)
                && /informações da conta|senha e segurança|account info|password/i.test(next.textContent || "")) {
                return next;
            }
        }
        return null;
    }

    function setNativeText(el, text) {
        const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let done = false;
        let node;
        while ((node = walker.nextNode())) {
            if (node.parentElement.closest("svg") || !node.nodeValue.trim()) continue;
            node.nodeValue = done ? "" : text;
            done = true;
        }
        if (!done) el.appendChild(doc.createTextNode(text));
    }

    function applyTacyIcon(svgEl) {
        if (!svgEl) return;
        svgEl.setAttribute("viewBox", "0 0 24 24");
        svgEl.replaceChildren();
        const bolt = doc.createElementNS(SVG_NS, "polygon");
        bolt.setAttribute("points", "13 2 3 14 12 14 11 22 21 10 12 10 13 2");
        bolt.setAttribute("fill", "currentColor");
        svgEl.appendChild(bolt);
    }

    // Itens nativos que estão com destaque de selecionado
    function findSelectedNative() {
        if (!rootEl) return [];
        const query = '[aria-selected="true"], [aria-current="page"], [class*="selected" i], [class*="active" i]';
        return [...rootEl.querySelectorAll(query)].filter((el) => !isOurs(el)
            && (el.getAttribute("aria-selected") === "true"
                || el.getAttribute("aria-current") === "page"
                || [...el.classList].some(isStateClass)));
    }

    function onActivate(el, action) {
        const run = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (TW.settingsState) action(TW.settingsState);
        };
        el.addEventListener("click", run);
        el.addEventListener("mousedown", (e) => e.preventDefault());
        if (el.tagName !== "BUTTON") {
            el.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") run(e);
            });
        }
    }

    function buildNavBlock(accountBtn) {
        const classes = [...accountBtn.classList];
        baseClasses = classes.filter((c) => !isStateClass(c)).join(" ");
        const selected = [accountBtn, ...findSelectedNative()]
            .find((el) => [...el.classList].some(isStateClass));
        stateClasses = selected ? [...selected.classList].filter(isStateClass).join(" ") : "";

        catBtnEl = accountBtn.cloneNode(true);
        // Remove identificadores herdados para não duplicar nada no DOM
        for (const el of [catBtnEl, ...catBtnEl.querySelectorAll("*")]) {
            ["id", "aria-controls", "data-list-item-id", "data-tab-id", "data-tw-muted"]
                .forEach((attr) => el.removeAttribute(attr));
        }
        catBtnEl.setAttribute("tabindex", "0");
        if (catBtnEl.tagName !== "BUTTON") catBtnEl.setAttribute("role", accountBtn.getAttribute("role") || "button");
        setNativeText(catBtnEl, "TacyWeb");
        applyTacyIcon(catBtnEl.querySelector("svg"));
        onActivate(catBtnEl, (api) => api.openCategory());

        subnavEl = doc.createElement("div");
        subnavEl.className = "tw-sublist";

        subButtons.clear();
        for (const item of TW.settingsState.getSubcategories()) {
            const btn = doc.createElement("button");
            btn.type = "button";
            btn.className = "tw-subitem";
            btn.textContent = item.label;
            btn.dataset.twTab = item.id;
            onActivate(btn, (api) => api.selectTab(item.id));
            subButtons.set(item.id, btn);
            subnavEl.appendChild(btn);
        }

        navGroupEl = doc.createElement("div");
        navGroupEl.id = "tw-nav-group";
        navGroupEl.append(catBtnEl, subnavEl);
        return navGroupEl;
    }

    // Tipografia do subitem nativo, aplicada inline para não depender do CSS em cache
    function copyNativeFont() {
        const sublist = findNativeSublist(accountEl);
        const leaf = sublist && [...sublist.querySelectorAll("*")]
            .find((el) => !el.children.length && el.textContent.trim());
        const style = leaf && getComputedStyle(leaf);
        const read = (prop, fallback) => (style && style.getPropertyValue(prop)) || fallback;
        const rules = {
            "font-family": read("font-family", "inherit"),
            "font-size": read("font-size", "16px"),
            "font-weight": read("font-weight", "500"),
            "letter-spacing": read("letter-spacing", "normal"),
            "line-height": read("line-height", "20px"),
            "height": "auto",
            "min-height": "36px",
            "flex": "0 0 auto",
            "padding-top": "8px",
            "padding-bottom": "8px"
        };
        for (const btn of subButtons.values()) {
            for (const [prop, value] of Object.entries(rules)) {
                btn.style.setProperty(prop, value, "important");
            }
        }
    }

    // Esconde a árvore de qualquer categoria nativa (ex.: "Dados e privacidade")
    function hideSublistOf(item) {
        let el = item;
        for (let depth = 0; el && el !== rootEl && depth < 2; depth++, el = el.parentElement) {
            const next = el.nextElementSibling;
            if (!next || isOurs(next) || next.querySelector("svg")) continue;
            const texts = [...next.querySelectorAll("*")]
                .filter((node) => !node.children.length && node.textContent.trim());
            if (texts.length >= 2) {
                next.setAttribute("data-tw-hidden", "");
                return;
            }
        }
    }

    // Barrinha branca nativa: estreita, clara e mais alta que a do TacyWeb
    function isTallBar(style) {
        const width = parseFloat(style.width);
        const height = parseFloat(style.height);
        const rgb = (style.backgroundColor.match(/[\d.]+/g) || []).map(Number);
        return width >= 1 && width <= 4 && height > 24 && height < 80
            && rgb.length >= 3 && Math.min(...rgb.slice(0, 3)) > 190 && rgb[3] !== 0;
    }

    function shortenNativeBars() {
        if (!rootEl) return;
        if (!doc.getElementById("tw-bar-style")) {
            const sheet = doc.createElement("style");
            sheet.id = "tw-bar-style";
            sheet.textContent = '[data-tw-bar="self"], [data-tw-bar="before"]::before, [data-tw-bar="after"]::after'
                + " { height: 20px !important; min-height: 0 !important; max-height: 20px !important; bottom: auto !important; }";
            doc.head.appendChild(sheet);
        }
        for (const el of rootEl.querySelectorAll("*")) {
            if (isOurs(el) || el.dataset.twBar) continue;
            if (isTallBar(getComputedStyle(el))) el.dataset.twBar = "self";
            else {
                const pseudo = ["before", "after"].find((name) => {
                    const style = getComputedStyle(el, "::" + name);
                    return style.content !== "none" && isTallBar(style);
                });
                if (pseudo) el.dataset.twBar = pseudo;
            }
        }
    }

    // Liga o anel de foco só para quem navega pelo teclado
    function onInputMode(e) {
        if (!navGroupEl) return;
        if (e.type === "mousedown") navGroupEl.classList.remove("tw-kb");
        else if (e.key === "Tab") navGroupEl.classList.add("tw-kb");
    }

    // Alinha a linha ao centro do ícone e o texto ao rótulo "TacyWeb"
    function measureTree() {
        if (measured || !navGroupEl) return;
        const icon = catBtnEl.querySelector("svg");
        const walker = doc.createTreeWalker(catBtnEl, NodeFilter.SHOW_TEXT);
        let label = walker.nextNode();
        while (label && label.nodeValue.trim() !== "TacyWeb") label = walker.nextNode();
        if (!icon || !label) return;

        const base = navGroupEl.getBoundingClientRect();
        const iconBox = icon.getBoundingClientRect();
        const range = doc.createRange();
        range.selectNodeContents(label);
        const textBox = range.getBoundingClientRect();
        if (!base.width || !iconBox.width || !textBox.width) return;

        navGroupEl.style.setProperty("--tw-tree-x", Math.round(iconBox.left + iconBox.width / 2 - base.left - 1) + "px");
        navGroupEl.style.setProperty("--tw-text-x", Math.round(textBox.left - base.left) + "px");
        measured = true;
    }

    function restoreNative() {
        if (!rootEl) return;
        rootEl.querySelectorAll("[data-tw-muted]").forEach((el) => {
            if (el.dataset.twMuted === "aria") el.setAttribute("aria-selected", "true");
            el.removeAttribute("data-tw-muted");
        });
        rootEl.querySelectorAll("[data-tw-hidden]").forEach((el) => el.removeAttribute("data-tw-hidden"));
    }

    // Só marca atributos data-*; as classes nativas nunca são alteradas
    function muteNative() {
        for (const el of findSelectedNative()) {
            const hadAria = el.getAttribute("aria-selected") === "true";
            if (hadAria) el.setAttribute("aria-selected", "false");
            if (hadAria || !el.dataset.twMuted) el.dataset.twMuted = hadAria ? "aria" : "class";
        }
        if (!accountEl || !accountEl.isConnected) accountEl = findAccountButton(rootEl);
        const sublist = findNativeSublist(accountEl);
        if (sublist) sublist.setAttribute("data-tw-hidden", "");
        rootEl.querySelectorAll("[data-tw-muted]").forEach(hideSublistOf);
    }

    function syncVisualState(snapshot) {
        if (!navGroupEl || !catBtnEl) return;
        const current = snapshot || (TW.settingsState && TW.settingsState.getState());
        if (!current) return;
        const isOpen = Boolean(current.isCategoryOpen);

        const className = [baseClasses, isOpen ? stateClasses : "", "tw-cat-btn", isOpen ? "active" : ""]
            .filter(Boolean).join(" ");
        if (catBtnEl.className !== className) catBtnEl.className = className;
        catBtnEl.setAttribute("aria-selected", String(isOpen));
        catBtnEl.setAttribute("aria-expanded", String(isOpen));
        subnavEl.hidden = !isOpen;

        for (const [id, btn] of subButtons) {
            const active = isOpen && current.activeTab === id;
            btn.classList.toggle("active", active);
            btn.setAttribute("aria-selected", String(active));
        }

        if (isOpen) muteNative();
        else restoreNative();
        measureTree();
        shortenNativeBars();
        // Segunda passada depois da animação de abertura da sublista
        clearTimeout(barTimer);
        barTimer = setTimeout(shortenNativeBars, 250);

        // Descarta as mutações feitas por esta própria função (evita loop)
        if (observer) observer.takeRecords();
    }

    function onNativeActivate(e) {
        if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
        const target = e.target;
        if (!target || !target.closest || isOurs(target)) return;
        if (target.closest('[role="tab"], [role="button"], [class*="item"], button, a') && TW.settingsState) {
            TW.settingsState.closeCategory();
        }
    }

    function teardown() {
        cancelAnimationFrame(frame);
        clearTimeout(barTimer);
        if (rootEl) rootEl.querySelectorAll("[data-tw-bar]").forEach((el) => el.removeAttribute("data-tw-bar"));
        frame = 0;
        if (observer) observer.disconnect();
        if (unsubscribe) unsubscribe();
        observer = unsubscribe = null;
        restoreNative();
        doc.removeEventListener("keydown", onInputMode, true);
        doc.removeEventListener("mousedown", onInputMode, true);
        if (rootEl) {
            rootEl.removeEventListener("click", onNativeActivate, true);
            rootEl.removeEventListener("keydown", onNativeActivate, true);
        }
        if (navGroupEl) navGroupEl.remove();
        navGroupEl = catBtnEl = subnavEl = accountEl = rootEl = null;
        subButtons.clear();
        measured = false;
    }

    function mount(explicitSidebar) {
        const stateApi = TW.settingsState;
        if (!stateApi || !stateApi.isDesktopPC()) return false;

        if (navGroupEl && navGroupEl.isConnected) {
            syncVisualState();
            return true;
        }

        const accountBtn = findAccountButton(explicitSidebar);
        if (!accountBtn || !accountBtn.parentElement) return false;

        teardown();
        const stale = doc.getElementById("tw-nav-group");
        if (stale) stale.remove();

        // Sobe enquanto o wrapper contiver apenas "Conta" e a sublista dela
        const sublist = findNativeSublist(accountBtn);
        let anchor = accountBtn;
        while (anchor.parentElement !== explicitSidebar && anchor.parentElement.parentElement
            && [...anchor.parentElement.children].every((el) => el === anchor || el === sublist)) {
            anchor = anchor.parentElement;
        }

        const list = anchor.parentElement;
        rootEl = explicitSidebar || list.closest('[role="tablist"], nav, [class*="sidebar" i]') || list;
        accountEl = accountBtn;
        list.insertBefore(buildNavBlock(accountBtn), anchor);

        copyNativeFont();
        doc.addEventListener("keydown", onInputMode, true);
        doc.addEventListener("mousedown", onInputMode, true);
        rootEl.addEventListener("click", onNativeActivate, true);
        rootEl.addEventListener("keydown", onNativeActivate, true);
        unsubscribe = stateApi.subscribe(syncVisualState);

        // Reaplica o estado se o app re-renderizar a barra lateral
        observer = new MutationObserver(() => {
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                syncVisualState();
            });
        });
        observer.observe(rootEl, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ["class", "aria-selected"]
        });

        // Abre em "Perfil" só numa barra nova, não num re-render da mesma
        if (lastListEl !== list) {
            lastListEl = list;
            stateApi.openCategory("perfil");
        }
        syncVisualState();
        return true;
    }

    function destroy() {
        teardown();
        lastListEl = null;
    }

    TW.settingsSidebar = { mount, syncVisualState, destroy };
})();
