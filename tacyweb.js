(async () => {
    try {
        const doc = document;
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;

        const css = `
      #du-nav-item {
        display: flex;
        align-items: center;
        height: 42px;
        padding: 0 8px;
        margin: 1px 0;
        border-radius: 8px;
        cursor: pointer;
        color: var(--channels-default, #949ba4);
        font-family: var(--font-primary, "gg sans", system-ui, sans-serif);
        user-select: none;
        position: relative;
        z-index: 10;
      }
      #du-nav-item:hover {
        background: var(--background-modifier-hover, rgba(255, 255, 255, .06));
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
      }
      #du-nav-item .du-lbl {
        font-size: 16px;
        font-weight: 700;
        white-space: nowrap;
      }
      #dt-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, .85);
        backdrop-filter: blur(8px);
        z-index: 2147483647;
        display: none;
        align-items: center;
        justify-content: center;
        font-family: "gg sans", "Segoe UI", system-ui, sans-serif;
      }
      #dt-overlay.open {
        display: flex !important;
      }
      #dt-modal {
        background: #1e1f22;
        color: #dbdee1;
        border-radius: 12px;
        width: 90%;
        max-width: 500px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, .6);
        display: flex;
        flex-direction: column;
        max-height: 90vh;
        border: 1px solid #2b2d31;
      }
      #dt-header {
        padding: 16px;
        border-bottom: 1px solid #2b2d31;
        display: flex;
        justify-content: space-between;
        align-items: center;
        background: #26272d;
        border-top-left-radius: 12px;
        border-top-right-radius: 12px;
      }
      #dt-header h2 {
        margin: 0;
        font-size: 18px;
        font-weight: 700;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      #dt-close {
        background: none;
        border: none;
        color: #b9bbbe;
        cursor: pointer;
        font-size: 24px;
        line-height: 1;
      }
      #dt-body {
        padding: 20px;
        overflow-y: auto;
      }
      .dt-group {
        margin-bottom: 20px;
      }
      .dt-label {
        display: block;
        margin-bottom: 8px;
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
        color: #b9bbbe;
        letter-spacing: .5px;
      }
      .dt-input {
        width: 100%;
        background: #2f3136;
        border: 1px solid #202225;
        color: #dcdee1;
        padding: 12px;
        border-radius: 6px;
        box-sizing: border-box;
        font-family: inherit;
        outline: none;
        transition: border-color .2s, box-shadow .2s;
        margin-bottom: 8px;
      }
      .dt-input:focus {
        border-color: #7289da;
        box-shadow: 0 0 0 2px rgba(114, 137, 218, .2);
      }
      .dt-btn {
        background: #7289da;
        color: #fff;
        border: none;
        padding: 12px 16px;
        border-radius: 6px;
        cursor: pointer;
        font-weight: 600;
        width: 100%;
        transition: background .2s;
      }
      .dt-btn:hover {
        background: #5b6e85;
      }
      .dt-btn.secondary {
        background: #4f5660;
        margin-top: 8px;
      }
      .dt-btn.secondary:hover {
        background: #454d57;
      }
      .dt-status {
        margin-top: 12px;
        font-size: 13px;
        min-height: 20px;
        font-weight: 500;
      }
      .dt-success {
        color: #43b581;
      }
      .dt-error {
        color: #f04747;
      }
      .dt-loading {
        animation: pulse 1.5s infinite;
      }
      @keyframes pulse {
        0% { opacity: 1; }
        50% { opacity: .5; }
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
        if (!doc.getElementById("dt-styles")) {
            const style = doc.createElement("style");
            style.id = "dt-styles";
            style.textContent = css;
            doc.head.appendChild(style);
        }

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
            placeholder: "Aguardando token..."
        });
        const copyBtn = mk("button", { id: "btn-copy-token", className: "dt-btn" }, ["Copiar Token"]);
        const tokenStatus = mk("div", { id: "dt-token-status", className: "dt-status dt-loading" }, [
            "⏳ Aguardando captura automática... (ou clique em Forçar Busca)"
        ]);
        const forceBtn = mk("button", { id: "btn-force-search", className: "dt-btn secondary" }, [
            "Forçar Busca Manual"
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
        const sendBtn = mk("button", { id: "dt-send", className: "dt-btn" }, ["Enviar"]);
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
                        mk("label", { className: "dt-label" }, ["Token Extraído"]),
                        tokenInput,
                        copyBtn,
                        tokenStatus,
                        forceBtn
                    ]),
                    mk("div", { className: "dt-group", style: "margin-bottom:0" }, [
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

        // Lógica de captura de token (mantida intacta)
        let capturedToken = null;

        function setToken(val, source = "") {
            if (!val) return;
            capturedToken = String(val).replace(/^"|"$/g, "").trim();
            tokenInput.value = capturedToken;
            tokenStatus.textContent = `✅ Token Capturado com Sucesso! (${source})`;
            tokenStatus.className = "dt-status dt-success";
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
                                                setToken(tk, "Módulo Webpack getToken()");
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
                        if (tk.length > 20) setToken(tk, "Capturado via XHR Request");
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
                                if (tk.length > 20) setToken(tk, "Capturado via Fetch Request");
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
                if (tk && tk.length > 20) return setToken(tk, "LocalStorage");
            } catch (e) { }
            for (const k in window) {
                try {
                    const v = window[k];
                    if (v && !(v instanceof Window) && typeof v === "object" && typeof v.token === "string" && v.token.length > 20) {
                        return setToken(v.token, "Variável Global window." + k);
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
                setToken(match[1], "Busca Regex Segura");
            } else {
                tokenStatus.textContent = "❌ Token não encontrado após busca manual.";
                tokenStatus.className = "dt-status dt-error";
            }
        };
        copyBtn.onclick = async () => {
            try {
                await navigator.clipboard.writeText(tokenInput.value);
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
            if (!capturedToken && !tokenInput.value) {
                sentStatus.textContent = "Token ainda não foi capturado. Aguarde ou use 'Forçar Busca'.";
                sentStatus.className = "dt-status dt-error";
                return;
            }
            sentStatus.textContent = "Enviando...";
            sentStatus.className = "dt-status";
            const tk = tokenInput.value || capturedToken;
            const url = [window.location.origin, "api", "v9", "channels", cv, "messages"].join("/");
            try {
                const res = await fetch(url, {
                    method: "POST",
                    headers: {
                        Authorization: tk,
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
