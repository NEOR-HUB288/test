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
    createSvgEl = () => document.createElementNS("http://www.w3.org/2000/svg", "svg"),
    fmtDur = (ms) => Math.max(1, Math.round(ms / 1000)) + "s",
    toast = () => {}
} = TW || {};

    // ---- 1. Modal de Confirmação ----
    function confirmModal({ title, message, danger, confirmLabel = "Confirmar", cancelLabel = "Cancelar", requireCheck }) {
        return new Promise((resolve) => {
            const cancelBtn = mk("button", { className: "dt-cbtn cancel", type: "button" }, [cancelLabel]);
            const okBtn = mk("button", {
                className: "dt-cbtn " + (danger ? "red" : "acc") + " ok",
                type: "button"
            }, [confirmLabel]);
            if (requireCheck) okBtn.disabled = true;

            const boxChildren = [
                mk("div", { className: "mi" + (danger ? " danger" : "") }, [createSvgEl(danger ? "alert" : "shield", 22)]),
                mk("div", { className: "mt" }, [String(title || "")]),
                mk("div", { className: "mm" }, [String(message || "")])
            ];

            let chkInput = null;
            if (requireCheck) {
                chkInput = mk("input", { type: "checkbox", className: "dt-cb" });
                chkInput.onchange = (e) => { okBtn.disabled = !e.target.checked; };
                boxChildren.push(mk("label", { className: "mchk" }, [chkInput, mk("span", {}, [String(requireCheck)])]));
            }

            boxChildren.push(mk("div", { className: "macts" }, [cancelBtn, okBtn]));
            const box = mk("div", { id: "dt-confirm" }, boxChildren);
            const bg = mk("div", { id: "dt-modalbg" }, [box]);
            doc.body.appendChild(bg);
            requestAnimationFrame(() => bg.classList.add("on"));

            let settled = false;
            const onKey = (e) => {
                if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); done(false); }
                else if (e.key === "Enter" && !okBtn.disabled && !(e.target && e.target.classList && e.target.classList.contains("cancel"))) {
                    e.preventDefault(); e.stopPropagation(); done(true);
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
            cancelBtn.onclick = () => done(false);
            okBtn.onclick = () => done(true);
            bg.onclick = (e) => { if (e.target === bg) done(false); };
            (chkInput || cancelBtn).focus();
        });
    }

    // ---- 2. Select Customizado ----
    const openSelects = new Set();
    function createSelect(options, value) {
        let cur = options.some((o) => o.value === value) ? value : options[0].value;
        const sv = mk("span", { className: "sv" });
        const chev = mk("span", { className: "chev" }, [createSvgEl("chevron", 16)]);
        const btn = mk("button", { className: "dt-sel", type: "button" }, [sv, chev]);
        btn.setAttribute("aria-haspopup", "listbox");
        btn.setAttribute("aria-expanded", "false");

        const paint = () => {
            const found = options.find((o) => o.value === cur) || options[0];
            sv.textContent = found ? found.label : "";
        };
        paint();

        let dd = null, hl = -1;
        const api = {
            el: btn,
            onchange: null,
            get value() { return cur; },
            set value(v) { if (options.some((o) => o.value === v)) { cur = v; paint(); } },
            close: () => close()
        };

        const outside = (e) => { if (dd && !dd.contains(e.target) && !btn.contains(e.target)) close(); };
        const onScroll = (e) => { if (dd && !dd.contains(e.target)) close(); };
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
            const d = dd; dd = null;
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
            cur = v; paint(); close(); btn.focus();
            if (changed && api.onchange) api.onchange(cur);
        }

        function open() {
            if (dd) { close(); return; }
            dd = mk("div", { className: "dt-dd" });
            dd.setAttribute("role", "listbox");
            options.forEach((o, i) => {
                const n = mk("div", { className: "dt-opt" + (o.value === cur ? " sel" : "") }, [
                    mk("span", {}, [o.label]),
                    mk("span", { className: "ck" }, [createSvgEl("check", 14)])
                ]);
                n.setAttribute("role", "option");
                n.setAttribute("aria-selected", String(o.value === cur));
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
            if (!dd && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); open(); }
        });
        return api;
    }

    // ---- 3. Jobs em Segundo Plano ----
    const jobs = [];
    let jobSeq = 0, jobsEl = null, jobsPaintQueued = false;

    function getJobsRoot() {
        if (!jobsEl || !jobsEl.isConnected) {
            jobsEl = doc.getElementById("du-jobs") || mk("div", { id: "du-jobs" });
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
        return "~" + txt + " " + (txt === "1s" || txt === "1 min" ? "restante" : "restantes");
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
                    const cancelJobBtn = mk("button", { className: "jx", title: "Cancelar", type: "button" }, [createSvgEl("x", 14)]);
                    cancelJobBtn.onclick = () => cancelJob(j);
                    j.node = mk("div", { className: "dt-job" }, [
                        mk("div", { className: "jh" }, [
                            mk("span", { className: "ji" }, [createSvgEl(j.icon, 15)]),
                            mk("div", { className: "jt" }),
                            cancelJobBtn
                        ]),
                        mk("div", { className: "jbar" }, [mk("div", { className: "jfill ind" })]),
                        mk("div", { className: "jm" }, [
                            mk("div", { className: "js" }),
                            mk("div", { className: "je" })
                        ])
                    ]);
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
        try { if (j.onCancel) j.onCancel(); } catch (_) { }
        paintJobs();
    }
    function startJob(title, iconName, status) {
        const j = {
            id: ++jobSeq, title, icon: iconName || "zap", done: 0, total: 0,
            status: status || "Iniciando…", cancelled: false, node: null, samples: []
        };
        j.update = (done, total, st) => { j.done = done; j.total = total; if (st != null) j.status = st; trackJobRate(j); paintJobs(); };
        j.note = (st) => { j.status = st; paintJobs(); };
        j.end = () => { const i = jobs.indexOf(j); if (i >= 0) jobs.splice(i, 1); if (j.node) { j.node.remove(); j.node = null; } paintJobs(); };
        jobs.push(j);
        paintJobs();
        return j;
    }
    function runJob(title, iconName, status, fn) {
        const j = startJob(title, iconName, status);
        (async () => {
            try { await fn(j); }
            catch (e) { toast && toast(e && e.message ? e.message : String(e), "err", title); }
            finally { j.end(); }
        })();
        return j;
    }
    setInterval(() => { if (jobs.length) paintJobs(); }, 5000);
    // ---- 4. Tooltips e Fallback de Imagens ----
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
        doc.addEventListener("mouseout", (e) => {
            if (tipTarget && (!e.relatedTarget || !tipTarget.contains(e.relatedTarget))) hideTip();
        }, true);
        doc.addEventListener("error", (e) => {
            const img = e.target;
            if (!img || img.tagName !== "IMG" || !img.hasAttribute("data-fb")) return;
            const fb = img.getAttribute("data-fb");
            img.removeAttribute("data-fb");
            if (fb === "remove") img.remove();
            else if (fb === "hide") img.style.visibility = "hidden";
            else if (fb.startsWith("src:")) img.src = fb.slice(4);
            else if (fb.startsWith("text:")) { const p = img.parentElement; if (p) p.textContent = fb.slice(5); }
        }, true);
    }
    // ---- Exportações no TW ----
    TW.confirm = confirmModal;
    TW.confirmModal = confirmModal;
    TW.select = createSelect;
    TW.createSelect = createSelect;
    TW.openSelects = openSelects;
    TW.jobs = jobs;
    TW.startJob = startJob;
    TW.runJob = runJob;
    TW.jobEta = jobEta;
    TW.hideTip = hideTip;
})();
