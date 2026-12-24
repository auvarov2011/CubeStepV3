/*
 * Движок кубика 3×3 для сайта и тренажёра.
 * Тот же код, что проверен в tests/lib/cube3.js: 62 208 состояний последнего слоя
 * и все формулы схемы. Без зависимостей, работает и в браузере, и в Node.
 *
 *   CubeEngine.apply(state, "R U R' U'")
 *   CubeEngine.readFace(state, "U")  → ["WWW","WWW","WWW"]
 *
 * Состояние — Uint8Array из кодов символов цвета 54 наклеек.
 */

/* ======================================
   CUBESTEP · БЫСТРЫЙ СИМУЛЯТОР КУБИКА 3×3
   Состояние — массив 54 наклеек в фиксированном порядке.
   Для каждого хода заранее считается перестановка, поэтому
   можно проверять формулы на десятках тысяч состояний.

   Обозначения: U D F B R L M E S x y z, штрих и двойной ход.
   Цвета: W белый, Y жёлтый, G зелёный, B синий, R красный, O оранжевый.

   Используется в тестах:
     node tests/algorithms.test.js
     node tests/method.test.js
====================================== */

"use strict";

const COLORS = {
    U: "W",
    D: "Y",
    F: "G",
    B: "B",
    R: "R",
    L: "O"
};

const NORMALS = {
    U: [0, 1, 0],
    D: [0, -1, 0],
    F: [0, 0, 1],
    B: [0, 0, -1],
    R: [1, 0, 0],
    L: [-1, 0, 0]
};

/* Порядок чтения наклеек на каждой грани — так, как на неё смотрит человек. */

const FACE_ORDER = {
    U: [[-1, 1, -1], [0, 1, -1], [1, 1, -1], [-1, 1, 0], [0, 1, 0], [1, 1, 0], [-1, 1, 1], [0, 1, 1], [1, 1, 1]],
    D: [[-1, -1, 1], [0, -1, 1], [1, -1, 1], [-1, -1, 0], [0, -1, 0], [1, -1, 0], [-1, -1, -1], [0, -1, -1], [1, -1, -1]],
    F: [[-1, 1, 1], [0, 1, 1], [1, 1, 1], [-1, 0, 1], [0, 0, 1], [1, 0, 1], [-1, -1, 1], [0, -1, 1], [1, -1, 1]],
    B: [[1, 1, -1], [0, 1, -1], [-1, 1, -1], [1, 0, -1], [0, 0, -1], [-1, 0, -1], [1, -1, -1], [0, -1, -1], [-1, -1, -1]],
    R: [[1, 1, 1], [1, 1, 0], [1, 1, -1], [1, 0, 1], [1, 0, 0], [1, 0, -1], [1, -1, 1], [1, -1, 0], [1, -1, -1]],
    L: [[-1, 1, -1], [-1, 1, 0], [-1, 1, 1], [-1, 0, -1], [-1, 0, 0], [-1, 0, 1], [-1, -1, -1], [-1, -1, 0], [-1, -1, 1]]
};

/* ---------- СЛОТЫ ---------- */

const SLOTS = [];
const SLOT_INDEX = new Map();

for (const face of Object.keys(NORMALS)) {

    const normal = NORMALS[face];

    for (const position of FACE_ORDER[face]) {

        const key = position.join(",") + "|" + normal.join(",");

        SLOT_INDEX.set(key, SLOTS.length);

        SLOTS.push({ position, normal, face });
    }
}

const STATE_LENGTH = SLOTS.length;

function solved() {

    const state = new Uint8Array(STATE_LENGTH);

    SLOTS.forEach((slot, index) => {
        state[index] = COLORS[slot.face].charCodeAt(0);
    });

    return state;
}

/* ---------- ПОВОРОТЫ ---------- */

function rotatePoint(vector, axis, sign) {

    const [x, y, z] = vector;

    if (axis === "x") {
        return sign > 0 ? [x, -z, y] : [x, z, -y];
    }

    if (axis === "y") {
        return sign > 0 ? [z, y, -x] : [-z, y, x];
    }

    return sign > 0 ? [-y, x, z] : [y, -x, z];
}

const TURNS = {
    U: { axis: "y", layer: 1, sign: -1 },
    D: { axis: "y", layer: -1, sign: 1 },
    R: { axis: "x", layer: 1, sign: -1 },
    L: { axis: "x", layer: -1, sign: 1 },
    F: { axis: "z", layer: 1, sign: -1 },
    B: { axis: "z", layer: -1, sign: 1 },
    M: { axis: "x", layer: 0, sign: 1 },
    E: { axis: "y", layer: 0, sign: 1 },
    S: { axis: "z", layer: 0, sign: -1 },
    x: { axis: "x", layer: null, sign: -1 },
    y: { axis: "y", layer: null, sign: -1 },
    z: { axis: "z", layer: null, sign: -1 }
};

const AXIS_INDEX = { x: 0, y: 1, z: 2 };

/* Перестановка: откуда берётся наклейка для каждой позиции. */

function permutationFor(code) {

    const turn = TURNS[code];

    const rotate = rotatePoint;
    const axisIndex = AXIS_INDEX[turn.axis];

    const map = new Uint8Array(STATE_LENGTH);

    SLOTS.forEach((slot, index) => {

        const inLayer =
            turn.layer === null ||
            slot.position[axisIndex] === turn.layer;

        if (!inLayer) {
            map[index] = index;
            return;
        }

        const position = rotate(slot.position, turn.axis, turn.sign);
        const normal = rotate(slot.normal, turn.axis, turn.sign);

        const target = SLOT_INDEX.get(
            position.join(",") + "|" + normal.join(",")
        );

        map[target] = index;
    });

    return map;
}

function compose(first, second) {

    const result = new Uint8Array(STATE_LENGTH);

    for (let i = 0; i < STATE_LENGTH; i++) {
        result[i] = first[second[i]];
    }

    return result;
}

const PERMUTATIONS = {};
const MOVE_ALIASES = {};

for (const code of Object.keys(TURNS)) {

    const single = permutationFor(code);
    const double = compose(single, single);
    const triple = compose(single, double);

    PERMUTATIONS[code] = single;
    PERMUTATIONS[code + "2"] = double;
    PERMUTATIONS[code + "'"] = triple;
    PERMUTATIONS[code + "′"] = triple;
    if (code.length === 1) {
        PERMUTATIONS[code + "w"] = single;
        PERMUTATIONS[code + "w'"] = triple;
        PERMUTATIONS[code + "w2"] = double;
    }
}

function applyPermutation(state, permutation) {

    const next = new Uint8Array(STATE_LENGTH);

    for (let i = 0; i < STATE_LENGTH; i++) {
        next[i] = state[permutation[i]];
    }

    return next;
}

function tokensOf(formula) {
    return String(formula)
        .replace(/[′’]/g, "'")
        .replace(/[()[\]{},]/g, " ")
        .split(/\s+/)
        .filter(Boolean);
}

function apply(state, formula) {

    let result = state;

    for (const token of tokensOf(formula)) {

        const permutation = PERMUTATIONS[token];

        if (!permutation) {
            throw new Error("Неизвестный ход: " + token);
        }

        result = applyPermutation(result, permutation);
    }

    return result;
}

function repeat(state, formula, times) {

    let result = state;

    for (let i = 0; i < times; i++) {
        result = apply(result, formula);
    }

    return result;
}

function invert(formula) {

    return tokensOf(formula)
        .reverse()
        .map(token => {
            if (token.endsWith("2")) return token;
            if (token.endsWith("'")) return token.slice(0, -1);
            return token + "'";
        })
        .join(" ");
}

/* ---------- ЧТЕНИЕ ---------- */

function readFace(state, face) {

    const normal = NORMALS[face];

    const cells = FACE_ORDER[face].map(position =>
        String.fromCharCode(state[SLOT_INDEX.get(position.join(",") + "|" + normal.join(","))])
    );

    return [0, 1, 2].map(row => cells.slice(row * 3, row * 3 + 3).join(""));
}

function faceSolved(state, face) {

    /* Грань собрана, если все её наклейки одного цвета с центром,
       даже когда кубик держат другой стороной. */
    const normal = NORMALS[face];
    const stickerAt = position => state[SLOT_INDEX.get(position.join(",") + "|" + normal.join(","))];
    const reference = stickerAt(FACE_ORDER[face][4]);

    return FACE_ORDER[face].every(position => stickerAt(position) === reference);
}

function isSolved(state) {
    return Object.keys(NORMALS).every(face => faceSolved(state, face));
}

function describe(state) {
    return ["U", "L", "F", "R", "B", "D"]
        .map(face => face + "\n" + readFace(state, face).join("\n"))
        .join("\n\n");
}

function signature(state) {
    return String.fromCharCode(...state);
}

/* ---------- ДЕТАЛИ ---------- */

const CORNER_SLOTS = [];
const EDGE_SLOTS = [];

for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
        for (const z of [-1, 1]) {
            CORNER_SLOTS.push([x, y, z]);
        }
    }
}

for (const axis of [0, 1, 2]) {
    for (const sign of [-1, 1]) {
        for (const second of [-1, 1]) {
            const position = [0, 0, 0];
            position[axis] = sign;
            position[(axis + 1) % 3] = second;
            EDGE_SLOTS.push(position);
        }
    }
}

function stickersAt(state, position) {

    const colors = [];

    for (const axis of [0, 1, 2]) {

        const normal = [0, 0, 0];
        normal[axis] = position[axis] === 0 ? (axis === 0 ? 1 : 1) : 0;

        if (position[axis] === 0) {
            for (const sign of [-1]) {
                normal[axis] = sign;
            }
        }

        void normal;
    }

    SLOTS.forEach((slot, index) => {

        if (slot.position.join(",") !== position.join(",")) {
            return;
        }

        colors.push(String.fromCharCode(state[index]));
    });

    return colors;
}

function cornerPieces(state) {
    return CORNER_SLOTS.map(position => ({
        position: position.join(","),
        piece: stickersAt(state, position).sort().join("")
    }));
}

function edgePieces(state) {
    return EDGE_SLOTS.map(position => ({
        position: position.join(","),
        piece: stickersAt(state, position).sort().join("")
    }));
}

function samePieces(state, reference, kind) {
    const pick = kind === "edge" ? edgePieces : cornerPieces;
    const a = pick(state);
    const b = pick(reference);
    return a.every((item, index) => item.piece === b[index].piece);
}

function movedPieces(state, reference, kind) {
    const pick = kind === "edge" ? edgePieces : cornerPieces;
    const a = pick(state);
    const b = pick(reference);
    return a
        .filter((item, index) => item.piece !== b[index].piece)
        .map(item => item.position);
}

/* Обёртка: в браузере кладём движок в window.CubeEngine, в Node — в module.exports. */
(function (root) {
    var api = {
        solved: solved,
        apply: apply,
        repeat: repeat,
        invert: invert,
        readFace: readFace,
        faceSolved: faceSolved,
        isSolved: isSolved,
        describe: describe,
        signature: signature,
        cornerPieces: cornerPieces,
        edgePieces: edgePieces,
        samePieces: samePieces,
        movedPieces: movedPieces,
        tokensOf: tokensOf,
        COLORS: COLORS,
        NORMALS: NORMALS,
        FACE_ORDER: FACE_ORDER,
        CORNER_SLOTS: CORNER_SLOTS,
        EDGE_SLOTS: EDGE_SLOTS
    };

    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.CubeEngine = api;
    }
})(typeof self !== "undefined" ? self : this);
