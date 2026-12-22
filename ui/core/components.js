(() => {
    const TW = (window.TW = window.TW || {});
    const doc = document;
    const SVG_NS = "http://www.w3.org/2000/svg";

    // Limpa instâncias antigas caso o script seja reinjetado
    ["dt-toasts", "dt-jobs", "dt-tip", "dt-modalbg", "dt-ui-style"].forEach((id) => {
        const old = doc.getElementById(id);
        if (old) old.remove();
    });

    // ---- 1. Helpers Base de DOM e Formatação ----
    const mk = (tag, props = {}, kids = []) => {
        const n = doc.createElement(tag);
        Object.assign(n, props);
        for (const c of [].concat(kids)) {
            if (c == null) continue;
            n.appendChild(typeof c === "string" ? doc.createTextNode(c) : c);
        }
        return n;
    };

    const sl = (ms) => new Promise((r) => setTimeout(r, ms));
    const slCancel = async (ms, ctx) => {
        const end = Date.now() + ms;
        while (Date.now() < end) {
            if (ctx && ctx.cancelled) return;
            await sl(Math.min(250, end - Date.now()));
        }
    };

    const esc = (s) =>
        String(s == null ? "" : s)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");

    const initials = (name) =>
        (name || "?")
            .replace(/[^\w]/g, " ")
            .trim()
            .split(/\s+/)
            .map((w) => w[0])
            .join("")
            .slice(0, 2)
            .toUpperCase() || "?";

    const fmtDur = (ms) => {
        const s = Math.max(1, Math.round(ms / 1000));
        if (s < 60) return s + "s";
        const m = Math.round(s / 60);
        if (m < 60) return m + " min";
        const h = Math.floor(m / 60), r = m % 60;
        return r ? (h + "h " + r + " min") : (h + "h");
    };

    // ---- 2. Estilos Globais dos Widgets ----
    const style = doc.createElement("style");
    style.id = "dt-ui-style";
    style.textContent = [
        '#dt-overlay,#dt-modalbg,#dt-jobs,#dt-toasts,.dt-dd,#dt-tip{color-scheme:dark;font-family:var(--font-primary,"gg sans",system-ui,sans-serif)}',
        '#dt-overlay ::selection,#dt-modalbg ::selection,#dt-toasts ::selection{background:rgba(139,92,246,.4);color:#fff}',
        '#dt-overlay ::-webkit-scrollbar,#dt-modalbg ::-webkit-scrollbar,#dt-jobs ::-webkit-scrollbar,.dt-dd::-webkit-scrollbar{width:8px;height:8px;background:transparent}',
        '#dt-overlay ::-webkit-scrollbar-thumb,#dt-modalbg ::-webkit-scrollbar-thumb,#dt-jobs ::-webkit-scrollbar-thumb,.dt-dd::-webkit-scrollbar-thumb{border-radius:10px;border:2px solid transparent;background:rgba(139,92,246,.35) padding-box}',
        '#dt-overlay ::-webkit-scrollbar-thumb:hover,#dt-modalbg ::-webkit-scrollbar-thumb:hover,.dt-dd::-webkit-scrollbar-thumb:hover{background:rgba(139,92,246,.65) padding-box}',
        '#dt-toasts{position:fixed;right:18px;bottom:18px;z-index:2147483040;display:flex;flex-direction:column;gap:10px;align-items:flex-end;width:min(370px,calc(100vw - 36px));pointer-events:none}',
        '.dt-toast{--tc:#8b5cf6;--tcb:rgba(139,92,246,.18);position:relative;box-sizing:border-box;pointer-events:auto;display:flex;align-items:flex-start;gap:12px;width:100%;padding:14px 14px 15px;overflow:hidden;border-radius:14px;border:1px solid rgba(255,255,255,.08);border-left:3px solid var(--tc);background:linear-gradient(150deg,#17171f,#0d0d12);box-shadow:0 18px 44px rgba(0,0,0,.6);color:#ececed;opacity:0;transform:translateX(20px) scale(.97);transition:opacity .22s cubic-bezier(.2,.9,.25,1),transform .22s cubic-bezier(.2,.9,.25,1)}',
        '.dt-toast.in{opacity:1;transform:none}',
        '.dt-toast.out{opacity:0;transform:translateX(20px) scale(.97)}',
        '.dt-toast .ti{flex:0 0 auto;display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:11px;background:var(--tcb);color:var(--tc)}',
        '.dt-toast .tc{flex:1;min-width:0;padding-top:1px}',
        '.dt-toast .tt{font-size:13.5px;font-weight:800;color:#fff;line-height:1.2}',
        '.dt-toast .tm{margin-top:3px;font-size:12.5px;line-height:1.45;color:#b6b6c4;word-break:break-word}',
        '.dt-toast .tx{flex:0 0 auto;display:flex;padding:4px;border:none;background:none;color:#6f6f7d;cursor:pointer;border-radius:6px}',
        '.dt-toast .tx:hover{color:#fff;background:rgba(255,255,255,.07)}',
        '.dt-toast .tbar{position:absolute;left:0;bottom:0;height:2px;width:100%;background:var(--tc);opacity:.5;transform-origin:left;animation:dttbar linear forwards}',
        '@keyframes dttbar{from{transform:scaleX(1)}to{transform:scaleX(0)}}',
        '#dt-jobs{position:fixed;right:18px;top:76px;z-index:2147483030;display:none;flex-direction:column;gap:10px;width:min(320px,calc(100vw - 36px));max-height:60vh;overflow-y:auto}',
        '#dt-jobs.on{display:flex}',
        '.dt-job{box-sizing:border-box;padding:12px 13px 11px;border-radius:14px;border:1px solid rgba(255,255,255,.08);background:linear-gradient(150deg,#17171f,#0d0d12);box-shadow:0 16px 40px rgba(0,0,0,.55);color:#ececed}',
        '.dt-job .jh{display:flex;align-items:center;gap:9px}',
        '.dt-job .ji{flex:0 0 auto;display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9px;background:rgba(139,92,246,.18);color:#a78bfa}',
        '.dt-job .jt{flex:1;min-width:0;font-size:12.5px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.dt-job .jx{flex:0 0 auto;display:flex;padding:4px;border:none;background:none;color:#6f6f7d;cursor:pointer;border-radius:6px}',
        '.dt-job .jx:hover{color:#fff;background:rgba(237,66,69,.85)}',
        '.dt-job .jbar{height:6px;margin:10px 0 7px;border-radius:4px;background:#22222c;overflow:hidden}',
        '.dt-job .jfill{height:100%;width:0;border-radius:4px;background:linear-gradient(90deg,#5865F2,#8b5cf6);transition:width .25s}',
        '.dt-job .jfill.ind{width:38%;animation:dtind 1.1s infinite ease-in-out}',
        '@keyframes dtind{0%{margin-left:-38%}100%{margin-left:100%}}',
        '.dt-job .jm{display:flex;align-items:baseline;gap:8px}',
        '.dt-job .js{flex:1;min-width:0;font-size:11px;color:#9a9aa8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.dt-job .je{flex:0 0 auto;font-size:10.5px;font-weight:700;color:#a78bfa;white-space:nowrap}',
        '.dt-job .je:empty{display:none}',
        '#dt-modalbg{position:fixed;inset:0;z-index:2147483035;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.65);backdrop-filter:blur(2px);opacity:0;transition:opacity .12s}',
        '#dt-modalbg.on{opacity:1}',
        '#dt-confirm{width:340px;max-width:90vw;background:#0b0b0f;border:1px solid rgba(255,255,255,.09);border-radius:14px;box-shadow:0 24px 70px rgba(0,0,0,.7);padding:22px 20px;text-align:center;transform:scale(.96);transition:transform .12s}',
        '#dt-modalbg.on #dt-confirm{transform:scale(1)}',
        '#dt-confirm .mi{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;margin:0 auto 14px;background:rgba(139,92,246,.14);color:#8b5cf6}',
        '#dt-confirm .mi.danger{background:rgba(237,66,69,.14);color:#ff6b6e}',
        '#dt-confirm .mt{font-size:17px;font-weight:800;color:#fff;margin-bottom:7px}',
        '#dt-confirm .mm{font-size:13px;color:#c9c9d1;line-height:1.55;white-space:pre-line}',
        '#dt-confirm .mchk{display:flex;align-items:center;justify-content:center;gap:9px;margin-top:16px;font-size:12.5px;color:#c9c9d1;cursor:pointer;user-select:none}',
        '#dt-confirm .macts{display:flex;gap:10px;margin-top:20px}',
        '#dt-confirm .dt-cbtn{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;margin:0;padding:11px;border:1px solid rgba(255,255,255,.1);border-radius:10px;background:#1b1b23;color:#ececed;cursor:pointer;font-size:13.5px;font-weight:600;transition:background .12s,border-color .12s}',
        '#dt-confirm .dt-cbtn:hover{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.16)}',
        '#dt-confirm .dt-cbtn:disabled{opacity:.4;cursor:default}',
        '#dt-confirm .dt-cbtn.acc{background:#8b5cf6;border-color:#8b5cf6;color:#fff}',
        '#dt-confirm .dt-cbtn.acc:hover{background:#7c46ec}',
        '#dt-confirm .dt-cbtn.red{background:#ed4245;border-color:#ed4245;color:#fff}',
        '#dt-confirm .dt-cbtn.red:hover{background:#c93438}',
        '.dt-cb{-webkit-appearance:none;appearance:none;margin:0;flex:0 0 auto;width:18px;height:18px;border-radius:6px;border:1.5px solid rgba(255,255,255,.2);background:#08080b;cursor:pointer;display:inline-grid;place-content:center;transition:background .12s,border-color .12s,box-shadow .12s}',
        '.dt-cb::before{content:"";width:10px;height:10px;background:#fff;transform:scale(0);transition:transform .12s;clip-path:polygon(14% 44%,0 65%,50% 100%,100% 16%,80% 0%,43% 62%)}',
        '.dt-cb:hover{border-color:rgba(139,92,246,.7)}',
        '.dt-cb:checked{background:#8b5cf6;border-color:#8b5cf6}',
        '.dt-cb:checked::before{transform:scale(1)}',
        '.dt-sel{display:flex;align-items:center;gap:8px;width:100%;margin:6px 0;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.08);background:#08080b;color:#ececed;font-size:12px;font-weight:600;text-align:left;cursor:pointer;transition:border-color .12s,box-shadow .12s}',
        '.dt-sel:hover{border-color:rgba(255,255,255,.16)}',
        '.dt-sel.open{border-color:#8b5cf6;box-shadow:0 0 0 3px rgba(139,92,246,.16)}',
        '.dt-sel .sv{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
        '.dt-sel .chev{display:flex;color:#7d7d89;transition:transform .15s,color .15s}',
        '.dt-sel.open .chev{transform:rotate(180deg);color:#8b5cf6}',
        '.dt-dd{position:fixed;z-index:2147483045;box-sizing:border-box;padding:5px;max-height:260px;overflow-y:auto;overflow-x:hidden;background:#101016;border:1px solid rgba(139,92,246,.35);border-radius:12px;box-shadow:0 18px 44px rgba(0,0,0,.6);opacity:0;transform:translateY(-4px);transition:opacity .12s,transform .12s}',
        '.dt-dd.on{opacity:1;transform:none}',
        '.dt-dd .dt-opt{display:flex;align-items:center;gap:8px;padding:9px 10px;margin:1px 0;border-radius:8px;font-size:12.5px;font-weight:600;color:#c9c9d1;cursor:pointer;user-select:none}',
        '.dt-dd .dt-opt.hl{background:rgba(255,255,255,.06);color:#fff}',
        '.dt-dd .dt-opt.sel{color:#fff;background:rgba(139,92,246,.18)}',
        '.dt-dd .dt-opt .ck{margin-left:auto;display:flex;color:#a78bfa;opacity:0}',
        '.dt-dd .dt-opt.sel .ck{opacity:1}',
        '#dt-tip{position:fixed;left:0;top:0;z-index:2147483060;pointer-events:none;max-width:260px;padding:6px 9px;border-radius:8px;background:#17171f;border:1px solid rgba(139,92,246,.35);color:#ececed;font-size:11.5px;font-weight:600;line-height:1.35;box-shadow:0 10px 28px rgba(0,0,0,.55);opacity:0;transform:translateY(3px);transition:opacity .1s,transform .1s}',
        '#dt-tip.on{opacity:1;transform:none}'
    ].join("\n");
    doc.head.appendChild(style);
    // ---- 3. Ícones SVG via createElementNS ----
    const ICON_SHAPES = {
        x: [["line", { x1: 18, y1: 6, x2: 6, y2: 18 }], ["line", { x1: 6, y1: 6, x2: 18, y2: 18 }]],
        check: [["polyline", { points: "20 6 9 17 4 12" }]],
        alert: [
            ["path", { d: "M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" }],
            ["line", { x1: 12, y1: 9, x2: 12, y2: 13 }],
            ["line", { x1: 12, y1: 17, x2: 12.01, y2: 17 }]
        ],
        info: [
            ["circle", { cx: 12, cy: 12, r: 10 }],
            ["line", { x1: 12, y1: 16, x2: 12, y2: 12 }],
            ["line", { x1: 12, y1: 8, x2: 12.01, y2: 8 }]
        ],
        shield: [["path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" }]],
        zap: [["polygon", { points: "13 2 3 14 12 14 11 22 21 10 12 10 13 2" }]],
        chevron: [["polyline", { points: "6 9 12 15 18 9" }]],
        user: [
            ["path", { d: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" }],
            ["circle", { cx: 12, cy: 7, r: 4 }]
        ],
        trash: [
            ["polyline", { points: "3 6 5 6 21 6" }],
            ["path", { d: "M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" }]
        ],
        rocket: [
            ["path", { d: "M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" }],
            ["path", { d: "M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" }]
        ],
        compass: [
            ["circle", { cx: 12, cy: 12, r: 10 }],
            ["polygon", { points: "16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" }]
        ]
    };
    function createSvgEl(name, size) {
        const s = size || 18;
        const svg = doc.createElementNS(SVG_NS, "svg");
        svg.setAttribute("width", String(s));
        svg.setAttribute("height", String(s));
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("stroke-width", "2");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
        const shapes = ICON_SHAPES[name] || [];
        for (const [tag, attrs] of shapes) {
            const el = doc.createElementNS(SVG_NS, tag);
            for (const [k, v] of Object.entries(attrs)) {
                el.setAttribute(k, String(v));
            }
            svg.appendChild(el);
        }
        return svg;
    }
    const icon = (name, size = 18) => createSvgEl(name, size).outerHTML;
    // ---- 4. Toasts e Clipboard ----
    const TOAST_KIND = {
        ok: { c: "#3ba55d", b: "rgba(59,165,93,.18)", i: "check", t: "Tudo certo" },
        err: { c: "#ed4245", b: "rgba(237,66,69,.18)", i: "alert", t: "Erro" },
        inf: { c: "#5865F2", b: "rgba(88,101,242,.18)", i: "info", t: "Aviso" },
        warn: { c: "#e0913a", b: "rgba(224,145,58,.18)", i: "alert", t: "Atenção" }
    };
    let toastRoot = null;
    function getToastsRoot() {
        if (!toastRoot || !toastRoot.isConnected) {
            toastRoot = doc.getElementById("dt-toasts") || mk("div", { id: "dt-toasts" });
            if (!toastRoot.isConnected) doc.body.appendChild(toastRoot);
        }
        return toastRoot;
    }
    function toast(msg, type = "ok", title) {
        const k = TOAST_KIND[type] || TOAST_KIND.ok;
        const life = type === "err" ? 7000 : 4800;
        const closeBtn = mk("button", { className: "tx", title: "Fechar", type: "button" }, [createSvgEl("x", 13)]);
        const bar = mk("div", { className: "tbar", style: "animation-duration:" + life + "ms" });
        const t = mk("div", { className: "dt-toast" }, [
            mk("span", { className: "ti" }, [createSvgEl(k.i, 19)]),
            mk("div", { className: "tc" }, [
                mk("div", { className: "tt" }, [String(title || k.t)]),
                mk("div", { className: "tm" }, [String(msg == null ? "" : msg)])
            ]),
            closeBtn,
            bar
        ]);
        t.style.setProperty("--tc", k.c);
        t.style.setProperty("--tcb", k.b);
        const root = getToastsRoot();
        root.appendChild(t);
        while (root.children.length > 4) root.firstElementChild.remove();
        requestAnimationFrame(() => t.classList.add("in"));
        let timer = setTimeout(close, life);
        function close() {
            clearTimeout(timer);
            t.classList.remove("in");
            t.classList.add("out");
            setTimeout(() => t.remove(), 240);
        }
        closeBtn.onclick = close;
        t.addEventListener("mouseenter", () => { clearTimeout(timer); bar.style.animationPlayState = "paused"; });
        t.addEventListener("mouseleave", () => { timer = setTimeout(close, 1500); bar.style.animationPlayState = "running"; });
        return t;
    }
    function copy(text) {
        try {
            if (window.DiscordNative?.clipboard?.copy) {
                window.DiscordNative.clipboard.copy(String(text));
            } else {
                navigator.clipboard.writeText(String(text));
            }
            toast("Copiado");
        } catch (_) {
            toast("Falha ao copiar", "err");
        }
    }
    // ---- 5. Exportações no TW ----
    TW.doc = doc;
    TW.el = mk;
    TW.mk = mk;
    TW.esc = esc;
    TW.initials = initials;
    TW.sl = sl;
    TW.slCancel = slCancel;
    TW.fmtDur = fmtDur;
    TW.ICON_SHAPES = ICON_SHAPES;
    TW.createSvgEl = createSvgEl;
    TW.icon = icon;
    TW.toast = toast;
    TW.copy = copy;
})();