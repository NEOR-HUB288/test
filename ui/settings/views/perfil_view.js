(() => {
    const TW = (window.TW = window.TW || {});
    const { mk, toast, copy, initials } = TW;

    // Busca dados do usuário via módulo TW.profile (tools/profile/perfil.js) ou fallback seguro
    function resolveUserData() {
        const api = TW.profile || TW.perfil || {};
        if (typeof api.getUser === "function") {
            return api.getUser() || {};
        }
        if (api.user && typeof api.user === "object") {
            return api.user;
        }
        return TW.currentUser || {};
    }

    // Cria uma linha de campo copiável (ex: Nome de exibição, ID, Tag)
    function buildInfoRow(label, value, canCopy = true) {
        const displayVal = value ? String(value) : "Não disponível";
        const rightItems = [
            mk("span", {
                style: "font-size:13px;font-weight:600;color:#ececed;user-select:all"
            }, [displayVal])
        ];

        if (canCopy && value) {
            const copyBtn = mk("button", {
                type: "button",
                title: "Copiar " + label,
                style: [
                    "padding:5px 10px",
                    "border-radius:8px",
                    "border:1px solid rgba(255,255,255,.1)",
                    "background:#1b1b26",
                    "color:#c9c9d1",
                    "font-size:11.5px",
                    "font-weight:700",
                    "cursor:pointer"
                ].join(";")
            }, ["Copiar"]);
            copyBtn.onclick = () => copy && copy(String(value));
            rightItems.push(copyBtn);
        }

        return mk("div", {
            style: [
                "display:flex",
                "align-items:center",
                "justify-content:space-between",
                "gap:12px",
                "padding:12px 14px",
                "border-radius:10px",
                "background:#101016",
                "border:1px solid rgba(255,255,255,.06)"
            ].join(";")
        }, [
            mk("span", { style: "font-size:12.5px;font-weight:600;color:#9a9aa8" }, [label]),
            mk("div", { style: "display:flex;align-items:center;gap:10px" }, rightItems)
        ]);
    }

    // Renderiza a subcategoria inicial "Perfil"
    function renderPerfilView(container) {
        if (!container) return;
        container.innerHTML = "";

        const user = resolveUserData();
        const api = TW.profile || TW.perfil || {};
        const name = user.globalName || user.displayName || user.username || "Usuário TacyWeb";
        const tag = user.username || "desconhecido";
        const userId = user.id || "";

        // Cabeçalho da subcategoria
        const header = mk("div", {}, [
            mk("h2", { className: "tw-section-title" }, ["Perfil"]),
            mk("p", { className: "tw-section-desc" }, [
                "Visualize e gerencie as informações da sua conta conectada ao TacyWeb."
            ])
        ]);

        // Card principal com avatar e status
        const avatarNode = user.avatarUrl
            ? mk("img", {
                src: user.avatarUrl,
                alt: name,
                style: "width:56px;height:56px;border-radius:50%;object-fit:cover;border:2px solid #8b5cf6"
            })
            : mk("div", {
                style: [
                    "width:56px",
                    "height:56px",
                    "border-radius:50%",
                    "display:flex",
                    "align-items:center",
                    "justify-content:center",
                    "background:rgba(139,92,246,0.22)",
                    "border:2px solid #8b5cf6",
                    "color:#fff",
                    "font-size:18px",
                    "font-weight:800"
                ].join(";")
            }, [initials ? initials(name) : "TW"]);

        const refreshBtn = mk("button", {
            type: "button",
            style: [
                "margin-left:auto",
                "padding:8px 14px",
                "border-radius:10px",
                "border:1px solid rgba(139,92,246,.4)",
                "background:rgba(139,92,246,.16)",
                "color:#c4b5fd",
                "font-size:12.5px",
                "font-weight:700",
                "cursor:pointer"
            ].join(";")
        }, ["Atualizar dados"]);

        refreshBtn.onclick = async () => {
            if (typeof api.refresh === "function") {
                try {
                    await api.refresh();
                    renderPerfilView(container);
                    toast && toast("Perfil atualizado");
                } catch (err) {
                    toast && toast(err?.message || "Falha ao atualizar perfil", "err");
                }
            } else {
                renderPerfilView(container);
                toast && toast("Visualização atualizada", "inf");
            }
        };

        const profileCard = mk("div", {
            style: [
                "display:flex",
                "align-items:center",
                "gap:14px",
                "padding:18px",
                "border-radius:14px",
                "background:linear-gradient(150deg,#17171f,#0d0d12)",
                "border:1px solid rgba(255,255,255,.08)"
            ].join(";")
        }, [
            avatarNode,
            mk("div", { style: "display:flex;flex-direction:column;gap:3px;min-width:0" }, [
                mk("div", { style: "font-size:16px;font-weight:800;color:#fff" }, [name]),
                mk("div", { style: "font-size:12.5px;color:#9a9aa8" }, ["@" + tag])
            ]),
            refreshBtn
        ]);

        // Lista de detalhes da conta
        const detailsGroup = mk("div", {
            style: "display:flex;flex-direction:column;gap:8px"
        }, [
            buildInfoRow("Nome de exibição", name, true),
            buildInfoRow("Nome de usuário", tag, true),
            buildInfoRow("ID do usuário", userId, true),
            buildInfoRow("Plataforma ativa", "Desktop (PC)", false)
        ]);

        // Container para controles extras que o seu tools/profile/perfil.js possa injetar
        const extraMount = mk("div", { id: "tw-perfil-extra" });
        if (typeof api.mountControls === "function") {
            api.mountControls(extraMount);
        }

        const inner = mk("div", { className: "tw-view-inner" }, [
            header,
            profileCard,
            detailsGroup,
            extraMount
        ]);

        container.appendChild(inner);
    }

    // ---- Exportação no TW ----
    TW.settingsViews = TW.settingsViews || {};
    TW.settingsViews.perfil = renderPerfilView;
})();