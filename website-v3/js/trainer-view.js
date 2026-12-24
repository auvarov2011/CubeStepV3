/*
 * Рисует кубик 3×3 развёрткой: все шесть граней сразу, как на схеме.
 * Так видно каждую наклейку, и понятно, какая деталь куда поедет.
 *
 *   TrainerView.draw(canvas, state, { highlight: ["U:2:2", "F:0:2"] })
 *
 * state — состояние из cube-engine, highlight — наклейки, которые подсветить.
 */

(function () {

    "use strict";

    /* Цвета граней так, как их видят на схемах. */
    var COLORS = {
        W: "#f4f6fb",
        Y: "#ffd83d",
        G: "#25b36b",
        B: "#2f7cf6",
        R: "#ff4d3d",
        O: "#ff9012"
    };

    var EDGE = "#101722";

    /* Где какая грань в развёртке: [столбец, строка] из четырёх по горизонтали. */
    var LAYOUT = {
        U: [1, 0],
        L: [0, 1],
        F: [1, 1],
        R: [2, 1],
        B: [3, 1],
        D: [1, 2]
    };

    var FACE_NAMES = { U: "Верх", L: "Лево", F: "Перед", R: "Право", B: "Зад", D: "Низ" };

    function roundRect(ctx, x, y, width, height, radius) {
        var r = Math.min(radius, width / 2, height / 2);
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + width, y, x + width, y + height, r);
        ctx.arcTo(x + width, y + height, x, y + height, r);
        ctx.arcTo(x, y + height, x, y, r);
        ctx.arcTo(x, y, x + width, y, r);
        ctx.closePath();
    }

    function draw(canvas, state, options) {

        if (!canvas || !state) {
            return;
        }

        var engine = window.CubeEngine;
        var tables = window.TrainerCore;
        var opts = options || {};
        var highlight = {};

        (opts.highlight || []).forEach(function (cell) {
            highlight[cell] = true;
        });

        var ratio = Math.min(window.devicePixelRatio || 1, 2);
        var width = canvas.clientWidth || 420;
        var height = canvas.clientHeight || Math.round(width * 0.78);

        if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
        }

        var ctx = canvas.getContext("2d");
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, width, height);

        /* Развёртка 4×3 грани: подбираем размер клетки под холст. */
        var gap = Math.max(1.5, width * 0.006);
        var cell = Math.min(
            (width - gap * 20) / 12,
            (height - gap * 14) / 9
        );

        var totalWidth = cell * 12 + gap * 20;
        var totalHeight = cell * 9 + gap * 14;
        var offsetX = (width - totalWidth) / 2;
        var offsetY = (height - totalHeight) / 2;

        Object.keys(LAYOUT).forEach(function (face) {

            var place = LAYOUT[face];
            var rows = engine.readFace(state, face);
            var originX = offsetX + place[0] * (cell * 3 + gap * 5);
            var originY = offsetY + place[1] * (cell * 3 + gap * 4.5);

            /* Подложка грани — тёмная рамка, как у настоящего кубика. */
            roundRect(
                ctx,
                originX - gap * 1.2,
                originY - gap * 1.2,
                cell * 3 + gap * 2.4,
                cell * 3 + gap * 2.4,
                cell * 0.28
            );
            ctx.fillStyle = EDGE;
            ctx.fill();

            for (var row = 0; row < 3; row++) {
                for (var col = 0; col < 3; col++) {

                    var x = originX + col * (cell + gap * 0.8);
                    var y = originY + row * (cell + gap * 0.8);
                    var color = COLORS[rows[row][col]] || "#888";
                    var key = face + ":" + row + ":" + col;
                    var isCenter = row === 1 && col === 1;

                    roundRect(ctx, x, y, cell, cell, cell * 0.19);
                    ctx.fillStyle = color;
                    ctx.fill();

                    if (isCenter) {
                        ctx.strokeStyle = "rgba(0,0,0,.22)";
                        ctx.lineWidth = Math.max(1, cell * 0.05);
                        ctx.stroke();
                    }

                    if (highlight[key]) {
                        roundRect(
                            ctx,
                            x - gap * 0.9,
                            y - gap * 0.9,
                            cell + gap * 1.8,
                            cell + gap * 1.8,
                            cell * 0.26
                        );
                        ctx.strokeStyle = "#0071e3";
                        ctx.lineWidth = Math.max(2, cell * 0.11);
                        ctx.stroke();
                    }
                }
            }

            if (opts.labels === true) {
                ctx.font = "600 " + Math.max(8, Math.round(cell * 0.4)) + "px Inter, system-ui, sans-serif";
                ctx.fillStyle = opts.labelColor || "rgba(110,110,115,.9)";
                ctx.textAlign = "left";
                ctx.textBaseline = "bottom";
                ctx.fillText(FACE_NAMES[face], originX, originY - gap * 1.8);
            }
        });

        void tables;
    }

    window.TrainerView = {
        draw: draw,
        COLORS: COLORS,
        LAYOUT: LAYOUT
    };
})();
