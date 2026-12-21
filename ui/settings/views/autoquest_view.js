(() => {
    const TW = (window.TW = window.TW || {});
    const { mk, createSvgEl, toast, confirm } = TW;

    // Resolve referências aos módulos existentes em tools/autoquest/
    function getAutoQuestApis() {
        const aq = TW.autoquest || {};
        return {
            aq,
            autorun: aq.autorun || TW.autorun || {},
            list: aq.list || TW.autoquestList || {},
            runner: aq.runner || TW.autoquestRunner || {}
        };
    }

    // Cria um botão estilizado padronizado
    function buildActionBtn(label, iconName, variant = "default") {
        const isPrimary = variant === "primary";
        const isDanger = variant === "danger";

        const bg = isPrimary
            ? "#8b5cf6"
            : isDanger
                ? "rgba(237,66,69,.16)"
                : "#1b1b26";
        const border = isPrimary
            ? "#8b5cf6"
            : isDanger
                ? "rgba(237,66,69,.4)"
                : "rgba(255,255,255,.1)";
        const color = isPrimary
            ? "#ffffff"
            : isDanger
                ? "#ff6b6e"
                : "#ececed";

        const children = [];
        if (iconName && typeof createSvgEl === "function") {
            children.push(createSvgEl(iconName, 15));
        }
        children.push(mk("span", {}, [label]));

        return mk("button", {
            type: "button",
            style: [
                "display:inline-flex",
                "align-items:center",
                "justify-content:center",
                "gap:8px",
                "padding:9px 14px",
                "border-radius:10px",
                "border:1px solid " + border,
                "background:" + bg,
                "color:" + color,
                "font-size:12.5px",
                "font-weight:700",
                "cursor:pointer",
                "transition:opacity .12s ease"
            ].join(";")
        }, children);
    }

    // Cria uma linha de interruptor (checkbox) para configurações do AutoRun
    function buildToggleRow(title, subtitle, checked, onChange) {
        const cb = mk("input", {
            type: "checkbox",
            className: "dt-cb",
            checked: Boolean(checked)
        });
        cb.onchange = (e) => onChange && onChange(Boolean(e.target.checked));

        return mk("label", {
            style: [
                "display:flex",
                "align-items:center",
                "justify-content:space-between",
                "gap:14px",
                "padding:14px 16px",
                "border-radius:12px",
                "background:#101016",
                "border:1px solid rgba(255,255,255,.07)",
                "cursor:pointer",
                "user-select:none"
            ].join(";")
        }, [
            mk("div", { style: "display:flex;flex-direction:column;gap:3px;min-width:0" }, [
                mk("span", { style: "font-size:13.5px;font-weight:700;color:#fff" }, [title]),
                mk("span", { style: "font-size:12px;color:#9a9aa8;line-height:1.4" }, [subtitle])
            ]),
            cb
        ]);
    }

    // Renderiza a subcategoria "AutoQuest"
    function renderAutoQuestView(container) {
        if (!container) return;
        container.innerHTML = "";

        const { aq, autorun, list, runner } = getAutoQuestApis();

        // 1. Cabeçalho da subcategoria
        const header = mk("div", {}, [
            mk("h2", { className: "tw-section-title" }, ["AutoQuest"]),
            mk("p", { className: "tw-section-desc" }, [
                "Controle a fila de missões, o executor automático e a detecção de novas quests."
            ])
        ]);

        // 2. Card de Status e Controles Rápidos (Runner)
        const isRunning = Boolean(
            (typeof runner.isRunning === "function" && runner.isRunning()) ||
            runner.running ||
            aq.running
        );

        const statusBadge = mk("span", {
            style: [
                "padding:4px 10px",
                "border-radius:999px",
                "font-size:11.5px",
                "font-weight:800",
                isRunning
                    ? "background:rgba(59,165,93,.18);color:#3ba55d;border:1px solid rgba(59,165,93,.35)"
                    : "background:rgba(255,255,255,.06);color:#9a9aa8;border:1px solid rgba(255,255,255,.1)"
            ].join(";")
        }, [isRunning ? "Em execução" : "Parado"]);

        const startBtn = buildActionBtn("Iniciar Fila", "zap", "primary");
        startBtn.onclick = async () => {
            const fn = runner.start || aq.start;
            if (typeof fn === "function") {
                await fn();
                renderAutoQuestView(container);
            } else {
                toast && toast("Módulo AutoQuest Runner pronto para execução.", "inf");
            }
        };

        const stopBtn = buildActionBtn("Parar", "x", "danger");
        stopBtn.onclick = async () => {
            const fn = runner.stop || aq.stop;
            if (typeof fn !== "function") return;
            const ok = confirm
                ? await confirm({
                    title: "Parar AutoQuest?",
                    message: "A execução atual das missões será interrompida.",
                    danger: true,
                    confirmLabel: "Parar agora"
                })
                : true;
            if (!ok) return;
            await fn();
            renderAutoQuestView(container);
        };

        const reloadBtn = buildActionBtn("Atualizar Lista", "rocket", "default");
        reloadBtn.onclick = async () => {
            const fn = list.refresh || list.load || aq.refresh;
            if (typeof fn === "function") {
                await fn();
                renderAutoQuestView(container);
                toast && toast("Lista de quests atualizada");
            } else {
                renderAutoQuestView(container);
                toast && toast("Lista sincronizada", "inf");
            }
        };

        const controlCard = mk("div", {
            style: [
                "display:flex",
                "flex-direction:column",
                "gap:14px",
                "padding:18px",
                "border-radius:14px",
                "background:linear-gradient(150deg,#17171f,#0d0d12)",
                "border:1px solid rgba(255,255,255,.08)"
            ].join(";")
        }, [
            mk("div", { style: "display:flex;align-items:center;justify-content:space-between;gap:10px" }, [
                mk("div", {}, [
                    mk("div", { style: "font-size:15px;font-weight:800;color:#fff" }, ["Executor de Missões"]),
                    mk("div", { style: "font-size:12px;color:#9a9aa8;margin-top:2px" }, [
                        "Gerencia o progresso automático das missões elegíveis."
                    ])
                ]),
                statusBadge
            ]),
            mk("div", { style: "display:flex;flex-wrap:wrap;gap:10px" }, [
                startBtn,
                stopBtn,
                reloadBtn
            ])
        ]);

        // 3. Opções de Automação (autorun.js)
        const autoEnabled = Boolean(
            (typeof autorun.isEnabled === "function" && autorun.isEnabled()) ||
            autorun.enabled
        );

        const autoToggle = buildToggleRow(
            "Execução Automática (AutoRun)",
            "Inicia automaticamente novas missões disponíveis assim que forem detectadas.",
            autoEnabled,
            (val) => {
                if (typeof autorun.setEnabled === "function") {
                    autorun.setEnabled(val);
                } else {
                    autorun.enabled = val;
                }
                toast && toast(val ? "AutoRun ativado" : "AutoRun desativado", val ? "ok" : "inf");
            }
        );

        // 4. Container para a lista visual de missões (AutoQuest_List/render.js)
        const listMount = mk("div", {
            id: "tw-autoquest-list-mount",
            style: "display:flex;flex-direction:column;gap:10px"
        });

        const renderListFn = list.render || aq.renderList;
        if (typeof renderListFn === "function") {
            renderListFn(listMount);
        }

        const inner = mk("div", { className: "tw-view-inner" }, [
            header,
            controlCard,
            autoToggle,
            listMount
        ]);

        container.appendChild(inner);
    }

    // ---- Exportação no TW ----
    TW.settingsViews = TW.settingsViews || {};
    TW.settingsViews.autoquest = renderAutoQuestView;
})();