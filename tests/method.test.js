/* ======================================
   ПРОВЕРКА МЕТОДА СБОРКИ ПОСЛЕДНЕГО СЛОЯ
   Перебираем ВСЕ 62 208 состояний, в которых первые два слоя
   собраны, и проверяем, что метод из четырёх формул
   действительно решает каждое из них.

   Метод (порядок этапов важен!):
     4. Жёлтый крест      F R U R' U' F'
     5. Углы по местам    U R U' L' U R' U' L
     6. Жёлтая сторона    (R U R' U') x2  (рабочий угол сверху справа)
     7. Рёбра по местам   R U' R U R U R U' R' U' R2

   Запуск: node tests/method.test.js
   Время: около 10 секунд.
====================================== */

"use strict";

const cube = require("./lib/cube3");

const SOLVED = cube.solved();

const CROSS = "F R U R' U' F'";
const PLACE_CORNERS = "U R U' L' U R' U' L";
const TWIST = "R U R' U' R U R' U'";
const PLACE_EDGES = "R U' R U R U R U' R' U' R2";

const U = ["", "U", "U2", "U'"];

const EDGE_CELLS = [[0, 1], [1, 0], [1, 2], [2, 1]];
const CORNER_CELLS = [[0, 0], [0, 2], [2, 0], [2, 2]];

function orientedEdges(state) {
    const up = cube.readFace(state, "U");
    return EDGE_CELLS.filter(([row, col]) => up[row][col] === "W").length;
}

function orientedCorners(state) {
    const up = cube.readFace(state, "U");
    return CORNER_CELLS.filter(([row, col]) => up[row][col] === "W").length;
}

function placedCorners(state) {
    return 4 - cube.movedPieces(state, SOLVED, "corner").length;
}

function placedEdges(state) {
    return 4 - cube.movedPieces(state, SOLVED, "edge").length;
}

function f2lIntact(state) {
    return cube.faceSolved(state, "D") &&
        cube.readFace(state, "F")[1] === "GGG" &&
        cube.readFace(state, "R")[1] === "RRR" &&
        cube.readFace(state, "L")[1] === "OOO" &&
        cube.readFace(state, "B")[1] === "BBB";
}

/**
 * Решает этап: пробует до `depth` комбинаций «выравнивание + формула»
 * и возвращает состояние, где цель достигнута.
 */
function runStage(state, generators, goal, depth = 3) {

    if (goal(state)) return state;

    let frontier = [{ state, path: "" }];

    for (let step = 0; step < depth; step++) {

        const next = [];

        for (const node of frontier) {
            for (const generator of generators) {

                const result = cube.apply(node.state, generator);

                if (goal(result)) return result;

                next.push({ state: result, path: node.path + " | " + generator });
            }
        }

        frontier = next;
    }

    return null;
}

function orientedDown(state) {
    const down = cube.readFace(state, "D");
    return CORNER_CELLS.filter(([row, col]) => down[row][col] === "W").length;
}

/*
 * Разворот углов так, как это делает человек на последнем этапе:
 * переворачиваем кубик (собранные два слоя уходят вниз, разворачиваемый — вниз),
 * подводим неразвёрнутый угол поворотом D и крутим пиф-пафы парами.
 * Кубик в руках при этом не поворачивают — поэтому и здесь только D.
 */
function twistByFlip(state) {

    let st = cube.apply(state, "x2");
    let guard = 0;

    while (orientedDown(st) < 4) {

        if (guard++ > 20) return null;

        let spun = 0;

        while (cube.readFace(st, "D")[0][2] === "W") {
            st = cube.apply(st, "D");
            if (++spun > 4) return null;
        }

        let pairs = 0;

        while (cube.readFace(st, "D")[0][2] !== "W") {
            st = cube.apply(st, TWIST);
            if (++pairs > 4) return null;
        }
    }

    return cube.apply(st, "x2");
}

function solveLastLayer(state) {

    let st = state;

    st = runStage(
        st,
        [
            CROSS,
            "y " + CROSS + " y'",
            "y2 " + CROSS + " y2",
            "y' " + CROSS + " y"
        ],
        s => orientedEdges(s) === 4,
        3
    );

    if (!st) return { stage: 4 };

    st = runStage(
        st,
        U.map(k => k + " " + PLACE_CORNERS),
        s => placedCorners(s) === 4,
        3
    );

    if (!st) return { stage: 5 };

    st = twistByFlip(st);

    if (!st || orientedCorners(st) !== 4) return { stage: 6 };

    st = runStage(
        st,
        [PLACE_EDGES, "U " + PLACE_EDGES, "U2 " + PLACE_EDGES, "U' " + PLACE_EDGES,
            PLACE_EDGES + " U", PLACE_EDGES + " U2", PLACE_EDGES + " U'",
            "U", "U2", "U'"],
        s => cube.isSolved(s),
        3
    );

    if (!st) return { stage: 7 };

    return { stage: 0, state: st };
}

/* ---------- ПЕРЕБОР ВСЕХ СОСТОЯНИЙ ПОСЛЕДНЕГО СЛОЯ ---------- */

console.log("\nПеребор состояний последнего слоя");

console.time("  сбор состояний");

const GENERATORS = [
    "U", "U2", "U'",
    TWIST,
    CROSS,
    PLACE_CORNERS,
    PLACE_EDGES,
    "R U R' U R U2 R'"
];

let frontier = [SOLVED];
const states = [SOLVED];
const seen = new Set([cube.signature(SOLVED)]);

while (frontier.length) {

    const next = [];

    for (const state of frontier) {
        for (const generator of GENERATORS) {

            const result = cube.apply(state, generator);

            if (!f2lIntact(result)) continue;

            const signature = cube.signature(result);

            if (seen.has(signature)) continue;

            seen.add(signature);
            states.push(result);
            next.push(result);
        }
    }

    frontier = next;
}

console.timeEnd("  сбор состояний");

console.log("  найдено состояний:", states.length);

let failed = 0;

if (states.length !== 62208) {
    failed++;
    console.log("  FAIL ожидалось 62 208 состояний последнего слоя");
} else {
    console.log("  ok   перебраны все 62 208 состояний (24·27·24·8/2)");
}

console.log("\nПроверка метода на каждом состоянии");

console.time("  решение");

const failures = {};
let solvedCount = 0;

for (const state of states) {

    const result = solveLastLayer(state);

    if (result.stage === 0 && cube.isSolved(result.state)) {
        solvedCount++;
    } else {
        failures[result.stage] = (failures[result.stage] || 0) + 1;
    }
}

console.timeEnd("  решение");

const percent = (solvedCount / states.length * 100).toFixed(2);

if (solvedCount === states.length) {
    console.log("  ok   решены все состояния: " + solvedCount + " / " + states.length);
} else {
    failed++;
    console.log("  FAIL решено " + solvedCount + " из " + states.length + " (" + percent + "%)");
    console.log("       провалы по этапам:", failures);
}

/* ---------- ОТДЕЛЬНЫЕ СВОЙСТВА ФОРМУЛ ---------- */

console.log("\nСвойства формул метода");

function check(name, condition, state) {
    if (condition) {
        console.log("  ok   " + name);
    } else {
        failed++;
        console.log("  FAIL " + name);
        if (state) {
            console.log(cube.describe(state).split("\n").map(l => "       " + l).join("\n"));
        }
    }
}

check("жёлтый крест сохраняет первые два слоя",
    f2lIntact(cube.apply(SOLVED, CROSS)));

check("расстановка углов сохраняет первые два слоя и не трогает рёбра",
    f2lIntact(cube.apply(SOLVED, PLACE_CORNERS)) &&
    cube.movedPieces(cube.apply(SOLVED, PLACE_CORNERS), SOLVED, "edge").length === 0);

check("пиф-паф ×2 разворачивает углы, не сдвигая сами углы",
    cube.movedPieces(cube.apply(SOLVED, TWIST), SOLVED, "corner").length === 0);

check("пиф-паф ×2 разворачивает четыре угла и сдвигает три ребра",
    orientedCorners(cube.apply(SOLVED, TWIST)) === 1 &&
    cube.movedPieces(cube.apply(SOLVED, TWIST), SOLVED, "edge").length === 3,
    cube.apply(SOLVED, TWIST));

check("расстановка рёбер не сдвигает углы и не меняет их разворот",
    cube.movedPieces(cube.apply(SOLVED, PLACE_EDGES), SOLVED, "corner").length === 0 &&
    orientedCorners(cube.apply(SOLVED, PLACE_EDGES)) === 4);

check("последний этап не портит первые два слоя",
    f2lIntact(cube.apply(SOLVED, PLACE_EDGES)));

/* ---------- РЕГРЕССИЯ: старый порядок этапов ---------- */

console.log("\nРегрессия: почему важен порядок этапов");

/* Если сначала расставить рёбра, а потом разворачивать углы пиф-пафом,
   рёбра снова перемешиваются — именно это ломало финальный этап. */

const wrongOrder = cube.apply(
    cube.apply(SOLVED, PLACE_EDGES),
    TWIST
);

check("если рёбра расставить до разворота углов — порядок рёбер ломается",
    cube.movedPieces(wrongOrder, SOLVED, "edge").length > 0,
    wrongOrder);

console.log(
    failed
        ? "\nПровалено проверок: " + failed + "\n"
        : "\nМетод проверен на всех состояниях последнего слоя.\n"
);

process.exit(failed ? 1 : 0);
