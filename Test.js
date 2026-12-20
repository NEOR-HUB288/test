javascript: (function () {
    try {
        // --- CONFIGURAÇÃO E UTILITÁRIOS ---
        const d = document;

        // Estilos CSS modernos e limpos
        const css = `
        #dt-overlay {
            position: fixed; inset: 0; background: rgba(0, 0, 0, 0.8);
            backdrop-filter: blur(5px); z-index: 2147483647;
            display: flex; align-items: center; justify-content: center;
            font-family: "gg sans", "Segoe UI", system-ui, sans-serif;
        }
        #dt-modal {
            background: #1e1f22; color: #dbdee1; border-radius: 8px;
            width: 90%; max-width: 500px; box-shadow: 0 8px 24px rgba(0,0,0,0.5);
            display: flex; flex-direction: column; max-height: 90vh;
            border: 1px solid #2b2d31;
        }
        #dt-header {
            padding: 16px; border-bottom: 1px solid #2b2d31;
            display: flex; justify-content: space-between; align-items: center;
        }
        #dt-header h2 { margin: 0; font-size: 18px; font-weight: 600; }
        #dt-close { background: none; border: none; color: #b9bbbe; cursor: pointer; font-size: 20px; }
        #dt-body { padding: 16px; overflow-y: auto; }
        .dt-group { margin-bottom: 16px; }
        .dt-label { display: block; margin-bottom: 6px; font-size: 12px; font-weight: 700; text-transform: uppercase; color: #b9bbbe; }
        .dt-input {
            width: 100%; background: #2f3136; border: 1px solid #202225;
            color: #dcdee1; padding: 10px; border-radius: 4px; box-sizing: border-box;
            font-family: inherit; outline: none; transition: border-color 0.2s;
        }
        .dt-input:focus { border-color: #7289da; }
        .dt-btn {
            background: #7289da; color: white; border: none; padding: 10px 16px;
            border-radius: 3px; cursor: pointer; font-weight: 500; width: 100%;
            transition: background 0.2s;
        }
        .dt-btn:hover { background: #5b6e85; }
        .dt-btn.secondary { background: #4f5660; margin-top: 8px; }
        .dt-btn.secondary:hover { background: #454d57; }
        .dt-status { margin-top: 10px; font-size: 13px; min-height: 20px; }
        .dt-success { color: #43b581; }
        .dt-error { color: #f04747; }
        #dt-func-list { 
            max-height: 150px; overflow-y: auto; background: #2f3136; 
            padding: 8px; border-radius: 4px; font-size: 12px; display: none; 
        }
        #dt-func-list div { padding: 2px 0; word-break: break-all; }
    `;

        // Injeta CSS
        if (!d.getElementById('dt-styles')) {
            const s = d.createElement('style');
            s.id = 'dt-styles';
            s.textContent = css;
            d.head.appendChild(s);
        };

        // Remove se já existir para evitar duplicação
        const oldOverlay = d.getElementById('dt-overlay');
        if (oldOverlay) oldOverlay.remove();

        const overlay = d.createElement('div');
        overlay.id = 'dt-overlay';

        const modal = d.createElement('div');
        modal.id = 'dt-modal';

        // Estrutura HTML
        modal.innerHTML = `
        <div id="dt-header">
            <h2>🛠️ Discord Toolkit</h2>
            <button id="dt-close">×</button>
        </div>
        <div id="dt-body">
            <div class="dt-group">
                <label class="dt-label">Token Extraído</label>
                <textarea id="dt-token" class="dt-input" rows="3" readonly></textarea>
                <button class="dt-btn secondary" onclick="document.getElementById('dt-token').select(); document.execCommand('copy'); alert('Copiado!')">Copiar Token</button>
            </div>
            
            <div class="dt-group">
                <label class="dt-label">Enviar Mensagem</label>
                <input type="text" id="dt-guild" class="dt-input" placeholder="Server ID (ID do Servidor)">
                <input type="text" id="dt-channel" class="dt-input" placeholder="Channel ID (ID do Canal)" style="margin-top: 6px;">
                <textarea id="dt-msg" class="dt-input" placeholder="Sua mensagem..." rows="2" style="margin-top: 6px;"></textarea>
                <button id="dt-send" class="dt-btn" style="margin-top: 8px;">Enviar</button>
                <div id="dt-sent-status" class="dt-status"></div>
            </div>

            <div class="dt-group">
                <button id="dt-show-func" class="dt-btn secondary">Mostrar/Esconder Funções JS</button>
                <div id="dt-func-list"></div>
            </div>
        </div>
    `;

        overlay.appendChild(modal);
        d.body.appendChild(overlay);

        // Fechar modal
        d.getElementById('dt-close').onclick = () => overlay.remove();
        overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

        // --- LÓGICA DE EXTRAÇÃO DE TOKEN ---
        function getToken() {
            // Tenta pegar do objeto global padrão do Discord
            try {
                return window.XHR ? window.XHR.open.toString().match(/"X-Token":"([^"]+)"/)?.[1] : null;
            } catch (e) { };

            // Método Regex robusto (varre window inteira)
            const allVars = Object.values(window);
            for (let obj of allVars) {
                if (obj && typeof obj === 'object') {
                    // O token geralmente começa com "MTI..." ou "NT..."
                    const tokenMatch = JSON.stringify(obj).match(/"token":"([a-zA-Z0-9_\-\.]+)"/);
                    if (tokenMatch) return tokenMatch[1];

                    // Tentativa alternativa buscando propriedade direta
                    if (obj.token && (obj.token.startsWith("MT") || obj.token.startsWith("NT"))) {
                        return obj.token;
                    };
                };
            };
            return null;
        };

        let token = getToken();
        const tokenInput = d.getElementById('dt-token');

        if (token) {
            tokenInput.value = token;
        } else {
            tokenInput.value = "Token não encontrado automaticamente. Tente recarregar o Discord.";
            tokenInput.style.color = "#f04747";
        };

        // --- LÓGICA DE ENVIO DE MENSAGENS ---
        d.getElementById('dt-send').onclick = async () => {
            const statusEl = d.getElementById('dt-sent-status');
            const gId = d.getElementById('dt-guild').value.trim();
            const cId = d.getElementById('dt-channel').value.trim();
            const msg = d.getElementById('dt-msg').value.trim();

            if (!gId || !cId || !msg) {
                statusEl.textContent = "Preencha Server ID, Channel ID e a Mensagem.";
                statusEl.className = "dt-status dt-error";
                return;
            };

            statusEl.textContent = "Enviando...";

            try {
                const res = await fetch(`https://discord.com/api/v9/channels/${cId}/messages`, {
                    method: "POST",
                    headers: {
                        "Authorization": token,
                        "Content-Type": "application/json",
                        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
                    },
                    body: JSON.stringify({ content: msg })
                });

                if (res.ok) {
                    statusEl.textContent = "✅ Enviado com sucesso!";
                    statusEl.className = "dt-status dt-success";
                    d.getElementById('dt-msg').value = ""; // Limpa campo
                } else {
                    const errData = await res.json();
                    throw new Error(errData.message || `Erro ${res.status}`);
                };
            } catch (err) {
                statusEl.textContent = `❌ Erro: ${err.message}`;
                statusEl.className = "dt-status dt-error";
            };
        };

        // --- LISTAR FUNÇÕES ---
        d.getElementById('dt-show-func').onclick = () => {
            const list = d.getElementById('dt-func-list');
            if (list.style.display === 'block') {
                list.style.display = 'none';
                return;
            };

            list.innerHTML = '';
            // Pega funções expostas no escopo do webpack/discord
            const scripts = Array.from(d.querySelectorAll('script')).map(s => s.textContent).join('\n');
            const regex = /function\s+([a-zA-Z_$][0-9a-zA-Z_$]*)\s*\(/g;
            let match;
            const found = new Set();

            while ((match = regex.exec(scripts)) !== null) {
                if (match[1].length > 3) found.add(match[1]);
            };

            // Também tenta pegar do prototype do window
            Object.getOwnPropertyNames(window).forEach(k => {
                if (typeof window[k] === 'function' && k.length > 3) found.add(k);
            });

            if (found.size === 0) {
                list.innerHTML = '<div>Nenhuma função pública encontrada.</div>';
            } else {
                found.forEach(fn => {
                    const div = d.createElement('div');
                    div.textContent = fn;
                    list.appendChild(div);
                });
            }
            list.style.display = 'block';
        };
    } catch (e) {
        console.error("Erro no bookmarklet:", e);
    }
})();
