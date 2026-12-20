(() => {
    const TW = (window.TW = window.TW || {});

    let queueRunning = false;

    async function runAll(items) {
        const runner = TW.questsRunner;
        const ui = TW.questsUI;
        const api = TW.questsApi;

        if (!runner || !api) return;
        if (queueRunning || (runner.activeQuest && runner.activeQuest.running)) return;

        let list = Array.isArray(items) ? items : [];
        if (!list.length) {
            try {
                const all = await api.loadQuests();
                list = all
                    .filter((q) => {
                        const st = api.qStatus(q);
                        return st === "available" || st === "pending";
                    })
                    .sort((a, b) => api.qSortKey(a) - api.qSortKey(b));
            } catch (err) {
                if (ui) ui.setStatus("Erro ao buscar missões: " + err.message, "dt-error");
                return;
            }
        }

        if (!list.length) {
            if (ui) ui.setStatus("Nenhuma missão disponível no momento.", "dt-loading");
            return;
        }

        queueRunning = true;
        try {
            for (const q of list) {
                await runner.runSingle(q);
                if (runner.isCancelled) break;
            }
            if (!runner.isCancelled && ui) {
                ui.setStatus("Fila de missões concluída!", "dt-success");
            }
        } finally {
            queueRunning = false;
            if (ui && TW.getCurrentTab && TW.getCurrentTab() === "quests") {
                ui.render();
            }
        }
    }

    TW.questsAutorun = {
        get isRunning() {
            return queueRunning;
        },
        runAll
    };
})();