(() => {
    const TW = (window.TW = window.TW || {});
    const { doc, mk } = TW;

    let capturedToken = null;
    let superPropsB64 = null;

    // --- Elementos da Aba Geral (Token + Envio de Mensagem) ---
    const tokenInput = mk("input", {
        id: "dt-token",
        className: "dt-input",
        type: "text",
        readOnly: true,
        placeholder: "Aguardando captura..."
    });
    const copyBtn = mk("button", { id: "btn-copy-token", className: "dt-btn" }, ["Copiar Token"]);
    const forceBtn = mk("button", { id: "btn-force-search", className: "dt-btn secondary" }, ["Forçar Busca"]);
    const tokenStatus = mk("div", { id: "dt-token-status", className: "dt-status dt-loading" }, [
        "Aguardando captura automática..."
    ]);

    const guildInput = mk("input", {
        id: "dt-guild",
        className: "dt-input",
        type: "text",
        placeholder: "ID do Servidor (Guild ID)"
    });
    const channelInput = mk("input", {
        id: "dt-channel",
        className: "dt-input",
        type: "text",
        placeholder: "ID do Canal (Channel ID)"
    });
    const msgInput = mk("textarea", {
        id: "dt-msg",
        className: "dt-input",
        rows: 3,
        placeholder: "Escreva sua mensagem..."
    });
    const sendBtn = mk("button", { id: "dt-send", className: "dt-btn" }, ["Enviar Mensagem"]);
    const sentStatus = mk("div", { id: "dt-sent-status", className: "dt-status" });

    const tabGeralContent = mk("div", {}, [
        mk("div", { className: "dt-group" }, [
            mk("label", { className: "dt-label" }, ["Token de Acesso"]),
            tokenInput,
            mk("div", { className: "dt-row-btns" }, [copyBtn, forceBtn]),
            tokenStatus
        ]),
        mk("hr", { className: "dt-divider" }),
        mk("div", { className: "dt-group" }, [
            mk("label", { className: "dt-label" }, ["Enviar Mensagem"]),
            guildInput,
            channelInput,
            msgInput,
            sendBtn,
            sentStatus
        ])
    ]);

    // --- Atualiza o token em memória e exibe apenas asteriscos na tela ---
    function setToken(val) {
        if (!val) return;
        capturedToken = String(val).replace(/^"|"$/g, "").trim();
        tokenInput.value = "*".repeat(Math.min(capturedToken.length, 36));
        tokenStatus.textContent = "";
        tokenStatus.className = "dt-status";
    }

    // --- Varredura nos módulos internos do Webpack ---
    function scanWebpack() {
        if (capturedToken && superPropsB64) return;
        const chunk = window.webpackChunkdiscord_app || window.webpackChunkdiscord || window.webpackChunk;
        if (chunk && typeof chunk.push === "function") {
            try {
                chunk.push([
                    [Symbol()],
                    {},
                    (req) => {
                        if (!req || !req.c) return;
                        for (const k in req.c) {
                            const ex = req.c[k]?.exports;
                            if (!ex) continue;
                            for (const obj of [ex, ex.default, ex.Z, ex.ZP]) {
                                if (!capturedToken && obj && typeof obj === "object" && typeof obj.getToken === "function" && obj.getToken.length === 0) {
                                    try {
                                        const tk = obj.getToken();
                                        if (tk && typeof tk === "string" && tk.length > 20 && !tk.includes(" ")) {
                                            setToken(tk);
                                        }
                                    } catch (_) { }
                                }
                                if (!superPropsB64 && obj && typeof obj === "object" && typeof obj.getSuperPropertiesBase64 === "function") {
                                    try {
                                        const sp = obj.getSuperPropertiesBase64();
                                        if (sp) superPropsB64 = String(sp);
                                    } catch (_) { }
                                }
                            }
                        }
                    }
                ]);
            } catch (_) { }
        }
    }

    // --- Interceptadores de rede (XHR e Fetch) ---
    (function hookNetwork() {
        if (!XMLHttpRequest.prototype._dtHooked) {
            const origSetHeader = XMLHttpRequest.prototype.setRequestHeader;
            XMLHttpRequest.prototype.setRequestHeader = function (k, v) {
                if (k && "authorization" === k.toLowerCase() && v && !capturedToken) {
                    const tk = String(v).replace(/^Bot\s+/i, "").trim();
                    if (tk.length > 20) setToken(tk);
                } else if (k && "x-super-properties" === k.toLowerCase() && v && !superPropsB64) {
                    superPropsB64 = String(v);
                }
                return origSetHeader.apply(this, arguments);
            };
            XMLHttpRequest.prototype._dtHooked = true;
        }
        if (!window._dtFetchHooked && typeof window.fetch === "function") {
            const origFetch = window.fetch;
            window.fetch = function (url, opts) {
                try {
                    if (opts && opts.headers) {
                        const getH = (name) => opts.headers instanceof Headers
                            ? (opts.headers.get(name) || opts.headers.get(name.toLowerCase()))
                            : (opts.headers[name] || opts.headers[name.toLowerCase()]);
                        const auth = getH("Authorization");
                        if (!capturedToken && auth) {
                            const tk = String(auth).replace(/^Bot\s+/i, "").trim();
                            if (tk.length > 20) setToken(tk);
                        }
                        const sp = getH("X-Super-Properties");
                        if (!superPropsB64 && sp) superPropsB64 = String(sp);
                    }
                } catch (_) { }
                return origFetch.apply(this, arguments);
            };
            window._dtFetchHooked = true;
        }
    })();

    scanWebpack();

    // --- Eventos dos botões da aba Geral ---
    forceBtn.onclick = function () {
        if (capturedToken) return;
        scanWebpack();
        if (capturedToken) return;

        try {
            const tk = localStorage.getItem("token");
            if (tk && tk.length > 20) return setToken(tk);
        } catch (_) { }

        for (const k in window) {
            try {
                const v = window[k];
                if (v && !(v instanceof Window) && typeof v === "object" && typeof v.token === "string" && v.token.length > 20) {
                    return setToken(v.token);
                }
            } catch (_) { }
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
                } catch (_) {
                    return "";
                }
            })
            .join(" ")
            .match(/"([a-zA-Z0-9.-]{24,})"/);

        if (match && match[1]) {
            setToken(match[1]);
        } else {
            tokenStatus.textContent = "Token não encontrado após busca manual.";
            tokenStatus.className = "dt-status dt-error";
        }
    };

    copyBtn.onclick = async () => {
        if (!capturedToken) {
            tokenStatus.textContent = "Nenhum token capturado para copiar.";
            tokenStatus.className = "dt-status dt-error";
            return;
        }
        try {
            await navigator.clipboard.writeText(capturedToken);
            const prev = copyBtn.textContent;
            copyBtn.textContent = "Copiado!";
            setTimeout(() => (copyBtn.textContent = prev), 2000);
        } catch (_) {
            alert("Erro ao copiar.");
        }
    };

    sendBtn.onclick = async () => {
        const gv = guildInput.value.trim();
        const cv = channelInput.value.trim();
        const mv = msgInput.value.trim();
        if (!gv || !cv || !mv) {
            sentStatus.textContent = "Preencha ID do Servidor, ID do Canal e a Mensagem.";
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
            sentStatus.textContent = "Mensagem enviada com sucesso.";
            sentStatus.className = "dt-status dt-success";
            msgInput.value = "";
        } catch (err) {
            sentStatus.textContent = "Erro: " + err.message;
            sentStatus.className = "dt-status dt-error";
        }
    };
    // --- Helper de API compartilhado com os outros módulos ---
    async function apiReq(path, method = "GET", body, extraHeaders) {
        if (!capturedToken) throw new Error("Token não capturado. Capture o token na aba Geral primeiro.");
        const headers = { Authorization: capturedToken };
        if (body !== undefined) headers["Content-Type"] = "application/json";
        if (superPropsB64) headers["X-Super-Properties"] = superPropsB64;
        if (extraHeaders) Object.assign(headers, extraHeaders);
        const url = window.location.origin + "/api/v9" + path;
        const res = await fetch(url, {
            method,
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined,
            cache: "no-store"
        });
        let data = null;
        try { data = await res.json(); } catch (_) { }
        return { ok: res.ok, status: res.status, data };
    }
    // Exporta no namespace global TW
    TW.getToken = () => capturedToken;
    TW.setToken = setToken;
    TW.apiReq = apiReq;
    TW.tabGeralContent = tabGeralContent;
})();