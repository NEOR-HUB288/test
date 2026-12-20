(() => {
    const TW = (window.TW = window.TW || {});
    const { doc, mk, getToken } = TW;
    const api = TW.questsApi;

    const tabQuestsContent = mk("div", {});
    let questFilter = "available";
    let questStatusMsg = "";
    let questStatusKind = "";

    function setQuestStatus(text, kind = "") {
        questStatusMsg = text;
        questStatusKind = kind;
        const stEl = doc.getElementById("tw-q-global-status");
        if (stEl) {
            stEl.textContent = text;
            stEl.className = "dt-status " + kind;
        }
    }

    function updateProgressUI(cur, tot) {
        const runner = TW.questsRunner;
        if (runner && runner.activeQuest) {
            runner.activeQuest.current = cur;
            runner.activeQuest.target = tot;
        }
        const bar = doc.getElementById("tw-q-bar");
        const txt = doc.getElementById("tw-q-prog-txt");
        if (bar && txt) {
            const pct = tot > 0 ? Math.min(100, Math.round((cur / tot) * 100)) : 0;
            bar.style.width = pct + "%";
            txt.textContent = `${cur}s / ${tot}s (${pct}%)`;
        }
    }

    async function renderQuestsTab() {
        tabQuestsContent.innerHTML = "";

        if (!getToken()) {
            tabQuestsContent.appendChild(
                mk("div", { className: "tw-empty" }, ["Token não capturado. Verifique a aba Geral."])
            );
            return;
        }

        const runner = TW.questsRunner;
        if (runner && runner.activeQuest && runner.activeQuest.running) {
            const cancelBtn = mk(
                "button",
                { className: "dt-btn danger", style: "width:auto;padding:8px 20px;margin-top:12px" },
                ["Cancelar Missão"]
            );
            cancelBtn.onclick = () => {
                runner.cancel();
                cancelBtn.disabled = true;
                cancelBtn.textContent = "Cancelando...";
            };

            const progBox = mk("div", { className: "tw-box", style: "text-align:center;padding:16px" }, [
                mk("div", { style: "font-size:15px;font-weight:700;color:#fff" }, ["Executando Missão"]),
                mk("div", { style: "font-size:12px;color:#949ba4;margin-top:4px" }, [runner.activeQuest.name]),
                mk("div", { className: "tw-bar-bg" }, [mk("div", { id: "tw-q-bar", className: "tw-bar-fill" })]),
                mk("div", { id: "tw-q-prog-txt", style: "font-size:13px;color:#dbdee1" }, ["Iniciando..."]),
                cancelBtn
            ]);
            tabQuestsContent.appendChild(progBox);
            updateProgressUI(runner.activeQuest.current, runner.activeQuest.target);
            return;
        }

        const orbsVal = mk("span", {}, ["..."]);
        const refreshBtn = mk(
            "button",
            { className: "dt-btn secondary", style: "width:auto;padding:6px 12px;font-size:12px" },
            ["Atualizar"]
        );
        refreshBtn.onclick = () => renderQuestsTab();

        tabQuestsContent.appendChild(
            mk("div", { className: "tw-box tw-row-between" }, [
                mk("div", { style: "font-size:13px;font-weight:600;color:#f2f3f5" }, ["Orbs: ", orbsVal]),
                refreshBtn
            ])
        );

        const statusBar = mk(
            "div",
            { id: "tw-q-global-status", className: "dt-status " + questStatusKind, style: "margin:0 0 10px" },
            [questStatusMsg]
        );
        tabQuestsContent.appendChild(statusBar);

        const loadingEl = mk("div", { className: "tw-empty" }, ["Carregando missões..."]);
        tabQuestsContent.appendChild(loadingEl);

        api.loadOrbs().then((b) => {
            orbsVal.textContent = b == null ? "—" : b.toLocaleString("pt-BR");
        });

        let quests = [];
        try {
            quests = await api.loadQuests();
        } catch (err) {
            loadingEl.textContent = "Erro ao carregar missões: " + err.message;
            return;
        }
        loadingEl.remove();

        if (!quests.length) {
            tabQuestsContent.appendChild(mk("div", { className: "tw-empty" }, ["Nenhuma missão encontrada."]));
            return;
        }

        const claimable = (q) => {
            const us = q.user_status || {};
            return !!us.completed_at && !us.claimed_at;
        };

        const inFilter = (q, f) => {
            const s = api.qStatus(q);
            if (f === "available") return s === "available" || s === "pending";
            if (f === "done") return s === "done";
            if (f === "rewards") return claimable(q);
            return true;
        };

        const filters = [
            ["available", "Disponíveis"],
            ["rewards", "Recompensas"],
            ["done", "Concluídas"]
        ];

        const pillsWrap = mk("div", { className: "tw-pills" });
        const listWrap = mk("div", {});

        const drawList = () => {
            listWrap.innerHTML = "";
            const items = quests
                .filter((q) => inFilter(q, questFilter))
                .sort((a, b) => api.qSortKey(a) - api.qSortKey(b));

            if (questFilter === "available" && items.length > 0) {
                const allBtn = mk("button", { className: "dt-btn", style: "margin-bottom:10px" }, [
                    `Fazer Todas as Missões (${items.length})`
                ]);
                allBtn.onclick = () => {
                    if (TW.questsAutorun) TW.questsAutorun.runAll(items);
                };
                listWrap.appendChild(allBtn);
            }

            if (!items.length) {
                listWrap.appendChild(mk("div", { className: "tw-empty" }, ["Nenhuma missão nesta categoria."]));
                return;
            }

            const badgeMap = {
                available: "Disponível",
                pending: "Em andamento",
                done: "Concluída",
                expired: "Expirada"
            };

            for (const q of items) {
                const st = api.qStatus(q);
                const pick = api.qPick(q);
                const thumb = api.qAsset(q);
                const isRewTab = questFilter === "rewards";
                const taskLabel = pick
                    ? `${api.Q_TEXT[pick.type] || pick.type} • ${api.qDur(pick.target)}`
                    : "Tarefa não suportada";

                const infoCol = mk("div", { className: "tw-info" }, [
                    mk("div", { className: "tw-row-between" }, [
                        mk("div", { className: "tw-name", title: api.questName(q) }, [api.questName(q)]),
                        mk("span", { className: "tw-badge " + (isRewTab ? "reward" : st) }, [
                            isRewTab ? "Coletar" : badgeMap[st] || st
                        ])
                    ]),
                    mk("div", { className: "tw-sub" }, [taskLabel]),
                    mk("div", { className: "tw-rew" }, [api.qReward(q)])
                ]);

                if (isRewTab) {
                    const cBtn = mk(
                        "button",
                        { className: "dt-btn green", style: "margin-top:8px;padding:7px 10px;font-size:13px" },
                        ["Coletar Recompensa"]
                    );
                    cBtn.onclick = async () => {
                        if (!TW.questsRunner) return;
                        cBtn.disabled = true;
                        cBtn.textContent = "Coletando...";
                        const res = await TW.questsRunner.claimWithCaptcha(q);
                        if (res.ok) {
                            setQuestStatus(`Recompensa de "${api.questName(q)}" coletada!`, "dt-success");
                            renderQuestsTab();
                        } else {
                            cBtn.disabled = false;
                            cBtn.textContent = "Coletar Recompensa";
                            setQuestStatus(res.error || "Falha ao coletar.", "dt-error");
                        }
                    };
                    infoCol.appendChild(cBtn);
                } else if ((st === "available" || st === "pending") && pick) {
                    const doBtn = mk(
                        "button",
                        { className: "dt-btn", style: "margin-top:8px;padding:7px 10px;font-size:13px" },
                        [st === "pending" ? "Continuar Missão" : "Fazer Missão"]
                    );
                    doBtn.onclick = async () => {
                        if (!TW.questsRunner) return;
                        await TW.questsRunner.runSingle(q);
                        if (TW.getCurrentTab && TW.getCurrentTab() === "quests") renderQuestsTab();
                    };
                    infoCol.appendChild(doBtn);
                }

                const card = mk("div", { className: "tw-card", style: "align-items:flex-start" }, [
                    thumb
                        ? mk("img", {
                            className: "tw-thumb",
                            src: thumb,
                            onerror: function () {
                                this.style.display = "none";
                            }
                        })
                        : mk("div", { className: "tw-thumb" }),
                    infoCol
                ]);
                listWrap.appendChild(card);
            }
        };

        filters.forEach(([key, label]) => {
            const count = quests.filter((q) => inFilter(q, key)).length;
            const pill = mk(
                "button",
                { className: "tw-pill" + (key === questFilter ? " on" : ""), type: "button" },
                [`${label} (${count})`]
            );
            pill.onclick = () => {
                questFilter = key;
                pillsWrap.querySelectorAll(".tw-pill").forEach((el) => el.classList.remove("on"));
                pill.classList.add("on");
                drawList();
            };
            pillsWrap.appendChild(pill);
        });
        tabQuestsContent.appendChild(pillsWrap);
        tabQuestsContent.appendChild(listWrap);
        drawList();
    }
    TW.questsUI = {
        render: renderQuestsTab,
        setStatus: setQuestStatus,
        updateProgress: updateProgressUI
    };
    if (TW.registerTab) {
        TW.registerTab({
            id: "quests",
            label: "Missões",
            el: tabQuestsContent,
            onOpen: renderQuestsTab
        });
    }
})();