/* ======================================
   CUBESTEP 3.4
   ТАЙМЕР СПИДКУБЕРА
   Пробел / касание: удержать — готовность, отпустить — старт,
   нажать снова — остановка. Esc — отмена попытки.
====================================== */

"use strict";

(() => {

    const app = document.querySelector("[data-timer-app]");

    if (!app) return;

    const PUZZLES = (window.CubeStepScramble || {}).PUZZLES || {};

    const DATA_KEY = "cubestep.timer.solves.v1";
    const SETTINGS_KEY = "cubestep.timer.settings.v1";
    const STREAK_KEY = "cubestep.timer.streak.v1";

    const DEFAULT_PUZZLE = "3x3";

    /* ---------- ХРАНИЛИЩЕ ---------- */

    function read(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch {
            return fallback;
        }
    }

    function write(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch {
            // Без сохранения таймер продолжает работать.
        }
    }

    const settings = Object.assign(
        { puzzle: DEFAULT_PUZZLE, inspection: true },
        read(SETTINGS_KEY, {})
    );

    if (!PUZZLES[settings.puzzle]) {
        settings.puzzle = DEFAULT_PUZZLE;
    }

    let store = read(DATA_KEY, {});

    if (!store || typeof store !== "object") {
        store = {};
    }

    function session() {

        if (!Array.isArray(store[settings.puzzle])) {
            store[settings.puzzle] = [];
        }

        return store[settings.puzzle];
    }

    function persist() {
        write(DATA_KEY, store);
        write(SETTINGS_KEY, settings);
    }

    /* ---------- СТАТИСТИКА ---------- */

    const Stats = window.CubeStepStats;

    const format = Stats.format;
    const formatWithPenalty = Stats.formatSolve;
    const singleTime = Stats.singleTime;

    /* ---------- СЕРИЯ ДНЕЙ ---------- */

    function todayKey() {

        const now = new Date();

        return [
            now.getFullYear(),
            String(now.getMonth() + 1).padStart(2, "0"),
            String(now.getDate()).padStart(2, "0")
        ].join("-");
    }

    function touchStreak() {

        const streak = read(STREAK_KEY, { date: "", days: 0 });
        const today = todayKey();

        if (streak.date === today) {
            return streak.days;
        }

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);

        const yesterdayKey = [
            yesterday.getFullYear(),
            String(yesterday.getMonth() + 1).padStart(2, "0"),
            String(yesterday.getDate()).padStart(2, "0")
        ].join("-");

        const days = streak.date === yesterdayKey
            ? streak.days + 1
            : 1;

        write(STREAK_KEY, { date: today, days });

        return days;
    }

    function currentStreak() {

        const streak = read(STREAK_KEY, { date: "", days: 0 });
        const today = todayKey();

        if (streak.date !== today) {
            return 0;
        }

        return streak.days;
    }

    /* ---------- ЭЛЕМЕНТЫ ---------- */

    const stage = app.querySelector("[data-timer-stage]");
    const timeEl = app.querySelector("[data-timer-time]");
    const hintEl = app.querySelector("[data-timer-hint]");
    const scrambleEl = app.querySelector("[data-scramble]");
    const tabsEl = app.querySelector("[data-puzzle-tabs]");
    const historyEl = app.querySelector("[data-history]");
    const chartEl = app.querySelector("[data-chart]");
    const statsEl = app.querySelector("[data-stats]");
    const inspectionBox = app.querySelector("[data-inspection-toggle]");
    const resetButton = app.querySelector("[data-reset-session]");
    const scrambleButton = app.querySelector("[data-new-scramble]");
    const copyButton = app.querySelector("[data-copy-scramble]");
    const liveEl = app.querySelector("[data-live]");

    const state = {
        scramble: "",
        running: false,
        armed: false,
        inspecting: false,
        pressed: false,
        startedAt: 0,
        inspectionEnd: 0,
        inspectionPenalty: "none",
        frame: 0,
        interval: 0,
        pointerId: null
    };

    /* ---------- СКРАМБЛЫ ---------- */

    function newScramble() {

        const puzzle = PUZZLES[settings.puzzle];

        if (!puzzle) return;

        state.scramble = puzzle.generate();

        scrambleEl.textContent = state.scramble;

        scrambleEl.classList.toggle(
            "is-multiline",
            state.scramble.includes("\n")
        );
    }

    /* ---------- ОТОБРАЖЕНИЕ ---------- */

    function setStageMode(mode) {

        stage.dataset.mode = mode;
    }

    function paintTime(text) {
        timeEl.textContent = text;
    }

    function announce(text) {

        if (liveEl) {
            liveEl.textContent = text;
        }
    }

    /* ---------- ТАЙМЕР ---------- */

    function tick() {

        paintTime(format(performance.now() - state.startedAt));

        state.frame = requestAnimationFrame(tick);
    }

    function beginInspection() {

        state.inspecting = true;
        state.inspectionEnd = performance.now() + 15000;
        state.inspectionPenalty = "none";

        setStageMode("inspection");
        hintEl.textContent = "Пробел — готовность, Esc — отмена";

        state.interval = window.setInterval(paintInspection, 90);

        paintInspection();
    }

    function paintInspection() {

        const left = state.inspectionEnd - performance.now();
        const seconds = left / 1000;

        if (seconds > 0) {
            paintTime(String(Math.ceil(seconds)));
        } else if (seconds > -2) {
            paintTime("+2");
            state.inspectionPenalty = "+2";
        } else {
            paintTime("DNF");
            state.inspectionPenalty = "DNF";
        }

        stage.classList.toggle("is-warning", seconds <= 8 && seconds > 3);
        stage.classList.toggle("is-danger", seconds <= 3);
    }

    function stopInspection() {

        if (!state.inspecting) return;

        state.inspecting = false;

        window.clearInterval(state.interval);
        state.interval = 0;

        stage.classList.remove("is-warning", "is-danger");
    }

    function arm() {

        if (state.running || state.armed) return;

        state.armed = true;

        if (state.inspecting) {
            stopInspection();
        }

        setStageMode("armed");

        paintTime("0.000");

        hintEl.textContent = "Отпусти, чтобы начать";
    }

    function run() {

        if (!state.armed) return;

        state.armed = false;
        state.running = true;
        state.pressed = false;
        state.startedAt = performance.now();

        setStageMode("running");
        hintEl.textContent = "Пробел — остановить";

        tick();
    }

    function finish() {

        const ms = Math.round(performance.now() - state.startedAt);

        state.running = false;

        cancelAnimationFrame(state.frame);

        paintTime(format(ms));

        setStageMode("idle");

        if (ms < 150) {
            hintEl.textContent = "Слишком быстро — попытка не записана";
            paintTime("0.000");
            return;
        }

        const penalty = state.inspectionPenalty === "none"
            ? "none"
            : state.inspectionPenalty;

        const solve = {
            ms,
            penalty,
            scramble: state.scramble,
            at: Date.now()
        };

        session().push(solve);

        persist();

        touchStreak();

        renderAll();

        hintEl.textContent = penalty === "none"
            ? "Готово. Пробел — следующая попытка"
            : "Записано с штрафом " + penalty;

        announce(formatWithPenalty(solve) + " — попытка записана");

        state.inspectionPenalty = "none";

        newScramble();
    }

    function cancel() {

        cancelAnimationFrame(state.frame);
        stopInspection();

        state.running = false;
        state.armed = false;
        state.pressed = false;
        state.inspectionPenalty = "none";

        setStageMode("idle");
        paintTime("0.000");

        hintEl.textContent = "Пробел — старт";
    }

    /* ---------- УПРАВЛЕНИЕ ---------- */

    function press() {

        if (state.running) {
            finish();
            return;
        }

        if (state.armed) return;

        if (state.inspecting) {
            arm();
            return;
        }

        if (settings.inspection) {
            beginInspection();
        } else {
            arm();
        }
    }

    function release() {

        if (state.armed) {
            run();
        }
    }

    function isTyping(target) {

        return Boolean(
            target &&
            target.closest &&
            target.closest(
                "input, textarea, select, [contenteditable='true']"
            )
        );
    }

    function isInteractive(target) {

        return Boolean(
            target &&
            target.closest &&
            target.closest("button, a")
        );
    }

    document.addEventListener("keydown", event => {

        if (isTyping(event.target)) return;

        if (event.code === "Escape") {
            cancel();
            return;
        }

        if (event.code !== "Space" && event.key !== " ") {
            return;
        }

        if (isInteractive(event.target)) {
            return;
        }

        event.preventDefault();

        if (event.repeat || state.pressed) {
            return;
        }

        state.pressed = true;

        press();
    });

    document.addEventListener("keyup", event => {

        if (isTyping(event.target)) return;

        if (event.code !== "Space" && event.key !== " ") {
            return;
        }

        if (isInteractive(event.target)) {
            return;
        }

        event.preventDefault();

        state.pressed = false;

        release();
    });

    stage.addEventListener("pointerdown", event => {

        if (event.button !== undefined && event.button !== 0) {
            return;
        }

        event.preventDefault();

        state.pointerId = event.pointerId;
        state.pressed = true;

        press();
    });

    window.addEventListener("pointerup", event => {

        if (state.pointerId !== null && event.pointerId !== state.pointerId) {
            return;
        }

        state.pointerId = null;
        state.pressed = false;

        release();
    });

    window.addEventListener("pointercancel", () => {

        state.pointerId = null;
        state.pressed = false;

        if (!state.running) {
            cancel();
        }
    });

    window.addEventListener("blur", () => {

        if (state.running) {
            finish();
        } else {
            cancel();
        }
    });

    /* ---------- ГРАФИК ---------- */

    const chartCtx = chartEl ? chartEl.getContext("2d") : null;

    function drawChart() {

        if (!chartCtx) return;

        const ratio = Math.min(window.devicePixelRatio || 1, 2);

        const width = chartEl.clientWidth;
        const height = chartEl.clientHeight;

        if (width < 2 || height < 2) return;

        chartEl.width = Math.round(width * ratio);
        chartEl.height = Math.round(height * ratio);

        chartCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
        chartCtx.clearRect(0, 0, width, height);

        const values = session()
            .slice(-40)
            .map(singleTime)
            .filter(value => value !== null);

        if (values.length < 2) {
            chartCtx.fillStyle = "rgba(128,140,170,.65)";
            chartCtx.font = "13px Inter, sans-serif";
            chartCtx.textAlign = "center";
            chartCtx.fillText(
                "График появится после двух попыток",
                width / 2,
                height / 2
            );
            return;
        }

        const dark = document.body.classList.contains("dark");

        const min = Math.min(...values);
        const max = Math.max(...values);
        const span = Math.max(max - min, 1);

        const padding = 8;

        const point = (value, index) => [
            padding + (index / (values.length - 1)) * (width - padding * 2),
            padding + (1 - (value - min) / span) * (height - padding * 2)
        ];

        const points = values.map(point);

        const gradient = chartCtx.createLinearGradient(0, 0, 0, height);

        gradient.addColorStop(
            0,
            dark ? "rgba(72,181,255,.28)" : "rgba(0,113,227,.20)"
        );

        gradient.addColorStop(1, "rgba(0,113,227,0)");

        chartCtx.beginPath();
        chartCtx.moveTo(points[0][0], height);

        points.forEach(([x, y]) => chartCtx.lineTo(x, y));

        chartCtx.lineTo(points[points.length - 1][0], height);
        chartCtx.closePath();
        chartCtx.fillStyle = gradient;
        chartCtx.fill();

        chartCtx.beginPath();

        points.forEach(([x, y], index) => {
            if (index === 0) {
                chartCtx.moveTo(x, y);
            } else {
                chartCtx.lineTo(x, y);
            }
        });

        chartCtx.strokeStyle = dark ? "#48b5ff" : "#0071e3";
        chartCtx.lineWidth = 2;
        chartCtx.lineJoin = "round";
        chartCtx.stroke();

        const bestIndex = values.indexOf(min);
        const [bx, by] = points[bestIndex];

        chartCtx.beginPath();
        chartCtx.arc(bx, by, 3.4, 0, Math.PI * 2);
        chartCtx.fillStyle = dark ? "#48b5ff" : "#0071e3";
        chartCtx.fill();

        chartCtx.beginPath();
        chartCtx.arc(bx, by, 6.4, 0, Math.PI * 2);
        chartCtx.strokeStyle = dark
            ? "rgba(72,181,255,.35)"
            : "rgba(0,113,227,.30)";
        chartCtx.lineWidth = 1.5;
        chartCtx.stroke();
    }

    /* ---------- ИСТОРИЯ ---------- */

    function renderHistory() {

        const solves = session();

        historyEl.replaceChildren();

        if (!solves.length) {

            const empty = document.createElement("li");

            empty.className = "history-empty";
            empty.textContent =
                "Пока нет попыток. Удерживай пробел — и поехали.";

            historyEl.append(empty);

            return;
        }

        const fragment = document.createDocumentFragment();
        const from = Math.max(0, solves.length - 40);

        for (let index = solves.length - 1; index >= from; index--) {

            const solve = solves[index];

            const item = document.createElement("li");

            item.className = "solve";
            item.dataset.index = String(index);

            if (solve.penalty === "DNF") {
                item.classList.add("is-dnf");
            }

            const number = document.createElement("span");
            number.className = "solve-index";
            number.textContent = "#" + (index + 1);

            const time = document.createElement("strong");
            time.className = "solve-time";
            time.textContent = formatWithPenalty(solve);

            const scramble = document.createElement("span");
            scramble.className = "solve-scramble";
            scramble.textContent = solve.scramble || "";
            scramble.title = solve.scramble || "";

            const actions = document.createElement("div");
            actions.className = "solve-actions";

            [
                { key: "+2", label: "+2", title: "Добавить 2 секунды" },
                { key: "DNF", label: "DNF", title: "Не собрано" },
                { key: "delete", label: "✕", title: "Удалить попытку" }
            ].forEach(action => {

                const button = document.createElement("button");

                button.type = "button";
                button.className = "solve-action";
                button.textContent = action.label;
                button.title = action.title;
                button.setAttribute("aria-label", action.title);

                if (solve.penalty === action.key) {
                    button.classList.add("is-active");
                }

                button.addEventListener("click", () => {

                    if (action.key === "delete") {
                        solves.splice(index, 1);
                    } else if (solve.penalty === action.key) {
                        solve.penalty = "none";
                    } else {
                        solve.penalty = action.key;
                    }

                    persist();
                    renderAll();
                });

                actions.append(button);
            });

            item.append(number, time, scramble, actions);

            fragment.append(item);
        }

        historyEl.append(fragment);
    }

    /* ---------- СТАТИСТИКА ---------- */

    function renderStats() {

        const solves = session();

        const values = {
            last: solves.length ? singleTime(solves[solves.length - 1]) : undefined,
            best: Stats.bestOf(solves),
            ao5: Stats.averageOf(solves, 5),
            ao12: Stats.averageOf(solves, 12),
            mean: Stats.meanOf(solves),
            count: solves.length,
            streak: currentStreak()
        };

        app.querySelectorAll("[data-stat]").forEach(element => {

            const key = element.dataset.stat;
            const value = values[key];

            if (key === "count") {
                element.textContent = String(value);
                return;
            }

            if (key === "streak") {
                element.textContent = value ? value + " дн." : "—";
                return;
            }

            element.textContent = Stats.statText(value);
        });
    }

    function renderAll() {

        renderStats();
        renderHistory();
        drawChart();
    }

    /* ---------- ПЕРЕКЛЮЧАТЕЛИ ---------- */

    function renderTabs() {

        tabsEl.querySelectorAll("[data-puzzle]").forEach(button => {

            const selected = button.dataset.puzzle === settings.puzzle;

            button.classList.toggle("selected", selected);
            button.setAttribute("aria-pressed", String(selected));
        });
    }

    tabsEl.addEventListener("click", event => {

        const button = event.target.closest("[data-puzzle]");

        if (!button) return;

        if (state.running || state.armed) return;

        settings.puzzle = button.dataset.puzzle;

        if (!PUZZLES[settings.puzzle]) return;

        persist();

        cancel();
        renderTabs();
        newScramble();
        renderAll();

        button.blur();
    });

    scrambleButton.addEventListener("click", () => {

        if (state.running) return;

        newScramble();
        scrambleButton.blur();
    });

    copyButton.addEventListener("click", async () => {

        try {
            await navigator.clipboard.writeText(state.scramble);
            copyButton.textContent = "Скопировано";
        } catch {
            copyButton.textContent = "Не удалось";
        }

        window.setTimeout(() => {
            copyButton.textContent = "Копировать";
        }, 1600);

        copyButton.blur();
    });

    inspectionBox.checked = Boolean(settings.inspection);

    inspectionBox.addEventListener("change", () => {

        settings.inspection = inspectionBox.checked;

        persist();

        inspectionBox.blur();
    });

    resetButton.addEventListener("click", () => {

        const solves = session();

        if (!solves.length) return;

        const ok = window.confirm(
            "Удалить все попытки для этой головоломки? " +
            "Действие нельзя отменить."
        );

        if (!ok) return;

        store[settings.puzzle] = [];
        persist();

        cancel();
        renderAll();

        resetButton.blur();
    });

    const resizeObserver = typeof ResizeObserver === "function"
        ? new ResizeObserver(() => drawChart())
        : null;

    if (resizeObserver && chartEl) {
        resizeObserver.observe(chartEl);
    }

    window.addEventListener("resize", drawChart);

    /* ---------- СТАРТ ---------- */

    const coarsePointer = window.matchMedia("(pointer: coarse)");

    if (coarsePointer.matches) {
        hintEl.textContent = "Коснись и удерживай";
    }

    renderTabs();

    newScramble();

    cancel();

    renderAll();

})();
