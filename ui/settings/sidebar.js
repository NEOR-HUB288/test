(() => {
    const TW = (window.TW = window.TW || {});
    const doc = TW.doc || document;
    const SVG_NS = "http://www.w3.org/2000/svg";
    const BASE_TABS = [
        { id: "sobre", label: "Sobre" }, { id: "plugins", label: "Plugins" }, { id: "seguranca", label: "Segurança" }
    ];
    const DEFAULT_TAB = BASE_TABS[0].id;
    const LEGACY_TABS = ["perfil", "autoquest"];
    const CLICKABLE = '[role="tab"], [role="button"], [role="treeitem"], [role="listitem"], [data-list-item-id], [data-tab-id], button, a';
    const ID_ATTRS = ["data-tab-id", "data-list-item-id", "data-settings-sidebar-item", "id"];
    const labelCache = new Map();
    const labelRequests = new Map();

    let navGroupEl = null, catBtnEl = null, subnavEl = null, accountEl = null, rootEl = null;
    let lastSessionEl = null, observer = null, unsubscribe = null;
    let frame = 0, generation = 0, measured = false;
    let baseClasses = "", stateClasses = "", tabsSignature = "";
    const subButtons = new Map();
    // Compara palavras inteiras: "interactive" não conta como "active"
    function isStateClass(name) {
        return name.replace(/([a-z])([A-Z])/g, "$1 $2").split(/[\s_-]+/)
            .some((word) => /^(selected|active)$/i.test(word));
    }
    const isOurs = (el) => Boolean(el.closest("#tw-nav-group"));
    const normalize = (text) => (text || "").normalize("NFC").trim().toLocaleLowerCase();
    function pageLanguage() {
        const lang = doc.documentElement.lang || navigator.language || "en";
        if (/^zh/i.test(lang)) return /tw|hk|hant/i.test(lang) ? "zh-TW" : "zh-CN";
        return lang.split("-")[0].toLowerCase();
    }
    function cachedLabels(lang) {
        if (lang === "en") return ["account", "my account"];
        if (labelCache.has(lang)) return labelCache.get(lang);
        try {
            const saved = JSON.parse(window.localStorage.getItem("tw-account-labels:" + lang));
            if (Array.isArray(saved) && saved.length) return labelCache.set(lang, saved).get(lang);
        } catch (_) { /* sem localStorage: fica só o cache em memória */ }
        return null;
    }
    // Uma tentativa por idioma; qualquer falha (CSP, rede, limite) resulta em []
    function fetchLabels(lang) {
        if (!labelRequests.has(lang)) {
            const translate = async (term) => {
                const url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl="
                    + encodeURIComponent(lang) + "&dt=t&q=" + encodeURIComponent(term);
                const response = await fetch(url);
                if (!response.ok) throw new Error("HTTP " + response.status);
                const data = await response.json();
                return normalize(data[0].map((part) => part[0]).join(""));
            };
            labelRequests.set(lang, Promise.all(["Account", "My Account"].map(translate)).then((labels) => {
                    labelCache.set(lang, labels);
                    try {
                        window.localStorage.setItem("tw-account-labels:" + lang, JSON.stringify(labels));
                    } catch (_) { /* cache persistente é opcional */ }
                    return labels;
                }).catch(() => []));
        }
        return labelRequests.get(lang);
    }
    // Só itens com ícone e texto; containers que englobam outros itens ficam de fora
    function findNavItems(root) {
        const usable = (el) => !isOurs(el) && el.querySelector("svg")
            && !el.querySelector("img, input") && el.textContent.trim();
        let items = [...root.querySelectorAll(CLICKABLE)].filter(usable);
        if (!items.length) items = [...root.querySelectorAll('[class*="item" i]')].filter(usable);
        return items.filter((el) => !items.some((other) => other !== el && el.contains(other)));
    }
    // IDs internos do Discord não dependem do idioma
    function hasInternalId(el, pattern) {
        const wrapper = el.closest("[data-tab-id], [data-list-item-id], [data-settings-sidebar-item]");
        return [el, wrapper].some((node) => node && ID_ATTRS.some((attr) =>
            pattern.test((node.getAttribute(attr) || "").toLowerCase().replace(/[^a-z]+/g, "_"))));
    }
    function settingsRoots(sidebarRoot) {
        if (sidebarRoot) return [sidebarRoot];
        return [...doc.querySelectorAll('[role="dialog"], [aria-modal="true"], [class*="sidebarRegion" i], [class*="standardSidebarView" i]')];
    }
    // Ordem de confiança: ID interno, rótulo traduzido, posição
    function findAccountButton(sidebarRoot) {
        const labels = cachedLabels(pageLanguage()) || [];
        const roots = settingsRoots(sidebarRoot);
        const groups = roots.map(findNavItems).filter((items) => items.length);
        const all = groups.flat();
        const byId = all.find((el) => hasInternalId(el, /(^|_)my_account(_|$)|^_?account_?$/));
        if (byId) return { el: byId, source: "id" };
        const byLabel = all.find((el) => labels.includes(normalize(el.textContent)));
        if (byLabel) return { el: byLabel, source: "label" };
        // Item imediatamente anterior a "Dados e privacidade"
        for (const items of groups) {
            const privacy = items.findIndex((el) => hasInternalId(el, /data_(and_)?privacy|privacy_(and_)?safety/));
            if (privacy > 0) return { el: items[privacy - 1], source: "position" };
        }
        // Último recurso: primeiro item de uma navegação de verdade
        for (const root of roots) {
            const selector = '[role="tablist"], nav, [class*="sidebar" i]';
            const nav = root.matches(selector) ? root : root.querySelector(selector);
            const first = nav && findNavItems(nav)[0];
            if (first) return { el: first, source: "position" };
        }
        return null;
    }
    // Se a tradução chegar depois e apontar outro item, remonta no lugar certo
    function refineWithTranslation(sidebarRoot) {
        const lang = pageLanguage();
        if (cachedLabels(lang)) return;
        const ticket = generation;
        fetchLabels(lang).then((labels) => {
            if (ticket !== generation || !labels.length) return;
            const found = findAccountButton(sidebarRoot);
            if (!found || found.el === accountEl) return;
            teardown();
            mount(sidebarRoot);
        });
    }
    // Sublista de "Conta", reconhecida pela estrutura (itens clicáveis sem ícone)
    function findNativeSublist(accountBtn) {
        let el = accountBtn;
        for (let depth = 0; el && depth < 2; depth++, el = el.parentElement) {
            const next = el.nextElementSibling;
            if (!next || isOurs(next) || !next.textContent.trim()) continue;
            if (next.matches('[class*="subnav" i]') || next.querySelector('[class*="subnav" i]')
                || (!next.querySelector("svg") && next.querySelectorAll(CLICKABLE).length > 1)) {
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
        for (const [k, v] of [["points", "13 2 3 14 12 14 11 22 21 10 12 10 13 2"], ["fill", "currentColor"]]) bolt.setAttribute(k, v);
        svgEl.appendChild(bolt);
    }
    // Itens nativos que estão com destaque de selecionado
    function findSelectedNative() {
        if (!rootEl) return [];
        const query = '[aria-selected="true"], [aria-current="page"], [class*="selected" i], [class*="active" i]';
        return [...rootEl.querySelectorAll(query)].filter((el) => !isOurs(el)
            && (el.getAttribute("aria-selected") === "true" || el.getAttribute("aria-current") === "page"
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
        if (el.tagName !== "BUTTON") el.addEventListener("keydown", (e) => ["Enter", " "].includes(e.key) && run(e));
    }
    // 3 abas fixas + plugins instalados e ativos informados pelo estado
    function getTabs() {
        const extra = (TW.settingsState && TW.settingsState.getSubcategories()) || [];
        const tabs = [...BASE_TABS];
        for (const item of extra) {
            if (!item || !item.id || item.installed === false || item.active === false) continue;
            if (LEGACY_TABS.includes(item.id) && !item.plugin) continue;
            if (!tabs.some((tab) => tab.id === item.id)) tabs.push({ id: item.id, label: item.label || item.id });
        }
        return tabs;
    }
    function openTacyWeb(api) {
        const active = (api.getState() || {}).activeTab;
        const tab = getTabs().some((item) => item.id === active) ? active : DEFAULT_TAB;
        api.openCategory(tab);
        if ((api.getState() || {}).activeTab !== tab) api.selectTab(tab);
    }
    // Recria os subitens só quando a lista muda (plugin ativado ou removido)
    function renderTabs() {
        const tabs = getTabs();
        const signature = JSON.stringify(tabs);
        if (signature === tabsSignature) return false;
        tabsSignature = signature;
        subButtons.clear();
        subnavEl.replaceChildren();
        for (const item of tabs) {
            const btn = Object.assign(doc.createElement("button"), { type: "button", className: "tw-subitem", textContent: item.label });
            btn.dataset.twTab = item.id;
            onActivate(btn, (api) => api.selectTab(item.id));
            subButtons.set(item.id, btn);
            subnavEl.appendChild(btn);
        }
        return true;
    }
    function buildNavBlock(accountBtn) {
        const classes = [...accountBtn.classList];
        baseClasses = classes.filter((c) => !isStateClass(c)).join(" ");
        const selected = [accountBtn, ...findSelectedNative()].find((el) => [...el.classList].some(isStateClass));
        stateClasses = selected ? [...selected.classList].filter(isStateClass).join(" ") : "";
        catBtnEl = accountBtn.cloneNode(true);
        // Remove identificadores herdados para não duplicar nada no DOM
        for (const el of [catBtnEl, ...catBtnEl.querySelectorAll("*")]) {
            ["id", "aria-controls", "data-list-item-id", "data-tab-id", "data-settings-sidebar-item", "data-tw-muted"]
                .forEach((attr) => el.removeAttribute(attr));
        }
        catBtnEl.setAttribute("tabindex", "0");
        if (catBtnEl.tagName !== "BUTTON") catBtnEl.setAttribute("role", accountBtn.getAttribute("role") || "button");
        setNativeText(catBtnEl, "TacyWeb");
        applyTacyIcon(catBtnEl.querySelector("svg"));
        onActivate(catBtnEl, openTacyWeb);
        subnavEl = Object.assign(doc.createElement("div"), { className: "tw-sublist" });
        tabsSignature = "";
        renderTabs();
        navGroupEl = Object.assign(doc.createElement("div"), { id: "tw-nav-group" });
        navGroupEl.append(catBtnEl, subnavEl);
        return navGroupEl;
    }
    // Tipografia do subitem nativo, aplicada inline para não depender do CSS em cache
    function copyNativeFont() {
        const sublist = accountEl && findNativeSublist(accountEl);
        const leaf = sublist && [...sublist.querySelectorAll("*")]
            .find((el) => !el.children.length && el.textContent.trim());
        const style = leaf && getComputedStyle(leaf);
        const read = (prop, fallback) => (style && style.getPropertyValue(prop)) || fallback;
        const rules = {
            "font-family": read("font-family", "inherit"), "font-size": read("font-size", "16px"),
            "font-weight": read("font-weight", "400"), "letter-spacing": read("letter-spacing", "normal"),
            "line-height": read("line-height", "20px"), "height": "auto", "min-height": "36px",
            "flex": "0 0 auto", "padding-top": "8px", "padding-bottom": "8px"
        };
        for (const btn of subButtons.values()) {
            for (const [prop, value] of Object.entries(rules)) btn.style.setProperty(prop, value, "important");
        }
    }
    // Esconde a árvore nativa expandida enquanto TacyWeb está aberta
    function injectNativeStyle() {
        if (doc.getElementById("tw-native-style")) return;
        const textContent = '[data-tw-open] [class*="subnavContainer_"] { display: none !important; }';
        doc.head.appendChild(Object.assign(doc.createElement("style"), { id: "tw-native-style", textContent }));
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
        if (!base.width || !iconBox.width) return;
        const range = doc.createRange();
        range.selectNodeContents(label);
        const textBox = range.getBoundingClientRect();
        if (!textBox.width) return;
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
    }
    // Só marca atributos data-*; as classes nativas nunca são alteradas
    function muteNative() {
        for (const el of findSelectedNative()) {
            const hadAria = el.getAttribute("aria-selected") === "true";
            if (hadAria) el.setAttribute("aria-selected", "false");
            if (hadAria || !el.dataset.twMuted) el.dataset.twMuted = hadAria ? "aria" : "class";
        }
    }
    function syncVisualState(snapshot) {
        if (!navGroupEl || !catBtnEl) return;
        const current = (TW.settingsState && TW.settingsState.getState()) || snapshot;
        if (!current) return;
        const isOpen = Boolean(current.isCategoryOpen);
        if (renderTabs()) copyNativeFont();
        const className = [baseClasses, isOpen ? stateClasses : "", "tw-cat-btn", isOpen ? "active" : ""]
            .filter(Boolean).join(" ");
        if (catBtnEl.className !== className) catBtnEl.className = className;
        catBtnEl.setAttribute("aria-selected", String(isOpen));
        catBtnEl.setAttribute("aria-expanded", String(isOpen));
        if (isOpen) catBtnEl.setAttribute("aria-current", "page");
        else catBtnEl.removeAttribute("aria-current");
        subnavEl.hidden = !isOpen;
        rootEl.toggleAttribute("data-tw-open", isOpen);
        for (const [id, btn] of subButtons) {
            const active = isOpen && current.activeTab === id;
            btn.classList.toggle("active", active);
            btn.setAttribute("aria-selected", String(active));
        }
        if (isOpen) muteNative();
        else restoreNative();
        measureTree();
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
    // Liga (add) ou desliga (remove) os ouvintes globais e da barra lateral
    function bindListeners(method) {
        for (const type of ["keydown", "mousedown"]) doc[method + "EventListener"](type, onInputMode, true);
        if (!rootEl) return;
        for (const type of ["click", "keydown"]) rootEl[method + "EventListener"](type, onNativeActivate, true);
    }
    function teardown() {
        generation++;
        cancelAnimationFrame(frame);
        frame = 0;
        observer?.disconnect();
        unsubscribe?.();
        observer = unsubscribe = null;
        restoreNative();
        bindListeners("remove");
        rootEl?.removeAttribute("data-tw-open");
        navGroupEl?.remove();
        navGroupEl = catBtnEl = subnavEl = accountEl = rootEl = null;
        subButtons.clear();
        measured = false;
    }
    function mount(explicitSidebar) {
        const stateApi = TW.settingsState;
        if (!stateApi || !stateApi.isDesktopPC()) return false;
        if (navGroupEl && navGroupEl.isConnected) return syncVisualState(), true;
        const found = findAccountButton(explicitSidebar);
        if (!found || !found.el.parentElement) return refineWithTranslation(explicitSidebar), false;
        const accountBtn = found.el;
        teardown();
        doc.getElementById("tw-nav-group")?.remove();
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
        injectNativeStyle();
        bindListeners("add");
        unsubscribe = stateApi.subscribe(syncVisualState);
        // Reaplica o estado se o app re-renderizar a barra lateral
        observer = new MutationObserver(() => {
            if (frame) return;
            frame = requestAnimationFrame(() => { frame = 0; syncVisualState(); });
        });
        observer.observe(rootEl, { subtree: true, childList: true, attributeFilter: ["class", "aria-selected"] });
        // Abre em "Sobre" só numa barra nova, não num re-render da mesma
        const session = list.closest('[role="dialog"], [aria-modal="true"]') || rootEl;
        if (lastSessionEl !== session) {
            lastSessionEl = session;
            stateApi.openCategory(DEFAULT_TAB);
            if ((stateApi.getState() || {}).activeTab !== DEFAULT_TAB) stateApi.selectTab(DEFAULT_TAB);
        }
        syncVisualState();
        if (found.source !== "id") refineWithTranslation(explicitSidebar);
        return true;
    }
    function destroy() {
        teardown();
        doc.getElementById("tw-native-style")?.remove();
        lastSessionEl = null;
    }
    TW.settingsSidebar = { mount, syncVisualState, destroy };
})();