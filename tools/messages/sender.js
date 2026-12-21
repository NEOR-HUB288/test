(() => {
    const TW = (window.TW = window.TW || {});
    const { mk, apiReq, getToken } = TW;

    const channelInput = mk("input", {
        id: "tw-msg-channel",
        className: "dt-input",
        type: "text",
        placeholder: "ID do Canal ou DM (Channel ID)"
    });

    const msgInput = mk("textarea", {
        id: "tw-msg-text",
        className: "dt-input",
        rows: 4,
        maxLength: 2000,
        placeholder: "Escreva sua mensagem... (Ctrl + Enter para enviar)"
    });

    const sendBtn = mk("button", { id: "tw-msg-send", className: "dt-btn" }, ["Enviar Mensagem"]);
    const sentStatus = mk("div", { id: "tw-msg-status", className: "dt-status" });

    async function handleSend() {
        const cv = channelInput.value.trim();
        const mv = msgInput.value.trim();

        if (!/^\d{15,21}$/.test(cv)) {
            sentStatus.textContent = "Informe um ID de canal válido (apenas números).";
            sentStatus.className = "dt-status dt-error";
            return;
        }

        if (!mv) {
            sentStatus.textContent = "Escreva uma mensagem antes de enviar.";
            sentStatus.className = "dt-status dt-error";
            return;
        }

        if (!getToken()) {
            sentStatus.textContent = "Token ainda não foi capturado. Aguarde ou use 'Forçar Busca' na aba Geral.";
            sentStatus.className = "dt-status dt-error";
            return;
        }

        sendBtn.disabled = true;
        sentStatus.textContent = "Enviando...";
        sentStatus.className = "dt-status dt-loading";

        try {
            const res = await apiReq(`/channels/${cv}/messages`, "POST", { content: mv });
            if (!res.ok) {
                if (res.status === 429 && res.data && res.data.retry_after) {
                    throw new Error(`Muitas mensagens seguidas. Tente em ${Math.ceil(res.data.retry_after)}s.`);
                }
                throw new Error((res.data && res.data.message) || "Erro " + res.status);
            }
            sentStatus.textContent = "Mensagem enviada com sucesso.";
            sentStatus.className = "dt-status dt-success";
            msgInput.value = "";
        } catch (err) {
            sentStatus.textContent = "Erro: " + err.message;
            sentStatus.className = "dt-status dt-error";
        } finally {
            sendBtn.disabled = false;
        }
    }

    sendBtn.onclick = handleSend;
    msgInput.addEventListener("keydown", (ev) => {
        if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
            ev.preventDefault();
            handleSend();
        }
    });

    const tabMessagesContent = mk("div", { className: "dt-group" }, [
        mk("label", { className: "dt-label" }, ["Enviar Mensagem"]),
        channelInput,
        msgInput,
        sendBtn,
        sentStatus
    ]);

    if (TW.registerTab) {
        TW.registerTab({
            id: "messages",
            label: "Mensagens",
            el: tabMessagesContent
        });
    }
})();