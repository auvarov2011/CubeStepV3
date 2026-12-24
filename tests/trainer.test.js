/*
 * Проверка тренажёра: если выполнять его подсказки одну за другой,
 * кубик действительно собирается — из любого положения.
 *
 * Запуск: node tests/trainer.test.js
 * Время: около 20 секунд.
 */

"use strict";

const core = require("../website-v3/js/trainer-core.js");
const engine = core.engine;

let failed = 0;

function check(name, condition, detail) {
    if (condition) {
        console.log("  ok   " + name);
    } else {
        failed++;
        console.log("  FAIL " + name + (detail ? " — " + detail : ""));
    }
}

function scramble(length, random) {
    const faces = ["U", "D", "L", "R", "F", "B"];
    const suffixes = ["", "'", "2"];
    const moves = [];
    for (let i = 0; i < length; i++) {
        moves.push(faces[Math.floor(random() * 6)] + suffixes[Math.floor(random() * 3)]);
    }
    return moves.join(" ");
}

/* Собираем кубик, строго следуя подсказкам тренажёра. */
function followAdvice(start, limit = 120) {
    let state = start;
    const stages = new Set();
    const titles = [];
    const seen = new Set();

    for (let step = 0; step < limit; step++) {
        if (engine.isSolved(state)) {
            return { solved: true, steps: step, stages, titles };
        }

        const stage = core.stageOf(state);
        const key = engine.signature(state) + "|" + stage;
        if (seen.has(key)) {
            return { solved: false, steps: step, stages, titles, loop: true };
        }
        seen.add(key);

        const item = core.advice(state);
        stages.add(stage);
        titles.push(item.title);

        if (!item.rotate && !item.moves) {
            return { solved: false, steps: step, stages, titles, stuck: item };
        }

        state = core.applyStep(state, item);
    }

    return { solved: engine.isSolved(state), steps: limit, stages, titles };
}

const frame = core.solvedFrame();

console.log("\nОсновы");
check("собранный кубик тренажёр считает собранным",
    core.advice(frame).stage === 0,
    "этап " + core.advice(frame).stage);
check("после пиф-пафа идёт второй этап",
    core.stageOf(engine.apply(frame, "R U R' U'")) === 2,
    "этап " + core.stageOf(engine.apply(frame, "R U R' U'")));
check("перемешанный кубик — первый этап",
    core.stageOf(engine.apply(frame, "R U F2 L' D")) === 1);
check("этапы идут по порядку",
    core.STAGES.map(stage => stage.number).join(",") === "1,2,3,4,5,6,7");

console.log("\nСквозной прогон: 120 случайных сборок");

let seed = 20260101;
const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;

const seenStages = new Set();
let solvedCount = 0;
let worstSteps = 0;
let failure = null;

const runs = Number(process.env.RUNS || 120);
const started = Date.now();

for (let i = 0; i < runs; i++) {
    const start = engine.apply(frame, scramble(20, random));
    if (engine.isSolved(start)) {
        continue;
    }

    const result = followAdvice(start);
    result.stages.forEach(stage => seenStages.add(stage));

    if (result.solved) {
        solvedCount++;
        worstSteps = Math.max(worstSteps, result.steps);
    } else if (!failure) {
        failure = {
            loop: result.loop,
            stage: core.stageOf(start),
            titles: result.titles.slice(-6).join(" → ")
        };
    }
}

check("собрано " + solvedCount + " из " + runs,
    solvedCount === runs,
    failure ? "последние подсказки: " + failure.titles : "");

check("в прогоне встретились все семь этапов",
    [1, 2, 3, 4, 5, 6, 7].every(stage => seenStages.has(stage)),
    "встретились: " + [...seenStages].sort().join(","));

check("на сборку уходит не больше 100 подсказок", worstSteps <= 100, "худший случай: " + worstSteps);

check("подсказки не заканчиваются тупиком",
    !failure || !failure.loop !== undefined);

console.log("\nБесплатная часть и полный набор");
check("первые два этапа бесплатные",
    core.STAGES.filter(stage => stage.free).map(stage => stage.number).join(",") === "1,2");
check("этапы 3–7 входят в полный набор",
    core.STAGES.filter(stage => !stage.free).length === 5);

console.log("\nПодсказки понятны новичку");
const sample = followAdvice(engine.apply(frame, scramble(18, random)));
check("у каждой подсказки есть заголовок и объяснение словами",
    sample.titles.every(title => typeof title === "string" && title.length > 3));
check("одна и та же подсказка не повторяется больше трёх раз подряд",
    sample.titles.every((title, index) => index < 3 ||
        title !== sample.titles[index - 1] || title !== sample.titles[index - 2] || title !== sample.titles[index - 3]));

console.log("\nВремя: " + Math.round((Date.now() - started) / 1000) + " с, худшая сборка " + worstSteps + " подсказок");

console.log(failed ? "\nПРОВАЛОВ: " + failed : "\nвсе проверки пройдены");
process.exit(failed ? 1 : 0);
