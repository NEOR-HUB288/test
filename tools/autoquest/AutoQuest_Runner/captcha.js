(() => {
    const TW = (window.TW = window.TW || {});
    const { doc, mk } = TW;

    function loadHCaptcha() {
        if (window.hcaptcha && window.hcaptcha.render) {
            return Promise.resolve(window.hcaptcha);
        }
        return new Promise((resolve, reject) => {
            const cb = "__twHCapReady";
            window[cb] = () => (window.hcaptcha ? resolve(window.hcaptcha) : reject(new Error("hCaptcha vazio")));
            const s = doc.createElement("script");
            s.src = `https://hcaptcha.com{cb}`;
            s.async = true;
            s.onerror = () => reject(new Error("Falha ao carregar hCaptcha"));
            doc.head.appendChild(s);
            setTimeout(() => reject(new Error("Tempo esgotado no hCaptcha")), 15000);
        });
    }

    function solveCaptchaModal(cap) {
        return new Promise((resolve) => {
            const bg = mk("div", { id: "tw-cap-bg" });
            const host = mk("div", {});
            const info = mk("div", { className: "dt-status dt-loading", style: "margin-bottom:10px" }, [
                "Carregando verificação hCaptcha..."
            ]);
            const cancel = mk("button", { className: "dt-btn secondary" }, ["Cancelar"]);

            const box = mk("div", { id: "tw-cap-box" }, [
                mk("h3", { style: "margin:0 0 8px;color:#fff;font-size:16px" }, ["Verificação de Segurança"]),
                mk("p", { style: "margin:0 0 12px;font-size:13px;color:#b5bac1" }, [
                    "Resolva o desafio para coletar a recompensa."
                ]),
                host,
                info,
                cancel
            ]);

            bg.appendChild(box);
            doc.body.appendChild(bg);

            let wid = null;
            const finish = (tok) => {
                try {
                    if (wid !== null && window.hcaptcha) window.hcaptcha.remove(wid);
                } catch (_) { }
                bg.remove();
                resolve(tok);
            };

            cancel.onclick = () => finish(null);

            loadHCaptcha()
                .then((hc) => {
                    info.textContent = "Complete o desafio abaixo:";
                    info.className = "dt-status";

                    wid = hc.render(host, {
                        sitekey: cap.sitekey,
                        theme: "dark",
                        callback: (t) => finish(t),
                        "error-callback": () => {
                            info.textContent = "Erro no hCaptcha. Tente novamente.";
                            info.className = "dt-status dt-error";
                        },
                        "expired-callback": () => {
                            info.textContent = "Desafio expirado.";
                            info.className = "dt-status dt-error";
                        }
                    });

                    if (cap.rqdata && hc.setData) {
                        try {
                            hc.setData(wid, { rqdata: cap.rqdata });
                        } catch (_) { }
                    }
                })
                .catch((err) => {
                    info.textContent = err.message;
                    info.className = "dt-status dt-error";
                });
        });
    }

    TW.questsCaptcha = {
        load: loadHCaptcha,
        solve: solveCaptchaModal
    };
})();