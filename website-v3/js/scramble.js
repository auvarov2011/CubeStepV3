/* ======================================
   CUBESTEP 3.4
   ГЕНЕРАТОР СКРАМБЛОВ
   Случайные последовательности по правилам WCA:
   одна грань не повторяется подряд, ось —
   не более двух раз кряду.
====================================== */

"use strict";

(() => {

    const AXIS = {
        U: 0, D: 0,
        L: 1, R: 1,
        F: 2, B: 2
    };

    const SUFFIXES = ["", "'", "2"];

    function pick(list) {
        return list[Math.floor(Math.random() * list.length)];
    }

    /**
     * Собирает последовательность ходов без повторов
     * одной грани и без трёх ходов по одной оси.
     * Широкая грань (Uw) и обычная (U) считаются одной гранью.
     */
    function sequence(faces, length) {

        const moves = [];

        let lastFace = null;
        let lastAxis = null;
        let axisRun = 0;

        let guard = 0;

        while (moves.length < length) {

            guard++;

            if (guard > length * 60) {
                break;
            }

            const face = pick(faces);
            const baseFace = face[0];

            if (baseFace === lastFace) {
                continue;
            }

            const axis = AXIS[baseFace];

            if (axis === lastAxis && axisRun >= 2) {
                continue;
            }

            axisRun = axis === lastAxis ? axisRun + 1 : 1;
            lastAxis = axis;
            lastFace = baseFace;

            moves.push(face + pick(SUFFIXES));
        }

        return moves;
    }

    const FACES_3 = ["U", "D", "L", "R", "F", "B"];
    const FACES_2 = ["U", "R", "F"];

    const FACES_4 = FACES_3.concat([
        "Uw", "Dw", "Lw", "Rw", "Fw", "Bw"
    ]);

    /* Скрамбл пирамидки: ходы граней + случайные подсказки-уголки. */
    function pyraminx() {

        const moves = sequence(
            ["U", "L", "R", "B"],
            9
        );

        const tips = ["u", "l", "r", "b"]
            .filter(() => Math.random() < 0.5)
            .map(tip => tip + pick(SUFFIXES));

        return moves.concat(tips).join(" ");
    }

    /* Скрамбл мегаминкса: 7 строк формата R±± D±±. */
    function megaminx() {

        const lines = [];

        for (let line = 0; line < 7; line++) {

            const parts = [];

            for (let pair = 0; pair < 5; pair++) {

                parts.push(
                    "R" + pick(["++", "--"]) +
                    " D" + pick(["++", "--"])
                );
            }

            parts.push(pick(["U", "U'"]));

            lines.push(parts.join(" "));
        }

        return lines.join("\n");
    }

    const PUZZLES = {

        "3x3": {
            label: "Кубик 3×3",
            model: "cube3",
            accent: "#0071e3",
            generate: () => sequence(FACES_3, 20).join(" ")
        },

        "2x2": {
            label: "Кубик 2×2",
            model: "cube2",
            accent: "#ff9500",
            generate: () => sequence(FACES_2, 11).join(" ")
        },

        "4x4": {
            label: "Кубик 4×4",
            model: "cube4",
            accent: "#f0432f",
            generate: () => sequence(FACES_4, 45).join(" ")
        },

        "pyraminx": {
            label: "Пираминкс",
            model: "pyraminx",
            accent: "#18b978",
            generate: pyraminx
        },

        "skewb": {
            label: "Скьюб",
            model: "skewb",
            accent: "#32ade6",
            generate: () => sequence(
                ["R", "U", "L", "B"],
                10
            ).join(" ")
        },

        "megaminx": {
            label: "Мегаминкс",
            model: "megaminx",
            accent: "#8953ed",
            generate: megaminx
        }
    };

    window.CubeStepScramble = { PUZZLES };
})();
