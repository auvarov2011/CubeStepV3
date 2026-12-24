/*
 * Мозг тренажёра: по состоянию кубика говорит, какой сейчас этап и что делать дальше.
 * Каждая подсказка — обычные слова плюс формула, и её можно применить к состоянию:
 *   var step = TrainerCore.advice(state);
 *   state = TrainerCore.applyStep(state, step);
 *
 * Кубик считается собранным «от белого центра вниз»: носим кубик так, чтобы белый
 * центр смотрел в пол. Первые два слоя собираются в этом положении, последний этап
 * (разворот углов) — с переворотом кубика, как и делают руками.
 *
 * Логика каждого этапа сверена тестом tests/trainer.test.js: если выполнять подсказки
 * подряд, кубик собирается из любого положения.
 */

(function (root, factory) {
    if (typeof module === "object" && module.exports) {
        module.exports = factory(require("./cube-engine.js"));
    } else {
        root.TrainerCore = factory(root.CubeEngine);
    }
})(typeof self !== "undefined" ? self : this, function (E) {

    "use strict";

    /* ---------- ФОРМУЛЫ ---------- */

    var SEXY = "R U R' U'";                              /* пиф-паф */
    var PAIR = "R U R' U' R U R' U'";                    /* два пиф-пафа — разворот угла */
    var PLACE_CORNERS = "U R U' L' U R' U' L";           /* углы последнего слоя по местам */
    var CROSS = "F R U R' U' F'";                        /* жёлтый крест */
    var SECOND_RIGHT = "U R U' R' U' F' U F";            /* ребро второго слоя вправо */
    var SECOND_LEFT = "U' L' U L U F U' F'";             /* ребро второго слоя влево */
    var PLACE_EDGES = "R U' R U R U R U' R' U' R2";      /* рёбра последнего слоя по местам */

    var ROTATIONS = ["", "y", "y2", "y'"];

    /* ---------- ЧТЕНИЕ КУБИКА ---------- */

    /* Наклейки каждой детали: [грань, строка, столбец] — так, как их видит человек. */
    var CORNERS = {
        UFR: [["U", 2, 2], ["F", 0, 2], ["R", 0, 0]],
        UFL: [["U", 2, 0], ["F", 0, 0], ["L", 0, 2]],
        UBR: [["U", 0, 2], ["B", 0, 0], ["R", 0, 2]],
        UBL: [["U", 0, 0], ["B", 0, 2], ["L", 0, 0]],
        DFR: [["D", 0, 2], ["F", 2, 2], ["R", 2, 0]],
        DFL: [["D", 0, 0], ["F", 2, 0], ["L", 2, 2]],
        DBR: [["D", 2, 2], ["B", 2, 0], ["R", 2, 2]],
        DBL: [["D", 2, 0], ["B", 2, 2], ["L", 2, 0]]
    };

    var EDGES = {
        UF: [["U", 2, 1], ["F", 0, 1]],
        UR: [["U", 1, 2], ["R", 0, 1]],
        UB: [["U", 0, 1], ["B", 0, 1]],
        UL: [["U", 1, 0], ["L", 0, 1]],
        FR: [["F", 1, 2], ["R", 1, 0]],
        FL: [["F", 1, 0], ["L", 1, 2]],
        BR: [["B", 1, 0], ["R", 1, 2]],
        BL: [["B", 1, 2], ["L", 1, 0]],
        DF: [["D", 0, 1], ["F", 2, 1]],
        DR: [["D", 1, 2], ["R", 2, 1]],
        DB: [["D", 2, 1], ["B", 2, 1]],
        DL: [["D", 1, 0], ["L", 2, 1]]
    };

    var CORNER_KEYS = Object.keys(CORNERS);
    var EDGE_KEYS = Object.keys(EDGES);

    var U_CORNERS = ["UFR", "UFL", "UBR", "UBL"];
    var D_CORNERS = ["DFR", "DFL", "DBR", "DBL"];
    var U_EDGES = ["UF", "UR", "UB", "UL"];
    var D_EDGES = ["DF", "DR", "DB", "DL"];
    var MIDDLE_EDGES = ["FR", "FL", "BR", "BL"];

    /* Под каким нижним углом стоит верхний угол. */
    var ABOVE = { UFR: "DFR", UFL: "DFL", UBR: "DBR", UBL: "DBL" };
    var BELOW = { DFR: "UFR", DFL: "UFL", DBR: "UBR", DBL: "UBL" };

    var FACE_NAMES = { U: "верхнюю", D: "нижнюю", F: "переднюю", B: "заднюю", R: "правую", L: "левую" };
    var COLOR_NAMES = { W: "белый", Y: "жёлтый", G: "зелёный", B: "синий", R: "красный", O: "оранжевый" };

    /*
     * Разбор на грани — дорогая операция, а в поиске одни и те же состояния
     * встречаются десятки раз. Поэтому запоминаем последние разборы.
     */
    var gridsCache = new Map();

    function grids(state) {
        var signature = E.signature(state);
        var cached = gridsCache.get(signature);
        if (cached) {
            return cached;
        }

        var faces = {};
        ["U", "D", "F", "B", "R", "L"].forEach(function (face) {
            faces[face] = E.readFace(state, face);
        });

        if (gridsCache.size > 2000) {
            gridsCache.clear();
        }
        gridsCache.set(signature, faces);

        return faces;
    }

    function centers(state) {
        var faces = grids(state);
        var result = {};
        Object.keys(faces).forEach(function (face) {
            result[face] = faces[face][1][1];
        });
        return result;
    }

    function stickers(state, cells) {
        var faces = grids(state);
        return cells.map(function (cell) {
            return faces[cell[0]][cell[1]][cell[2]];
        });
    }

    /* Цвет наклейки детали, которая лежит на грани face. */
    function colorOn(state, cells, face) {
        var faces = grids(state);
        for (var i = 0; i < cells.length; i++) {
            if (cells[i][0] === face) {
                return faces[face][cells[i][1]][cells[i][2]];
            }
        }
        return null;
    }

    /* Грань, в центре которой стоит цвет color. */
    function faceOfColor(state, color) {
        var center = centers(state);
        var faces = Object.keys(center).filter(function (face) {
            return center[face] === color;
        });
        return faces[0] || null;
    }

    /* Деталь собрана: каждая наклейка совпадает с центром своей грани. */
    function pieceSolved(state, cells) {
        var faces = grids(state);
        return cells.every(function (cell) {
            return faces[cell[0]][cell[1]][cell[2]] === faces[cell[0]][1][1];
        });
    }

    /* Деталь стоит на своём месте, разворот пока не важен. */
    function piecePlaced(state, cells) {
        var faces = grids(state);
        var colors = cells.map(function (cell) {
            return faces[cell[0]][cell[1]][cell[2]];
        }).sort().join("");
        var expected = cells.map(function (cell) {
            return faces[cell[0]][1][1];
        }).sort().join("");
        return colors === expected;
    }

    function cornerSolved(state, key) { return pieceSolved(state, CORNERS[key]); }
    function cornerPlaced(state, key) { return piecePlaced(state, CORNERS[key]); }
    function edgeSolved(state, key) { return pieceSolved(state, EDGES[key]); }
    function edgePlaced(state, key) { return piecePlaced(state, EDGES[key]); }

    function hasColor(state, cells, color) {
        return stickers(state, cells).indexOf(color) >= 0;
    }

    function count(keys, test) {
        var n = 0;
        keys.forEach(function (key) {
            if (test(key)) {
                n++;
            }
        });
        return n;
    }

    /* ---------- СКОЛЬКО СДЕЛАНО ---------- */

    /*
     * Сводка «сколько сделано» — считается один раз на состояние.
     * В поиске одни и те же состояния проверяются десятки раз, без кэша это дорого.
     */
    var summaryCache = new Map();

    function summaryOf(state) {
        var signature = E.signature(state);
        var cached = summaryCache.get(signature);
        if (cached) {
            return cached;
        }

        var faces = grids(state);
        var colorOf = function (cell) {
            return faces[cell[0]][cell[1]][cell[2]];
        };
        var centerOf = function (cell) {
            return faces[cell[0]][1][1];
        };
        var solved = function (cells) {
            return cells.every(function (cell) {
                return colorOf(cell) === centerOf(cell);
            });
        };
        var placed = function (cells) {
            return cells.map(colorOf).sort().join("") === cells.map(centerOf).sort().join("");
        };
        var has = function (cells, color) {
            return cells.some(function (cell) {
                return colorOf(cell) === color;
            });
        };

        var yellowFace = null;
        Object.keys(faces).forEach(function (face) {
            if (faces[face][1][1] === YELLOW) {
                yellowFace = face;
            }
        });

        var result = {
            cross: 0,
            whiteCorners: 0,
            middle: 0,
            yellowEdgesUp: 0,
            yellowCornersUp: 0,
            yellowCornersPlaced: 0,
            yellowFace: yellowFace,
            solved: E.isSolved(state)
        };

        EDGE_KEYS.forEach(function (key) {
            var cells = EDGES[key];
            var hasWhite = has(cells, WHITE);
            if (hasWhite && solved(cells)) {
                result.cross++;
            }
            if (!hasWhite && !has(cells, YELLOW) && solved(cells)) {
                result.middle++;
            }
            if (has(cells, YELLOW)) {
                var onYellowFace = cells.some(function (cell) {
                    return cell[0] === yellowFace && colorOf(cell) === YELLOW;
                });
                if (onYellowFace) {
                    result.yellowEdgesUp++;
                }
            }
        });

        CORNER_KEYS.forEach(function (key) {
            var cells = CORNERS[key];
            if (!has(cells, WHITE)) {
                return;
            }
            if (solved(cells)) {
                result.whiteCorners++;
            }
        });

        CORNER_KEYS.forEach(function (key) {
            var cells = CORNERS[key];
            if (!has(cells, YELLOW)) {
                return;
            }
            if (cells.some(function (cell) {
                return cell[0] === yellowFace && colorOf(cell) === YELLOW;
            })) {
                result.yellowCornersUp++;
            }
            if (placed(cells)) {
                result.yellowCornersPlaced++;
            }
        });

        if (summaryCache.size > 4000) {
            summaryCache.clear();
        }
        summaryCache.set(signature, result);

        return result;
    }


    var WHITE = "W";
    var YELLOW = "Y";

    /* Белые рёбра на своих местах (крест собран в любом положении кубика). */
    function crossCount(state) {
        return summaryOf(state).cross;
    }

    function whiteCornersCount(state) {
        return summaryOf(state).whiteCorners;
    }

    /* Рёбра среднего слоя на своих местах. */
    function middleCount(state) {
        return summaryOf(state).middle;
    }

    /* Рёбра последнего слоя, у которых жёлтая наклейка смотрит вверх (жёлтая сторона). */
    function yellowEdgesUp(state) {
        return summaryOf(state).yellowEdgesUp;
    }

    function yellowCornersUp(state) {
        return summaryOf(state).yellowCornersUp;
    }

    function yellowCornersPlaced(state) {
        return summaryOf(state).yellowCornersPlaced;
    }

    /* Белые рёбра, у которых белая наклейка смотрит вниз или вверх. */
    function whiteEdgesDown(state) {
        return EDGE_KEYS.filter(function (key) {
            var cells = EDGES[key];
            var faces = grids(state);
            return cells.some(function (cell) {
                return faces[cell[0]][cell[1]][cell[2]] === WHITE &&
                    (cell[0] === "D" || cell[0] === "U");
            });
        }).length;
    }

    function whiteEdgesInMiddle(state) {
        return MIDDLE_EDGES.filter(function (key) {
            return stickers(state, EDGES[key]).indexOf(WHITE) >= 0;
        }).length;
    }

    function progress(state) {
        var s = summaryOf(state);
        var cross = s.cross === 4;
        var firstLayer = cross && s.whiteCorners === 4;
        var twoLayers = firstLayer && s.middle === 4;
        return {
            cross: cross,
            firstLayer: firstLayer,
            twoLayers: twoLayers,
            yellowCross: s.yellowEdgesUp === 4,
            cornersPlaced: s.yellowCornersPlaced === 4,
            cornersPlacedRing: cornersPlacedRing(state),
            cornersOriented: s.yellowCornersUp === 4,
            solved: s.solved
        };
    }

    var STAGES = [
        { number: 1, title: "Белый крест", free: true },
        { number: 2, title: "Белые углы", free: true },
        { number: 3, title: "Второй слой", free: false },
        { number: 4, title: "Жёлтый крест", free: false },
        { number: 5, title: "Углы по местам", free: false },
        { number: 6, title: "Жёлтая сторона", free: false },
        { number: 7, title: "Рёбра по местам", free: false }
    ];

    function stageOf(state) {
        var p = progress(state);
        if (p.solved) {
            return 0;
        }
        if (twistPhase(state)) {
            return 6;
        }
        if (!p.cross) {
            return 1;
        }
        if (!p.firstLayer) {
            return 2;
        }
        if (!p.twoLayers) {
            return 3;
        }
        if (!p.yellowCross) {
            return 4;
        }
        if (!p.cornersPlacedRing) {
            return 5;
        }
        if (!p.cornersOriented) {
            return 6;
        }
        return 7;
    }

    /* ---------- ПРИМЕНЕНИЕ И ПОИСК ---------- */

    function turned(state, rotation) {
        return rotation ? E.apply(state, rotation) : state;
    }

    function applyStep(state, step) {
        return applyOption(state, step);
    }

    function applyOption(state, option) {
        var st = turned(state, option.rotate || "");
        return option.moves ? E.apply(st, option.moves) : st;
    }

    /*
     * Ищем короткий путь из «поворотов кубика и формул», который приводит к цели.
     * Возвращает массив ходов-подсказок: показываем их одним шагом, тогда кубик
     * после шага точно становится лучше, а не болтается туда-сюда.
     */
    function searchStep(state, options, goal, depth) {
        if (goal(state)) {
            return null;
        }
        var frontier = [{ state: state, path: [] }];
        for (var level = 0; level < depth; level++) {
            var next = [];
            for (var i = 0; i < frontier.length; i++) {
                for (var j = 0; j < options.length; j++) {
                    var option = options[j];
                    var result = applyOption(frontier[i].state, option);
                    var path = frontier[i].path.concat([option]);
                    if (goal(result)) {
                        return path;
                    }
                    next.push({ state: result, path: path });
                }
            }
            frontier = next;
        }
        return null;
    }

    /* Ходы нескольких подсказок подряд — так их и покажем. Перехваты кубика тоже ходы. */
    function joinMoves(path) {
        return path.map(function (option) {
            return ((option.rotate ? option.rotate + " " : "") + (option.moves || "")).trim();
        }).filter(function (text) {
            return text;
        }).join(" ");
    }

    function joinFormulas(path, name) {
        return path.map(function (option) {
            var formula = name ? name(option) : option.moves;
            return (option.rotate ? option.rotate + " " : "") + formula;
        }).join("  →  ");
    }


    /*
     * Жадный луч: перебираем короткие последовательности ходов и оставляем те,
     * после которых кубик «ближе к цели». Нужен в неудобных случаях, где красивой
     * формулы нет: например, белое ребро застряло в среднем слое, а крест уже почти собран.
     */
    function improvePath(state, moves, score, depth, width) {
        var beam = [{ state: state, path: [] }];
        var start = score(state);
        var best = null;

        for (var level = 0; level < depth; level++) {
            var candidates = [];
            var seen = {};

            beam.forEach(function (node) {
                moves.forEach(function (move) {
                    var result = E.apply(node.state, move);
                    var signature = E.signature(result);
                    if (seen[signature]) {
                        return;
                    }
                    seen[signature] = true;
                    var path = node.path.concat([{ rotate: null, moves: move }]);
                    var value = score(result);
                    candidates.push({ state: result, path: path, value: value });
                    if (value > start && (!best || value > best.value)) {
                        best = { value: value, path: path };
                    }
                });
            });

            candidates.sort(function (a, b) {
                return b.value - a.value;
            });

            beam = candidates.slice(0, width || 40);

            if (!beam.length) {
                break;
            }
        }

        return best ? best.path : null;
    }

    function rotateWords(rotation) {
        var map = {
            "": "",
            "y": "Поверните кубик на четверть влево, чтобы передняя грань уехала влево. ",
            "y'": "Поверните кубик на четверть вправо, чтобы передняя грань уехала вправо. ",
            "y2": "Поверните кубик на пол-оборота. ",
            "x2": "Переверните кубик: белый центр вверх, жёлтый вниз. "
        };
        if (rotation in map) {
            return map[rotation];
        }
        return "Поверните кубик: " + rotation + ". ";
    }

    function moveWords(move) {
        var face = move[0];
        var suffix = move.slice(1);
        var names = { U: "верхнюю", D: "нижнюю", F: "переднюю", B: "заднюю", R: "правую", L: "левую" };
        var how = suffix === "'" ? "против часовой" : suffix === "2" ? "два раза" : "по часовой";
        return names[face] + " грань " + how;
    }

    /* Поворот кубика, который ставит белый центр в пол. */
    function normalizeRotation(state) {
        var candidates = ["x2", "x", "x'", "z", "z'", "z2"];
        for (var i = 0; i < candidates.length; i++) {
            if (faceOfColor(turned(state, candidates[i]), WHITE) === "D") {
                return candidates[i];
            }
        }
        return null;
    }

    function llFace(state) {
        return faceOfColor(state, YELLOW);
    }


    /* ---------- ПОИСК ПО ОДНОЙ ДЕТАЛИ ---------- */

    var ALL_MOVES = ["U", "U'", "U2", "F", "F'", "F2", "R", "R'", "R2", "L", "L'", "L2",
        "B", "B'", "B2", "D", "D'", "D2"];

    function isUD(color) {
        return color === WHITE || color === YELLOW;
    }

    /* Как повёрнуто ребро: 0 — белая/жёлтая наклейка смотрит вверх или вниз. */
    function edgeOrientation(state, key) {
        var faces = grids(state);
        var cells = EDGES[key];
        for (var i = 0; i < cells.length; i++) {
            var cell = cells[i];
            var color = faces[cell[0]][cell[1]][cell[2]];
            if (isUD(color)) {
                return cell[0] === "U" || cell[0] === "D" ? 0 : 1;
            }
        }
        return 0;
    }

    /* Как повёрнут угол: на какой грани лежит белая/жёлтая наклейка. */
    function cornerOrientation(state, key) {
        var faces = grids(state);
        var cells = CORNERS[key];
        for (var i = 0; i < cells.length; i++) {
            var cell = cells[i];
            var color = faces[cell[0]][cell[1]][cell[2]];
            if (isUD(color)) {
                return cell[0];
            }
        }
        return "-";
    }

    /* Где сейчас ребро с такими цветами, например "BW". */
    function edgeSlotOfColors(state, colors) {
        var signature = colors.slice().sort().join("");
        for (var i = 0; i < EDGE_KEYS.length; i++) {
            var key = EDGE_KEYS[i];
            if (stickers(state, EDGES[key]).slice().sort().join("") === signature) {
                return key;
            }
        }
        return null;
    }

    function cornerSlotOfColors(state, colors) {
        var signature = colors.slice().sort().join("");
        for (var i = 0; i < CORNER_KEYS.length; i++) {
            var key = CORNER_KEYS[i];
            if (stickers(state, CORNERS[key]).slice().sort().join("") === signature) {
                return key;
            }
        }
        return null;
    }

    /* Куда эта деталь должна встать: нижний слот, у которого те же центры. */
    function homeSlot(state, colors, kind) {
        var center = centers(state);
        var signature = colors.slice().sort().join("");
        var slots = kind === "corner" ? CORNER_KEYS : EDGE_KEYS;
        for (var i = 0; i < slots.length; i++) {
            var key = slots[i];
            var cells = kind === "corner" ? CORNERS[key] : EDGES[key];
            if (cells.map(function (cell) {
                return center[cell[0]];
            }).sort().join("") === signature) {
                return key;
            }
        }
        return null;
    }

    /*
     * Ведём одну деталь к цели коротким путём.
     * Позиция детали описана её слотом и разворотом — такие состояния повторяются,
     * поэтому поиск в ширину не разрастается: 24 варианта на деталь.
     */
    function pieceSearch(state, signatureOf, goal, maxDepth, maxNodes) {
        var frontier = [{ state: state, path: [] }];
        var seen = {};
        var visited = 0;
        var budget = maxNodes || 4000;

        seen[signatureOf(state)] = true;

        for (var level = 0; level < maxDepth; level++) {
            var next = [];
            for (var i = 0; i < frontier.length; i++) {
                for (var j = 0; j < ALL_MOVES.length; j++) {
                    if (++visited > budget) {
                        return null;
                    }
                    var move = ALL_MOVES[j];
                    var result = E.apply(frontier[i].state, move);
                    var signature = signatureOf(result);
                    if (seen[signature]) {
                        continue;
                    }
                    seen[signature] = true;
                    var path = frontier[i].path.concat([{ rotate: null, moves: move }]);
                    if (goal(result)) {
                        return path;
                    }
                    next.push({ state: result, path: path });
                }
            }
            if (!next.length) {
                return null;
            }
            frontier = next;
        }

        return null;
    }

    function whiteEdgesSolved(state) {
        return EDGE_KEYS.filter(function (key) {
            return hasColor(state, EDGES[key], WHITE) && edgeSolved(state, key);
        });
    }

    function whiteCornersSolved(state) {
        return CORNER_KEYS.filter(function (key) {
            return hasColor(state, CORNERS[key], WHITE) && cornerSolved(state, key);
        });
    }

    /* Подсказка из найденного пути: показываем все ходы одним шагом. */
    function pathStep(stage, title, words, path, hint, focus) {
        return {
            stage: stage,
            title: title,
            words: words,
            formula: joinMoves(path),
            rotate: null,
            moves: joinMoves(path),
            hint: hint || "",
            focus: focus || null
        };
    }



    /* Углы каждого слоя по кругу — чтобы понимать «слой повёрнут, но всё на местах». */
    var U_RING = ["UFR", "UFL", "UBL", "UBR"];
    var D_RING = ["DFR", "DFL", "DBL", "DBR"];

    function ringOf(slot) {
        return U_RING.indexOf(slot) >= 0 ? U_RING : D_RING;
    }

    /* На сколько четвертей слой повёрнут относительно своего места. */
    function cornerRingOffset(state, key) {
        var colors = stickers(state, CORNERS[key]);
        var home = homeSlot(state, colors, "corner");
        var current = cornerSlotOfColors(state, colors);
        if (!home || !current) {
            return null;
        }
        var ring = ringOf(home);
        var i = ring.indexOf(current);
        var j = ring.indexOf(home);
        if (i < 0 || j < 0) {
            return null;
        }
        return (i - j + 4) % 4;
    }

    /*
     * Углы последнего слоя стоят на местах, даже если весь слой повёрнут.
     * Так бывает на этапе разворота углов: там нижний слой временно крутят.
     */
    function cornersPlacedRing(state) {
        var offsets = CORNER_KEYS.filter(function (key) {
            return hasColor(state, CORNERS[key], YELLOW);
        }).map(function (key) {
            return cornerRingOffset(state, key);
        });

        return offsets.length === 4 && offsets.every(function (offset) {
            return offset === offsets[0];
        });
    }


    var U_EDGE_RING = ["UF", "UR", "UB", "UL"];
    var D_EDGE_RING = ["DF", "DR", "DB", "DL"];

    function edgeRingOffset(state, key) {
        var colors = stickers(state, EDGES[key]);
        var home = homeSlot(state, colors, "edge");
        var current = edgeSlotOfColors(state, colors);
        if (!home || !current) {
            return null;
        }
        var ring = U_EDGE_RING.indexOf(home) >= 0 ? U_EDGE_RING : D_EDGE_RING;
        var i = ring.indexOf(current);
        var j = ring.indexOf(home);
        if (i < 0 || j < 0) {
            return null;
        }
        return (i - j + 4) % 4;
    }

    function llEdgesPlacedRing(state) {
        var offsets = EDGE_KEYS.filter(function (key) {
            return hasColor(state, EDGES[key], YELLOW);
        }).map(function (key) {
            return edgeRingOffset(state, key);
        });

        return offsets.length === 4 && offsets.every(function (offset) {
            return offset === offsets[0];
        });
    }

    /*
     * Разворот углов идёт с перевёрнутым кубиком: жёлтый слой снизу, остальное
     * временно перемешано. Чтобы не спутать это с обычным беспорядком, пробуем
     * прокрутить разворот до конца: если кубик после него чистый — значит, мы
     * действительно в этом положении.
     */
    function twistPhasePlan(state) {
        var st = state;
        var moves = [];
        var guard = 0;
        var pairs = 0;

        while (yellowCornersUp(st) < 4) {
            if (guard++ > 40) {
                return null;
            }
            if (colorOn(st, CORNERS.DFR, "D") === YELLOW) {
                st = E.apply(st, "D");
                moves.push("D");
                pairs = 0;
            } else {
                if (pairs++ > 3) {
                    return null;
                }
                st = E.apply(st, PAIR);
                moves.push(PAIR);
            }
        }

        if (crossCount(st) !== 4 || middleCount(st) !== 4) {
            return null;
        }
        if (yellowEdgesUp(st) !== 4 || !cornersPlacedRing(st)) {
            return null;
        }

        return { state: st, moves: moves };
    }

    function twistPhase(state) {
        return faceOfColor(state, YELLOW) === "D" &&
            yellowCornersUp(state) < 4 &&
            twistPhasePlan(state) !== null;
    }

    /* Маска решённых белых деталей: чтобы поиск не разваливал уже сделанное. */
    function edgeMask(state) {
        var mask = 0;
        EDGE_KEYS.forEach(function (key, index) {
            if (hasColor(state, EDGES[key], WHITE) && edgeSolved(state, key)) {
                mask |= (1 << index);
            }
        });
        return mask;
    }

    function cornerMask(state) {
        var mask = 0;
        CORNER_KEYS.forEach(function (key, index) {
            if (hasColor(state, CORNERS[key], WHITE) && cornerSolved(state, key)) {
                mask |= (1 << index);
            }
        });
        return mask;
    }

    /* ---------- ЭТАП 1: БЕЛЫЙ КРЕСТ ---------- */

    /* Лепесток ромашки: белое ребро в верхнем слое, белая наклейка смотрит вверх. */
    function petalUp(state, key, whiteFace) {
        return hasColor(state, EDGES[key], WHITE) && colorOn(state, EDGES[key], whiteFace) === WHITE;
    }

    function petalsUp(state) {
        /* Белые лепестки смотрят вверх — в сторону жёлтого центра. */
        var whiteFace = faceOfColor(state, YELLOW);
        return count(EDGE_KEYS, function (key) {
            return petalUp(state, key, whiteFace);
        });
    }

    function stage1(state) {
        var whiteFace = faceOfColor(state, WHITE);

        /* 1. Лепесток над центром своего цвета — опускаем поворотом грани. */
        for (var i = 0; i < ROTATIONS.length; i++) {
            var rotation = ROTATIONS[i];
            var candidate = turned(state, rotation);
            if (petalUp(candidate, "UF", "U") && colorOn(candidate, EDGES.UF, "F") === centers(candidate).F) {
                return {
                    stage: 1,
                    title: "Опускаем лепесток: делаем крест",
                    words: rotateWords(rotation) +
                        "Белое ребро стоит лепестком над центром своего цвета. Поверните переднюю грань два раза — ребро уйдёт вниз и встанет в крест.",
                    formula: "F2",
                    rotate: rotation || null,
                    moves: "F2",
                    hint: "Если вниз ушло не то ребро — значит, лепесток стоял не над своим центром.",
                    focus: EDGES.UF.map(function (cell) { return cell.join(":"); })
                };
            }
        }

        /* 2. Лепесток есть, но не над своим центром — крутим верхний слой. */
        if (petalsUp(state) > 0) {
            return {
                stage: 1,
                title: "Ставим лепесток над своим центром",
                words: "Поворачивайте верхний слой, пока цветная наклейка лепестка не встанет над центром того же цвета.",
                formula: "U",
                rotate: null,
                moves: "U",
                hint: "Смотрите на цветную наклейку лепестка, а не на белую.",
                focus: null
            };
        }

        /* 3. Лепестков нет — поднимаем белое ребро из нижних слоёв поиском. */
        var solvedNow = whiteEdgesSolved(state);

        for (var t = 0; t < EDGE_KEYS.length; t++) {
            var pieceKey = EDGE_KEYS[t];
            var colors = stickers(state, EDGES[pieceKey]);
            if (colors.indexOf(WHITE) < 0 || edgeSolved(state, pieceKey)) {
                continue;
            }

            var target = homeSlot(state, colors, "edge");
            if (!target) {
                continue;
            }

            var path = pieceSearch(state, function (result) {
                var slot = edgeSlotOfColors(result, colors);
                return slot + edgeOrientation(result, slot) + "|" + edgeMask(result);
            }, function (result) {
                var slot = edgeSlotOfColors(result, colors);
                if (slot !== target || !edgeSolved(result, target)) {
                    return false;
                }
                return solvedNow.every(function (key) {
                    return edgeSolved(result, key);
                });
            }, 8);

            if (path) {
                var firstMove = path[0].moves;
                return pathStep(
                    1,
                    "Поднимаем белое ребро наверх",
                    "Белое ребро застряло внизу. Сделайте так: " + path.map(function (option) {
                        return option.moves;
                    }).join(", потом ") + ". Ребро поднимется наверх, к жёлтому центру.",
                    path,
                    "Наверху должно получиться белое ребро, смотрящее белым вверх — лепесток ромашки.",
                    null
                );
            }
        }

        return null;
    }

    /* ---------- ЭТАП 2: БЕЛЫЕ УГЛЫ ---------- */

    function stage2(state) {

        var unsolved = CORNER_KEYS.filter(function (key) {
            return hasColor(state, CORNERS[key], WHITE) && !cornerSolved(state, key);
        });

        if (!unsolved.length) {
            return null;
        }

        /* 1. Белый угол наверху и стоит над своим местом — пиф-паф нужное число раз. */
        var topUnsolved = unsolved.filter(function (key) {
            return U_CORNERS.indexOf(key) >= 0;
        });

        var alignedKey = null;
        topUnsolved.forEach(function (key) {
            var target = ABOVE[key];
            var cornerColors = stickers(state, CORNERS[key]).slice().sort().join("");
            var slotColors = CORNERS[target].map(function (cell) {
                return centers(state)[cell[0]];
            }).sort().join("");
            if (cornerColors === slotColors && alignedKey === null) {
                alignedKey = key;
            }
        });

        if (alignedKey !== null) {
            /* Пиф-паф работает с углом над правым передним местом — поворачиваем кубик. */
            var alignedColors = stickers(state, CORNERS[alignedKey]);
            var rotation = null;

            for (var r = 0; r < ROTATIONS.length; r++) {
                if (cornerSlotOfColors(turned(state, ROTATIONS[r]), alignedColors) === "UFR") {
                    rotation = ROTATIONS[r];
                    break;
                }
            }

            var work = turned(state, rotation);
            var home = "DFR";
            var times = 0;

            for (var k = 1; k <= 5 && !times; k++) {
                if (cornerSolved(E.apply(work, new Array(k).fill(SEXY).join(" ")), home)) {
                    times = k;
                }
            }

            if (times) {
                var whiteSide = null;
                CORNERS.UFR.forEach(function (cell) {
                    if (colorOn(work, CORNERS.UFR, cell[0]) === WHITE) {
                        whiteSide = cell[0];
                    }
                });

                var where = { R: "вправо", F: "на вас", U: "вверх", L: "влево", B: "от вас", D: "вниз" }[whiteSide] ||
                    "в сторону";

                return {
                    stage: 2,
                    title: "Ставим белый угол",
                    words: rotateWords(rotation || "") + "Угол стоит над своим местом, его белая наклейка смотрит " + where +
                        ". Сделайте пиф-паф " + (times === 1 ? "один раз" : times + " раза") + " — угол встанет на место.",
                    formula: times === 1 ? "R U R' U'" : "(R U R' U')×" + times,
                    rotate: rotation || null,
                    moves: new Array(times).fill(SEXY).join(" "),
                    hint: "Пиф-паф: правая вниз, верх направо, правая вверх, верх налево.",
                    focus: CORNERS[home].map(function (cell) { return cell.join(":"); })
                };
            }
        }

        /* 2. Белый угол наверху, но не над своим местом — крутим верхний слой. */
        if (topUnsolved.length) {
            return {
                stage: 2,
                title: "Ведём угол к своему месту",
                words: "Поворачивайте верхний слой, пока белый угол не встанет над своим местом: под ним должны оказаться центры двух его цветов.",
                formula: "U",
                rotate: null,
                moves: "U",
                hint: "Смотрите на цветные наклейки угла, а не на белую.",
                focus: null
            };
        }

        /* 3. Все белые углы внизу, и хотя бы один не на месте — выталкиваем пиф-пафом. */
        var stuck = null;
        for (var i = 0; i < ROTATIONS.length && stuck === null; i++) {
            var rotation = ROTATIONS[i];
            var candidate = turned(state, rotation);
            if (hasColor(candidate, CORNERS.DFR, WHITE) && !cornerSolved(candidate, "DFR")) {
                stuck = rotation;
            }
        }

        return {
            stage: 2,
            title: "Выталкиваем застрявший угол",
            words: rotateWords(stuck || "") +
                "Белый угол стоит внизу не на месте. Один пиф-паф вытолкнет его наверх — и дальше его можно ставить как обычно.",
            formula: "R U R' U'",
            rotate: stuck || null,
            moves: SEXY,
            hint: "После пиф-пафа угол окажется в верхнем слое.",
            focus: CORNERS.DFR.map(function (cell) { return cell.join(":"); })
        };
        /* 4. Совсем неудобный случай — ведём угол к цели поиском. */
        var solvedCorners = whiteCornersSolved(state);

        for (var c = 0; c < CORNER_KEYS.length; c++) {
            var pieceKey = CORNER_KEYS[c];
            var cornerColors = stickers(state, CORNERS[pieceKey]);
            if (cornerColors.indexOf(WHITE) < 0 || cornerSolved(state, pieceKey)) {
                continue;
            }

            var home = homeSlot(state, cornerColors, "corner");
            if (!home) {
                continue;
            }

            var path = pieceSearch(state, function (result) {
                var slot = cornerSlotOfColors(result, cornerColors);
                return slot + cornerOrientation(result, slot) + "|" + cornerMask(result);
            }, function (result) {
                var slot = cornerSlotOfColors(result, cornerColors);
                if (slot !== home || !cornerSolved(result, home)) {
                    return false;
                }
                if (crossCount(result) !== 4) {
                    return false;
                }
                return solvedCorners.every(function (key) {
                    return cornerSolved(result, key);
                });
            }, 8);

            if (path) {
                return pathStep(
                    2,
                    "Ставим белый угол",
                    "Ведём белый угол на его место: " + path.map(function (option) {
                        return option.moves;
                    }).join(", потом ") + ". Смотрите, как угол поднимается наверх и встаёт между двумя центрами своих цветов.",
                    path,
                    "Угол на месте, когда все его наклейки совпали с центрами своих граней.",
                    CORNERS[home].map(function (cell) { return cell.join(":"); })
                );
            }
        }
    }

    /* ---------- ЭТАП 3: ВТОРОЙ СЛОЙ ---------- */

    function stage3(state) {
        var base = middleCount(state);
        var options = [];
        ROTATIONS.forEach(function (rotation) {
            options.push({ rotate: rotation || null, moves: SECOND_RIGHT });
            options.push({ rotate: rotation || null, moves: SECOND_LEFT });
        });
        ["U", "U2", "U'"].forEach(function (move) {
            options.push({ rotate: null, moves: move });
        });

        var intact = function (result) {
            return crossCount(result) === 4 && whiteCornersCount(result) === 4;
        };

        var found = searchStep(state, options, function (result) {
            return intact(result) && middleCount(result) > base;
        }, 3);

        if (!found) {
            /* Не нашлось красивой формулы — ведём ребро коротким путём. */
            var solvedEdges = EDGE_KEYS.filter(function (key) {
                return edgeSolved(state, key);
            });

            for (var t = 0; t < EDGE_KEYS.length; t++) {
                var pieceKey = EDGE_KEYS[t];
                var colors = stickers(state, EDGES[pieceKey]);
                if (colors.indexOf(WHITE) >= 0 || colors.indexOf(YELLOW) >= 0 || edgeSolved(state, pieceKey)) {
                    continue;
                }

                var home = homeSlot(state, colors, "edge");
                if (!home || MIDDLE_EDGES.indexOf(home) < 0) {
                    continue;
                }

                var path = pieceSearch(state, function (result) {
                    var slot = edgeSlotOfColors(result, colors);
                    return slot + edgeOrientation(result, slot) + "|" + middleCount(result);
                }, function (result) {
                    if (edgeSlotOfColors(result, colors) !== home || !edgeSolved(result, home)) {
                        return false;
                    }
                    if (crossCount(result) !== 4 || whiteCornersCount(result) !== 4) {
                        return false;
                    }
                    return solvedEdges.every(function (key) {
                        return edgeSolved(result, key);
                    });
                }, 8);

                if (path) {
                    return pathStep(
                        3,
                        "Ставим ребро второго слоя",
                        "Ведём ребро в средний слой: " + path.map(function (option) {
                            return option.moves;
                        }).join(", потом ") + ". Оно встанет между двумя центрами своих цветов.",
                        path,
                        "Собранные первый слой и другие рёбра не должны пострадать.",
                        null
                    );
                }
            }

            return null;
        }

        var first = found[0];
        var toRight = first.moves === SECOND_RIGHT;
        var direction = toRight ? "вправо" : "влево";

        return {
            stage: 3,
            title: "Ребро второго слоя " + direction,
            words: "Возьмите ребро без жёлтой наклейки в верхнем слое. Совместите его верхнюю наклейку с центром того же цвета и " +
                "посмотрите, куда смотрит вторая наклейка — " + direction + ". " +
                (toRight
                    ? "Формула правого случая: верх налево, пиф-паф, перехват y, левый пиф-паф."
                    : "Формула левого случая: верх направо, левый пиф-паф, перехват y', обычный пиф-паф.") +
                (found.length > 1 ? " Подсказка сначала выталкивает застрявшее ребро наверх — оба хода подряд." : ""),
            formula: joinFormulas(found),
            rotate: null,
            moves: joinMoves(found),
            hint: "Ребро должно уехать в средний слой между двумя центрами своих цветов.",
            focus: null
        };
    }

    /* ---------- ЭТАП 4: ЖЁЛТЫЙ КРЕСТ ---------- */

    function stage4(state) {
        var base = yellowEdgesUp(state);
        var options = [];
        ROTATIONS.forEach(function (rotation) {
            options.push({ rotate: rotation || null, moves: CROSS });
        });

        var found = searchStep(state, options, function (result) {
            return yellowEdgesUp(result) === 4;
        }, 3);

        if (!found) {
            return null;
        }

        var cases = {
            0: "Наверху ни одного жёлтого ребра — точка. Одна формула превратит её в галку.",
            2: "Два жёлтых ребра — палка или галка. Держите палку слева направо, галку — сзади и слева.",
            3: "Три жёлтых ребра — почти крест."
        };

        return {
            stage: 4,
            title: "Собираем жёлтый крест",
            words: (cases[base] || "Смотрите на жёлтые рёбра сверху.") +
                " Формула: передняя грань вниз, пиф-паф, передняя грань вверх." +
                (found.length > 1 ? " Подсказка показывает, сколько раз повторить формулу и как повернуть кубик между разами." : ""),
            formula: joinFormulas(found),
            rotate: null,
            moves: joinMoves(found),
            hint: "Палку держат слева направо, галку — сзади и слева.",
            focus: null
        };
    }

    /* ---------- ЭТАП 5: УГЛЫ ПО МЕСТАМ ---------- */

    function stage5(state) {
        var base = yellowCornersPlaced(state);
        var options = [];
        ROTATIONS.forEach(function (rotation) {
            options.push({ rotate: rotation || null, moves: PLACE_CORNERS });
        });
        ["U", "U2", "U'"].forEach(function (move) {
            options.push({ rotate: null, moves: move });
        });

        var found = searchStep(state, options, function (result) {
            return yellowCornersPlaced(result) === 4;
        }, 3);

        if (!found) {
            return null;
        }

        var isTurn = found.length === 1 && ["U", "U2", "U'"].indexOf(found[0].moves) >= 0;

        return {
            stage: 5,
            title: isTurn ? "Ставим угол на своё место" : "Расставляем углы по местам",
            words: isTurn
                ? "Поворачивайте верхний слой, пока хотя бы один жёлтый угол не встанет между центрами своих цветов."
                : "Нашли угол, который уже стоит на своём месте? Держите кубик так, чтобы он оказался справа вверху, и сделайте формулу. " +
                "Она переставляет три угла по кругу — подсказка показывает нужное число повторов.",
            formula: joinFormulas(found),
            rotate: null,
            moves: joinMoves(found),
            hint: "Место угла проверяют по цветным наклейкам: они должны совпадать с центрами трёх граней.",
            focus: null
        };
    }

    /* ---------- ЭТАП 6: ЖЁЛТАЯ СТОРОНА ---------- */

    function stage6(state) {
        var whiteFace = faceOfColor(state, WHITE);

        /* Кубик ещё не перевёрнут — переворачиваем. */
        if (whiteFace !== "U") {
            return {
                stage: 6,
                title: "Переворачиваем кубик",
                words: "Жёлтая сторона пока не собрана, а углы уже стоят на местах. Переверните кубик: белый центр смотрит вверх, жёлтый вниз — " +
                    "так удобнее разворачивать углы, не отпуская кубик.",
                formula: "x2",
                rotate: "x2",
                moves: "",
                hint: "После переворота собранные слои окажутся сверху.",
                focus: null
            };
        }

        var work = CORNERS.DFR;
        var downFace = "D";

        if (colorOn(state, work, downFace) === YELLOW) {
            return {
                stage: 6,
                title: "Ищем неразвёрнутый угол",
                words: "Угол внизу справа уже развёрнут — жёлтая наклейка смотрит вниз. Поверните нижний слой, чтобы справа внизу " +
                    "оказался угол, у которого жёлтая наклейка смотрит в сторону.",
                formula: "D",
                rotate: null,
                moves: "D",
                hint: "Крутите только нижний слой — верхние два слоя должны остаться на месте.",
                focus: work.map(function (cell) { return cell.join(":"); })
            };
        }

        return {
            stage: 6,
            title: "Разворачиваем угол",
            words: "Угол внизу справа стоит неверно. Сделайте два пиф-пафа подряд, не обращая внимания на то, что верхние слои " +
                "разваливаются, — в конце всё вернётся на место.",
            formula: "R U R' U' R U R' U'",
            rotate: null,
            moves: PAIR,
            hint: "Два пиф-пафа разворачивают угол на месте, но трогают верхние слои. Это нормально, если потом вернуть нижний слой.",
            focus: work.map(function (cell) { return cell.join(":"); })
        };
    }

    /* ---------- ЭТАП 7: РЁБРА ПО МЕСТАМ ---------- */

    function stage7(state) {
        var options = [];
        ROTATIONS.forEach(function (rotation) {
            options.push({ rotate: rotation || null, moves: PLACE_EDGES });
        });
        ["U", "U2", "U'"].forEach(function (move) {
            options.push({ rotate: null, moves: move });
        });

        var found = searchStep(state, options, function (result) {
            return E.isSolved(result);
        }, 3);

        if (!found) {
            return null;
        }

        var isTurn = found.length === 1 && ["U", "U2", "U'"].indexOf(found[0].moves) >= 0;

        return {
            stage: 7,
            title: isTurn ? "Совмещаем рёбра" : "Ставим рёбра по местам",
            words: isTurn
                ? "Поворачивайте верхний слой, пока хотя бы одно ребро не совпадёт со своими центрами."
                : "Нашли ребро, которое уже стоит на месте? Держите кубик так, чтобы оно оказалось сзади, и сделайте формулу — " +
                "она переставляет три ребра по кругу, и последний повтор соберёт кубик.",
            formula: joinFormulas(found),
            rotate: null,
            moves: joinMoves(found),
            hint: "Собрано — значит, все рёбра стоят между центрами своих цветов.",
            focus: null
        };
    }

    /* ---------- ГЛАВНАЯ ФУНКЦИЯ ---------- */

    function advice(state) {

        if (E.isSolved(state)) {
            return {
                stage: 0,
                title: "Кубик собран",
                words: "Поздравляем! Все шесть сторон собраны. Перемешайте кубик и попробуйте снова — в этот раз без подсказок.",
                formula: "",
                rotate: null,
                moves: "",
                hint: "Следующая цель — собрать кубик за две минуты.",
                focus: null
            };
        }

        var stage = stageOf(state);
        var whiteFace = faceOfColor(state, WHITE);

        var flipped = stage === 6 && whiteFace === "U";

        if (!flipped && whiteFace !== "D") {
            var rotation = normalizeRotation(state);
            return {
                stage: stage,
                title: "Берём кубик правильно",
                words: "Поверните кубик так, чтобы белый центр смотрел в пол, — так его удобно собирать. " +
                    rotateWords(rotation),
                formula: rotation || "",
                rotate: rotation,
                moves: "",
                hint: "Белый центр — тот, вокруг которого собираем крест.",
                focus: null
            };
        }

        var step = null;

        if (stage === 1) {
            step = stage1(state);
        } else if (stage === 2) {
            step = stage2(state);
        } else if (stage === 3) {
            step = stage3(state);
        } else if (stage === 4) {
            step = stage4(state);
        } else if (stage === 5) {
            step = stage5(state);
        } else if (stage === 6) {
            step = stage6(state);
        } else if (stage === 7) {
            step = stage7(state);
        }

        if (!step) {
            step = {
                stage: stage,
                title: "Осмотрите кубик",
                words: "Поверните кубик в руках и найдите случай, описанный в схеме.",
                formula: "y",
                rotate: "y",
                moves: "",
                hint: "",
                focus: null
            };
        }

        return step;
    }

    return {
        engine: E,
        STAGES: STAGES,
        solvedFrame: function () {
            return E.apply(E.solved(), "x2");
        },
        stageOf: stageOf,
        progress: progress,
        advice: advice,
        applyStep: applyStep,
        corners: CORNERS,
        edges: EDGES,
        centers: centers,
        stickers: stickers,
        colorOn: colorOn,
        cornerSolved: cornerSolved,
        edgeSolved: edgeSolved,
        crossCount: crossCount,
        middleCount: middleCount,
        yellowEdgesUp: yellowEdgesUp,
        yellowCornersUp: yellowCornersUp,
        yellowCornersPlaced: yellowCornersPlaced,
        twistPhase: twistPhase,
        twistPhasePlan: twistPhasePlan,
        cornersPlacedRing: cornersPlacedRing,
        llEdgesPlacedRing: llEdgesPlacedRing
    };
});
