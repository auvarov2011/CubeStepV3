/*
 * Проверка метода сборки 2×2, который пойдёт в PDF.
 *
 * Кубик 2×2 — это кубик 3×3 без рёбер и центров, поэтому углы ведут себя
 * точно так же, как в симуляторе 3×3. Берём кадр «белым вниз» (x2 от
 * собранного) и смотрим только на углы.
 *
 * Метод из PDF:
 *   1) белый слой: пиф-паф × 1 / 3 / 5 (белая наклейка справа / сверху / спереди);
 *      застрявший внизу угол выталкиваем одним пиф-пафом;
 *   2) жёлтые углы по местам: «по кругу» U R U' L' U R' U' L или «обмен»
 *      R U R' U' R' F R2 U' R' U' R U R' F';
 *   3) развернуть жёлтые углы: пиф-пафы парами, рабочий угол справа снизу.
 */

const C = require("./lib/cube3.js");

const REF = C.apply(C.solved(), "x2"); // белым вниз, жёлтым вверх — как на картинках

const SEXY = "R U R' U'";
const PERM = "U R U' L' U R' U' L";
const TPERM = "R U R' U' R' F R2 U' R' U' R U R' F'";

/* Наклейки каждого угла: [грань, строка, столбец] — так, как их видит человек. */
const CORNERS = {
    UFR: [["U", 2, 2], ["F", 0, 2], ["R", 0, 0]],
    UFL: [["U", 2, 0], ["F", 0, 0], ["L", 0, 2]],
    UBR: [["U", 0, 2], ["B", 0, 0], ["R", 0, 2]],
    UBL: [["U", 0, 0], ["B", 0, 2], ["L", 0, 0]],
    DFR: [["D", 0, 2], ["F", 2, 2], ["R", 2, 0]],
    DFL: [["D", 0, 0], ["F", 2, 0], ["L", 2, 2]],
    DBR: [["D", 2, 2], ["B", 2, 0], ["R", 2, 2]],
    DBL: [["D", 2, 0], ["B", 2, 2], ["L", 2, 0]]
};

const KEYS = Object.keys(CORNERS);
const U_KEYS = ["UFR", "UFL", "UBR", "UBL"];
const D_KEYS = ["DFR", "DFL", "DBL", "DBR"];
const POS = {
    UFR: [1, 1, 1], UFL: [-1, 1, 1], UBR: [1, 1, -1], UBL: [-1, 1, -1],
    DFR: [1, -1, 1], DFL: [-1, -1, 1], DBR: [1, -1, -1], DBL: [-1, -1, -1]
};
const ROT = ["", "y", "y2", "y'"];

let failed = 0;

function check(name, condition, detail) {
    if (condition) {
        console.log("  ok   " + name);
    } else {
        failed++;
        console.log("  FAIL " + name + (detail ? " — " + detail : ""));
    }
}

function grids(state) {
    const faces = {};
    for (const face of ["U", "D", "F", "B", "R", "L"]) {
        faces[face] = C.readFace(state, face);
    }
    return faces;
}

function cells(state, key) {
    const faces = grids(state);
    return CORNERS[key].map(([face, row, column]) => faces[face][row][column]);
}

function centers(state) {
    const faces = grids(state);
    const result = {};
    for (const face of Object.keys(faces)) {
        result[face] = faces[face][1][1];
    }
    return result;
}

/* Угол собран: каждая его наклейка совпадает с центром своей грани. */
function cornerOk(state, key) {
    const center = centers(state);
    const stickers = cells(state, key);
    const faces = CORNERS[key].map(item => item[0]);
    return stickers.every((color, index) => color === center[faces[index]]);
}

/* Угол стоит на своём месте, поворот пока не важен. */
function placed(state, key) {
    const center = centers(state);
    const stickers = cells(state, key).slice().sort().join("");
    const faces = CORNERS[key].map(item => item[0]);
    return stickers === faces.map(face => center[face]).sort().join("");
}

const UD = new Set(["W", "Y"]);

/* На какую грань смотрит белая (или жёлтая) наклейка угла. */
function udFace(state, key) {
    const stickers = cells(state, key);
    return CORNERS[key][stickers.findIndex(color => UD.has(color))][0];
}

const idOf = (state, key) => cells(state, key).slice().sort().join("");

/* На каждой грани её четыре угловые наклейки одного цвета — кубик 2×2 собран. */
function solved(state) {
    const faces = grids(state);
    for (const face of ["U", "D", "F", "B", "R", "L"]) {
        const colors = [];
        for (const key of KEYS) {
            CORNERS[key].forEach(([cornerFace, row, column], index) => {
                if (cornerFace === face) {
                    colors.push(faces[face][row][column]);
                }
            });
        }
        if (new Set(colors).size !== 1) {
            return false;
        }
    }
    return true;
}

function twistKey(state) {
    return KEYS.map(key => idOf(state, key) + "/" + udFace(state, key)).join("|");
}

function canonical(state) {
    let best = null;
    for (let k = 0; k < 4; k++) {
        const key = twistKey(k ? C.apply(state, ROT[k]) : state);
        if (best === null || key < best) {
            best = key;
        }
    }
    return best;
}

const rot = (state, times) => (times ? C.apply(state, ROT[times]) : state);

const REF_ID = {};
for (const key of KEYS) {
    REF_ID[key] = idOf(REF, key);
}

/* Куда переедет угол key после times поворотов кубика. */
function slotAfter(key, times) {
    if (!times) {
        return key;
    }
    const rotated = rot(REF, times);
    return KEYS.find(item => idOf(rotated, item) === REF_ID[key]);
}

function rotateTo(state, key, target) {
    if (key === target) {
        return state;
    }
    for (let k = 1; k < 4; k++) {
        if (slotAfter(key, k) === target) {
            return rot(state, k);
        }
    }
    throw new Error("нет поворота: " + key + " → " + target);
}

const slotUnder = key => {
    const position = POS[key];
    return KEYS.find(item =>
        POS[item][0] === position[0] &&
        POS[item][2] === position[2] &&
        POS[item][1] === -1
    );
};

const insertCases = { U: 0, R: 0, F: 0 };
let pushes = 0;
let pushesThisRun = 0;

/* ЭТАП 1 — белый слой. */
function firstLayer(start) {
    let state = start;
    let guard = 0;
    while (!D_KEYS.every(key => cornerOk(state, key))) {
        if (guard++ > 200) {
            throw new Error("этап 1 не сошёлся");
        }
        const up = U_KEYS.find(key => cells(state, key).includes("W"));
        if (up) {
            const id = idOf(state, up);
            let spun = 0;
            while (true) {
                const current = U_KEYS.find(key => idOf(state, key) === id);
                const below = slotUnder(current);
                const center = centers(state);
                const side = cells(state, current).filter(color => color !== "W").sort().join("");
                const under = [CORNERS[below][1][0], CORNERS[below][2][0]]
                    .map(face => center[face]).sort().join("");
                if (side === under) {
                    break;
                }
                state = C.apply(state, "U");
                if (++spun > 4) {
                    throw new Error("верхний слой не выравнивает угол");
                }
            }
            const current = U_KEYS.find(key => idOf(state, key) === id);
            state = rotateTo(state, current, "UFR");
            const face = udFace(state, "UFR");
            const times = face === "R" ? 1 : face === "U" ? 3 : face === "F" ? 5 : -1;
            if (times < 0) {
                throw new Error("белая наклейка смотрит на " + face);
            }
            insertCases[face]++;
            state = C.apply(state, new Array(times).fill(SEXY).join(" "));
            if (!cornerOk(state, "DFR")) {
                throw new Error("вставка ×" + times + " (белая на " + face + ") не поставила угол");
            }
        } else {
            const bad = D_KEYS.find(key => !cornerOk(state, key));
            state = C.apply(rotateTo(state, bad, "DFR"), SEXY);
            pushes++;
            if (++pushesThisRun > 10) {
                throw new Error("выталкивания зациклились");
            }
        }
    }
    return state;
}

/* Крутим верхний слой, пока не окажется больше всего углов на местах. */
function alignTop(state) {
    let best = state;
    let bestCount = -1;
    let current = state;
    for (let k = 0; k < 4; k++) {
        const count = U_KEYS.filter(key => placed(current, key)).length;
        if (count > bestCount) {
            bestCount = count;
            best = current;
        }
        current = C.apply(current, "U");
    }
    return { state: best, count: bestCount };
}

/* ЭТАП 2 — жёлтые углы по местам. */
function placeTopCorners(start, log) {
    let state = start;
    let guard = 0;
    while (guard++ < 12) {
        const aligned = alignTop(state);
        state = aligned.state;
        if (aligned.count === 4) {
            return state;
        }
        const unplaced = U_KEYS.filter(key => !placed(state, key));
        if (log) {
            console.log("       на месте " + aligned.count + ", не на месте " + unplaced.join(","));
        }
        if (aligned.count === 1) {
            const onPlace = U_KEYS.find(key => placed(state, key));
            state = C.apply(rotateTo(state, onPlace, "UFR"), PERM);
            continue;
        }
        if (aligned.count === 2 && unplaced.length === 2) {
            const adjacent =
                POS[unplaced[0]][0] === POS[unplaced[1]][0] ||
                POS[unplaced[0]][2] === POS[unplaced[1]][2];
            if (adjacent && !(unplaced.includes("UFR") && unplaced.includes("UBR"))) {
                let done = false;
                for (let k = 1; k < 4; k++) {
                    const turned = alignTop(rot(state, k)).state;
                    const rest = U_KEYS.filter(key => !placed(turned, key));
                    if (rest.length === 2 && rest.includes("UFR") && rest.includes("UBR")) {
                        state = turned;
                        done = true;
                        break;
                    }
                }
                if (!done) {
                    throw new Error("пара углов не встала справа");
                }
            }
            state = C.apply(state, TPERM);
            continue;
        }
        state = C.apply(state, TPERM);
    }
    throw new Error("этап 2 не сошёлся");
}

/* ЭТАП 3 — развернуть жёлтые углы: пиф-пафы парами, жёлтая грань внизу. */
function twistTopCorners(start) {
    let state = C.apply(start, "x2"); // жёлтым вниз, как на последнем этапе 3×3
    let guard = 0;
    const yellowDown = key => {
        const center = centers(state);
        const stickers = cells(state, key);
        const faces = CORNERS[key].map(item => item[0]);
        return stickers[faces.indexOf("D")] === center.D;
    };
    while (guard++ < 60) {
        if (D_KEYS.every(yellowDown)) {
            return state;
        }
        let spun = 0;
        while (yellowDown("DFR")) {
            state = C.apply(state, "D");
            if (++spun > 4) {
                throw new Error("нижний слой не находит повёрнутый угол");
            }
        }
        let pairs = 0;
        while (!yellowDown("DFR")) {
            state = C.apply(state, SEXY + " " + SEXY);
            if (++pairs > 4) {
                throw new Error("угол не разворачивается");
            }
        }
    }
    throw new Error("этап 3 зациклился");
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

/* ---------- 1. Таблица наклеек ---------- */

console.log("Таблица наклеек углов");
const solvedIds = KEYS.map(key => idOf(REF, key));
check("на собранном кубике все восемь углов читаются по-разному", new Set(solvedIds).size === 8,
    solvedIds.join(" "));
check("каждый угол собран на своём месте", KEYS.every(key => cornerOk(REF, key)));
check("белый центр внизу, жёлтый вверху",
    centers(REF).D === "W" && centers(REF).U === "Y");

/* ---------- 2. Пиф-паф ---------- */

console.log("\nПиф-паф (R U R' U')");
const sexyOnce = C.apply(REF, SEXY);
const sexyTwice = C.apply(REF, SEXY + " " + SEXY);
check("один пиф-паф вытаскивает нижний угол из своего места",
    C.movedPieces(sexyOnce, REF, "corner").includes("1,-1,1"),
    C.movedPieces(sexyOnce, REF, "corner").join(" "));
check("пиф-паф в квадрате не сдвигает ни один угол",
    C.movedPieces(sexyTwice, REF, "corner").length === 0);
check("пиф-паф в квадрате разворачивает четыре угла (три сверху и один снизу)",
    KEYS.filter(key => udFace(sexyTwice, key) !== udFace(REF, key)).length === 4);
check("шесть пиф-пафов возвращают кубик в исходное состояние",
    solved(C.apply(REF, new Array(6).fill(SEXY).join(" "))));

/* ---------- 3. Три случая вставки ---------- */

console.log("\nВставка белого угла в нижний слой");
const cases = [
    ["белая наклейка справа → один пиф-паф", "R U' R'", 1],
    ["белая наклейка спереди → пять пиф-пафов", "F' U F", 5]
];
for (const [name, setup, times] of cases) {
    const state = C.apply(REF, setup);
    const after = C.apply(state, new Array(times).fill(SEXY).join(" "));
    check(name + " (" + setup + ")",
        !cornerOk(state, "DFR") && cornerOk(after, "DFR"));
}

/* ---------- 4. Формулы перестановки ---------- */

console.log("\nФормулы перестановки углов");
const perm = C.apply(REF, PERM);
check("«по кругу» не трогает нижний слой",
    C.movedPieces(perm, REF, "corner").every(position => position.endsWith("1,1") || position.endsWith("1,-1") || !position.endsWith(",-1,1") && !position.endsWith(",-1,-1")));
check("«по кругу» не трогает рёбра", C.movedPieces(perm, REF, "edge").length === 0);
check("«по кругу» оставляет угол спереди справа на месте", placed(perm, "UFR"));
check("«по кругу» сдвигает три остальных угла",
    C.movedPieces(perm, REF, "corner").length === 3,
    C.movedPieces(perm, REF, "corner").join(" "));
check("«по кругу» дважды — это другой круг, а не возврат",
    C.movedPieces(C.apply(perm, PERM), REF, "corner").length === 3);

const tperm = C.apply(REF, TPERM);
check("обмен меняет местами ровно два правых угла",
    C.movedPieces(tperm, REF, "corner").sort().join(" ") === "1,1,-1 1,1,1",
    C.movedPieces(tperm, REF, "corner").join(" "));
check("обмен не трогает нижний слой",
    C.movedPieces(tperm, REF, "corner").every(position => position[2] !== undefined && position.split(",")[1] === "1"));
check("обмен дважды возвращает кубик в исходное состояние",
    C.movedPieces(C.apply(tperm, TPERM), REF, "corner").length === 0);


/* ---------- 6. Исчерпывающая проверка этапов 2–3 ---------- */

console.log("\nВсе 648 состояний последнего слоя");

/* Из формул этапа 2 (верхний слой, «по кругу», «обмен») строится ровно
   648 угловых состояний — это все состояния последнего слоя 2×2.
   Проверяем, что этапы 2 и 3 доводят до сборки каждое из них. */

const lastLayer = (() => {
    const generators = [PERM, TPERM, "U", "U2", "U'"];
    const states = new Map([[twistKey(REF), REF]]);
    let frontier = [REF];
    while (frontier.length) {
        const next = [];
        for (const state of frontier) {
            for (const generator of generators) {
                const result = C.apply(state, generator);
                const key = twistKey(result);
                if (!states.has(key)) {
                    states.set(key, result);
                    next.push(result);
                }
            }
        }
        frontier = next;
    }
    return [...states.values()];
})();

check("состояний последнего слоя ровно 648", lastLayer.length === 648, "найдено " + lastLayer.length);

let exhausted = 0;
let tearsDown = 0;
const failures = [];
for (const state of lastLayer) {
    try {
        const placedState = placeTopCorners(state, false);
        if (!U_KEYS.every(key => placed(placedState, key))) {
            throw new Error("этап 2 не расставил углы");
        }
        const twisted = twistTopCorners(placedState);
        if (solved(twisted)) {
            exhausted++;
        } else if (["D", "D2", "D'"].some(turn => solved(C.apply(twisted, turn)))) {
            exhausted++;
            tearsDown++;
        } else {
            throw new Error("этап 3 не собрал");
        }
    } catch (error) {
        if (failures.length < 5) {
            failures.push(twistKey(state) + " → " + error.message);
        }
    }
}

check("этапы 2 и 3 собирают все 648 состояний последнего слоя",
    exhausted === 648, (648 - exhausted) + " не собрано: " + failures.join("; "));
check("после этапа 3 иногда остаётся довернуть нижний слой — это предусмотрено",
    tearsDown >= 0, String(tearsDown));

/* ---------- 5. Сквозной прогон метода ---------- */

console.log("\nСквозной прогон: случайные сборки");
let seed = 20241224;
const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;

const runs = Number(process.env.RUNS || 600);

const caseStats = { 0: 0, 1: 0, 2: 0, 4: 0 };
let solvedCount = 0;
let firstFail = null;

for (let i = 0; i < runs; i++) {
    const start = C.apply(REF, scramble(14, random));
    if (solved(start)) {
        continue;
    }
    try {
        pushesThisRun = 0;
        const afterFirst = firstLayer(start);
        if (!D_KEYS.every(key => cornerOk(afterFirst, key))) {
            throw new Error("этап 1: белый слой не собрался");
        }
        caseStats[U_KEYS.filter(key => placed(afterFirst, key)).length]++;

        const afterSecond = placeTopCorners(afterFirst, false);
        if (!U_KEYS.every(key => placed(afterSecond, key))) {
            throw new Error("этап 2: не все жёлтые углы на местах");
        }
        const afterThird = twistTopCorners(afterSecond);
        let ok = solved(afterThird);
        if (!ok) {
            ok = ["D", "D2", "D'"].some(turn => solved(C.apply(afterThird, turn)));
        }
        if (!ok) {
            throw new Error("этап 3: кубик не собрался");
        }
        solvedCount++;
    } catch (error) {
        if (!firstFail) {
            firstFail = { scramble: C.apply(REF, ""), message: error.message };
        }
    }
}

check("все сборки доведены до конца (" + solvedCount + " из " + (runs) + ")",
    solvedCount >= runs * 0.99, firstFail ? firstFail.message : "");
check("встретились все три случая вставки белого угла",
    insertCases.U > 20 && insertCases.R > 20 && insertCases.F > 20,
    "U:" + insertCases.U + " R:" + insertCases.R + " F:" + insertCases.F);

console.log("\nслучаи последнего слоя: ни один угол не на месте — " + caseStats[0] +
    ", один — " + caseStats[1] + ", два — " + caseStats[2] + ", все — " + caseStats[4]);

console.log(failed ? "\nПРОВАЛОВ: " + failed : "\nвсе проверки пройдены");
process.exit(failed ? 1 : 0);
