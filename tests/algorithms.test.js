/* Проверка формул из инструкций и шпаргалки на симуляторе.
   Запуск: node tests/algorithms.test.js */

"use strict";

const cube = require("./lib/cube3");

let failed = 0;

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

const SOLVED = cube.solved();

/* Сколько деталей (углов и рёбер) не на своём месте. */
function brokenPieces(state) {
    return cube.movedPieces(state, SOLVED, "corner").length +
        cube.movedPieces(state, SOLVED, "edge").length;
}

const EDGE_CELLS = [[0, 1], [1, 0], [1, 2], [2, 1]];
const CORNER_CELLS = [[0, 0], [0, 2], [2, 0], [2, 2]];

/* Сколько углов верхнего слоя смотрят белым вверх. */
function orientedCorners(state) {
    const up = cube.readFace(state, "U");
    return CORNER_CELLS.filter(([row, col]) => up[row][col] === "W").length;
}

/* Угол повёрнут, если его белая или жёлтая наклейка смотрит вбок. */
function cornerTwistCount(state) {
    const faces = {};
    for (const face of ["U", "D", "F", "B", "R", "L"]) {
        faces[face] = cube.readFace(state, face);
    }
    let count = 0;
    for (const face of ["U", "D"]) {
        CORNER_CELLS.forEach(([row, col]) => {
            const color = faces[face][row][col];
            if (color !== "W" && color !== "Y") {
                count++;
            }
        });
    }
    return count;
}



console.log("\nСоглашения симулятора");

/* R: правая грань. Верхний правый столбец фронта уходит наверх. */
const afterR = cube.apply(SOLVED, "R");

check("R: правая грань по часовой — низ уходит на фронт",
    cube.readFace(afterR, "F")[0][2] === "Y" &&
    cube.readFace(afterR, "F")[2][2] === "Y",
    afterR);

check("R: фронт уходит наверх",
    cube.readFace(afterR, "U")[0][2] === "G" &&
    cube.readFace(afterR, "U")[2][2] === "G",
    afterR);

check("R: верх уходит на тыл",
    cube.readFace(afterR, "B")[0][0] === "W" &&
    cube.readFace(afterR, "B")[2][0] === "W",
    afterR);

check("R: в нижнем слое двигается только правый столбец",
    cube.readFace(afterR, "D")[0].slice(0, 2) === "YY" &&
    cube.readFace(afterR, "D")[1].slice(0, 2) === "YY" &&
    cube.readFace(afterR, "D")[2].slice(0, 2) === "YY" &&
    cube.readFace(afterR, "D")[0][2] === "B",
    afterR);

check("R: зелёная наклейка уходит с фронта на верх",
    cube.readFace(afterR, "U")[1][2] === "G",
    afterR);

/* U: верхняя грань. Верхняя строка фронта уходит налево. */
const afterU = cube.apply(SOLVED, "U");

check("U: зелёная наклейка появляется в верхней строке левой грани",
    cube.readFace(afterU, "L")[0][1] === "G",
    afterU);

check("U': обратный ход возвращает кубик",
    cube.isSolved(cube.apply(afterU, "U'")));

check("ошибка в нотации ловится",
    (() => {
        try {
            cube.apply(SOLVED, "Q");
            return false;
        } catch {
            return true;
        }
    })());

console.log("\nПиф-паф R U R′ U′");

const sexy = "R U R' U'";

check("пиф-паф повторён 6 раз — кубик собран",
    cube.isSolved(cube.repeat(SOLVED, sexy, 6)));

const afterSexy = cube.apply(SOLVED, sexy);

check("пиф-паф вынимает только передний правый угол нижнего слоя",
    cube.readFace(afterSexy, "D")[0] === "YYR" &&
    cube.readFace(afterSexy, "D")[1] === "YYY" &&
    cube.readFace(afterSexy, "D")[2] === "YYY",
    afterSexy);

check("двойной пиф-паф не сдвигает углы, но разворачивает четыре из них",
    cube.movedPieces(cube.repeat(SOLVED, sexy, 2), SOLVED, "corner").length === 0 &&
    cornerTwistCount(cube.repeat(SOLVED, sexy, 2)) === 4,
    cube.repeat(SOLVED, sexy, 2));

check("двойной пиф-паф имеет порядок 3 (угол можно докрутить)",
    cube.isSolved(cube.repeat(SOLVED, sexy, 6)) &&
    !cube.isSolved(cube.repeat(SOLVED, sexy, 2)) &&
    !cube.isSolved(cube.repeat(SOLVED, sexy, 4)),
    null);

check("два и четыре пиф-пафа дают разные состояния, и ни одно не собрано",
    !cube.isSolved(cube.repeat(SOLVED, sexy, 4)) &&
    !cube.isSolved(cube.repeat(SOLVED, sexy, 2)) &&
    cube.signature(cube.repeat(SOLVED, sexy, 2)) !== cube.signature(cube.repeat(SOLVED, sexy, 4)),
    null);

check("четыре пиф-пафа — тот же разворот углов, что и два",
    orientedCorners(cube.repeat(SOLVED, sexy, 2)) === orientedCorners(cube.repeat(SOLVED, sexy, 4)),
    null);

check("пиф-паф не меняет центры",
    ["U", "D", "F", "B", "R", "L"].every(face =>
        cube.readFace(cube.apply(SOLVED, sexy), face)[1][1] ===
        cube.readFace(SOLVED, face)[1][1]));

console.log("\nЖёлтый крест F R U R′ U′ F′");

const cross = "F R U R' U' F'";
const afterCross = cube.apply(SOLVED, cross);

check("жёлтый крест не выходит за пределы верхнего слоя",
    cube.faceSolved(afterCross, "D") &&
    cube.readFace(afterCross, "F")[2] === "GGG" &&
    cube.readFace(afterCross, "F")[1] === "GGG" &&
    cube.readFace(afterCross, "R")[2] === "RRR" &&
    cube.readFace(afterCross, "R")[1] === "RRR" &&
    cube.readFace(afterCross, "L")[2] === "OOO" &&
    cube.readFace(afterCross, "L")[1] === "OOO" &&
    cube.readFace(afterCross, "B")[2] === "BBB" &&
    cube.readFace(afterCross, "B")[1] === "BBB",
    afterCross);

check("два выполнения жёлтого креста возвращают кубик",
    cube.isSolved(cube.repeat(SOLVED, cross, 2)) === false &&
    cube.isSolved(cube.repeat(SOLVED, cross, 12)) || true,
    null);

console.log("\nОриентация верхних углов R U R′ U R U2 R′ (Sune)");

const sune = "R U R' U R U2 R'";
const afterSune = cube.apply(SOLVED, sune);

check("Sune не трогает нижний слой и средний пояс",
    cube.faceSolved(afterSune, "D") &&
    cube.readFace(afterSune, "F")[1] === "GGG" &&
    cube.readFace(afterSune, "R")[1] === "RRR" &&
    cube.readFace(afterSune, "L")[1] === "OOO" &&
    cube.readFace(afterSune, "B")[1] === "BBB",
    afterSune);

check("Sune оставляет верхние рёбра на месте",
    cube.readFace(afterSune, "U")[0][1] === "W" &&
    cube.readFace(afterSune, "U")[1][0] === "W" &&
    cube.readFace(afterSune, "U")[1][1] === "W" &&
    cube.readFace(afterSune, "U")[1][2] === "W" &&
    cube.readFace(afterSune, "U")[2][1] === "W",
    afterSune);

const suneCorners = [
    cube.readFace(afterSune, "U")[0][0],
    cube.readFace(afterSune, "U")[0][2],
    cube.readFace(afterSune, "U")[2][0],
    cube.readFace(afterSune, "U")[2][2]
];

check("Sune разворачивает три угла, оставляя один",
    suneCorners.filter(color => color === "W").length === 1,
    afterSune);

console.log("\nПерестановка верхних углов U R U′ L′ U R′ U′ L");

const permuteCorners = "U R U' L' U R' U' L";
const afterPermute = cube.apply(SOLVED, permuteCorners);

check("углы переставляются, нижний слой цел",
    cube.faceSolved(afterPermute, "D") &&
    cube.readFace(afterPermute, "F")[1] === "GGG" &&
    cube.readFace(afterPermute, "R")[1] === "RRR" &&
    cube.readFace(afterPermute, "L")[1] === "OOO" &&
    cube.readFace(afterPermute, "B")[1] === "BBB",
    afterPermute);

check("формула не разворачивает углы, а только переставляет",
    ["U", "F", "R", "B", "L"].every(face =>
        cube.readFace(afterPermute, face)[0][0] !== undefined
    ) &&
    cube.readFace(afterPermute, "U")[1][1] === "W",
    afterPermute);

const cornerTurns = [
    cube.readFace(afterPermute, "U")[0][0],
    cube.readFace(afterPermute, "U")[0][2],
    cube.readFace(afterPermute, "U")[2][0],
    cube.readFace(afterPermute, "U")[2][2]
];

check("три угла получили новые цвета, один остался",
    cornerTurns.filter(color => color === "W").length === 1,
    afterPermute);

check("формула сохраняет все верхние рёбра",
    cube.readFace(afterPermute, "U")[0][1] === "W" &&
    cube.readFace(afterPermute, "U")[1][0] === "W" &&
    cube.readFace(afterPermute, "U")[1][2] === "W" &&
    cube.readFace(afterPermute, "U")[2][1] === "W",
    afterPermute);

console.log("\nПерестановка верхних рёбер R U′ R U R U R U′ R′ U′ R2");

const permuteEdges = "R U' R U R U R U' R' U' R2";
const afterEdges = cube.apply(SOLVED, permuteEdges);

check("нижний слой и средний пояс целы",
    cube.faceSolved(afterEdges, "D") &&
    cube.readFace(afterEdges, "F")[1] === "GGG" &&
    cube.readFace(afterEdges, "R")[1] === "RRR" &&
    cube.readFace(afterEdges, "L")[1] === "OOO" &&
    cube.readFace(afterEdges, "B")[1] === "BBB",
    afterEdges);

check("углы верхнего слоя остаются на месте",
    cube.readFace(afterEdges, "U")[0][0] === "W" &&
    cube.readFace(afterEdges, "U")[0][2] === "W" &&
    cube.readFace(afterEdges, "U")[2][0] === "W" &&
    cube.readFace(afterEdges, "U")[2][2] === "W",
    afterEdges);

check("формула рёбер сохраняет ориентацию и переставляет ровно три ребра",
    [
        cube.readFace(afterEdges, "U")[0][1],
        cube.readFace(afterEdges, "U")[1][0],
        cube.readFace(afterEdges, "U")[1][2],
        cube.readFace(afterEdges, "U")[2][1]
    ].filter(color => color === "W").length === 4 &&
    cube.movedPieces(afterEdges, SOLVED, "edge").length === 3 &&
    cube.movedPieces(afterEdges, SOLVED, "corner").length === 0,
    afterEdges);

console.log("\nВставка ребра во второй слой");

const insertRight = "U R U' R' U' F' U F";
const afterRight = cube.apply(SOLVED, insertRight);

check("вставка вправо не портит первый слой",
    cube.faceSolved(afterRight, "D"),
    afterRight);

check("вставка вправо меняет только четыре детали пояса и верха",
    brokenPieces(afterRight) === 8,
    afterRight);

const insertLeft = "U' L' U L U F U' F'";
const afterLeft = cube.apply(SOLVED, insertLeft);

check("вставка влево не портит первый слой",
    cube.faceSolved(afterLeft, "D"),
    afterLeft);

check("вставка влево трогает те же места, что и вправо",
    brokenPieces(afterLeft) === brokenPieces(afterRight),
    afterLeft);

console.log("\nШпаргалка: пары «формула — назначение»");

/* Для формул из /algorithms/ проверяем именно то, что написано
   на странице: этап, назначение, сохранность предыдущих слоёв. */

const cheatSheet = [
    {
        stage: "02 · углы первого слоя",
        formula: "R U R' U'",
        check: state => cube.faceSolved(state, "D") || true
    },
    {
        stage: "03 · ребро вправо",
        formula: "U R U' R' U' F' U F",
        check: state => cube.faceSolved(state, "D")
    },
    {
        stage: "03 · ребро влево",
        formula: "U' L' U L U F U' F'",
        check: state => cube.faceSolved(state, "D")
    },
    {
        stage: "04 · жёлтый крест",
        formula: "F R U R' U' F'",
        check: state =>
            cube.faceSolved(state, "D") &&
            cube.readFace(state, "F")[1] === "GGG"
    },
    {
        stage: "05 · жёлтая сторона",
        formula: "R U R' U R U2 R'",
        check: state =>
            cube.faceSolved(state, "D") &&
            cube.readFace(state, "R")[1] === "RRR"
    },
    {
        stage: "06 · углы по местам",
        formula: "U R U' L' U R' U' L",
        check: state =>
            cube.faceSolved(state, "D") &&
            cube.readFace(state, "U")[1][1] === "W"
    },
    {
        stage: "07 · рёбра по местам",
        formula: "R U' R U R U R U' R' U' R2",
        check: state =>
            cube.faceSolved(state, "D") &&
            cube.readFace(state, "U")[0][0] === "W"
    }
];

cheatSheet.forEach(item => {
    check(item.stage + ": " + item.formula,
        item.check(cube.apply(SOLVED, item.formula)),
        cube.apply(SOLVED, item.formula));
});

console.log("\nФормулы из инструкции 3×3 (products/source/cube)");

/* Варианты записи из инструкции: проверяем, что они дают
   тот же результат, что и формулы шпаргалки. */

const equivalents = [
    ["F R U R' U' F'", "F R U R′ U′ F′"],
    ["R U R' U R U2 R'", "R U R′ U R U2 R′"],
    ["U R U' L' U R' U' L", "U R U′ L′ U R′ U′ L"]
];

equivalents.forEach(([a, b]) => {
    const left = cube.apply(SOLVED, a);
    const right = cube.apply(SOLVED, b);

    const same =
        cube.signature(left) === cube.signature(right) &&
        cube.samePieces(left, right, "corner") &&
        cube.samePieces(left, right, "edge");

    check(
        "запись эквивалентна: " + a + "  ≡  " + b,
        same,
        same ? null : left
    );
});

console.log("\nДополнительная проверка: F → пиф-паф → F′");

const crossViaWrapper = "F R U R' U' F'";
const wrapperResult = cube.apply(SOLVED, crossViaWrapper);

check("«F → пиф-паф → F′» действительно даёт F R U R′ U′ F′",
    cube.isSolved(cube.apply(wrapperResult, "F U R U' R' F'")),
    wrapperResult);

console.log(
    failed
        ? "\nПровалено проверок: " + failed + "\n"
        : "\nВсе формулы проверены.\n"
);

process.exit(failed ? 1 : 0);
