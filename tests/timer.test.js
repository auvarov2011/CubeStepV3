/* Проверки логики таймера: скрамблы и статистика.
   Запуск: node tests/timer.test.js */

"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..", "website-v3", "js");

const sandbox = {
    window: {},
    console,
    Math,
    Date
};

vm.createContext(sandbox);

["scramble.js", "stats.js"].forEach(file => {
    const code = fs.readFileSync(path.join(root, file), "utf8");
    vm.runInContext(code, sandbox, { filename: file });
});

const { PUZZLES } = sandbox.window.CubeStepScramble;
const Stats = sandbox.window.CubeStepStats;

let failed = 0;

function check(name, condition, details) {
    if (condition) {
        console.log("  ok   " + name);
    } else {
        failed++;
        console.log("  FAIL " + name + (details ? " -> " + details : ""));
    }
}

const AXIS = { U: 0, D: 0, L: 1, R: 1, F: 2, B: 2 };

function axisRuns(tokens) {
    let last = null;
    let run = 0;

    for (const token of tokens) {
        const axis = AXIS[token[0]];
        run = axis === last ? run + 1 : 1;
        last = axis;
        if (run > 2) return false;
    }

    return true;
}

function adjacentRepeat(tokens) {
    for (let i = 1; i < tokens.length; i++) {
        if (tokens[i][0] === tokens[i - 1][0]) return true;
    }
    return false;
}

console.log("\nСкрамблы");

const base = /^[UDLRFB]w?('|2)?$/;

for (let i = 0; i < 500; i++) {

    const tokens = PUZZLES["3x3"].generate().split(" ");

    if (tokens.length !== 20 ||
        !tokens.every(t => base.test(t)) ||
        adjacentRepeat(tokens) ||
        !axisRuns(tokens)) {
        check("3x3 корректный скрамбл", false, tokens.join(" "));
        break;
    }

    if (i === 499) check("3x3: 20 ходов, без повторов грани и оси", true);
}

for (const [id, expected] of [
    ["2x2", 11],
    ["4x4", 45],
    ["skewb", 10]
]) {
    let ok = true;

    for (let i = 0; i < 300; i++) {
        const tokens = PUZZLES[id].generate().split(" ");

        if (tokens.length !== expected ||
            !tokens.every(t => base.test(t)) ||
            adjacentRepeat(tokens) ||
            !axisRuns(tokens)) {
            ok = false;
            break;
        }
    }

    check(id + ": " + expected + " ходов по правилам", ok);
}

let pyraminxOk = true;

for (let i = 0; i < 300; i++) {
    const tokens = PUZZLES.pyraminx.generate().split(" ");

    if (!tokens.length || tokens.length > 13) {
        pyraminxOk = false;
        break;
    }

    if (!tokens.every(t => /^[ULRBulrb]('|2)?$/.test(t))) {
        pyraminxOk = false;
        break;
    }
}

check("pyraminx: ходы граней и уголков", pyraminxOk);

let megaminxOk = true;

for (let i = 0; i < 200; i++) {
    const lines = PUZZLES.megaminx.generate().split("\n");

    if (lines.length !== 7) {
        megaminxOk = false;
        break;
    }

    for (const line of lines) {
        if (!/^(R(\+\+|--) D(\+\+|--))( R(\+\+|--) D(\+\+|--)){4} U'?$/.test(line)) {
            megaminxOk = false;
            console.log("     плохая строка: " + line);
            break;
        }
    }

    if (!megaminxOk) break;
}

check("megaminx: 7 строк R±± D±± + U", megaminxOk);

const all3 = new Set();

for (let i = 0; i < 200; i++) {
    PUZZLES["3x3"].generate().split(" ").forEach(t => all3.add(t));
}

check("3x3: встречаются все 18 ходов", all3.size === 18, all3.size + " ходов");

console.log("\nФорматирование");

check("format(0) === 0.000", Stats.format(0) === "0.000", Stats.format(0));
check("format(12345) === 12.345", Stats.format(12345) === "12.345", Stats.format(12345));
check("format(62345) === 1:02.345", Stats.format(62345) === "1:02.345", Stats.format(62345));
check("format(null) === DNF", Stats.format(null) === "DNF");
check(
    "formatSolve с +2",
    Stats.formatSolve({ ms: 10000, penalty: "+2" }) === "12.000+",
    Stats.formatSolve({ ms: 10000, penalty: "+2" })
);
check(
    "formatSolve с DNF",
    Stats.formatSolve({ ms: 10000, penalty: "DNF" }) === "DNF(10.000)",
    Stats.formatSolve({ ms: 10000, penalty: "DNF" })
);

console.log("\nСтатистика");

const solve = (ms, penalty = "none") => ({ ms, penalty });

check("averageOf: мало попыток -> undefined",
    Stats.averageOf([solve(1000)], 5) === undefined);

const five = [1000, 2000, 3000, 4000, 5000].map(ms => solve(ms));

check("averageOf: отброс лучшей и худшей = 3000",
    Stats.averageOf(five, 5) === 3000,
    String(Stats.averageOf(five, 5)));

const oneDnf = [
    solve(1000), solve(2000), solve(3000), solve(4000), solve(5000, "DNF")
];

check("averageOf: одна DNF = отброшена как худшая",
    Stats.averageOf(oneDnf, 5) === 3000,
    String(Stats.averageOf(oneDnf, 5)));

const twoDnf = [
    solve(1000), solve(2000, "DNF"), solve(3000), solve(4000, "DNF"), solve(5000)
];

check("averageOf: две DNF -> DNF (null)",
    Stats.averageOf(twoDnf, 5) === null);

check("averageOf берёт последние попытки",
    Stats.averageOf(
        [solve(9000), solve(1000), solve(2000), solve(3000), solve(4000), solve(5000)],
        5
    ) === 3000);

check("+2 учитывается в среднем",
    Stats.averageOf(
        [solve(1000), solve(2000), solve(3000), solve(4000), solve(3000, "+2")],
        5
    ) === 3000,
    String(Stats.averageOf(
        [solve(1000), solve(2000), solve(3000), solve(4000), solve(3000, "+2")],
        5
    )));

check("bestOf игнорирует DNF",
    Stats.bestOf([solve(1200), solve(800, "DNF"), solve(1500)]) === 1200);

check("meanOf считает без DNF",
    Stats.meanOf([solve(1000), solve(3000), solve(2000, "DNF")]) === 2000);

check("statText: пусто -> тире", Stats.statText(undefined) === "—");
check("statText: DNF", Stats.statText(null) === "DNF");
check("statText: число", Stats.statText(12345) === "12.345");

console.log(
    failed
        ? "\nПровалено проверок: " + failed + "\n"
        : "\nВсе проверки пройдены.\n"
);

process.exit(failed ? 1 : 0);
