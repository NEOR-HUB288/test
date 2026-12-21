(() => {
    const TW = (window.TW = window.TW || {});
    const { doc, mk } = TW;

    const STORAGE_PREFIX = "tw_perf_";

    // Remove estilos anteriores se o script for recarregado
    const oldPerfStyle = doc.getElementById("tw-perf-ui-style");
    if (oldPerfStyle) oldPerfStyle.remove();

    // ---- 1. Estilos dos cards de toggle (padrão DiscordUtils) ----
    const uiStyle = doc.createElement("style");
    uiStyle.id = "tw-perf-ui-style";
    uiStyle.textContent = [
        ".tw-perf-sec{font-size:10.5px;text-transform:uppercase;letter-spacing:.7px;color:#7d7d89;margin:14px 0 8px;font-weight:700}",
        ".tw-perf-sec:first-child{margin-top:0}",
        ".tw-toggle{display:flex;align-items:center;gap:11px;padding:11px;margin:5px 0;background:#131319;border:1px solid rgba(255,255,255,.07);border-radius:10px;cursor:pointer;transition:border-color .12s,background .12s}",
        ".tw-toggle:hover{border-color:rgba(255,255,255,.14);background:rgba(255,255,255,.03)}",
        ".tw-toggle:focus{outline:none}",
        ".tw-toggle:focus-visible{outline:2px solid rgba(139,92,246,.75)!important;outline-offset:2px}",
        ".tw-toggle .tgi{display:flex;color:#8b5cf6;flex:0 0 auto}",
        ".tw-toggle .tgt{flex:1;min-width:0}",
        ".tw-toggle .tgt b{display:block;font-size:13px;color:#fff;font-weight:600}",
        ".tw-toggle .tgt small{display:block;font-size:11px;color:#7d7d89;margin-top:2px;line-height:1.35}",
        ".tw-sw{position:relative;width:38px;height:22px;flex:0 0 auto;border-radius:11px;background:#2a2a34;transition:background .15s}",
        ".tw-sw::after{content:\"\";position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .15s}",
        ".tw-toggle.on .tw-sw{background:#8b5cf6}",
        ".tw-toggle.on .tw-sw::after{transform:translateX(16px)}"
    ].join("\n");
    doc.head.appendChild(uiStyle);

    // ---- 2. Ícones SVG locais (caso TW.icon ainda não tenha algum) ----
    const PERF_ICONS = {
        zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
        pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
        sparkles: '<path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z"/><path d="M19 15l.7 2.1L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.9z"/>',
        droplet: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
        list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>'
    };

    function perfIcon(name, size) {
        const s = size || 18;
        return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (PERF_ICONS[name] || "") + "</svg>";
    }

    // ---- 3. Congelar imagens animadas (Avatares, Emojis e Ícones GIF viram estáticos) ----
    const CDN_HOST = /^https:\/\/(cdn\.discordapp\.com|media\.discordapp\.net)\//i;
    const FREEZE_PATH = /^\/(avatars|icons|banners|emojis|role-icons|guild-tag-badges|clan-badges|app-icons|avatar-decoration-presets|guilds\/\d+\/users\/\d+\/(avatars|banners))\//i;

    function staticize(url) {
        if (typeof url !== "string" || !CDN_HOST.test(url)) return url;
        let u;
        try {
            u = new URL(url);
        } catch (_) {
            return url;
        }
        if (!FREEZE_PATH.test(u.pathname)) return url;
        let changed = false;
        if (/\.gif$/i.test(u.pathname)) {
            u.pathname = u.pathname.replace(/\.gif$/i, ".png");
            changed = true;
        }
        if (u.searchParams.get("animated") === "true") {
            u.searchParams.set("animated", "false");
            changed = true;
        }
        if (u.searchParams.get("passthrough") === "true") {
            u.searchParams.set("passthrough", "false");
            changed = true;
        }
        return changed ? u.toString() : url;
    }

    function staticizeSrcset(v) {
        if (typeof v !== "string") return v;
        return v
            .split(",")
            .map((part) => {
                const p = part.trim().split(/\s+/);
                if (p[0]) p[0] = staticize(p[0]);
                return p.join(" ");
            })
            .join(", ");
    }

    let freezeObs = null;
    function freezeImg(img) {
        const cur = img.getAttribute("src");
        const next = staticize(cur);
        if (next !== cur) img.setAttribute("src", next);
        const ss = img.getAttribute("srcset");
        if (ss) {
            const nss = staticizeSrcset(ss);
            if (nss !== ss) img.setAttribute("srcset", nss);
        }
    }

    function freezeSweep(root) {
        if (!root) return;
        if (root.tagName === "IMG") {
            freezeImg(root);
            return;
        }
        if (!root.querySelectorAll) return;
        const imgs = root.querySelectorAll("img");
        for (let i = 0; i < imgs.length; i++) freezeImg(imgs[i]);
    }

    function setFreezeAnims(on) {
        if (!on) {
            if (freezeObs) {
                freezeObs.disconnect();
                freezeObs = null;
            }
            return;
        }
        if (freezeObs) return;
        if (!doc.body) return;
        freezeSweep(doc.body);
        freezeObs = new MutationObserver((muts) => {
            for (let i = 0; i < muts.length; i++) {
                const m = muts[i];
                if (m.type === "attributes") {
                    if (m.target.tagName === "IMG") freezeImg(m.target);
                    continue;
                }
                for (let j = 0; j < m.addedNodes.length; j++) {
                    const n = m.addedNodes[j];
                    if (n.nodeType === 1) freezeSweep(n);
                }
            }
        });
        freezeObs.observe(doc.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["src", "srcset"]
        });
    }

    // ---- 4. Lista de Otimizações (mesmas opções e seletores do DiscordUtils) ----
    const PERF_OPTS = [
        {
            key: "noanim",
            icon: "zap",
            label: "Desativar animações",
            desc: "Corta transições e animações — interface mais rápida",
            css: "*,*::before,*::after{animation-duration:1ms!important;animation-delay:0ms!important;animation-iteration-count:1!important;transition-duration:1ms!important;transition-delay:0ms!important;scroll-behavior:auto!important}#dt-jobs .dt-job .jfill.ind{animation-duration:1.1s!important;animation-iteration-count:infinite!important}"
        },
        {
            key: "freezeanim",
            icon: "pause",
            label: "Congelar imagens animadas",
            desc: "Avatares, emojis e ícones GIF viram estáticos — recarregue (Ctrl+R) para reverter",
            run: setFreezeAnims
        },
        {
            key: "nodeco",
            icon: "sparkles",
            label: "Ocultar decorações animadas",
            desc: "Some nameplates, molduras e coletáveis — bem mais leve",
            css: '[class*="avatarDecoration"],[class*="nameplate"],[class*="Nameplate"],[class*="collectible"],[class*="Collectible"],[class*="profileEffect"],[class*="ProfileEffect"]{display:none!important}'
        },
        {
            key: "noblur",
            icon: "droplet",
            label: "Desativar desfoque (blur)",
            desc: "Remove backdrop-filter — reduz uso da GPU",
            css: "*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}"
        },
        {
            key: "nomembers",
            icon: "list",
            label: "Ocultar lista de membros",
            desc: "Deixa de desenhar centenas de avatares e presenças em servidores grandes",
            css: '[class*="membersWrap"]{display:none!important}'
        }
    ];

    function isEnabled(key) {
        try {
            return localStorage.getItem(STORAGE_PREFIX + key) === "1";
        } catch (_) {
            return false;
        }
    }

    function setEnabled(key, val) {
        try {
            localStorage.setItem(STORAGE_PREFIX + key, val ? "1" : "0");
        } catch (_) { }
    }

    function applyPerfOpt(opt, on) {
        if (opt.css) {
            const styleId = "tw-perf-style-" + opt.key;
            let st = doc.getElementById(styleId);
            if (on) {
                if (!st) {
                    st = doc.createElement("style");
                    st.id = styleId;
                    doc.head.appendChild(st);
                }
                if (st.textContent !== opt.css) st.textContent = opt.css;
            } else if (st) {
                st.remove();
            }
        }
        if (opt.run) {
            try {
                opt.run(on);
            } catch (e) {
                if (TW.toast) TW.toast(e && e.message ? e.message : String(e), "err", opt.label);
                return false;
            }
        }
        return true;
    }

    // Guarda contra remoção acidental das tags <style> pelo cliente do Discord
    let optGuard = null;
    let optGuardTimer = null;
    function guardOpts() {
        if (optGuard || !doc.head) return;
        optGuard = new MutationObserver(() => {
            if (optGuardTimer) return;
            optGuardTimer = setTimeout(() => {
                optGuardTimer = null;
                for (let i = 0; i < PERF_OPTS.length; i++) {
                    const o = PERF_OPTS[i];
                    if (o.css && isEnabled(o.key) && !doc.getElementById("tw-perf-style-" + o.key)) {
                        applyPerfOpt(o, true);
                    }
                }
            }, 400);
        });
        try {
            optGuard.observe(doc.head, { childList: true });
        } catch (_) { }
    }
    function applyAllEnabled() {
        for (let i = 0; i < PERF_OPTS.length; i++) {
            if (isEnabled(PERF_OPTS[i].key)) {
                applyPerfOpt(PERF_OPTS[i], true);
            }
        }
        guardOpts();
    }
    // Reaplica automaticamente as opções já salvas ao carregar o script
    if (doc.body) {
        applyAllEnabled();
    } else {
        window.addEventListener("DOMContentLoaded", applyAllEnabled, { once: true });
    }
    // ---- 5. Renderização da Aba Desempenho ----
    const tabPerfContent = mk("div", {});
    function renderPerfTab() {
        tabPerfContent.innerHTML = "";
        tabPerfContent.appendChild(mk("div", { className: "tw-perf-sec" }, ["Deixar o Discord mais leve"]));
        for (let i = 0; i < PERF_OPTS.length; i++) {
            const opt = PERF_OPTS[i];
            const active = isEnabled(opt.key);
            const icoWrap = mk("span", { className: "tgi" });
            icoWrap.innerHTML = perfIcon(opt.icon, 18);
            const textWrap = mk("div", { className: "tgt" }, [
                mk("b", {}, [opt.label]),
                mk("small", {}, [opt.desc])
            ]);
            const sw = mk("div", { className: "tw-sw" });
            const row = mk("div", { className: "tw-toggle" + (active ? " on" : ""), role: "switch", tabIndex: 0 }, [
                icoWrap,
                textWrap,
                sw
            ]);
            row.setAttribute("aria-checked", String(active));
            const toggleAction = () => {
                const next = !row.classList.contains("on");
                if (!applyPerfOpt(opt, next)) return;
                setEnabled(opt.key, next);
                row.classList.toggle("on", next);
                row.setAttribute("aria-checked", String(next));
                if (TW.toast) {
                    TW.toast(next ? "Ativado." : "Desativado.", next ? "ok" : "inf", opt.label);
                }
            };
            row.onclick = toggleAction;
            row.onkeydown = (ev) => {
                if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault();
                    toggleAction();
                }
            };
            tabPerfContent.appendChild(row);
        }
    }
    TW.performance = {
        isEnabled,
        setEnabled,
        applyPerfOpt,
        applyAllEnabled
    };
    if (TW.registerTab) {
        TW.registerTab({
            id: "performance",
            label: "Desempenho",
            icon: "rocket",
            el: tabPerfContent,
            onOpen: renderPerfTab
        });
    }
})();