(() => {
    const TW = (window.TW = window.TW || {});

    const STORAGE_KEY = "tw_aq_autorun";
    const POLL_MS = 60000;

    let queueRunning = false;
    let enabled = localStorage.getItem(STORAGE_KEY) === "1"; //
    let pollTimer = null;

    function getRunnableQuests(all) {
        const api = TW.questsApi;
        return all
            .filter((q) => {
                const st = api.qStatus(q);
                return (st === "available" || st === "pending") && Boolean(api.qPick(q));
            })
            .sort((a, b) => api.qSortKey(a) - api.qSortKey(b));
    }

    async function runAll(items, { silent = false } = {}) {
        const runner = TW.questsRunner;
        const ui = TW.questsUI;
        const api = TW.questsApi;

        if (!runner || !api) return;
        if (queueRunning || (runner.activeQuest && runner.activeQuest.running)) return;

        let list = Array.isArray(items) ? items.filter((q) => Boolean(api.qPick(q))) : [];
        if (!list.length) {
            try {
                const all = await api.loadQuests();
                list = getRunnableQuests(all);
            } catch (err) {
                if (ui && !silent) ui.setStatus("Erro ao buscar missões: " + err.message, "dt-error");
                return;
            }
        }

        if (!list.length) {
            if (ui && !silent) ui.setStatus("Nenhuma missão disponível no momento.", "dt-loading");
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

    function stopWatcher() {
        if (pollTimer) {
            clearTimeout(pollTimer); //
            pollTimer = null;
        }
    }

    function scheduleNext(delay = POLL_MS) {
        stopWatcher();
        if (!enabled) return;

        pollTimer = setTimeout(async () => {
            if (!enabled) return;
            if (TW.getToken && TW.getToken()) {
                await runAll(null, { silent: true });
            }
            scheduleNext(POLL_MS); //
        }, delay);
    }

    function setEnabled(value) {
        enabled = Boolean(value);
        localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0"); //
        if (enabled) {
            scheduleNext(1500);
        } else {
            stopWatcher();
        }
    }

    if (enabled) {
        scheduleNext(3000);
    }

    TW.questsAutorun = {
        get isRunning() {
            return queueRunning;
        },
        get isEnabled() {
            return enabled;
        },
        setEnabled,
        runAll,
        stop: stopWatcher
    };
})();