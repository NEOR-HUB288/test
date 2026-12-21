(() => {
    const TW = (window.TW = window.TW || {});
    const { sl, slCancel } = TW;

    const API = "https://discord.com";
    const CDN = "https://discordapp.com";

    // --- Captura de Token e X-Super-Properties ---
    function looksLikeToken(t) {
        if (typeof t !== "string") return false;
        const s = t.replace(/^Bearer\s+/i, "").replace(/^Bot\s+/i, "").replace(/^"|"$/g, "").trim();
        return s.length > 40 && (s.includes(".") || s.startsWith("mfa."));
    }

    let _tok = null;
    let _sp = null;

    (function hookAuth() {
        try {
            const of = window.fetch;
            if (typeof of === "function" && !of.__twHooked) {
                const w = function () {
                    try {
                        const h = arguments[1] && arguments[1].headers;
                        if (h) {
                            const pick = (k) =>
                                typeof h.get === "function"
                                    ? h.get(k)
                                    : h[k] !== undefined
                                        ? h[k]
                                        : h[k.toLowerCase()];
                            const a = pick("Authorization") || pick("authorization");
                            if (looksLikeToken(a)) {
                                _tok = String(a).replace(/^Bearer\s+/i, "").replace(/^Bot\s+/i, "").replace(/^"|"$/g, "").trim();
                            }
                            const s = pick("X-Super-Properties") || pick("x-super-properties");
                            if (s) _sp = String(s);
                        }
                    } catch (_) { }
                    return of.apply(this, arguments);
                };
                w.__twHooked = true;
                window.fetch = w;
            }
        } catch (_) { }

        try {
            const sh = XMLHttpRequest.prototype.setRequestHeader;
            if (!sh.__twHooked) {
                const w = function (k, v) {
                    try {
                        const n = String(k);
                        if (/^authorization$/i.test(n) && looksLikeToken(v)) {
                            _tok = String(v).replace(/^Bearer\s+/i, "").replace(/^Bot\s+/i, "").replace(/^"|"$/g, "").trim();
                        } else if (/^x-super-properties$/i.test(n) && v) {
                            _sp = String(v);
                        }
                    } catch (_) { }
                    return sh.apply(this, arguments);
                };
                w.__twHooked = true;
                XMLHttpRequest.prototype.setRequestHeader = w;
            }
        } catch (_) { }
    })();

    // --- Buscador de Módulos Webpack ---
    let wpReq = null;
    function getRequire() {
        if (wpReq && wpReq.c) return wpReq;
        const chunk = window.webpackChunkdiscord_app || window.webpackChunkdiscord || window.webpackChunk;
        try {
            if (chunk && typeof chunk.push === "function") {
                chunk.push([[Symbol("TacyWeb")], {}, (r) => { wpReq = r; }]);
            }
        } catch (_) { }
        return wpReq && wpReq.c ? wpReq : null;
    }

    function candidatesOf(exp) {
        const out = [];
        for (const key of [null, "default", "Z", "ZP", "YY", "Y"]) {
            let c;
            try { c = key === null ? exp : exp[key]; } catch (_) { continue; }
            if (c && (typeof c === "object" || typeof c === "function")) out.push(c);
        }
        return out;
    }

    function find(filter) {
        const req = getRequire();
        if (!req || !req.c) return null;
        for (const id in req.c) {
            let exp;
            try { exp = req.c[id] && req.c[id].exports; } catch (_) { continue; }
            if (!exp || exp === window || exp === document) continue;
            for (const c of candidatesOf(exp)) {
                try { if (filter(c)) return c; } catch (_) { }
            }
        }
        return null;
    }

    const findByProps = (...p) =>
        find((c) => p.every((k) => { try { return typeof c[k] !== "undefined"; } catch (_) { return false; } }));

    const findByMethods = (...p) =>
        find((c) => p.every((k) => { try { return typeof c[k] === "function"; } catch (_) { return false; } }));

    function getToken() {
        if (looksLikeToken(_tok)) return _tok;
        try {
            const a = findByProps("getToken", "getId") || findByProps("getToken");
            if (a && typeof a.getToken === "function") {
                const t = a.getToken();
                if (looksLikeToken(t)) return (_tok = String(t).replace(/^"|"$/g, ""));
            }
        } catch (_) { }

        let f = null;
        try {
            find((c) => {
                if (typeof c.getToken === "function") {
                    try {
                        const t = c.getToken();
                        if (looksLikeToken(t)) { f = t; return true; }
                    } catch (_) { }
                }
                return false;
            });
        } catch (_) { }
        if (f) return (_tok = String(f).replace(/^"|"$/g, ""));

        for (const s of [() => localStorage, () => sessionStorage]) {
            try {
                const ls = s();
                const t = ls.getItem("token") || ls.getItem("Token");
                if (t) {
                    const v = String(t).replace(/^"|"$/g, "");
                    if (looksLikeToken(v)) return (_tok = v);
                }
            } catch (_) { }
        }
        return null;
    }

    const findRestAPI = () =>
        findByProps("getAPIBaseURL", "get") || findByProps("get", "post", "put", "patch", "del");

    function superProps() {
        if (_sp) return _sp;
        try {
            const m = findByProps("getSuperPropertiesBase64");
            if (m) {
                const v = m.getSuperPropertiesBase64();
                if (v) return (_sp = String(v));
            }
        } catch (_) { }
        try {
            const m = findByProps("getSuperProperties");
            if (m) {
                const v = m.getSuperProperties();
                if (v) return (_sp = btoa(JSON.stringify(v)));
            }
        } catch (_) { }
        return null;
    }

    // --- Requisições Diretas & Rate Limit ---
    async function req(path, opts = {}) {
        const method = (opts.method || "GET").toUpperCase();
        const token = getToken();
        if (token) {
            const headers = { Authorization: token };
            if (opts.json !== undefined) headers["Content-Type"] = "application/json";
            const sp = superProps();
            if (sp) headers["X-Super-Properties"] = sp;
            if (opts.headers) Object.assign(headers, opts.headers);

            const res = await fetch(API + path, {
                method,
                headers,
                body: opts.json !== undefined ? JSON.stringify(opts.json) : undefined,
                cache: "no-store"
            });
            let data = null;
            try { data = await res.json(); } catch (_) { }
            let retryAfter = null;
            try {
                const h = res.headers.get("retry-after");
                if (h != null && h !== "" && isFinite(Number(h))) retryAfter = Number(h);
            } catch (_) { }
            return { ok: res.ok, status: res.status, data, retryAfter };
        }
        try {
            const rest = findRestAPI();
            if (rest && method === "GET" && rest.get) {
                const r = await rest.get({ url: path });
                const st = r.status ?? 200;
                return { ok: st >= 200 && st < 300, status: st, data: r.body !== undefined ? r.body : r };
            }
        } catch (_) { }
        throw new Error("Token indisponível — aguarde o Discord carregar.");
    }

    function limiter(start = 420, min = 220, max = 6000) {
        return {
            d: start,
            min,
            max,
            s: 0,
            ok() {
                if (++this.s >= 3) {
                    this.s = 0;
                    this.d = Math.max(this.min, Math.round(this.d * 0.8));
                }
            },
            hit() {
                this.s = 0;
                this.d = Math.min(this.max, Math.round(this.d * 1.5) + 100);
            }
        };
    }

    const GLOBAL_RL = { until: 0 };
    async function reqRL(path, opts, ctx, lim) {
        for (let attempt = 0; attempt < 80; attempt++) {
            if (ctx && ctx.cancelled) return { ok: false, status: 0, data: null, cancelled: true };
            const wait = GLOBAL_RL.until - Date.now();
            if (wait > 0) {
                await slCancel(Math.min(wait, 30000), ctx);
                continue;
            }
            let r;
            try { r = await req(path, opts); } catch (_) { await slCancel(1500, ctx); continue; }
            if (r.status === 429) {
                const d = r.data || {};
                const raw = d.retry_after != null ? d.retry_after : (d.retryAfter != null ? d.retryAfter : r.retryAfter);
                let ra = raw == null ? NaN : Number(raw);
                if (!isFinite(ra) || ra < 0) ra = r.data ? 1 : 30;
                const ms = Math.min(60000, Math.round(ra > 1000 ? ra : ra * 1000) + 300);
                if (lim) lim.hit();
                if (d.global || !r.data) GLOBAL_RL.until = Date.now() + ms;
                if (ctx && ctx.note) ctx.note(`Limite atingido — retomando em ${Math.ceil(ms / 1000)}s…`);
                await slCancel(ms, ctx);
                continue;
            }
            if (r.status >= 500 && r.status < 600) {
                await slCancel(Math.min(15000, 1000 + attempt * 500), ctx);
                continue;
            }
            if (lim) lim.ok();
            return r;
        }
        return { ok: false, status: 429, data: null };
    }

    async function pool(items, size, worker, ctx) {
        let i = 0;
        const n = Math.max(1, Math.min(size, items.length));
        await Promise.all(
            new Array(n).fill(0).map(async () => {
                for (; ;) {
                    if (ctx && ctx.cancelled) return;
                    const idx = i++;
                    if (idx >= items.length) return;
                    try { await worker(items[idx], idx); } catch (_) { }
                }
            })
        );
    }
    // --- Stores, Cache, Snowflake & CDN Helpers ---
    const _sc = {};
    const store = (key, ...m) => (_sc[key] = sc[key] || findByMethods(...m));
    const Stores = {
        get user() { return store("user", "getCurrentUser", "getUser"); }
    };
    const currentUser = () => {
        try {
            const us = Stores.user;
            return us && us.getCurrentUser ? us.getCurrentUser() : null;
        } catch {
            return null;
        }
    };
    const DISCORD_EPOCH = 1420070400000;
    const snowStr = (id) => {
        try {
            return new Date(Number(BigInt(id) >> 22n) + DISCORD_EPOCH).toLocaleDateString("pt-BR", {
                day: "2-digit",
                month: "short",
                year: "numeric"
            });
        } catch (_) {
            return "—";
        }
    };
    const cache = {
        get(k) {
            try { return JSON.parse(localStorage.getItem("TacyWeb.cache." + k) || "null"); } catch { return null; }
        },
        set(k, v) {
            try { localStorage.setItem("TacyWeb.cache." + k, JSON.stringify(v)); } catch { }
        }
    };
    const settings = (window.TW_SETTINGS = window.TW_SETTINGS || {});
    const setSetting = (k, v) => {
        settings[k] = v;
        try { localStorage.setItem("TacyWeb.settings", JSON.stringify(settings)); } catch { }
    };
    try {
        Object.assign(settings, JSON.parse(localStorage.getItem("TacyWeb.settings") || "{}"));
    } catch { }

    const defAvatar = (id) => `${CDN}/embed/avatars/${Number(BigInt(id) >> 22n) % 6}.png`;

    const avatarUrl = (id, hash, s = 128, anim = true) =>
        !hash ? defAvatar(id) : `${CDN}/avatars/${id}/${hash}.${anim && hash.startsWith("a_") ? "gif" : "png"}?size=${s}`;

    const bannerUrl = (id, hash, s = 600) =>
        !hash ? "" : `${CDN}/banners/${id}/${hash}.${hash.startsWith("a_") ? "gif" : "png"}?size=${s}`;

    const iconUrl = (gid, hash, s = 96, anim = true) =>
        !hash ? "" : `${CDN}/icons/${gid}/${hash}.${anim && hash.startsWith("a_") ? "gif" : "png"}?size=${s}`;

    const tagBadgeUrl = (gid, badge) =>
        !gid || !badge ? "" : `${CDN}/guild-tag-badges/${gid}/${badge}.png?size=48`;

    const badgeIconUrl = (b) => b.simple_icon_url || (b.icon ? `${CDN}/badge-icons/${b.icon}.png` : "");

    // --- Carregadores de Dados da Conta ---
    async function loadProfile() {
        const cached = cache.get("profile");
        const me = await req("/users/@me").catch(() => null);
        let user = me && me.ok && me.data ? me.data : cached;
        if (!user) return null;
        try {
            const pr = await req(
                `/users/${user.id}/profile?type=popout&with_mutual_guilds=false&with_mutual_friends=false&with_mutual_friends_count=false`
            );

            if (pr.ok && pr.data) {
                user = {
                    ...user,
                    badges: pr.data.badges || [],
                    connected_accounts: pr.data.connected_accounts || []
                };
                if (pr.data.user) {
                    user.banner = user.banner || pr.data.user.banner;
                    user.primary_guild = pr.data.user.primary_guild || user.primary_guild;
                }
            }
        } catch (_) { }
        cache.set("profile", user);
        return user;
    }
    async function loadFriends() {
        const r = await req("/users/@me/relationships").catch(() => null);
        if (r && r.ok && Array.isArray(r.data)) {
            const fr = r.data.filter((x) => x.type === 1);
            cache.set("friends", fr);
            return fr;
        }
        return cache.get("friends") || [];
    }
    async function loadGuilds() {
        const r = await req("/users/@me/guilds?limit=200&with_counts=true").catch(() => null);
        if (r && r.ok && Array.isArray(r.data)) {
            cache.set("guilds", r.data);
            return r.data;
        }
        return cache.get("guilds") || [];
    }
    async function loadDMs() {
        const r = await req("/users/@me/channels").catch(() => null);
        if (r && r.ok && Array.isArray(r.data)) {
            return r.data.filter((c) => c.type === 1 || c.type === 3);
        }
        return [];
    }
    async function resolveMe() {
        const u = currentUser();
        if (u && u.id) return u.id;
        const r = await req("/users/@me").catch(() => null);
        return r && r.ok && r.data && r.data.id ? r.data.id : null;
    }
    // Exporta no namespace global TW
    Object.assign(TW, {
        API,
        CDN,
        getRequire,
        find,
        findByProps,
        findByMethods,
        getToken,
        findRestAPI,
        superProps,
        req,
        reqRL,
        limiter,
        pool,
        Stores,
        currentUser,
        snowStr,
        cache,
        settings,
        setSetting,
        defAvatar,
        avatarUrl,
        bannerUrl,
        iconUrl,
        tagBadgeUrl,
        badgeIconUrl,
        loadProfile,
        loadFriends,
        loadGuilds,
        loadDMs,
        resolveMe
    });
})();