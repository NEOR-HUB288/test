(() => {
    const TW = (window.TW = window.TW || {});
    const { apiReq } = TW;
    const api = TW.questsApi;

    let activeQuest = null;
    let abortCtrl = null;

    function sleep(ms, signal) {
        return new Promise((resolve) => {
            if (signal && signal.aborted) return resolve();
            const timer = setTimeout(() => {
                if (signal) signal.removeEventListener("abort", onAbort);
                resolve();
            }, ms);
            const onAbort = () => {
                clearTimeout(timer);
                resolve();
            };
            if (signal) signal.addEventListener("abort", onAbort, { once: true });
        });
    }

    async function claimQuest(q, headers) {
        const body = { platform: 0, location: 11, metadata_sealed: null };
        if (q.traffic_metadata_sealed) body.traffic_metadata_sealed = q.traffic_metadata_sealed;

        const r = await apiReq(`/quests/${q.id}/claim-reward`, "POST", body, headers);
        if (r.ok || r.status === 200) {
            const d = r.data || {};
            const errs = Array.isArray(d.errors) ? d.errors : [];
            if (errs.length && !d.claimed_at) {
                return { ok: false, error: (errs[0] && errs[0].message) || "Coleta recusada" };
            }
            return { ok: true };
        }

        if (r.data && r.data.captcha_sitekey) {
            return {
                ok: false,
                captcha: {
                    sitekey: r.data.captcha_sitekey,
                    rqdata: r.data.captcha_rqdata || null,
                    rqtoken: r.data.captcha_rqtoken || null,
                    sessionId: r.data.captcha_session_id || null
                }
            };
        }

        return { ok: false, error: (r.data && r.data.message) || `Erro ${r.status}` };
    }

    async function claimWithCaptcha(q) {
        let res = await claimQuest(q);
        for (let i = 0; i < 3 && res.captcha; i++) {
            const cap = res.captcha;
            const tok = TW.questsCaptcha ? await TW.questsCaptcha.solve(cap) : null;
            if (!tok) return { ok: false, error: "Verificação cancelada." };

            const h = { "x-captcha-key": tok };
            if (cap.rqtoken) h["x-captcha-rqtoken"] = cap.rqtoken;
            if (cap.sessionId) h["x-captcha-session-id"] = cap.sessionId;
            res = await claimQuest(q, h);
        }
        return res;
    }

    async function claimAll(quests, useCaptcha = true) {
        let claimed = 0;
        let failed = 0;
        for (const q of quests) {
            const res = useCaptcha ? await claimWithCaptcha(q) : await claimQuest(q);
            if (res.ok) claimed++;
            else failed++;
            await sleep(800);
        }
        return { claimed, failed };
    }

    async function completeQuest(q, onProgress, signal) {
        const pick = api.qPick(q);
        if (!pick) throw new Error("Missão sem tarefa suportada.");

        const { type, target, appId } = pick;
        const id = q.id;
        let us = q.user_status || {};

        if (!us.enrolled_at) {
            const body = { location: 11, metadata_sealed: null };
            if (q.traffic_metadata_sealed) body.traffic_metadata_sealed = q.traffic_metadata_sealed;

            const en = await apiReq(`/quests/${id}/enroll`, "POST", body);
            if (!(en.ok || en.status === 200 || en.status === 204)) {
                throw new Error("Falha ao inscrever (" + en.status + ")");
            }
            us = { ...us, ...api.qUserStatus(en.data) };
            if (!us.enrolled_at) us.enrolled_at = new Date().toISOString();
        }

        if (us.completed_at) return true;

        let cur = Math.min(target, api.qProgress(us, type));
        let fails = 0;
        onProgress(cur, target);

        const failed = (res) => {
            if (++fails >= 10) throw new Error(`Progresso recusado pelo servidor (${res.status})`);
        };

        const isCancelled = () => Boolean(signal && signal.aborted);

        if (type.startsWith("WATCH_")) {
            const enrolledAt = Date.parse(us.enrolled_at) || Date.now();
            while (cur < target && !isCancelled()) {
                const allowed = Math.floor((Date.now() - enrolledAt) / 1000) + 10;
                const next = Math.min(target, cur + 7);
                if (next > allowed) {
                    await sleep(1000, signal);
                    continue;
                }

                const res = await apiReq(`/quests/${id}/video-progress`, "POST", { timestamp: next });
                if (res.status === 429) {
                    await sleep(8000, signal);
                    continue;
                }
                if (res.status === 400) {
                    failed(res);
                    await sleep(5000, signal);
                    continue;
                }
                if (res.ok || res.status === 200) {
                    fails = 0;
                    const st = api.qUserStatus(res.data);
                    cur = next;
                    onProgress(cur, target);
                    if (st.completed_at) {
                        cur = target;
                        break;
                    }
                } else {
                    failed(res);
                    await sleep(5000, signal);
                    continue;
                }
                await sleep(1000, signal);
            }
        } else {
            const hb = (terminal) => {
                const b = { terminal };
                if (appId) b.application_id = appId;
                if (type === "STREAM_ON_DESKTOP" || type === "PLAY_ACTIVITY") {
                    b.stream_key = `call:${id}:1`;
                }
                return apiReq(`/quests/${id}/heartbeat`, "POST", b);
            };

            let stuck = 0;
            while (cur < target && !isCancelled()) {
                const res = await hb(false);
                if (res.status === 429) {
                    await sleep(8000, signal);
                    continue;
                }
                if (!(res.ok || res.status === 200)) {
                    failed(res);
                    await sleep(10000, signal);
                    continue;
                }

                fails = 0;
                const st = api.qUserStatus(res.data);
                if (st.completed_at) {
                    cur = target;
                    break;
                }

                const np = api.qProgress(st, type);
                if (np > cur) {
                    cur = Math.min(np, target);
                    stuck = 0;
                    onProgress(cur, target);
                    if (cur >= target) {
                        await hb(true);
                        break;
                    }
                } else if (++stuck >= 8) {
                    await hb(true);
                    throw new Error("O progresso parou de subir para esta missão.");
                }
                await sleep(24000, signal);
            }

            if (isCancelled()) {
                await hb(true).catch(() => {});
            }
        }

        return cur >= target;
    }

    async function runSingle(q) {
        if (activeQuest && activeQuest.running) return false;

        const pick = api.qPick(q);
        abortCtrl = new AbortController();
        activeQuest = {
            id: q.id,
            name: api.questName(q),
            current: 0,
            target: (pick && pick.target) || 0,
            running: true
        };

        const ui = TW.questsUI;
        if (ui && TW.getCurrentTab && TW.getCurrentTab() === "quests") {
            ui.render();
        }

        let ok = false;
        try {
            ok = await completeQuest(
                q,
                (c, t) => {
                    if (ui) ui.updateProgress(c, t);
                },
                abortCtrl.signal
            );

            if (ok) {
                const cl = await claimQuest(q);
                if (ui) {
                    if (cl.ok) {
                        ui.setStatus(`Missão "${activeQuest.name}" concluída e recompensa coletada.`, "dt-success");
                    } else if (cl.captcha) {
                        ui.setStatus(`Missão concluída. Vá em "Recompensas" para resolver o hCaptcha e coletar.`, "dt-loading");
                    } else {
                        ui.setStatus(`Missão concluída, mas recompensa pendente (${cl.error}).`, "dt-error");
                    }
                }
            } else if (abortCtrl.signal.aborted && ui) {
                ui.setStatus(`Missão "${activeQuest.name}" cancelada.`, "");
            }
        } catch (err) {
            if (ui) ui.setStatus(`Erro: ${err.message}`, "dt-error");
        } finally {
            activeQuest.running = false;
            abortCtrl = null;
        }

        return ok;
    }

    TW.questsRunner = {
        get activeQuest() {
            return activeQuest;
        },
        get isCancelled() {
            return Boolean(abortCtrl && abortCtrl.signal.aborted);
        },
        cancel() {
            if (abortCtrl) abortCtrl.abort();
        },
        claimQuest,
        claimWithCaptcha,
        claimAll,
        completeQuest,
        runSingle
    };
})();