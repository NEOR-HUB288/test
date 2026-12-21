(() => {
    const TW = (window.TW = window.TW || {});
    const doc = document;

    const sl = (ms) => new Promise((r) => setTimeout(r, ms));
    const slCancel = async (ms, ctx) => {
        const end = Date.now() + ms;
        while (Date.now() < end) {
            if (ctx && ctx.cancelled) return;
            await sl(Math.min(250, end - Date.now()));
        }
    };

    const el = (tag, props = {}, kids = []) => {
        const n = doc.createElement(tag);
        Object.assign(n, props);
        for (const c of [].concat(kids)) {
            if (c == null) continue;
            n.appendChild(typeof c === "string" ? doc.createTextNode(c) : c);
        }
        return n;
    };

    const esc = (s) =>
        String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[c]));

    const initials = (name) =>
        (name || "?")
            .replace(/[^\w]/g, " ")
            .trim()
            .split(/\s+/)
            .map((w) => w[0])
            .join("")
            .slice(0, 2)
            .toUpperCase() || "?";

    // --- Dicionário completo de ícones SVG ---
    const P = {
        gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l-.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
        user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
        grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
        chat: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8z"/>',
        x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
        trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
        userMinus: '<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="23" y1="11" x2="17" y2="11"/>',
        door: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
        bellOff: '<path d="M13.73 21a2 2 0 0 1-3.46 0"/><path d="M18.63 13A17.89 17.89 0 0 1 18 8"/><path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14"/><path d="M18 8a6 6 0 0 0-9.33-5"/><line x1="1" y1="1" x2="23" y2="23"/>',
        search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
        refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
        link: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
        calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
        mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,6 12,13 2,6"/>',
        shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
        hash: '<line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/>',
        eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>',
        alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
        wand: '<path d="M15 4V2"/><path d="M15 16v-2"/><path d="M8 9h2"/><path d="M20 9h2"/><path d="M17.8 11.8L19 13"/><path d="M15 9h0"/><path d="M17.8 6.2L19 5"/><path d="M3 21l9-9"/><path d="M12.2 6.2L11 5"/>',
        zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
        droplet: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
        sparkles: '<path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z"/><path d="M19 15l.7 2.1L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.9z"/>',
        rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
        compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
        play: '<polygon points="5 3 19 12 5 21 5 3"/>',
        check: '<polyline points="20 6 9 17 4 12"/>',
        info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
        clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
        bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
        pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
        list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
        chevron: '<polyline points="6 9 12 15 18 9"/>'
    };

    const icon = (name, size = 18) =>
        `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[name] || ""}</svg>`;

    const mkGear = () => {
        const svgNS = "http://w3.org";
        const svg = doc.createElementNS(svgNS, "svg");
        svg.setAttribute("width", "20");
        svg.setAttribute("height", "20");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("fill", "currentColor");
        const path = doc.createElementNS(svgNS, "path");
        path.setAttribute(
            "d",
            "M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"
        );
        svg.appendChild(path);
        return svg;
    };

    // --- Notificações Flutuantes (Toasts) ---
    const TOAST_KIND = {
        ok: { c: "#3ba55d", b: "rgba(59,165,93,.18)", i: "check", t: "Tudo certo" },
        err: { c: "#ed4245", b: "rgba(237,66,69,.18)", i: "alert", t: "Erro" },
        inf: { c: "#5865F2", b: "rgba(88,101,242,.18)", i: "info", t: "Aviso" },
        warn: { c: "#e0913a", b: "rgba(224,145,58,.18)", i: "alert", t: "Atenção" }
    };

    let toastRoot = null;
    function toastsRoot() {
        if (!toastRoot || !toastRoot.isConnected) {
            toastRoot = doc.getElementById("du-toasts") || el("div", { id: "du-toasts" });
            if (!toastRoot.isConnected) doc.body.appendChild(toastRoot);
        }
        return toastRoot;
    }

    function toast(msg, type = "ok", title) {
        const k = TOAST_KIND[type] || TOAST_KIND.ok;
        const life = type === "err" ? 7000 : 4800;
        const t = el("div", { className: "du-toast" });
        t.style.setProperty("--tc", k.c);
        t.style.setProperty("--tcb", k.b);
        t.innerHTML = `<span class="ti">${icon(k.i, 19)}</span>
          <div class="tc"><div class="tt">${esc(title || k.t)}</div><div class="tm">${esc(msg)}</div></div>
          <button class="tx" title="Fechar">${icon("x", 13)}</button>
          <div class="tbar" style="animation-duration:${life}ms"></div>`;
        const root = toastsRoot();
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
    function copy(text) {
        try {
            if (window.DiscordNative?.clipboard?.copy) window.DiscordNative.clipboard.copy(String(text));
            else navigator.clipboard.writeText(String(text));
            toast("Copiado");
        } catch (_) {
            toast("Falha ao copiar", "err");
        }
    }
    // --- Modal de Confirmação ---
    function duConfirm({ title, message, danger, confirmLabel = "Confirmar", cancelLabel = "Cancelar", requireCheck }) {
        return new Promise((resolve) => {
            const bg = el("div", { id: "du-modalbg" });
            bg.innerHTML = `
  <div id="du-modal">
    <div class="mi ${danger ? "danger" : ""}">${icon(danger ? "alert" : "shield", 22)}</div>
    <div class="mt">${esc(title)}</div>
    <div class="mm">${esc(message).replace(/\n/g, "<br>")}</div>
    ${requireCheck ? `<label class="du-check"><input type="checkbox" id="du-chk"> ${esc(requireCheck)}</label>` : ""}
    <div class="macts">
      <button class="du-btn cancel">${esc(cancelLabel)}</button>
      <button class="du-btn ${danger ? "red" : "acc"} ok" ${requireCheck ? "disabled" : ""}>${esc(confirmLabel)}</button>
    </div>
  </div>
`;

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
            (requireCheck ? bg.querySelector(".du-cb") : bg.querySelector(".cancel")).focus();
        });
    }
    // --- Select Personalizado ---
    const openSelects = new Set();
    function duSelect(options, value) {
        let cur = options.some((o) => o.value === value) ? value : options[0].value;
        const btn = el("button", { className: "du-sel", type: "button" });
        btn.innerHTML = `<span class="sv"></span><span class="chev">${icon("chevron", 16)}</span>`;
        const sv = btn.querySelector(".sv");
        const paint = () => {
            sv.textContent = (options.find((o) => o.value === cur) || options[0]).label;
        };
        paint();
        let dd = null;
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
            close: () => close()
        };
        const outside = (e) => {
            if (dd && !dd.contains(e.target) && !btn.contains(e.target)) close();
        };
        const onScroll = (e) => {
            if (dd && !dd.contains(e.target)) close();
        };
        function close() {
            if (!dd) return;
            const d = dd;
            dd = null;
            openSelects.delete(api);
            btn.classList.remove("open");
            d.classList.remove("on");
            setTimeout(() => d.remove(), 120);
            doc.removeEventListener("pointerdown", outside, true);
            doc.removeEventListener("scroll", onScroll, true);
            window.removeEventListener("resize", close);
        }
        function choose(v) {
            const changed = v !== cur;
            cur = v;
            paint();
            close();
            if (changed && api.onchange) api.onchange(cur);
        }
        function open() {
            if (dd) {
                close();
                return;
            }
            dd = el("div", { className: "du-dd" });
            options.forEach((o) => {
                const n = el("div", { className: "du-opt" + (o.value === cur ? " sel" : "") });
                n.innerHTML = `<span>${esc(o.label)}</span><span class="ck">${icon("check", 14)}</span>`;
                n.onclick = () => choose(o.value);
                dd.appendChild(n);
            });
            doc.body.appendChild(dd);
            const r = btn.getBoundingClientRect();
            dd.style.width = r.width + "px";
            dd.style.left = r.left + "px";
            const h = dd.offsetHeight;
            const below = window.innerHeight - r.bottom;
            dd.style.top = (below >= h + 8 || below >= r.top ? r.bottom + 6 : Math.max(6, r.top - h - 6)) + "px";
            btn.classList.add("open");
            openSelects.add(api);
            requestAnimationFrame(() => dd && dd.classList.add("on"));
            doc.addEventListener("pointerdown", outside, true);
            doc.addEventListener("scroll", onScroll, true);
            window.addEventListener("resize", close);
        }
        btn.addEventListener("click", open);
        return api;
    }
    // --- Fila de Tarefas em Segundo Plano (Jobs) ---
    const jobs = [];
    let jobSeq = 0;
    let jobsEl = null;
    function jobsRoot() {
        if (!jobsEl || !jobsEl.isConnected) {
            jobsEl = doc.getElementById("du-jobs") || el("div", { id: "du-jobs" });
            if (!jobsEl.isConnected) doc.body.appendChild(jobsEl);
        }
        return jobsEl;
    }
    const fmtDur = (ms) => {
        const s = Math.max(1, Math.round(ms / 1000));
        if (s < 60) return $; { s } s;
        const m = Math.round(s / 60);
        if (m < 60) return $; { m } min;
        const h = Math.floor(m / 60), r = m % 60;
        return r ? $ : { h }; $: { r } min: $: { h } h;
    };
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
    function paintJobs() {
        const root = jobsRoot();
        root.classList.toggle("on", jobs.length > 0);
        for (const j of jobs) {
            if (!j.node || !j.node.isConnected) {
                j.node = el("div", { className: "du-job" });
                j.node.innerHTML = `<div class="jh"><span class="ji">${icon(j.icon, 15)}</span><div class="jt"></div><button class="jx" title="Cancelar">${icon("x", 14)}</button></div><div class="jbar"><div class="jfill ind"></div></div><div class="jm"><div class="js"></div><div class="je"></div></div>`;
                j.node.querySelector(".jx").onclick = () => {
                    j.cancelled = true;
                    j.status = "Cancelando…";
                    if (j.onCancel) try { j.onCancel(); } catch (_) { }
                    paintJobs();
                };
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
            samples: []
        };
        j.update = (done, total, st) => {
            j.done = done;
            j.total = total;
            if (st != null) j.status = st;
            const now = Date.now();
            if (j.samples.length && done < j.samples[j.samples.length - 1].d) j.samples.length = 0;
            if (!j.samples.length || j.samples[j.samples.length - 1].d !== done) j.samples.push({ t: now, d: done });
            while (j.samples.length > 2 && now - j.samples[0].t > 120000) j.samples.shift();
            paintJobs();
        };
        j.note = (st) => {
            j.status = st;
            paintJobs();
        };
        j.end = () => {
            const i = jobs.indexOf(j);
            if (i >= 0) jobs.splice(i, 1);
            if (j.node) {
                j.node.remove();
                j.node = null;
            }
            paintJobs();
        };
        jobs.push(j);
        paintJobs();
        return j;
    }
    function runJob(title, iconName, status, fn) {
        const j = startJob(title, iconName, status);
        (async () => {
            try {
                await fn(j);
            } catch (e) {
                toast(e && e.message ? e.message : String(e), "err", title);
            } finally {
                j.end();
            }
        })();
        return j;
    }
    // --- Dicas Personalizadas (Tooltips) & Fallback de Imagens ---
    const TIP_ROOTS = "#du-panel,#du-modalbg,#du-jobs,#du-toasts";
    let tipEl = null, tipTarget = null, tipTimer = null;
    function initHelpers() {
        if (initHelpers.done) return;
        initHelpers.done = true;
        doc.addEventListener("mouseover", (e) => {
            const tg = e.target?.closest ? e.target : null;
            const root = tg && tg.closest(TIP_ROOTS);
            let t = root ? tg.closest("[title],[data-du-tip]") : null;
            if (t && !root.contains(t)) t = null;
            if (t && t.hasAttribute("title")) {
                const v = t.getAttribute("title");
                t.removeAttribute("title");
                if (v) t.setAttribute("data-du-tip", v);
            }
            if (t === tipTarget) return;
            clearTimeout(tipTimer);
            tipTarget = null;
            if (tipEl) tipEl.classList.remove("on");
            if (!t || !t.getAttribute("data-du-tip")) return;
            tipTarget = t;
            tipTimer = setTimeout(() => {
                if (tipTarget !== t || !t.isConnected) return;
                if (!tipEl || !tipEl.isConnected) {
                    tipEl = doc.getElementById("du-tip") || el("div", { id: "du-tip" });
                    if (!tipEl.isConnected) doc.body.appendChild(tipEl);
                }
                tipEl.textContent = t.getAttribute("data-du-tip");
                tipEl.classList.add("on");
                const r = t.getBoundingClientRect();
                let x = r.left + r.width / 2 - tipEl.offsetWidth / 2;
                let y = r.top - tipEl.offsetHeight - 8;
                if (y < 6) y = r.bottom + 8;
                x = Math.max(6, Math.min(window.innerWidth - tipEl.offsetWidth - 6, x));
                tipEl.style.left = x + "px";
                tipEl.style.top = y + "px";
            }, 350);
        }, true);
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
    initHelpers();
    // Exporta tudo no namespace global TW
    TW.doc = doc;
    TW.el = el;
    TW.mk = el;
    TW.esc = esc;
    TW.initials = initials;
    TW.sl = sl;
    TW.slCancel = slCancel;
    TW.icon = icon;
    TW.mkGear = mkGear;
    TW.toast = toast;
    TW.copy = copy;
    TW.duConfirm = duConfirm;
    TW.duSelect = duSelect;
    TW.openSelects = openSelects;
    TW.jobs = jobs;
    TW.startJob = startJob;
    TW.runJob = runJob;
    TW.jobEta = jobEta;
    TW.fmtDur = fmtDur;
    TW.hideTip = () => {
        clearTimeout(tipTimer);
        tipTarget = null;
        if (tipEl) tipEl.classList.remove("on");
    };
})();