(() => {
    const TW = (window.TW = window.TW || {});
    const { doc, mk } = TW;

    const STORAGE_PREFIX = "tw_perf_";

    const PERF_OPTS = [
        {
            key: "noanim",
            label: "Desativar animações",
            desc: "Corta transições e animações — interface mais rápida",
            css: "*,*::before,*::after{animation-duration:1ms!important;animation-delay:0ms!important;animation-iteration-count:1!important;transition-duration:1ms!important;transition-delay:0ms!important;scroll-behavior:auto!important}"
        },
        {
            key: "noblur",
            label: "Remover desfoque (blur)",
            desc: "Desativa backdrop-filter — reduz uso de GPU",
            css: "*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}"
        },
        {
            key: "nodeco",
            label: "Ocultar decorações animadas",
            desc: "Remove molduras, nameplates e efeitos de perfil",
            css: '[class*="avatarDecoration"],[class*="nameplate"],[class*="Nameplate"],[class*="collectible"],[class*="Collectible"],[class*="profileEffect"],[class*="ProfileEffect"]{display:none!important}'
        },
        {
            key: "nomembers",
            label: "Ocultar lista de membros",
            desc: "Deixa de renderizar centenas de avatares em servidores grandes",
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
        const styleId = "tw-perf-style-" + opt.key;
        const existing = doc.getElementById(styleId);
        if (!on) {
            if (existing) existing.remove();
            return;
        }
        if (!existing) {
            const st = doc.createElement("style");
            st.id = styleId;
            st.textContent = opt.css;
            doc.head.appendChild(st);
        }
    }

    // Reaplica automaticamente as opções já salvas ao carregar o script
    for (const opt of PERF_OPTS) {
        if (isEnabled(opt.key)) {
            applyPerfOpt(opt, true);
        }
    }

    const tabPerfContent = mk("div", {});

    function renderPerfTab() {
        tabPerfContent.innerHTML = "";
        tabPerfContent.appendChild(mk("label", { className: "dt-label" }, ["Otimizações de Desempenho"]));

        for (const opt of PERF_OPTS) {
            const active = isEnabled(opt.key);
            const row = mk("div", { className: "tw-toggle" + (active ? " on" : "") }, [
                mk("div", {}, [
                    mk("div", { style: "font-size:13.5px;font-weight:600;color:#f2f3f5" }, [opt.label]),
                    mk("div", { style: "font-size:11.5px;color:#949ba4;margin-top:2px" }, [opt.desc])
                ]),
                mk("div", { className: "tw-sw" })
            ]);

            row.onclick = () => {
                const next = !row.classList.contains("on");
                row.classList.toggle("on", next);
                setEnabled(opt.key, next);
                applyPerfOpt(opt, next);
            };

            tabPerfContent.appendChild(row);
        }
    }

    TW.performance = {
        isEnabled,
        applyPerfOpt
    };

    if (TW.registerTab) {
        TW.registerTab({
            id: "performance",
            label: "Desempenho",
            el: tabPerfContent,
            onOpen: renderPerfTab
        });
    }
})();