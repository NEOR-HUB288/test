(async () => {
    try {
        const doc = document;
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;

        const css = `
      #du-nav-item {
        display: flex;
        align-items: center;
        height: 42px;
        padding: 0 10px;
        margin: 2px 0;
        border-radius: 8px;
        cursor: pointer;
        color: var(--channels-default, #949ba4);
        font-family: var(--font-primary, "gg sans", system-ui, sans-serif);
        user-select: none;
        position: relative;
        z-index: 10;
        transition: background .15s ease, color .15s ease;
      }
      #du-nav-item:hover {
        background: var(--background-modifier-hover, rgba(255, 255, 255, .07));
        color: var(--interactive-hover, #f2f3f5);
      }
      #du-nav-item .du-ico {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 32px;
        margin-right: 12px;
        flex: 0 0 auto;
        color: #8b5cf6;
      }
      #du-nav-item .du-lbl {
        font-size: 15px;
        font-weight: 700;
        white-space: nowrap;
      }
      #dt-overlay {
        position: fixed;
        inset: 0;
        background: rgba(8, 9, 12, .78);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        z-index: 2147483647;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 16px;
        font-family: "gg sans", "Inter", "Segoe UI", system-ui, sans-serif;
      }
      #dt-overlay.open {
        display: flex !important;
        animation: dtFadeIn .18s ease-out;
      }
      @keyframes dtFadeIn {
        from { opacity: 0; transform: scale(.97); }
        to { opacity: 1; transform: scale(1); }
      }
      #dt-modal {
        background: #141519;
        color: #eceef2;
        border-radius: 16px;
        width: 100%;
        max-width: 440px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, .75), 0 0 0 1px rgba(255, 255, 255, .07);
        display: flex;
        flex-direction: column;
        max-height: 90vh;
        overflow: hidden;
      }
      #dt-header {
        padding: 18px 20px;
        border-bottom: 1px solid rgba(255, 255, 255, .07);
        display: flex;
        justify-content: space-between;
        align-items: center;
        background: linear-gradient(180deg, #1b1d23 0%, #141519 100%);
      }
      #dt-header h2 {
        margin: 0;
        font-size: 17px;
        font-weight: 800;
        letter-spacing: -.2px;
        display: flex;
        align-items: center;
        gap: 10px;
        color: #fff;
      }
      #dt-header h2 svg {
        color: #8b5cf6;
      }
      #dt-close {
        background: rgba(255, 255, 255, .05);
        border: 1px solid rgba(255, 255, 255, .06);
        color: #9ca3af;
        cursor: pointer;
        width: 30px;
        height: 30px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        line-height: 1;
        transition: all .15s ease;
      }
      #dt-close:hover {
        background: rgba(239, 68, 68, .15);
        border-color: rgba(239, 68, 68, .3);
        color: #f87171;
      }
      #dt-body {
        padding: 18px 20px 20px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .dt-group {
        background: #1b1d23;
        border: 1px solid rgba(255, 255, 255, .06);
        border-radius: 12px;
        padding: 15px;
      }
      .dt-label {
        display: block;
        margin-bottom: 10px;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        color: #9ca3af;
        letter-spacing: .7px;
      }
      .dt-input {
        width: 100%;
        background: #111216;
        border: 1px solid rgba(255, 255, 255, .08);
        color: #f3f4f6;
        padding: 11px 13px;
        border-radius: 8px;
        box-sizing: border-box;
        font-family: inherit;
        font-size: 13.5px;
        outline: none;
        transition: border-color .18s ease, box-shadow .18s ease;
        margin-bottom: 10px;
      }
      .dt-input::placeholder {
        color: #525866;
      }
      .dt-input:focus {
        border-color: #8b5cf6;
        box-shadow: 0 0 0 3px rgba(139, 92, 246, .18);
      }
      #dt-token {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        letter-spacing: 2px;
        color: #a78bfa;
        text-align: center;
        font-weight: 700;
        user-select: none;
      }
      #dt-token::placeholder {
        font-family: "gg sans", system-ui, sans-serif;
        letter-spacing: normal;
        font-weight: 400;
      }
      .dt-row-btns {
        display: flex;
        gap: 8px;
      }
      .dt-btn {
        background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
        color: #fff;
        border: none;
        padding: 11px 14px;
        border-radius: 8px;
        cursor: pointer;
        font-weight: 600;
        font-size: 13.5px;
        width: 100%;
        transition: filter .18s ease, transform .1s ease;
        box-shadow: 0 4px 14px rgba(139, 92, 246, .25);
      }
      .dt-btn:hover {
        filter: brightness(1.1);
      }
      .dt-btn:active {
        transform: scale(.985);
      }
      .dt-btn.secondary {
        background: #262932;
        border: 1px solid rgba(255, 255, 255, .08);
        color: #d1d5db;
        box-shadow: none;
      }
      .dt-btn.secondary:hover {
        background: #2f333e;
        color: #fff;
      }
      .dt-status {
        margin-top: 10px;
        font-size: 12.5px;
        font-weight: 500;
        text-align: center;
      }
      .dt-status:empty {
        display: none;
      }
      .dt-success {
        color: #34d399;
      }
      .dt-error {
        color: #f87171;
      }
      .dt-loading {
        color: #9ca3af;
        animation: pulse 1.5s infinite;
      }
      @keyframes pulse {
        0% { opacity: 1; }
        50% { opacity: .45; }
        100% { opacity: 1; }
      }
    `;

        // Cria o ícone de engrenagem via SVG DOM com namespace válido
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

        // Injeta os estilos
        const oldStyle = doc.getElementById("dt-styles");
        if (oldStyle) oldStyle.remove();
        const style = doc.createElement("style");
        style.id = "dt-styles";
        style.textContent = css;
        doc.head.appendChild(style);

        // Remove instância anterior se existir
        const oldOverlay = doc.getElementById("dt-overlay");
        if (oldOverlay) oldOverlay.remove();

        // Helper para criar elementos DOM com segurança
        const mk = (tag, props = {}, kids = []) => {
            const el = doc.createElement(tag);
            Object.assign(el, props);
            for (const k of kids) {
                el.appendChild(typeof k === "string" ? doc.createTextNode(k) : k);
            }
            return el;
        };

        // Monta os elementos do Modal
        const tokenInput = mk("input", {
            id: "dt-token",
            className: "dt-input",
            type: "text",
            readOnly: true,
            placeholder: "Aguardando captura..."
        });
        const copyBtn = mk("button", { id: "btn-copy-token", className: "dt-btn" }, ["Copiar Token"]);
        const forceBtn = mk("button", { id: "btn-force-search", className: "dt-btn secondary" }, [
            "Forçar Busca"
        ]);
        const tokenStatus = mk("div", { id: "dt-token-status", className: "dt-status dt-loading" }, [
            "⏳ Aguardando captura automática..."
        ]);

        const guildInput = mk("input", {
            id: "dt-guild",
            className: "dt-input",
            type: "text",
            placeholder: "Server ID (Guild ID)"
        });
        const channelInput = mk("input", {
            id: "dt-channel",
            className: "dt-input",
            type: "text",
            placeholder: "Channel ID"
        });
        const msgInput = mk("textarea", {
            id: "dt-msg",
            className: "dt-input",
            rows: 3,
            placeholder: "Digite a mensagem..."
        });
        const sendBtn = mk("button", { id: "dt-send", className: "dt-btn" }, ["Enviar Mensagem"]);
        const sentStatus = mk("div", { id: "dt-sent-status", className: "dt-status" });
        const closeBtn = mk("button", { id: "dt-close", title: "Fechar" }, ["×"]);

        const overlay = mk("div", { id: "dt-overlay" }, [
            mk("div", { id: "dt-modal" }, [
                mk("div", { id: "dt-header" }, [
                    mk("h2", {}, [mkGear(), mk("span", {}, ["TacyWeb"])]),
                    closeBtn
                ]),
                mk("div", { id: "dt-body" }, [
                    mk("div", { className: "dt-group" }, [
                        mk("label", { className: "dt-label" }, ["Token de Acesso"]),
                        tokenInput,
                        mk("div", { className: "dt-row-btns" }, [copyBtn, forceBtn]),
                        tokenStatus
                    ]),
                    mk("div", { className: "dt-group" }, [
                        mk("label", { className: "dt-label" }, ["Enviar Mensagem"]),
                        guildInput,
                        channelInput,
                        msgInput,
                        sendBtn,
                        sentStatus
                    ])
                ])
            ])
        ]);
        doc.body.appendChild(overlay);
        const openModal = (ev) => {
            if (ev) {
                ev.preventDefault();
                ev.stopPropagation();
            }
            if (!overlay.isConnected) doc.body.appendChild(overlay);
            overlay.classList.add("open");
        };
        const closeModal = () => overlay.classList.remove("open");
        closeBtn.onclick = closeModal;
        overlay.onclick = (ev) => {
            if (ev.target === overlay) closeModal();
        };
        // Lógica de captura de token (mantida intacta, exibindo apenas asteriscos)
        let capturedToken = null;
        function setToken(val) {
            if (!val) return;
            capturedToken = String(val).replace(/^"|"$/g, "").trim();
            tokenInput.value = "*".repeat(Math.min(capturedToken.length, 36));
            tokenStatus.textContent = "";
            tokenStatus.className = "dt-status";
        }
        function scanWebpack() {
            if (capturedToken) return;
            const chunk = window.webpackChunkdiscord_app || window.webpackChunkdiscord || window.webpackChunk;
            if (chunk && typeof chunk.push === "function") {
                try {
                    chunk.push([
                        [Symbol()],
                        {},
                        (req) => {
                            if (!req || !req.c) return;
                            for (const k in req.c) {
                                if (capturedToken) break;
                                const ex = req.c[k]?.exports;
                                if (!ex) continue;
                                for (const obj of [ex, ex.default, ex.Z, ex.ZP]) {
                                    if (obj && typeof obj === "object" && typeof obj.getToken === "function" && obj.getToken.length === 0) {
                                        try {
                                            const tk = obj.getToken();
                                            if (tk && typeof tk === "string" && tk.length > 20 && !tk.includes(" ")) {
                                                setToken(tk);
                                                break;
                                            }
                                        } catch (e) { }
                                    }
                                }
                            }
                        }
                    ]);
                } catch (e) { }
            }
        }
        // Interceptadores de rede (XHR e Fetch)
        (function hookNetwork() {
            if (!XMLHttpRequest.prototype._dtHooked) {
                const origSetHeader = XMLHttpRequest.prototype.setRequestHeader;
                XMLHttpRequest.prototype.setRequestHeader = function (k, v) {
                    if (!capturedToken && k && k.toLowerCase() === "authorization" && v) {
                        const tk = String(v).replace(/^Bot\s+/i, "").trim();
                        if (tk.length > 20) setToken(tk);
                    }
                    return origSetHeader.apply(this, arguments);
                };
                XMLHttpRequest.prototype._dtHooked = true;
            }
            if (!window._dtFetchHooked && typeof window.fetch === "function") {
                const origFetch = window.fetch;
                window.fetch = function (url, opts) {
                    try {
                        if (!capturedToken && opts && opts.headers) {
                            let auth = null;
                            if (opts.headers instanceof Headers) {
                                auth = opts.headers.get("Authorization") || opts.headers.get("authorization");
                            } else if (typeof opts.headers === "object") {
                                auth = opts.headers.Authorization || opts.headers.authorization;
                            }
                            if (auth) {
                                const tk = String(auth).replace(/^Bot\s+/i, "").trim();
                                if (tk.length > 20) setToken(tk);
                            }
                        }
                    } catch (e) { }
                    return origFetch.apply(this, arguments);
                };
                window._dtFetchHooked = true;
            }
        })();
        scanWebpack();
        // Eventos dos botões
        forceBtn.onclick = function () {
            if (capturedToken) return;
            scanWebpack();
            if (capturedToken) return;
            try {
                const tk = localStorage.getItem("token");
                if (tk && tk.length > 20) return setToken(tk);
            } catch (e) { }
            for (const k in window) {
                try {
                    const v = window[k];
                    if (v && !(v instanceof Window) && typeof v === "object" && typeof v.token === "string" && v.token.length > 20) {
                        return setToken(v.token);
                    }
                } catch (e) { }
            }
            const match = Object.values(window)
                .filter((v) => v && typeof v === "object" && !(v instanceof Window) && !(v instanceof Node))
                .map((v) => {
                    try {
                        const seen = new WeakSet();
                        return (
                            JSON.stringify(v, (key, val) => {
                                if (typeof val === "object" && val !== null) {
                                    if (val instanceof Window || val instanceof Node || seen.has(val)) return;
                                    seen.add(val);
                                }
                                return val;
                            }) || ""
                        );
                    } catch (e) {
                        return "";
                    }
                })
                .join(" ")
                .match(/"([a-zA-Z0-9.-]{24,})"/);
            if (match && match[1]) {
                setToken(match[1]);
            } else {
                tokenStatus.textContent = "❌ Token não encontrado após busca manual.";
                tokenStatus.className = "dt-status dt-error";
            }
        };
        copyBtn.onclick = async () => {
            if (!capturedToken) {
                tokenStatus.textContent = "⚠️ Nenhum token capturado para copiar.";
                tokenStatus.className = "dt-status dt-error";
                return;
            }
            try {
                await navigator.clipboard.writeText(capturedToken);
                const prev = copyBtn.textContent;
                copyBtn.textContent = "Copiado! ✅";
                setTimeout(() => (copyBtn.textContent = prev), 2000);
            } catch (e) {
                alert("Erro ao copiar.");
            }
        };
        sendBtn.onclick = async () => {
            const gv = guildInput.value.trim();
            const cv = channelInput.value.trim();
            const mv = msgInput.value.trim();
            if (!gv || !cv || !mv) {
                sentStatus.textContent = "Preencha Server ID, Channel ID e a Mensagem.";
                sentStatus.className = "dt-status dt-error";
                return;
            }
            if (!capturedToken) {
                sentStatus.textContent = "Token ainda não foi capturado. Aguarde ou use 'Forçar Busca'.";
                sentStatus.className = "dt-status dt-error";
                return;
            }
            sentStatus.textContent = "Enviando...";
            sentStatus.className = "dt-status dt-loading";
            const url = [window.location.origin, "api", "v9", "channels", cv, "messages"].join("/");
            try {
                const res = await fetch(url, {
                    method: "POST",
                    headers: {
                        Authorization: capturedToken,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ content: mv })
                });
                if (!res.ok) {
                    const err = await res.json();
                    throw new Error(err.message || "Erro " + res.status);
                }
                sentStatus.textContent = "✅ Enviado com sucesso!";
                sentStatus.className = "dt-status dt-success";
                msgInput.value = "";
            } catch (err) {
                sentStatus.textContent = "❌ Erro: " + err.message;
                sentStatus.className = "dt-status dt-error";
            }
        };
        // Monta o botão TacyWeb na barra lateral
        function mountSidebarBtn() {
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
                    if (ev.key === "Enter" || ev.key === " ") {
                        openModal(ev);
                    }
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
        if (isMobile) {
            openModal();
        } else {
            const mounted = mountSidebarBtn();
            if (!mounted) openModal();
            if (!window.__duNavObserver) {
                window.__duNavObserver = new MutationObserver(() => {
                    if (!doc.getElementById("du-nav-item")) mountSidebarBtn();
                });
                window.__duNavObserver.observe(doc.body, { childList: true, subtree: true });
            }
        }
    } catch (err) {
        console.error("Erro no script TacyWeb:", err);
    }
})();
