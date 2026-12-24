(() => {

    "use strict";

    const canvas = document.getElementById("megaminx3D");

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    const PI = Math.PI;
    const TAU = PI * 2;

    const palette = [

        "#9758F5",
        "#FFCA16",
        "#18C981",
        "#FF6436",
        "#3282FF",
        "#FA405F",

        "#F5F7FF",
        "#68D9F5",
        "#A5DF35",
        "#FFD1E9",
        "#8C9FB8",
        "#9B593E"

    ];

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    /* -------------------------
       Векторная математика
    ------------------------- */

    function add(a, b) {

        return [
            a[0] + b[0],
            a[1] + b[1],
            a[2] + b[2]
        ];
    }

    function sub(a, b) {

        return [
            a[0] - b[0],
            a[1] - b[1],
            a[2] - b[2]
        ];
    }

    function mul(a, k) {

        return [
            a[0] * k,
            a[1] * k,
            a[2] * k
        ];
    }

    function dot(a, b) {

        return (
            a[0] * b[0] +
            a[1] * b[1] +
            a[2] * b[2]
        );
    }

    function cross(a, b) {

        return [
            a[1] * b[2] - a[2] * b[1],
            a[2] * b[0] - a[0] * b[2],
            a[0] * b[1] - a[1] * b[0]
        ];
    }

    function normalize(v) {

        const length = Math.hypot(...v);

        return length
            ? mul(v, 1 / length)
            : [0, 0, 0];
    }

    function average(vertices) {

        const sum = vertices.reduce(
            (a, b) => add(a, b),
            [0, 0, 0]
        );

        return mul(sum, 1 / vertices.length);
    }

    function mix(a, b, amount) {

        return add(
            mul(a, 1 - amount),
            mul(b, amount)
        );
    }

    /* -------------------------
       Геометрия додекаэдра
    ------------------------- */

    const PHI = (1 + Math.sqrt(5)) / 2;

    const vertices = [];

    for (const x of [-1, 1]) {

        for (const y of [-1, 1]) {

            for (const z of [-1, 1]) {

                vertices.push([x, y, z]);

            }
        }
    }

    for (const a of [-1, 1]) {

        for (const b of [-1, 1]) {

            vertices.push(
                [0, a / PHI, b * PHI],
                [a / PHI, b * PHI, 0],
                [a * PHI, 0, b / PHI]
            );
        }
    }

    const faces = [];

    const knownFaces = new Set();

    for (let i = 0; i < vertices.length; i++) {

        for (let j = i + 1; j < vertices.length; j++) {

            for (let k = j + 1; k < vertices.length; k++) {

                const a = vertices[i];
                const b = vertices[j];
                const c = vertices[k];

                let normal = normalize(
                    cross(sub(b, a), sub(c, a))
                );

                if (Math.hypot(...normal) < 0.5) {
                    continue;
                }

                if (dot(normal, a) < 0) {
                    normal = mul(normal, -1);
                }

                const distance = dot(normal, a);

                const values = vertices.map(
                    v => dot(normal, v) - distance
                );

                if (values.some(v => v > 0.00001)) {
                    continue;
                }

                const indexes = [];

                values.forEach((value, index) => {

                    if (Math.abs(value) < 0.00001) {
                        indexes.push(index);
                    }
                });

                if (indexes.length !== 5) continue;

                const key = indexes.join(",");

                if (knownFaces.has(key)) continue;

                knownFaces.add(key);

                const points = indexes.map(
                    index => vertices[index]
                );

                const center = average(points);

                const axisX = normalize(
                    sub(points[0], center)
                );

                const axisY = cross(normal, axisX);

                points.sort((a, b) => {

                    const va = sub(a, center);
                    const vb = sub(b, center);

                    return Math.atan2(
                        dot(va, axisY),
                        dot(va, axisX)
                    ) - Math.atan2(
                        dot(vb, axisY),
                        dot(vb, axisX)
                    );
                });

                faces.push({

                    points,
                    center,
                    normal,

                    color: palette[faces.length]

                });

            }
        }
    }

    /* -------------------------
       Разделение граней
       на 11 элементов
    ------------------------- */

    function createStickers(face) {

        const p = face.points;

        const center = face.center;

        const inner = p.map(
            point => mix(center, point, 0.46)
        );

        const stickers = [inner];

        for (let i = 0; i < 5; i++) {

            const next = (i + 1) % 5;

            const previous = (i + 4) % 5;

            const edgeStart = mix(
                p[i],
                p[next],
                0.32
            );

            const edgeEnd = mix(
                p[i],
                p[next],
                0.68
            );

            const previousEdge = mix(
                p[i],
                p[previous],
                0.32
            );

            // Ребро

            stickers.push([

                inner[i],
                edgeStart,
                edgeEnd,
                inner[next]

            ]);

            // Угол

            stickers.push([

                p[i],
                edgeStart,
                inner[i],
                previousEdge

            ]);
        }

        return stickers;
    }

    faces.forEach(face => {

        face.stickers = createStickers(face);

    });

    /* -------------------------
       Повороты в пространстве
    ------------------------- */

    let angleX = -0.32;
    let angleY = 0.53;
    let angleZ = -0.12;

    function rotate(point) {

        let [x, y, z] = point;

        const cosY = Math.cos(angleY);
        const sinY = Math.sin(angleY);

        const x1 = x * cosY + z * sinY;
        const z1 = -x * sinY + z * cosY;

        const cosX = Math.cos(angleX);
        const sinX = Math.sin(angleX);

        const y2 = y * cosX - z1 * sinX;
        const z2 = y * sinX + z1 * cosX;

        const cosZ = Math.cos(angleZ);
        const sinZ = Math.sin(angleZ);

        const x3 = x1 * cosZ - y2 * sinZ;
        const y3 = x1 * sinZ + y2 * cosZ;

        return [x3, y3, z2];
    }

    const cameraDistance = 9;

    function project(point) {

        const [x, y, z] = point;

        const perspective =
            cameraDistance / (cameraDistance - z);

        const scale = canvas.width * 0.224;

        return {

            x: canvas.width / 2 +
                x * scale * perspective,

            y: canvas.height / 2 -
                y * scale * perspective,

            z
        };
    }

    /* -------------------------
       Цвета и освещение
    ------------------------- */

    const light = normalize([-0.5, 0.85, 1]);

    function shade(hex, factor) {

        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);

        const limit = value => Math.max(
            0,
            Math.min(255, Math.round(value))
        );

        return `rgb(${
            limit(r * factor)
        },${
            limit(g * factor)
        },${
            limit(b * factor)
        })`;
    }

    function polygon(points) {

        ctx.beginPath();

        points.forEach((point, index) => {

            if (index === 0) {

                ctx.moveTo(point.x, point.y);

            } else {

                ctx.lineTo(point.x, point.y);

            }
        });

        ctx.closePath();
    }

    function drawSticker(points, color, brightness) {

        const center = average(points);

        const smaller = points.map(
            p => mix(center, p, 0.94)
        );

        const projected = smaller.map(
            point => project(rotate(point))
        );

        const xs = projected.map(p => p.x);
        const ys = projected.map(p => p.y);

        const minX = Math.min(...xs);
        const minY = Math.min(...ys);

        const maxX = Math.max(...xs);
        const maxY = Math.max(...ys);

        const gradient = ctx.createLinearGradient(

            minX,
            minY,
            maxX + 0.01,
            maxY + 0.01

        );

        gradient.addColorStop(
            0,
            shade(color, brightness * 1.12)
        );

        gradient.addColorStop(
            0.55,
            shade(color, brightness)
        );

        gradient.addColorStop(
            1,
            shade(color, brightness * 0.89)
        );

        polygon(projected);

        ctx.lineJoin = "round";

        ctx.fillStyle = gradient;

        ctx.fill();

        ctx.strokeStyle = "#141823";

        ctx.lineWidth = 4.5;

        ctx.stroke();

        // Мягкий световой блик

        ctx.save();

        polygon(projected);

        ctx.clip();

        const shine = ctx.createLinearGradient(

            minX,
            minY,
            minX,
            maxY + 0.01

        );

        shine.addColorStop(
            0,
            "rgba(255,255,255,.17)"
        );

        shine.addColorStop(
            0.65,
            "rgba(255,255,255,0)"
        );

        ctx.fillStyle = shine;

        ctx.fillRect(
            minX - 2,
            minY - 2,
            maxX - minX + 4,
            maxY - minY + 4
        );

        ctx.restore();
    }

    /* -------------------------
       Отрисовка модели
    ------------------------- */

    function draw() {

        ctx.clearRect(
            0,
            0,
            canvas.width,
            canvas.height
        );

        const visible = [];

        for (const face of faces) {

            const normal = rotate(face.normal);

            const center = rotate(face.center);

            const view = sub(
                [0, 0, cameraDistance],
                center
            );

            if (dot(normal, view) <= 0) {
                continue;
            }

            visible.push({

                face,
                normal,
                depth: center[2]

            });
        }

        visible.sort((a, b) => a.depth - b.depth);

        for (const item of visible) {

            const face = item.face;

            const projected = face.points.map(

                p => project(rotate(p))

            );

            polygon(projected);

            ctx.fillStyle = "#111620";

            ctx.fill();

            ctx.lineJoin = "round";

            ctx.strokeStyle = "#111620";

            ctx.lineWidth = 10;

            ctx.stroke();

            const brightness =

                0.79 +

                0.28 * Math.max(
                    0,
                    dot(item.normal, light)
                );

            for (const sticker of face.stickers) {

                drawSticker(
                    sticker,
                    face.color,
                    brightness
                );
            }
        }
    }

    /* -------------------------
       Управление мышкой
       и пальцем
    ------------------------- */

    let dragging = false;

    let lastX = 0;
    let lastY = 0;

    let activePointer = null;

    let pauseUntil = 0;

    canvas.addEventListener("pointerdown", event => {

        if (activePointer !== null) return;

        dragging = true;

        activePointer = event.pointerId;

        lastX = event.clientX;
        lastY = event.clientY;

        canvas.setPointerCapture(event.pointerId);
    });

    canvas.addEventListener("pointermove", event => {

        if (!dragging) return;

        if (activePointer !== event.pointerId) return;

        const dx = event.clientX - lastX;
        const dy = event.clientY - lastY;

        angleY += dx * 0.012;

        angleX += dy * 0.012;

        lastX = event.clientX;
        lastY = event.clientY;

        draw();
    });

    function release(event) {

        if (event.pointerId !== activePointer) return;

        dragging = false;

        activePointer = null;

        pauseUntil = performance.now() + 3000;
    }

    canvas.addEventListener("pointerup", release);

    canvas.addEventListener("pointercancel", release);

    canvas.addEventListener(
        "lostpointercapture",
        release
    );

    /* -------------------------
       Плавное вращение
    ------------------------- */

    let visibleOnScreen = true;

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(

            entries => {

                visibleOnScreen =
                    entries[0].isIntersecting;

                if (visibleOnScreen) draw();

            },

            {
                threshold: 0.05
            }

        );

        observer.observe(canvas);
    }

    let lastFrame = performance.now();

    function animate(now) {

        requestAnimationFrame(animate);

        const elapsed = now - lastFrame;

        if (elapsed < 1000 / 30) return;

        lastFrame = now;

        if (
            document.hidden ||
            !visibleOnScreen ||
            reducedMotion.matches ||
            dragging ||
            now < pauseUntil
        ) return;

        angleY = (
            angleY +
            Math.min(elapsed, 60) * 0.00032
        ) % TAU;

        draw();
    }

    draw();

    requestAnimationFrame(animate);

})();