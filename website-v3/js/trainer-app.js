/*
 * Экран тренажёра: показывает кубик, текущий этап и что делать дальше.
 * Собирает состояние, подсказки (TrainerCore) и рисование (TrainerView).
 */

(function () {

    "use strict";

    var core = window.TrainerCore;
    var engine = window.CubeEngine;

    if (!core || !engine || !window.TrainerView) {
        return;
    }

    var FACE_MOVES = ["U", "U'", "U2", "R", "R'", "R2", "F", "F'", "F2", "L", "L'", "L2", "B", "B'", "B2", "D", "D'", "D2"];
    var STORAGE_KEY = "cubestep.trainer.v1";
    var DEMO_KEY = "cubestep.trainer.demo";

    var app = document.querySelector("[data-trainer]");

    if (!app) {
        return;
    }

    var ui = {
        canvas: app.querySelector("[data-trainer-canvas]"),
        stageChip: app.querySelector("[data-trainer-stage]"),
        title: app.querySelector("[data-trainer-title]"),
        words: app.querySelector("[data-trainer-words]"),
        formula: app.querySelector("[data-trainer-formula]"),
        hint: app.querySelector("[data-trainer-hint]"),
        progress: app.querySelector("[data-trainer-progress]"),
        message: app.querySelector("[data-trainer-message]"),
        gate: app.querySelector("[data-trainer-gate]"),
        panel: app.querySelector("[data-trainer-panel]"),
        stepButton: app.querySelector("[data-trainer-step]"),
        hintButton: app.querySelector("[data-trainer-hint-toggle]"),
        previewButton: app.querySelector("[data-trainer-preview]"),
        scrambleButton: app.querySelector("[data-trainer-scramble]"),
        undoButton: app.querySelector("[data-trainer-undo]"),
        yButton: app.querySelector("[data-trainer-y]"),
        yPrimeButton: app.querySelector("[data-trainer-y-prime]"),
        stats: app.querySelector("[data-trainer-stats]"),
        demoButton: app.querySelector("[data-trainer-demo]")
    };

    var state = core.solvedFrame();
    var step = null;
    var history = [];
    var preview = null;
    var previewing = false;
    var hintOpen = false;
    var moves = 0;
    var startedAt = 0;
    var finished = false;
    var unlocked = window.sessionStorage.getItem(DEMO_KEY) === "1";

    var stats = loadStats();

    function loadStats() {
        try {
            var raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}");
            return {
                solves: Number(raw.solves) || 0,
                bestSeconds: Number(raw.bestSeconds) || 0,
                bestMoves: Number(raw.bestMoves) || 0
            };
        } catch (error) {
            return { solves: 0, bestSeconds: 0, bestMoves: 0 };
        }
    }

    function saveStats() {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
        } catch (error) {
            /* приватный режим — просто не сохраняем */
        }
    }

    function randomScramble(length) {
        var moves = [];
        var previous = "";

        while (moves.length < length) {
            var face = "URFDLB"[Math.floor(Math.random() * 6)];
            if (face === previous) {
                continue;
            }
            previous = face;
            moves.push(face + ["", "'", "2"][Math.floor(Math.random() * 3)]);
        }

        return moves.join(" ");
    }

    function scrambled() {
        var candidate = engine.apply(core.solvedFrame(), randomScramble(22));
        return engine.isSolved(candidate) ? scrambled() : candidate;
    }

    function elapsed() {
        return startedAt ? Math.round((Date.now() - startedAt) / 1000) : 0;
    }

    function renderProgress(stage) {
        if (!ui.progress) {
            return;
        }

        Array.prototype.forEach.call(ui.progress.children, function (item) {
            var number = Number(item.dataset.stage);
            item.classList.toggle("is-done", stage === 0 || number < stage);
            item.classList.toggle("is-current", number === stage);
            item.classList.toggle("is-locked", number >= 3 && !unlocked);
        });
    }

    function renderStats() {
        if (!ui.stats) {
            return;
        }

        if (!stats.solves) {
            ui.stats.textContent = "Это будет ваша первая сборка в тренажёре.";
            return;
        }

        var parts = ["Сборок в тренажёре: " + stats.solves];
        if (stats.bestSeconds) {
            parts.push("лучшая — " + stats.bestSeconds + " с");
        }
        if (stats.bestMoves) {
            parts.push(stats.bestMoves + " подсказок");
        }
        ui.stats.textContent = parts.join(" · ");
    }

    function draw() {
        var highlight = previewing ? [] : (step && step.focus) || [];
        window.TrainerView.draw(ui.canvas, previewing ? preview : state, {
            highlight: highlight
        });
    }

    function showMessage(text, kind) {
        if (!ui.message) {
            return;
        }
        ui.message.textContent = text || "";
        ui.message.hidden = !text;
        ui.message.className = "trainer-message" + (kind ? " is-" + kind : "");
    }

    function updatePanel() {

        step = core.advice(state);
        var stage = step.stage;
        var gated = stage >= 3 && !unlocked;

        if (ui.gate) {
            ui.gate.hidden = !gated;
        }
        if (ui.panel) {
            ui.panel.classList.toggle("is-gated", gated);
        }

        if (ui.stageChip) {
            ui.stageChip.textContent = stage === 0
                ? "Готово"
                : "Этап " + stage + " из 7 · " + (core.STAGES[stage - 1] || {}).title;
            ui.stageChip.dataset.stage = String(stage);
        }

        if (ui.title) {
            ui.title.textContent = stage === 0 ? "Кубик собран" : step.title;
        }
        if (ui.words) {
            ui.words.textContent = step.words;
        }
        if (ui.formula) {
            ui.formula.textContent = step.formula || "";
            ui.formula.hidden = !step.formula;
        }
        if (ui.hint) {
            ui.hint.textContent = step.hint || "";
            ui.hint.hidden = !step.hint || !hintOpen;
        }

        if (ui.stepButton) {
            ui.stepButton.disabled = stage === 0;
            ui.stepButton.textContent = stage === 0 ? "Собрано" : "Сделал";
        }
        if (ui.previewButton) {
            ui.previewButton.disabled = stage === 0;
            ui.previewButton.classList.toggle("is-active", previewing);
            ui.previewButton.textContent = previewing ? "Вернуться к кубику" : "Как должно стать";
        }
        if (ui.undoButton) {
            ui.undoButton.disabled = !history.length;
        }

        preview = stage === 0 ? state : core.applyStep(state, step);
        renderProgress(stage);
        draw();
    }

    function finish() {

        finished = true;
        var seconds = elapsed();
        var info = { seconds: seconds, moves: moves };

        stats.solves += 1;
        if (!stats.bestSeconds || seconds < stats.bestSeconds) {
            stats.bestSeconds = seconds;
        }
        if (!stats.bestMoves || moves < stats.bestMoves) {
            stats.bestMoves = moves;
        }
        saveStats();
        renderStats();

        showMessage("Собрано! " + info.moves + " подсказок, " + info.seconds + " с. Перемешайте кубик и повторите — в этот раз попробуйте без подсказки «не понял».", "success");
    }

    function applyCurrentStep() {

        if (finished) {
            return;
        }

        if (!startedAt) {
            startedAt = Date.now();
        }

        if (step.stage >= 3 && !unlocked) {
            return;
        }

        history.push(state);
        state = core.applyStep(state, step);
        moves += 1;
        previewing = false;
        hintOpen = false;

        if (engine.isSolved(state)) {
            updatePanel();
            finish();
            return;
        }

        updatePanel();
    }

    function newScramble() {
        state = scrambled();
        history = [];
        moves = 0;
        startedAt = 0;
        finished = false;
        previewing = false;
        hintOpen = false;
        updatePanel();
        showMessage("Кубик перемешан. Держите его так же, как на картинке: белый центр смотрит вниз.", "");
    }

    function undo() {
        if (!history.length) {
            return;
        }
        state = history.pop();
        moves = Math.max(0, moves - 1);
        finished = false;
        previewing = false;
        updatePanel();
    }

    if (ui.stepButton) {
        ui.stepButton.addEventListener("click", applyCurrentStep);
    }

    if (ui.scrambleButton) {
        ui.scrambleButton.addEventListener("click", newScramble);
    }

    if (ui.undoButton) {
        ui.undoButton.addEventListener("click", undo);
    }

    if (ui.hintButton) {
        ui.hintButton.addEventListener("click", function () {
            hintOpen = !hintOpen;
            if (ui.hint) {
                ui.hint.hidden = !step.hint || !hintOpen;
            }
        });
    }

    if (ui.previewButton) {
        ui.previewButton.addEventListener("click", function () {
            previewing = !previewing;
            if (ui.previewButton) {
                ui.previewButton.classList.toggle("is-active", previewing);
                ui.previewButton.textContent = previewing ? "Вернуться к кубику" : "Как должно стать";
            }
            draw();
        });
    }

    if (ui.yButton) {
        ui.yButton.addEventListener("click", function () {
            history.push(state);
            state = engine.apply(state, "y");
            previewing = false;
            updatePanel();
        });
    }

    if (ui.yPrimeButton) {
        ui.yPrimeButton.addEventListener("click", function () {
            history.push(state);
            state = engine.apply(state, "y'");
            previewing = false;
            updatePanel();
        });
    }

    if (ui.demoButton) {
        ui.demoButton.addEventListener("click", function () {
            unlocked = true;
            try {
                window.sessionStorage.setItem(DEMO_KEY, "1");
            } catch (error) {
                /* ничего */
            }
            showMessage("Открыли все семь этапов на эту сессию. Так тренажёр выглядит целиком.", "");
            updatePanel();
        });
    }

    document.addEventListener("keydown", function (event) {
        if (event.target && /input|textarea|select/i.test(event.target.tagName)) {
            return;
        }
        if (event.code === "Space") {
            event.preventDefault();
            applyCurrentStep();
        }
        if (event.key === "n" || event.key === "т") {
            newScramble();
        }
        if (event.key === "z" || event.key === "я") {
            undo();
        }
    });

    window.addEventListener("resize", draw);

    if (window.ResizeObserver) {
        new window.ResizeObserver(draw).observe(ui.canvas);
    }

    /* Первый заход: сразу показываем перемешанный кубик и первую подсказку. */
    newScramble();
    renderStats();

    void FACE_MOVES;
})();
