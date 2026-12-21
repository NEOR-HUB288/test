(() => {
    const TW = (window.TW = window.TW || {});
    const { doc, mk, mkGear } = TW;

    // Remove instâncias anteriores se existirem
    ["dt-overlay", "dt-toasts", "dt-jobs", "dt-tip", "dt-modalbg", "dt-ui-style"].forEach((id) => {
        const old = doc.getElementById(id);
        if (old) old.remove();
    });

    // ---- 1. Estilos dos componentes extras (Confirm, Toasts, Jobs, Select, Tooltip, Scrollbar) ----
    const style = doc.createElement("style");
    style.id = "dt-ui-style";
    style.textContent = `
        #dt-overlay,#dt-modalbg,#dt-jobs,#dt-toasts,.dt-dd,#dt-tip{color-scheme:dark;font-family:var(--font-primary,"gg sans",system-ui,sans-serif)}
        #dt-overlay ::selection,#dt-modalbg ::selection,#dt-toasts ::selection{background:rgba(139,92,246,.4);color:#fff}

        /* Scrollbars */
        #dt-overlay ::-webkit-scrollbar,#dt-modalbg ::-webkit-scrollbar,#dt-jobs ::-webkit-scrollbar,.dt-dd::-webkit-scrollbar{width:8px;height:8px;background:transparent}
        #dt-overlay ::-webkit-scrollbar-thumb,#dt-modalbg ::-webkit-scrollbar-thumb,#dt-jobs ::-webkit-scrollbar-thumb,.dt-dd::-webkit-scrollbar-thumb{border-radius:10px;border:2px solid transparent;background:rgba(139,92,246,.35) padding-box}
        #dt-overlay ::-webkit-scrollbar-thumb:hover,#dt-modalbg ::-webkit-scrollbar-thumb:hover,.dt-dd::-webkit-scrollbar-thumb:hover{background:rgba(139,92,246,.65) padding-box}

        /* Toasts */
        #dt-toasts{position:fixed;right:18px;bottom:18px;z-index:2147483040;display:flex;flex-direction:column;gap:10px;align-items:flex-end;width:min(370px,calc(100vw - 36px));pointer-events:none}
        .dt-toast{--tc:#8b5cf6;--tcb:rgba(139,92,246,.18);position:relative;box-sizing:border-box;pointer-events:auto;display:flex;align-items:flex-start;gap:12px;width:100%;padding:14px 14px 15px;overflow:hidden;border-radius:14px;border:1px solid rgba(255,255,255,.08);border-left:3px solid var(--tc);background:linear-gradient(150deg,#17171f,#0d0d12);box-shadow:0 18px 44px rgba(0,0,0,.6);color:#ececed;opacity:0;transform:translateX(20px) scale(.97);transition:opacity .22s cubic-bezier(.2,.9,.25,1),transform .22s cubic-bezier(.2,.9,.25,1)}
        .dt-toast.in{opacity:1;transform:none}
        .dt-toast.out{opacity:0;transform:translateX(20px) scale(.97)}
        .dt-toast .ti{flex:0 0 auto;display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:11px;background:var(--tcb);color:var(--tc)}
        .dt-toast .tc{flex:1;min-width:0;padding-top:1px}
        .dt-toast .tt{font-size:13.5px;font-weight:800;color:#fff;line-height:1.2}
        .dt-toast .tm{margin-top:3px;font-size:12.5px;line-height:1.45;color:#b6b6c4;word-break:break-word}
        .dt-toast .tx{flex:0 0 auto;display:flex;padding:4px;border:none;background:none;color:#6f6f7d;cursor:pointer;border-radius:6px}
        .dt-toast .tx:hover{color:#fff;background:rgba(255,255,255,.07)}
        .dt-toast .tbar{position:absolute;left:0;bottom:0;height:2px;width:100%;background:var(--tc);opacity:.5;transform-origin:left;animation:dttbar linear forwards}
        @keyframes dttbar{from{transform:scaleX(1)}to{transform:scaleX(0)}}

        /* Jobs em segundo plano */
        #dt-jobs{position:fixed;right:18px;top:76px;z-index:2147483030;display:none;flex-direction:column;gap:10px;width:min(320px,calc(100vw - 36px));max-height:60vh;overflow-y:auto}
        #dt-jobs.on{display:flex}
        .dt-job{box-sizing:border-box;padding:12px 13px 11px;border-radius:14px;border:1px solid rgba(255,255,255,.08);background:linear-gradient(150deg,#17171f,#0d0d12);box-shadow:0 16px 40px rgba(0,0,0,.55);color:#ececed}
        .dt-job .jh{display:flex;align-items:center;gap:9px}
        .dt-job .ji{flex:0 0 auto;display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9px;background:rgba(139,92,246,.18);color:#a78bfa}
        .dt-job .jt{flex:1;min-width:0;font-size:12.5px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .dt-job .jx{flex:0 0 auto;display:flex;padding:4px;border:none;background:none;color:#6f6f7d;cursor:pointer;border-radius:6px}
        .dt-job .jx:hover{color:#fff;background:rgba(237,66,69,.85)}
        .dt-job .jbar{height:6px;margin:10px 0 7px;border-radius:4px;background:#22222c;overflow:hidden}
        .dt-job .jfill{height:100%;width:0;border-radius:4px;background:linear-gradient(90deg,#5865F2,#8b5cf6);transition:width .25s}
        .dt-job .jfill.ind{width:38%;animation:dtind 1.1s infinite ease-in-out}
        @keyframes dtind{0%{margin-left:-38%}100%{margin-left:100%}}
        .dt-job .jm{display:flex;align-items:baseline;gap:8px}
        .dt-job .js{flex:1;min-width:0;font-size:11px;color:#9a9aa8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .dt-job .je{flex:0 0 auto;font-size:10.5px;font-weight:700;color:#a78bfa;white-space:nowrap}
        .dt-job .je:empty{display:none}

        /* Submodal de Confirmação */
        #dt-modalbg{position:fixed;inset:0;z-index:2147483035;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.65);backdrop-filter:blur(2px);opacity:0;transition:opacity .12s}
        #dt-modalbg.on{opacity:1}
        #dt-confirm{width:340px;max-width:90vw;background:#0b0b0f;border:1px solid rgba(255,255,255,.09);border-radius:14px;box-shadow:0 24px 70px rgba(0,0,0,.7);padding:22px 20px;text-align:center;transform:scale(.96);transition:transform .12s}
        #dt-modalbg.on #dt-confirm{transform:scale(1)}
        #dt-confirm .mi{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;margin:0 auto 14px;background:rgba(139,92,246,.14);color:#8b5cf6}
        #dt-confirm .mi.danger{background:rgba(237,66,69,.14);color:#ff6b6e}
        #dt-confirm .mt{font-size:17px;font-weight:800;color:#fff;margin-bottom:7px}
        #dt-confirm .mm{font-size:13px;color:#c9c9d1;line-height:1.55}
        #dt-confirm .mchk{display:flex;align-items:center;justify-content:center;gap:9px;margin-top:16px;font-size:12.5px;color:#c9c9d1;cursor:pointer;user-select:none}
        #dt-confirm .macts{display:flex;gap:10px;margin-top:20px}
        #dt-confirm .dt-cbtn{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;margin:0;padding:11px;border:1px solid rgba(255,255,255,.1);border-radius:10px;background:#1b1b23;color:#ececed;cursor:pointer;font-size:13.5px;font-weight:600;transition:background .12s,border-color .12s}
        #dt-confirm .dt-cbtn:hover{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.16)}
        #dt-confirm .dt-cbtn:disabled{opacity:.4;cursor:default}
        #dt-confirm .dt-cbtn.acc{background:#8b5cf6;border-color:#8b5cf6;color:#fff}
        #dt-confirm .dt-cbtn.acc:hover{background:#7c46ec}
        #dt-confirm .dt-cbtn.red{background:#ed4245;border-color:#ed4245;color:#fff}
        #dt-confirm .dt-cbtn.red:hover{background:#c93438}

        /* Checkbox customizado */
        .dt-cb{-webkit-appearance:none;appearance:none;margin:0;flex:0 0 auto;width:18px;height:18px;border-radius:6px;border:1.5px solid rgba(255,255,255,.2);background:#08080b;cursor:pointer;display:inline-grid;place-content:center;transition:background .12s,border-color .12s,box-shadow .12s}
        .dt-cb::before{content:"";width:10px;height:10px;background:#fff;transform:scale(0);transition:transform .12s;clip-path:polygon(14% 44%,0 65%,50% 100%,100% 16%,80% 0%,43% 62%)}
        .dt-cb:hover{border-color:rgba(139,92,246,.7)}
        .dt-cb:checked{background:#8b5cf6;border-color:#8b5cf6}
        .dt-cb:checked::before{transform:scale(1)}

        /* Select customizado */
        .dt-sel{display:flex;align-items:center;gap:8px;width:100%;margin:6px 0;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.08);background:#08080b;color:#ececed;font-size:12px;font-weight:600;text-align:left;cursor:pointer;transition:border-color .12s,box-shadow .12s}
        .dt-sel:hover{border-color:rgba(255,255,255,.16)}
        .dt-sel.open{border-color:#8b5cf6;box-shadow:0 0 0 3px rgba(139,92,246,.16)}
        .dt-sel .sv{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .dt-sel .chev{display:flex;color:#7d7d89;transition:transform .15s,color .15s}
        .dt-sel.open .chev{transform:rotate(180deg);color:#8b5cf6}
        .dt-dd{position:fixed;z-index:2147483045;box-sizing:border-box;padding:5px;max-height:260px;overflow-y:auto;overflow-x:hidden;background:#101016;border:1px solid rgba(139,92,246,.35);border-radius:12px;box-shadow:0 18px 44px rgba(0,0,0,.6);opacity:0;transform:translateY(-4px);transition:opacity .12s,transform .12s}
        .dt-dd.on{opacity:1;transform:none}
        .dt-dd .dt-opt{display:flex;align-items:center;gap:8px;padding:9px 10px;margin:1px 0;border-radius:8px;font-size:12.5px;font-weight:600;color:#c9c9d1;cursor:pointer;user-select:none}
        .dt-dd .dt-opt.hl{background:rgba(255,255,255,.06);color:#fff}
        .dt-dd .dt-opt.sel{color:#fff;background:rgba(139,92,246,.18)}
        .dt-dd .dt-opt .ck{margin-left:auto;display:flex;color:#a78bfa;opacity:0}
        .dt-dd .dt-opt.sel .ck{opacity:1}

        /* Tooltip customizada */
        #dt-tip{position:fixed;left:0;top:0;z-index:2147483060;pointer-events:none;max-width:260px;padding:6px 9px;border-radius:8px;background:#17171f;border:1px solid rgba(139,92,246,.35);color:#ececed;font-size:11.5px;font-weight:600;line-height:1.35;box-shadow:0 10px 28px rgba(0,0,0,.55);opacity:0;transform:translateY(3px);transition:opacity .1s,transform .1s}
        #dt-tip.on{opacity:1;transform:none}
    `;
    doc.head.appendChild(style);

    // ---- 2. Utilitários e Ícones SVG ----
    const ICONS = {
        x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
        check: '<polyline points="20 6 9 17 4 12"/>',
        alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
        info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
        shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
        zap: '',
        chevron: '',
        trash: '',
        rocket: '',
        compass: '',
    };
    const icon = function (name, size) {
        if (size === undefined) size = 18;
        return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || "") + '</svg>';
    };

    const esc = function (s) {
        return String(s == null ? "" : s)
            .replace(/&/g, "&" + "amp;")
            .replace(/</g, "&" + "lt;")
            .replace(/>/g, "&" + "gt;")
            .replace(/"/g, "&" + "quot;")
            .replace(/'/g, "&" + "#39;");
    };


    const fmtDur = (ms) => {
        const s = Math.max(1, Math.round(ms / 1000));
        if (s < 60) return $; { s } s;
        const m = Math.round(s / 60);
        if (m < 60) return $; { m } min;
        const h = Math.floor(m / 60), r = m % 60;
        return r ? $ : { h }; $: { r } min: $: { h } h;
    };
    // ---- 3. Sistema de Toasts ----
    const TOAST_KIND = {
        ok: { c: "#3ba55d", b: "rgba(59,165,93,.18)", i: "check", t: "Tudo certo" },
        err: { c: "#ed4245", b: "rgba(237,66,69,.18)", i: "alert", t: "Erro" },
        inf: { c: "#5865F2", b: "rgba(88,101,242,.18)", i: "info", t: "Aviso" },
        warn: { c: "#e0913a", b: "rgba(224,145,58,.18)", i: "alert", t: "Atenção" },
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
        const t = mk("div", { className: "dt-toast" });
        t.style.setProperty("--tc", k.c);
        t.style.setProperty("--tcb", k.b);
        t.innerHTML =
            '<span class="ti">' + icon(k.i, 19) + '</span>' +
            '<div class="tc"><div class="tt">' + esc(title || k.t) + '</div><div class="tm">' + esc(msg) + '</div></div>' +
            '<button class="tx" title="Fechar">' + icon("x", 13) + '</button>' +
            '<div class="tbar" style="animation-duration:' + life + 'ms"></div>';

        const root = getToastsRoot();
        root.appendChild(t);
        while (root.children.length > 4) root.firstElementChild.remove();
        requestAnimationFrame(() => t.classList.add("in"));
        let timer = setTimeout(close, life);
        const bar = t.querySelector(".tbar");
        function close() {
            clearTimeout(timer);
            t.classList.remove("in");
            t.classList.add("out");
            setTimeout(() => t.remove(), 240);
        }
        t.querySelector(".tx").onclick = close;
        t.addEventListener("mouseenter", () => {
            clearTimeout(timer);
            bar.style.animationPlayState = "paused";
        });
        t.addEventListener("mouseleave", () => {
            timer = setTimeout(close, 1500);
            bar.style.animationPlayState = "running";
        });
        return t;
    }
    // ---- 4. Modal de Confirmação (Promise) ----
    function confirmModal({ title, message, danger, confirmLabel = "Confirmar", cancelLabel = "Cancelar", requireCheck }) {
        return new Promise((resolve) => {
            const bg = mk("div", { id: "dt-modalbg" });
            bg.innerHTML = `<div id="dt-confirm">
    <div class="mi ${danger ? "danger" : ""}">${icon(danger ? "alert" : "shield", 22)}</div>
    <div class="mt">${esc(title)}</div>
    <div class="mm">${esc(message).replace(/\n/g, "<br>")}</div>
    ${requireCheck ? `<label class="mchk"><input type="checkbox" class="dt-cb"><span>${esc(requireCheck)}</span></label>` : ""}
    <div class="macts">
        <button class="dt-cbtn cancel">${esc(cancelLabel)}</button>
        <button class="dt-cbtn ${danger ? "red" : "acc"} ok" ${requireCheck ? "disabled" : ""}>${esc(confirmLabel)}</button>
    </div>
</div>`;

            doc.body.appendChild(bg);
            requestAnimationFrame(() => bg.classList.add("on"));
            const okBtn = bg.querySelector(".ok");
            if (requireCheck) {
                bg.querySelector("input").onchange = (e) => {
                    okBtn.disabled = !e.target.checked;
                };
            }
            let settled = false;
            const onKey = (e) => {
                if (e.key === "Escape") {
                    e.preventDefault();
                    e.stopPropagation();
                    done(false);
                } else if (e.key === "Enter" && !okBtn.disabled && !e.target?.classList?.contains("cancel")) {
                    e.preventDefault();
                    e.stopPropagation();
                    done(true);
                }
            };
            const done = (v) => {
                if (settled) return;
                settled = true;
                doc.removeEventListener("keydown", onKey, true);
                bg.classList.remove("on");
                setTimeout(() => bg.remove(), 130);
                resolve(v);
            };
            doc.addEventListener("keydown", onKey, true);
            bg.querySelector(".cancel").onclick = () => done(false);
            okBtn.onclick = () => done(true);
            bg.onclick = (e) => {
                if (e.target === bg) done(false);
            };
            (requireCheck ? bg.querySelector(".dt-cb") : bg.querySelector(".cancel")).focus();
        });
    }
    // ---- 5. Select Customizado ----
    const openSelects = new Set();
    function createSelect(options, value) {
        let cur = options.some((o) => o.value === value) ? value : options[0].value;
        const btn = mk("button", { className: "dt-sel", type: "button" });
        btn.setAttribute("aria-haspopup", "listbox");
        btn.setAttribute("aria-expanded", "false");
        btn.innerHTML = `<span class="sv"></span><span class="chev">${icon("chevron", 16)}</span>`;
        const sv = btn.querySelector(".sv");
        const paint = () => {
            sv.textContent = (options.find((o) => o.value === cur) || options[0]).label;
        };
        paint();
        let dd = null, hl = -1;
        const api = {
            el: btn,
            onchange: null,
            get value() { return cur; },
            set value(v) {
                if (options.some((o) => o.value === v)) {
                    cur = v;
                    paint();
                }
            },
            close: () => close(),
        };
        const outside = (e) => {
            if (dd && !dd.contains(e.target) && !btn.contains(e.target)) close();
        };
        const onScroll = (e) => {
            if (dd && !dd.contains(e.target)) close();
        };
        const setHl = (i) => {
            if (!dd) return;
            hl = (i + options.length) % options.length;
            [...dd.children].forEach((n, k) => n.classList.toggle("hl", k === hl));
            const n = dd.children[hl];
            if (n) n.scrollIntoView({ block: "nearest" });
        };
        const onKey = (e) => {
            if (!dd) return;
            if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); btn.focus(); }
            else if (e.key === "ArrowDown") { e.preventDefault(); e.stopPropagation(); setHl(hl + 1); }
            else if (e.key === "ArrowUp") { e.preventDefault(); e.stopPropagation(); setHl(hl - 1); }
            else if (e.key === "Home") { e.preventDefault(); setHl(0); }
            else if (e.key === "End") { e.preventDefault(); setHl(options.length - 1); }
            else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); if (hl >= 0) choose(options[hl].value); }
            else if (e.key === "Tab") close();
        };
        function close() {
            if (!dd) return;
            const d = dd;
            dd = null;
            openSelects.delete(api);
            btn.classList.remove("open");
            btn.setAttribute("aria-expanded", "false");
            d.classList.remove("on");
            setTimeout(() => d.remove(), 120);
            doc.removeEventListener("pointerdown", outside, true);
            doc.removeEventListener("scroll", onScroll, true);
            doc.removeEventListener("keydown", onKey, true);
            window.removeEventListener("resize", close);
        }
        function choose(v) {
            const changed = v !== cur;
            cur = v;
            paint();
            close();
            btn.focus();
            if (changed && api.onchange) api.onchange(cur);
        }
        function open() {
            if (dd) { close(); return; }
            dd = mk("div", { className: "dt-dd" });
            dd.setAttribute("role", "listbox");
            options.forEach((o, i) => {
                const n = mk("div", { className: "dt-opt" + (o.value === cur ? " sel" : "") });
                n.setAttribute("role", "option");
                n.setAttribute("aria-selected", String(o.value === cur));
                n.innerHTML = `<span>${esc(o.label)}</span><span class="ck">${icon("check", 14)}</span>`;

                n.addEventListener("mouseenter", () => setHl(i));
                n.addEventListener("click", () => choose(o.value));
                dd.appendChild(n);
            });
            doc.body.appendChild(dd);
            const r = btn.getBoundingClientRect();
            dd.style.width = r.width + "px";
            dd.style.left = r.left + "px";
            const h = dd.offsetHeight, below = window.innerHeight - r.bottom;
            dd.style.top = (below >= h + 8 || below >= r.top ? r.bottom + 6 : Math.max(6, r.top - h - 6)) + "px";
            btn.classList.add("open");
            btn.setAttribute("aria-expanded", "true");
            openSelects.add(api);
            requestAnimationFrame(() => { if (dd) dd.classList.add("on"); });
            setHl(Math.max(0, options.findIndex((o) => o.value === cur)));
            doc.addEventListener("pointerdown", outside, true);
            doc.addEventListener("scroll", onScroll, true);
            doc.addEventListener("keydown", onKey, true);
            window.addEventListener("resize", close);
        }
        btn.addEventListener("click", open);
        btn.addEventListener("keydown", (e) => {
            if (!dd && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
                e.preventDefault();
                open();
            }
        });
        return api;
    }
    // ---- 6. Tarefas em Segundo Plano (Jobs com Progresso e ETA) ----
    const jobs = [];
    let jobSeq = 0, jobsEl = null, jobsPaintQueued = false;
    function getJobsRoot() {
        if (!jobsEl || !jobsEl.isConnected) {
            jobsEl = doc.getElementById("dt-jobs") || mk("div", { id: "dt-jobs" });
            if (!jobsEl.isConnected) doc.body.appendChild(jobsEl);
        }
        return jobsEl;
    }
    function jobEta(j, now = Date.now()) {
        if (!j || !(j.total > 0) || j.done >= j.total || j.cancelled) return "";
        const s = j.samples;
        if (!s || s.length < 2) return "";
        const a = s[0], dd = j.done - a.d, dt = now - a.t;
        if (dd <= 0 || dt < 4000) return "";
        const left = (j.total - j.done) / (dd / dt);
        if (!isFinite(left) || left <= 0) return "";
        const txt = fmtDur(left);
        return ~$; { txt } $; { txt === "1s" || txt === "1 min" ? "restante" : "restantes" };
    }
    function trackJobRate(j) {
        const now = Date.now(), s = j.samples || (j.samples = []);
        if (s.length && j.done < s[s.length - 1].d) s.length = 0;
        if (!s.length || s[s.length - 1].d !== j.done) s.push({ t: now, d: j.done });
        while (s.length > 2 && now - s[0].t > 120000) s.shift();
    }
    function paintJobs() {
        if (jobsPaintQueued) return;
        jobsPaintQueued = true;
        requestAnimationFrame(() => {
            jobsPaintQueued = false;
            const root = getJobsRoot();
            root.classList.toggle("on", jobs.length > 0);
            for (const j of jobs) {
                if (!j.node || !j.node.isConnected) {
                    j.node = mk("div", { className: "dt-job" });
                    j.node.innerHTML = `<div class="jh"><span class="ji">${icon(j.icon, 15)}</span><div class="jt"></div><button class="jx" title="Cancelar">${icon("x", 14)}</button></div><div class="jbar"><div class="jfill ind"></div></div><div class="jm"><div class="js"></div><div class="je"></div></div>`;
                    j.node.querySelector(".jx").onclick = () => cancelJob(j);
                    root.appendChild(j.node);
                }
                j.node.querySelector(".jt").textContent = j.title;
                j.node.querySelector(".js").textContent = j.status;
                j.node.querySelector(".je").textContent = jobEta(j);
                const f = j.node.querySelector(".jfill");
                if (j.total > 0) {
                    f.className = "jfill";
                    f.style.width = Math.min(100, Math.round((j.done / j.total) * 100)) + "%";
                } else {
                    f.className = "jfill ind";
                }
            }
        });
    }
    function cancelJob(j) {
        j.cancelled = true;
        j.status = "Cancelando…";
        try { if (j.onCancel) j.onCancel(); } catch { }
        paintJobs();
    }
    function startJob(title, iconName, status) {
        const j = {
            id: ++jobSeq,
            title,
            icon: iconName || "zap",
            done: 0,
            total: 0,
            status: status || "Iniciando…",
            cancelled: false,
            node: null,
            samples: [],
        };
        j.update = (done, total, st) => {
            j.done = done;
            j.total = total;
            if (st != null) j.status = st;
            trackJobRate(j);
            paintJobs();
        };
        j.note = (st) => {
            j.status = st;
            paintJobs();
        };
        j.end = () => {
            const i = jobs.indexOf(j);
            if (i >= 0) jobs.splice(i, 1);
            if (j.node) { j.node.remove(); j.node = null; }
            paintJobs();
        };
        jobs.push(j);
        paintJobs();
        return j;
    }
    function runJob(title, iconName, status, fn) {
        const j = startJob(title, iconName, status);
        (async () => {
            try { await fn(j); }
            catch (e) { toast(e && e.message ? e.message : String(e), "err", title); }
            finally { j.end(); }
        })();
        return j;
    }
    setInterval(() => { if (jobs.length) paintJobs(); }, 5000);
    // ---- 7. Tooltips Customizadas e Fallback de Imagens ----
    const TIP_ROOTS = "#dt-overlay,#dt-modalbg,#dt-jobs,#dt-toasts";
    let tipEl = null, tipTarget = null, tipTimer = null;
    function getTipNode() {
        if (!tipEl || !tipEl.isConnected) {
            tipEl = doc.getElementById("dt-tip") || mk("div", { id: "dt-tip" });
            if (!tipEl.isConnected) doc.body.appendChild(tipEl);
        }
        return tipEl;
    }
    function hideTip() {
        clearTimeout(tipTimer);
        tipTarget = null;
        if (tipEl) tipEl.classList.remove("on");
    }
    function showTip(t) {
        const text = t.getAttribute("data-dt-tip");
        if (!text) return;
        const n = getTipNode();
        n.textContent = text;
        n.classList.add("on");
        const r = t.getBoundingClientRect(), w = n.offsetWidth, h = n.offsetHeight;
        let x = r.left + r.width / 2 - w / 2, y = r.top - h - 8;
        if (y < 6) y = r.bottom + 8;
        x = Math.max(6, Math.min(window.innerWidth - w - 6, x));
        n.style.left = x + "px";
        n.style.top = y + "px";
    }
    if (!TW.__uiListenersBound) {
        TW.__uiListenersBound = true;
        doc.addEventListener("mouseover", (e) => {
            const tg = e.target && e.target.closest ? e.target : null;
            const root = tg && tg.closest(TIP_ROOTS);
            let t = root ? tg.closest("[title],[data-dt-tip]") : null;
            if (t && !root.contains(t)) t = null;
            if (t && t.hasAttribute("title")) {
                const v = t.getAttribute("title");
                t.removeAttribute("title");
                if (v) t.setAttribute("data-dt-tip", v);
            }
            if (t === tipTarget) return;
            hideTip();
            if (!t || !t.getAttribute("data-dt-tip")) return;
            tipTarget = t;
            tipTimer = setTimeout(() => {
                if (tipTarget === t && t.isConnected) showTip(t);
            }, 350);
        }, true);
        doc.addEventListener("pointerdown", hideTip, true);
        doc.addEventListener("scroll", hideTip, true);
        window.addEventListener("blur", hideTip);
        // Fallback de imagens (data-fb="remove|hide|src:URL|text:AB")
        doc.addEventListener("error", (e) => {
            const img = e.target;
            if (!img || img.tagName !== "IMG" || !img.hasAttribute("data-fb")) return;
            const fb = img.getAttribute("data-fb");
            img.removeAttribute("data-fb");
            if (fb === "remove") img.remove();
            else if (fb === "hide") img.style.visibility = "hidden";
            else if (fb.startsWith("src:")) img.src = fb.slice(4);
            else if (fb.startsWith("text:")) {
                const p = img.parentElement;
                if (p) p.textContent = fb.slice(5);
            }
        }, true);
    }
    // ---- 8. Modal Principal e Sistema de Abas ----
    const tabDefs = [];
    const tabButtons = {};
    const tabsBar = mk("div", { className: "dt-tabs" });
    const modalBody = mk("div", { id: "dt-body" });
    let currentTab = "geral";
    function switchTab(id) {
        currentTab = id;
        hideTip();
        for (const sel of [...openSelects]) sel.close();
        Object.entries(tabButtons).forEach(([k, btn]) => btn.classList.toggle("active", k === id));
        const def = tabDefs.find((t) => t.id === id) || tabDefs[0];
        if (!def) return;
        modalBody.innerHTML = "";
        modalBody.appendChild(def.el);
        if (def.onOpen) def.onOpen();
    }
    function registerTab({ id, label, icon: iconName, el, onOpen }) {
        const idx = tabDefs.findIndex((t) => t.id === id);
        const entry = { id, label, icon: iconName, el, onOpen };
        const renderLabel = (btn) => {
            if (iconName) btn.innerHTML = `${icon(iconName, 14)}<span>${esc(label)}</span>`;
            else btn.textContent = label;

            if (idx >= 0) {
                tabDefs[idx] = entry;
                renderLabel(tabButtons[id]);
            } else {
                tabDefs.push(entry);
                const btn = mk("button", { className: "dt-tab" + (tabDefs.length === 1 ? " active" : ""), type: "button" });
                renderLabel(btn);
                btn.onclick = () => switchTab(id);
                tabButtons[id] = btn;
                tabsBar.appendChild(btn);
            }
            if (currentTab === id) switchTab(id);

            if (TW.tabGeralContent) {
                registerTab({
                    id: "geral",
                    label: "Geral",
                    el: TW.tabGeralContent,
                });
            }
            const closeBtn = mk("button", { id: "dt-close", title: "Fechar" }, ["×"]);
            const header = mk("div", { id: "dt-header" }, [
                mk("div", { className: "dt-head-top" }, [
                    mk("h2", {}, [mkGear(), mk("span", {}, ["TacyWeb"])]),
                    closeBtn,
                ]),
                tabsBar,
            ]);
            const modal = mk("div", { id: "dt-modal" }, [header, modalBody]);
            const overlay = mk("div", { id: "dt-overlay" }, [modal]);
            doc.body.appendChild(overlay);
            getJobsRoot();
            const openModal = (ev) => {
                if (ev) {
                    ev.preventDefault();
                    ev.stopPropagation();
                }
                if (!overlay.isConnected) doc.body.appendChild(overlay);
                hideTip();
                for (const sel of [...openSelects]) sel.close();
                overlay.classList.add("open");
                const def = tabDefs.find((t) => t.id === currentTab) || tabDefs[0];
                if (def) {
                    if (!modalBody.contains(def.el)) {
                        modalBody.innerHTML = "";
                        modalBody.appendChild(def.el);
                    }
                    if (def.onOpen) def.onOpen();
                }
            };
            const closeModal = () => {
                hideTip();
                for (const sel of [...openSelects]) sel.close();
                overlay.classList.remove("open");
            };
            closeBtn.onclick = closeModal;
            overlay.onclick = (ev) => {
                if (ev.target === overlay) closeModal();
            };
            // Fecha com Escape apenas se não houver submodal de confirmação nem select aberto
            window.addEventListener("keydown", (e) => {
                if (e.key !== "Escape" || !overlay.classList.contains("open")) return;
                if (doc.getElementById("dt-modalbg") || doc.querySelector(".dt-dd")) return;
                closeModal();
            });
            // Exporta no namespace global TW
            TW.overlay = overlay;
            TW.modal = modal;
            TW.registerTab = registerTab;
            TW.switchTab = switchTab;
            TW.openModal = openModal;
            TW.closeModal = closeModal;
            TW.getCurrentTab = () => currentTab;
            // Novos helpers exportados (iguais aos do DiscordUtils)
            TW.icon = icon;
            TW.esc = esc;
            TW.toast = toast;
            TW.confirm = confirmModal;
            TW.select = createSelect;
            TW.jobs = jobs;
            TW.startJob = startJob;
            TW.runJob = runJob;
        }}})();