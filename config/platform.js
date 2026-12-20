(() => {
    const TW = (window.TW = window.TW || {});
    const { doc, mk, mkGear, openModal } = TW;

    const isMobile =
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
        window.innerWidth <= 768;

    // Injeta os estilos específicos do botão de PC (sidebar) e Mobile (rail de servidores)
    const oldPlatStyle = doc.getElementById("tw-platform-style");
    if (oldPlatStyle) oldPlatStyle.remove();

    const platStyle = doc.createElement("style");
    platStyle.id = "tw-platform-style";
    platStyle.textContent = `
      /* Botão PC (abaixo de Missões na lista de canais/abas) */
      #du-nav-item {
        display: flex;
        align-items: center;
        height: 42px;
        padding: 0 8px;
        margin: 1px 0;
        border-radius: 4px;
        cursor: pointer;
        color: var(--channels-default, #949ba4);
        font-family: var(--font-primary, "gg sans", "Noto Sans", "Helvetica Neue", Helvetica, Arial, sans-serif);
        user-select: none;
        position: relative;
        z-index: 10;
        transition: background-color .1s ease, color .1s ease;
      }
      #du-nav-item:hover {
        background: var(--background-modifier-hover, rgba(78, 80, 88, 0.3));
        color: var(--interactive-hover, #dbdee1);
      }
      #du-nav-item:active {
        background: var(--background-modifier-active, rgba(78, 80, 88, 0.48));
        color: var(--interactive-active, #ffffff);
      }
      #du-nav-item .du-ico {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 32px;
        margin-right: 12px;
        flex: 0 0 auto;
        color: currentColor;
      }
      #du-nav-item .du-lbl {
        font-size: 16px;
        font-weight: 500;
        white-space: nowrap;
      }

      /* Botão Mobile (rail de servidores — estilo quadrado arredondado escuro igual ao Favoritos) */
      #tw-mobile-guild-wrap {
        display: flex;
        justify-content: center;
        width: 100%;
        margin: 4px 0;
        position: relative;
        z-index: 10;
      }
      #tw-mobile-guild-btn {
        width: 48px;
        height: 48px;
        border-radius: 16px;
        background: #2b2d31;
        color: #dbdee1;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        transition: background-color .15s ease, color .15s ease, border-radius .15s ease;
      }
      #tw-mobile-guild-btn:hover,
      #tw-mobile-guild-btn:active {
        background: #5865f2;
        color: #ffffff;
        border-radius: 14px;
      }
      #tw-mobile-guild-btn svg {
        width: 22px;
        height: 22px;
      }
    `;
    doc.head.appendChild(platStyle);

    // =========================================================================
    // MODO PC: Botão na barra lateral (abaixo de Missões)
    // =========================================================================
    function mountDesktopBtn() {
        const existing = doc.getElementById("du-nav-item");
        if (existing) {
            existing.onclick = openModal;
            return true;
        }

        const items = doc.querySelectorAll('a[href], [role="listitem"], li, nav div[role="button"]');
        let target = null;
        for (const el of items) {
            const href = (el.getAttribute("href") || "").toLowerCase();
            const txt = (el.textContent || "").trim().toLowerCase();
            if (href.includes("/quest-home") || href.includes("/quests") || txt === "missões" || txt === "quests") {
                target = el.closest("li") || el.closest('[role="listitem"]') || el;
                break;
            }
        }

        if (target && target.parentElement) {
            const btn = mk("div", { id: "du-nav-item", role: "button", tabIndex: 0 }, [
                mk("div", { className: "du-ico" }, [mkGear()]),
                mk("div", { className: "du-lbl" }, ["TacyWeb"])
            ]);
            btn.addEventListener("click", openModal, true);
            btn.addEventListener("keydown", (ev) => {
                if (ev.key === "Enter" || ev.key === " ") openModal(ev);
            }, true);

            if (target.tagName === "LI") {
                const li = doc.createElement("li");
                li.appendChild(btn);
                target.insertAdjacentElement("afterend", li);
            } else {
                target.insertAdjacentElement("afterend", btn);
            }
            return true;
        }
        return false;
    }

    // =========================================================================
    // MODO MOBILE: Ícone quadrado arredondado na barra de servidores
    // (abaixo de Favoritos se existir; caso contrário, abaixo das DMs)
    // =========================================================================
    function findMobileAnchor() {
        const guildsNav =
            doc.querySelector('nav[aria-label*="Servidores" i], nav[aria-label*="Servers" i]') ||
            doc.querySelector('[class*="guilds_"], [data-list-id="guildsnav"]');

        const scope = guildsNav || doc;
        const candidates = scope.querySelectorAll(
            '[data-list-item-id*="guildsnav"], a[href*="/channels/@me"], [aria-label], [role="treeitem"], [role="listitem"]'
        );

        let favEl = null;
        let dmEl = null;

        for (const el of candidates) {
            const itemId = (el.getAttribute("data-list-item-id") || "").toLowerCase();
            const aria = (el.getAttribute("aria-label") || "").toLowerCase();
            const href = (el.getAttribute("href") || "").toLowerCase();

            // Detecta o item de Favoritos na barra lateral
            if (
                !favEl &&
                (itemId.includes("favorites") ||
                    aria.includes("favorit") ||
                    href.includes("/channels/@me/favorites"))
            ) {
                favEl = el.closest('[class*="listItem_"]') || el.closest("li") || el;
            }

            // Detecta o ícone principal de Mensagens Diretas (DMs)
            if (
                !dmEl &&
                (itemId === "guildsnav___home" ||
                    href === "/channels/@me" ||
                    aria.includes("mensagens diretas") ||
                    aria.includes("direct messages"))
            ) {
                dmEl = el.closest('[class*="listItem_"]') || el.closest("li") || el;
            }
        }

        return favEl || dmEl;
    }

    function mountMobileBtn() {
        const existing = doc.getElementById("tw-mobile-guild-btn");
        if (existing) {
            existing.onclick = openModal;
            return true;
        }

        const anchor = findMobileAnchor();
        if (!anchor || !anchor.parentElement) return false;

        const iconBtn = mk(
            "div",
            {
                id: "tw-mobile-guild-btn",
                role: "button",
                tabIndex: 0,
                title: "TacyWeb",
                "aria-label": "TacyWeb"
            },
            [mkGear()]
        );

        iconBtn.addEventListener("click", openModal, true);
        iconBtn.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter" || ev.key === " ") openModal(ev);
        }, true);

        const wrapper = mk("div", { id: "tw-mobile-guild-wrap" }, [iconBtn]);

        if (anchor.tagName === "LI") {
            const li = doc.createElement("li");
            li.appendChild(wrapper);
            anchor.insertAdjacentElement("afterend", li);
        } else {
            anchor.insertAdjacentElement("afterend", wrapper);
        }
        return true;
    }

    // =========================================================================
    // INICIALIZAÇÃO AUTOMÁTICA CONFORME A PLATAFORMA
    // =========================================================================
    function initPlatform() {
        if (isMobile) {
            // Remove botão de PC se existir e monta apenas o botão mobile
            const oldPc = doc.getElementById("du-nav-item");
            if (oldPc) oldPc.remove();
            mountMobileBtn();
        } else {
            // Remove botão mobile se existir e monta apenas o botão PC
            const oldMob = doc.getElementById("tw-mobile-guild-wrap");
            if (oldMob) oldMob.remove();
            if (!mountDesktopBtn() && openModal) {
                openModal();
            }
        }
    }

    initPlatform();

    if (!window.__twPlatformObserver) {
        window.__twPlatformObserver = new MutationObserver(() => {
            if (isMobile) {
                if (!doc.getElementById("tw-mobile-guild-btn")) mountMobileBtn();
            } else {
                if (!doc.getElementById("du-nav-item")) mountDesktopBtn();
            }
        });
        window.__twPlatformObserver.observe(doc.body, { childList: true, subtree: true });
    }

    TW.isMobile = isMobile;
    TW.initPlatform = initPlatform;
})();