(() => {
    const TW = (window.TW = window.TW || {});
    const { doc, mk } = TW;

    const CDN = "https://discordapp.com";
    const API = "https://discord.com";
    const DISCORD_EPOCH = 1420070400000;

    const oldPanelStyle = doc.getElementById("tw-panel-ui-style");
    if (oldPanelStyle) oldPanelStyle.remove();

    // ---- 1. Estilos da aba Painel ----
    const style = doc.createElement("style");
    style.id = "tw-panel-ui-style";
    style.textContent = [
        ".tw-pf-banner{height:100px;margin:-14px -14px 0;background:linear-gradient(135deg,#5865F2,#8b5cf6);background-size:cover;background-position:center}",
        ".tw-pf-av{width:80px;height:80px;border-radius:50%;border:5px solid #0b0b0f;background:#1b1b23;overflow:hidden;margin:-42px 0 0 2px;position:relative;z-index:1}",
        ".tw-pf-av img{width:100%;height:100%;object-fit:cover}",
        ".tw-pf-nm{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:19px;font-weight:800;color:#fff;margin-top:10px}",
        ".tw-pf-tag{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:#fff;background:#1b1b23;border:1px solid rgba(255,255,255,.07);padding:2px 7px;border-radius:6px}",
        ".tw-pf-tag img{width:14px;height:14px;border-radius:3px}",
        ".tw-pf-un{font-size:13px;color:#7d7d89;margin-top:3px}",
        ".tw-pf-badges{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0}",
        ".tw-pf-badges img{width:24px;height:24px}",
        ".tw-pf-nitro{font-size:10.5px;font-weight:700;color:#ffd9a0;background:rgba(224,145,58,.13);border:1px solid rgba(224,145,58,.3);padding:3px 9px;border-radius:20px}",
        ".tw-pf-nums{display:flex;gap:8px;margin:12px 0}",
        ".tw-pf-num{flex:1;text-align:center;background:#131319;border:1px solid rgba(255,255,255,.07);border-radius:10px;padding:10px 4px}",
        ".tw-pf-num .n{font-family:ui-monospace,Consolas,monospace;font-size:18px;font-weight:700;color:#fff}",
        ".tw-pf-num .l{font-size:10px;color:#7d7d89;text-transform:uppercase;letter-spacing:.4px;margin-top:2px}",
        ".tw-pf-sec{font-size:10.5px;text-transform:uppercase;letter-spacing:.7px;color:#7d7d89;margin:14px 0 8px;font-weight:700}",
        ".tw-pf-stat{display:flex;align-items:center;gap:11px;padding:9px 11px;margin:5px 0;background:#131319;border:1px solid rgba(255,255,255,.07);border-radius:10px}",
        ".tw-pf-stat .si{display:flex;color:#8b5cf6;flex:0 0 auto}",
        ".tw-pf-stat .sl{flex:0 0 auto;font-size:12px;color:#7d7d89}",
        ".tw-pf-stat .sv{flex:1;text-align:right;font-size:12.5px;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
        ".tw-pf-stat.click{cursor:pointer;transition:background .12s,border-color .12s}",
        ".tw-pf-stat.click:hover{background:rgba(255,255,255,.04);border-color:rgba(255,255,255,.14)}",
        ".tw-pf-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:10px;margin:6px 0;border:1px solid rgba(255,255,255,.07);border-radius:10px;background:#131319;color:#ececed;cursor:pointer;font-size:13px;font-weight:600;transition:background .12s,border-color .12s}",
        ".tw-pf-btn:hover{background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.14)}",
        ".tw-pf-hint{font-size:11px;color:#7d7d89;line-height:1.5;text-align:center;padding:30px 0}"
    ].join("\n");
    doc.head.appendChild(style);

    // ---- 2. Ícones SVG locais ----
    const PANEL_ICONS = {
        user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        hash: '<line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/>',
        calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
        shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
        mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,6 12,13 2,6"/>',
        link: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>'
    };

    function panelIcon(name, size) {
        const s = size || 17;
        return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (PANEL_ICONS[name] || "") + "</svg>";
    }

    const esc = TW.esc || function (s) {
        return String(s == null ? "" : s)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    };

    // ---- 3. Helpers de CDN, Snowflake, Cache e Clipboard ----
    const NITRO_TYPES = { 0: null, 1: "Nitro Classic", 2: "Nitro", 3: "Nitro Basic" };

    const defAvatar = (id) => {
        try {
            return CDN + "/embed/avatars/" + (Number(BigInt(id) >> 22n) % 6) + ".png";
        } catch (_) {
            return CDN + "/embed/avatars/0.png";
        }
    };

    const avatarUrl = (id, hash, s, anim) => {
        const size = s || 160;
        const animated = anim !== false;
        if (!hash) return defAvatar(id);
        return CDN + "/avatars/" + id + "/" + hash + "." + (animated && hash.startsWith("a_") ? "gif" : "png") + "?size=" + size;
    };

    const bannerUrl = (id, hash, s) => {
        const size = s || 600;
        if (!hash) return "";
        return CDN + "/banners/" + id + "/" + hash + "." + (hash.startsWith("a_") ? "gif" : "png") + "?size=" + size;
    };

    const tagBadgeUrl = (gid, badge) => {
        if (!gid || !badge) return "";
        return CDN + "/guild-tag-badges/" + gid + "/" + badge + ".png?size=48";
    };

    const badgeIconUrl = (b) => {
        if (!b) return "";
        return b.simple_icon_url || (b.icon ? CDN + "/badge-icons/" + b.icon + ".png" : "");
    };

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
            try {
                return JSON.parse(localStorage.getItem("TacyWeb.cache." + k) || "null");
            } catch (_) {
                return null;
            }
        },
        set(k, v) {
            try {
                localStorage.setItem("TacyWeb.cache." + k, JSON.stringify(v));
            } catch (_) { }
        }
    };

    function copyText(text) {
        try {
            if (window.DiscordNative && window.DiscordNative.clipboard && window.DiscordNative.clipboard.copy) {
                window.DiscordNative.clipboard.copy(String(text));
            } else if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(String(text));
            }
            if (TW.toast) TW.toast("Copiado para a área de transferência!", "ok");
        } catch (_) {
            if (TW.toast) TW.toast("Falha ao copiar", "err");
        }
    }

    // ---- 4. Requisições da API ----
    async function apiGet(path) {
        if (typeof TW.req === "function") return TW.req(path);
        if (typeof TW.apiReq === "function") return TW.apiReq(path);

        const token =
            (typeof TW.getToken === "function" && TW.getToken()) ||
            TW.token ||
            (TW.auth && TW.auth.token) ||
            null;

        const headers = {};
        if (token) headers.Authorization = String(token).replace(/^"|"$/g, "");

        const res = await fetch(API + path, { headers, cache: "no-store" });
        let data = null;
        try {
            data = await res.json();
        } catch (_) { }
        return { ok: res.ok, status: res.status, data };
    }

    async function loadProfile() {
        const cached = cache.get("profile");
        const me = await apiGet("/users/@me").catch(() => null);
        let user = me && me.ok && me.data ? me.data : cached;
        if (!user) return null;

        TW.myId = user.id;
        try {
            const pr = await apiGet(
                "/users/" + user.id + "/profile?type=popout&with_mutual_guilds=false&with_mutual_friends=false&with_mutual_friends_count=false"
            );
            if (pr && pr.ok && pr.data) {
                user = Object.assign({}, user, {
                    badges: pr.data.badges || [],
                    connected_accounts: pr.data.connected_accounts || []
                });
                if (pr.data.user) {
                    user.banner = user.banner || pr.data.user.banner;
                    user.banner_color = user.banner_color || pr.data.user.banner_color;
                    user.primary_guild = pr.data.user.primary_guild || user.primary_guild;
                }
            }
        } catch (_) { }

        cache.set("profile", user);
        return user;
    }

    async function loadFriends() {
        const r = await apiGet("/users/@me/relationships").catch(() => null);
        if (r && r.ok && Array.isArray(r.data)) {
            const fr = r.data.filter((x) => x.type === 1);
            cache.set("friends", fr);
            return fr;
        }
        return cache.get("friends") || [];
    }

    async function loadGuilds() {
        const r = await apiGet("/users/@me/guilds?limit=200&with_counts=true").catch(() => null);
        if (r && r.ok && Array.isArray(r.data)) {
            cache.set("guilds", r.data);
            return r.data;
        }
        return cache.get("guilds") || [];
    }

    async function loadDMs() {
        const r = await apiGet("/users/@me/channels").catch(() => null);
        if (r && r.ok && Array.isArray(r.data)) {
            const dms = r.data.filter((c) => c.type === 1 || c.type === 3);
            cache.set("dms", dms);
            return dms;
        }
        return cache.get("dms") || [];
    }
    // ---- 5. Montagem Visual do Perfil ----
    function statRow(iconName, label, value, clickable) {
        const row = mk("div", { className: "tw-pf-stat" + (clickable ? " click" : "") });
        row.innerHTML =
            '' + panelIcon(iconName, 17) + "" +
            '' + esc(label) + "" +
            '' + (value === undefined ? "…" : esc(value)) + "";
        return { row, val: row.querySelector(".sv") };
    }
    function renderProfileInto(container, u) {
        container.innerHTML = "";
        // Banner
        const banner = bannerUrl(u.id, u.banner);
        const bn = mk("div", { className: "tw-pf-banner" });
        if (banner) bn.style.backgroundImage = 'url("' + banner + '")';
        else if (u.banner_color) bn.style.background = u.banner_color;
        container.appendChild(bn);
        // Avatar com fallback automático
        const av = mk("div", { className: "tw-pf-av" });
        const avImg = mk("img", {
            src: avatarUrl(u.id, u.avatar, 160, true),
            alt: u.username || "",
            onerror: function () {
                this.onerror = null;
                this.src = defAvatar(u.id);
            }
        });
        av.appendChild(avImg);
        container.appendChild(av);
        // Nome global + Tag de servidor (Clã / Guild Tag)
        const tag = u.primary_guild || u.clan;
        const tagIcon = tag && tag.identity_guild_id && tag.badge ? tagBadgeUrl(tag.identity_guild_id, tag.badge) : "";
        const tagHtml =
            tag && tag.identity_enabled && tag.tag
                ? '' +
                (tagIcon ? '' : "") +
                esc(tag.tag) +
                ""
                : "";
        const nm = mk("div", { className: "tw-pf-nm" });
        nm.innerHTML = esc(u.global_name || u.username) + tagHtml;
        container.appendChild(nm);
        // @username
        const un = mk("div", { className: "tw-pf-un" });
        un.textContent = "@" + u.username + (u.discriminator && u.discriminator !== "0" ? "#" + u.discriminator : "");
        container.appendChild(un);
        // Emblemas (Badges) + Nitro
        const badges = Array.isArray(u.badges) ? u.badges : [];
        const nitroLabel = NITRO_TYPES[Number(u.premium_type) || 0] || null;
        if (badges.length || nitroLabel) {
            const bw = mk("div", { className: "tw-pf-badges" });
            if (nitroLabel) {
                bw.appendChild(mk("span", { className: "tw-pf-nitro" }, [nitroLabel]));
            }
            for (let i = 0; i < badges.length; i++) {
                const b = badges[i];
                const url = badgeIconUrl(b);
                if (!url) continue;
                const img = mk("img", {
                    src: url,
                    title: b.description || b.id || "",
                    alt: b.description || "",
                    onerror: function () {
                        this.remove();
                    }
                });
                bw.appendChild(img);
            }
            container.appendChild(bw);
        }
        // Contadores (Amigos, Servidores, DMs)
        const cachedFr = cache.get("friends");
        const cachedGs = cache.get("guilds");
        const cachedDms = cache.get("dms");
        const nums = mk("div", { className: "tw-pf-nums" });
        nums.innerHTML =
            '' + (cachedFr ? cachedFr.length : "…") + 'Amigos' +
            '' + (cachedGs ? cachedGs.length : "…") + 'Servidores' +
            '' + (cachedDms ? cachedDms.length : "…") + 'DMs';
        container.appendChild(nums);
        // Detalhes da conta
        container.appendChild(mk("div", { className: "tw-pf-sec" }, ["Detalhes"]));
        const idRow = statRow("hash", "ID", u.id, true);
        idRow.row.title = "Clique para copiar o ID";
        idRow.row.onclick = () => copyText(u.id);
        container.appendChild(idRow.row);
        container.appendChild(statRow("calendar", "Criado em", snowStr(u.id)).row);
        container.appendChild(statRow("shield", "2FA / MFA", u.mfa_enabled ? "Ativado" : "Inativo").row);
        if (u.email) {
            container.appendChild(statRow("mail", "E-mail", u.email).row);
        }
        // Links rápidos
        container.appendChild(mk("div", { className: "tw-pf-sec" }, ["Links"]));
        const links = [
            ["Website", "https://squareweb.app"],
            ["Discord", "https://discord.gg"]
        ];
        for (let i = 0; i < links.length; i++) {
            const label = links[i][0];
            const url = links[i][1];
            const btn = mk("button", { className: "tw-pf-btn", type: "button" });
            btn.innerHTML = panelIcon("link", 16) + "" + esc(label) + "";
            btn.onclick = () => window.open(url, "_blank");
            container.appendChild(btn);
        }
        // Atualiza contadores em segundo plano
        Promise.all([loadFriends(), loadGuilds(), loadDMs()]).then((res) => {
            const setCount = (k, val) => {
                const el = container.querySelector('[data-k="' + k + '"]');
                if (el) el.textContent = val;
            };
            setCount("friends", res[0].length);
            setCount("guilds", res[1].length);
            setCount("dms", res[2].length);
        });
    }
    const tabPanelContent = mk("div", {});
    async function renderPanelTab() {
        const cached = cache.get("profile");
        if (cached) {
            TW.myId = cached.id;
            renderProfileInto(tabPanelContent, cached);
        } else {
            tabPanelContent.innerHTML = 'Carregando perfil…';
        }
        const fresh = await loadProfile();
        if (fresh) {
            TW.myId = fresh.id;
            renderProfileInto(tabPanelContent, fresh);
        } else if (!cached) {
            tabPanelContent.innerHTML =
                'Não foi possível carregar o perfil\nAguarde o Discord terminar de abrir ou verifique o login.';
        }
    }
    TW.profile = {
        CDN,
        API,
        defAvatar,
        avatarUrl,
        bannerUrl,
        iconUrl: (gid, hash, s, anim) => {
            if (!hash) return "";
            return CDN + "/icons/" + gid + "/" + hash + "." + (anim !== false && hash.startsWith("a_") ? "gif" : "png") + "?size=" + (s || 96);
        },
        snowStr,
        cache,
        copyText,
        apiGet,
        loadProfile,
        loadFriends,
        loadGuilds,
        loadDMs
    };
    if (TW.registerTab) {
        TW.registerTab({
            id: "painel",
            label: "Painel",
            icon: "user",
            el: tabPanelContent,
            onOpen: renderPanelTab
        });
    }
})();