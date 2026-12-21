(() => {
    const TW = (window.TW = window.TW || {});
    const { apiReq } = TW;
    const CDN = "https://discordapp.com";

    const Q_PRIORITY = [
        "WATCH_VIDEO",
        "WATCH_VIDEO_ON_MOBILE",
        "PLAY_ON_DESKTOP",
        "STREAM_ON_DESKTOP",
        "PLAY_ON_XBOX",
        "PLAY_ON_PLAYSTATION",
        "PLAY_ACTIVITY"
    ];

    const Q_TEXT = {
        WATCH_VIDEO: "Assistir vídeo",
        WATCH_VIDEO_ON_MOBILE: "Assistir vídeo (mobile)",
        PLAY_ON_DESKTOP: "Jogar no PC",
        STREAM_ON_DESKTOP: "Transmitir no PC",
        PLAY_ON_XBOX: "Jogar no Xbox",
        PLAY_ON_PLAYSTATION: "Jogar no PlayStation",
        PLAY_ACTIVITY: "Atividade"
    };

    async function loadQuests() {
        try {
            const r = await apiReq("/quests/@me");
            return r && r.ok && r.data && Array.isArray(r.data.quests) ? r.data.quests : [];
        } catch (_) {
            return [];
        }
    }

    async function loadOrbs() {
        try {
            const r = await apiReq("/users/@me/virtual-currency/balance");
            return r && r.data && typeof r.data.balance === "number" ? r.data.balance : null;
        } catch (_) {
            return null;
        }
    }

    const questName = (q) => (q.config && q.config.messages && q.config.messages.quest_name) || "Missão";

    const qTasks = (q) => (q.config && q.config.task_config_v2 && q.config.task_config_v2.tasks) || {};

    function qPick(q) {
        const t = qTasks(q);
        const mkTask = (k) => {
            const task = t[k] || {};
            const app = (Array.isArray(task.applications) && task.applications[0] && task.applications[0].id)
                || (q.config && q.config.application && q.config.application.id)
                || null;
            return { type: k, target: task.target || task.target_seconds || 0, appId: app };
        };
        for (const k of Q_PRIORITY) if (t[k]) return mkTask(k);
        const k = Object.keys(t)[0];
        return k ? mkTask(k) : null;
    }

    const qProgress = (us, type) => {
        const p = us && us.progress && us.progress[type];
        return p && typeof p.value === "number" ? p.value : 0;
    };

    const qUserStatus = (d) => (d && (d.quest_user_status || d.user_status || d)) || {};

    const qFirstReward = (q) =>
        q.config && q.config.rewards_config && q.config.rewards_config.rewards && q.config.rewards_config.rewards[0];

    function qRewardType(q) {
        const r = qFirstReward(q);
        if (!r) return "other";
        return r.type === 4 ? "orbs" : "item";
    }

    function qReward(q) {
        const r = qFirstReward(q);
        if (!r) return "Recompensa";
        if (r.type === 4) return `${r.orb_quantity} Orbs`;
        return (r.messages && r.messages.name) || "Recompensa";
    }

    function filterByReward(quests, filter = "all") {
        if (filter === "all") return quests;
        return quests.filter((q) => qRewardType(q) === filter);
    }

    function qDur(sec) {
        if (sec >= 60) {
            const m = Math.floor(sec / 60), s = sec % 60;
            return s ? `${m}min ${s}s` : `${m}min`;
        }
        return `${sec}s`;
    }

    function qAsset(q) {
        const a = (q.config && q.config.assets) || {};
        const p = a.game_tile_dark || a.game_tile || a.hero;
        return p ? (p.startsWith("http") ? p : `${CDN}/${p}`) : "";
    }

    function qStatus(q) {
        const now = Date.now();
        const exp = q.config && q.config.expires_at ? new Date(q.config.expires_at).getTime() : 0;
        const us = q.user_status || {};
        if (us.completed_at) return "done";
        if (exp && exp < now) return "expired";
        if (us.enrolled_at) return "pending";
        return "available";
    }

    function qSortKey(q) {
        const pick = qPick(q);
        const vid = pick && pick.type.startsWith("WATCH_") ? 0 : 1;
        const orbs = qRewardType(q) === "orbs" ? 0 : 1;
        return vid * 2 + orbs;
    }

    function startPolling(onUpdate, intervalMs = 60000) {
        let timer = null;
        const tick = async () => {
            const [quests, orbs] = await Promise.all([loadQuests(), loadOrbs()]);
            if (typeof onUpdate === "function") onUpdate({ quests, orbs });
        };
        tick();
        timer = setInterval(tick, intervalMs);
        return () => clearInterval(timer);
    }

    TW.questsApi = {
        Q_TEXT,
        loadQuests,
        loadOrbs,
        questName,
        qTasks,
        qPick,
        qProgress,
        qUserStatus,
        qRewardType,
        qReward,
        filterByReward,
        qDur,
        qAsset,
        qStatus,
        qSortKey,
        startPolling
    };
})();