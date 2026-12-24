/* ======================================
   CUBESTEP 3.2
   AMBIENT DESIGN
====================================== */

:root {
    --ambient-base: #f5f7fc;
    --ambient-blue: rgba(79, 154, 255, .23);
    --ambient-purple: rgba(156, 110, 255, .17);
    --ambient-green: rgba(54, 222, 181, .13);
    --ambient-pink: rgba(255, 147, 195, .13);

    --ambient-grid: rgba(65, 92, 150, .045);

    --ambient-glass: rgba(255, 255, 255, .73);
    --ambient-border: rgba(255, 255, 255, .9);

    --ambient-shadow:
        0 20px 60px rgba(40, 70, 120, .065),
        0 4px 12px rgba(40, 70, 120, .025);
}

body.dark {
    --ambient-base: #080a12;
    --ambient-blue: rgba(24, 106, 255, .22);
    --ambient-purple: rgba(131, 68, 255, .21);
    --ambient-green: rgba(0, 194, 173, .09);
    --ambient-pink: rgba(255, 61, 158, .075);

    --ambient-grid: rgba(150, 180, 255, .035);

    --ambient-glass: rgba(20, 24, 36, .74);
    --ambient-border: rgba(255, 255, 255, .11);

    --ambient-shadow:
        0 24px 65px rgba(0, 0, 0, .23),
        0 5px 15px rgba(0, 0, 0, .12);
}

body {
    background: var(--ambient-base);
    position: relative;
    isolation: isolate;
    min-height: 100vh;
}

::selection {
    background: #0071e330;
    color: inherit;
}

/* ГЛОБАЛЬНЫЙ ФОН */

.ambient-background {
    position: fixed;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
    z-index: -1;
    contain: strict;
}

.ambient-orb {
    position: absolute;
    border-radius: 50%;
    pointer-events: none;
    filter: blur(95px);
    will-change: transform;
}

.orb-blue {
    width: 55vw;
    height: 55vw;
    min-width: 500px;
    min-height: 500px;
    top: -29%;
    left: -18%;
    background: var(--ambient-blue);
    animation: ambientFloatA 32s ease-in-out infinite;
}

.orb-purple {
    width: 48vw;
    height: 48vw;
    min-width: 450px;
    min-height: 450px;
    right: -15%;
    top: 6%;
    background: var(--ambient-purple);
    animation: ambientFloatB 37s ease-in-out infinite;
}

.orb-green {
    width: 42vw;
    height: 42vw;
    min-width: 400px;
    min-height: 400px;
    left: 15%;
    bottom: -35%;
    background: var(--ambient-green);
    animation: ambientFloatC 42s ease-in-out infinite;
}

.orb-pink {
    width: 38vw;
    height: 38vw;
    min-width: 340px;
    min-height: 340px;
    right: 1%;
    bottom: -26%;
    background: var(--ambient-pink);
    animation: ambientFloatA 45s ease-in-out infinite reverse;
}

@keyframes ambientFloatA {
    0%,100% {
        transform: translate3d(0,0,0) scale(1);
    }

    50% {
        transform: translate3d(7vw,5vh,0) scale(1.08);
    }
}

@keyframes ambientFloatB {
    0%,100% {
        transform: translate3d(0,0,0) scale(1);
    }

    50% {
        transform: translate3d(-6vw,4vh,0) scale(1.12);
    }
}

@keyframes ambientFloatC {
    0%,100% {
        transform: translate3d(0,0,0);
    }

    50% {
        transform: translate3d(7vw,-8vh,0);
    }
}

/* ФОНОВАЯ СЕТКА */

.ambient-grid {
    position: absolute;
    inset: 0;

    background-image:
        linear-gradient(
            var(--ambient-grid) 1px,
            transparent 1px
        ),
        linear-gradient(
            90deg,
            var(--ambient-grid) 1px,
            transparent 1px
        );

    background-size: 64px 64px;

    mask-image: radial-gradient(
        ellipse at center,
        transparent 5%,
        black 85%
    );

    -webkit-mask-image: radial-gradient(
        ellipse at center,
        transparent 5%,
        black 85%
    );
}

/* ДЕКОРАТИВНЫЕ ФИГУРЫ */

.ambient-shape {
    position: absolute;
    pointer-events: none;
    opacity: .13;
    color: #5c9be8;
}

body.dark .ambient-shape {
    opacity: .11;
    color: #91baff;
}

.ambient-shape svg {
    width: 100%;
    height: 100%;
}

.shape-one {
    width: 210px;
    height: 210px;
    top: 19%;
    left: 3%;
    transform: rotate(-16deg);
}

.shape-two {
    width: 150px;
    height: 150px;
    top: 64%;
    right: 4%;
    transform: rotate(18deg);
    color: #a071ff;
}

.shape-three {
    width: 95px;
    height: 95px;
    bottom: 8%;
    left: 9%;
    transform: rotate(13deg);
    color: #20bca0;
}

.shape-four {
    width: 120px;
    height: 120px;
    top: 7%;
    right: 10%;
    color: #8f71ed;
    transform: rotate(-10deg);
}

/* МЯГКОЕ СВЕЧЕНИЕ КУРСОРА */

.ambient-cursor {
    width: 540px;
    height: 540px;
    position: absolute;
    top: 0;
    left: 0;
    border-radius: 50%;
    pointer-events: none;
    opacity: 0;

    background: radial-gradient(
        circle,
        rgba(66, 151, 255, .10),
        transparent 70%
    );

    transition: opacity .6s;
    will-change: transform;
}

body.dark .ambient-cursor {
    background: radial-gradient(
        circle,
        rgba(80, 139, 255, .11),
        transparent 70%
    );
}

.ambient-cursor.active {
    opacity: 1;
}

/* НАВИГАЦИЯ */

.header {
    background: var(--ambient-glass);
    border: 1px solid var(--ambient-border);

    box-shadow:
        0 12px 45px rgba(20, 45, 85, .07),
        inset 0 1px 0 rgba(255,255,255,.26);

    backdrop-filter: blur(30px) saturate(175%);
    -webkit-backdrop-filter: blur(30px) saturate(175%);
}

.header nav a {
    font-weight: 550;
}

.header nav a.current {
    background: rgba(0,113,227,.09);
    color: var(--blue);
}

/* ПЕРВЫЙ ЭКРАН */

.hero {
    min-height: min(730px, 79vh);
    padding: 65px 0 60px;
}

.hero h1 {
    line-height: 1.02;
}

.hero h1 span {
    background: linear-gradient(
        110deg,
        #0067da,
        #258fff 38%,
        #7557ed 82%
    );

    background-clip: text;
    -webkit-background-clip: text;
    color: transparent;
}

body.dark .hero h1 span {
    background: linear-gradient(
        100deg,
        #48b5ff,
        #7199ff,
        #bc8cff
    );

    background-clip: text;
    -webkit-background-clip: text;
    color: transparent;
}

.hero-visual::before {
    inset: -10%;

    background: radial-gradient(
        circle at 50% 45%,
        color-mix(in srgb,var(--accent) 27%,transparent),
        color-mix(in srgb,var(--accent) 11%,transparent) 41%,
        transparent 70%
    );

    filter: blur(26px);
}

.model-stage {
    height: 430px;
}

.model-stage::before {
    content: "";
    position: absolute;
    width: 78%;
    aspect-ratio: 1;
    border-radius: 50%;
    border: 1px solid color-mix(
        in srgb,
        var(--accent) 16%,
        transparent
    );

    background: radial-gradient(
        circle,
        transparent 57%,
        color-mix(in srgb,var(--accent) 3%,transparent)
    );

    pointer-events: none;
    z-index: -1;
}

.hero-visual .puzzle-canvas {
    filter: drop-shadow(
        0 24px 22px rgba(14,36,70,.15)
    );
}

body.dark .hero-visual .puzzle-canvas {
    filter: drop-shadow(
        0 25px 30px rgba(0,0,0,.35)
    );
}

.model-selector {
    background: var(--ambient-glass);
    border-color: var(--ambient-border);

    box-shadow:
        0 14px 40px rgba(25,45,90,.09),
        inset 0 1px 1px #ffffff30;
}

.hero-model-name {
    margin-top: 8px;
}

.model-tool {
    background: var(--ambient-glass);
    border-color: var(--ambient-border);
}

/* БЛОКИ ПРЕИМУЩЕСТВ */

.benefit {
    background: var(--ambient-glass);
    border: 1px solid var(--ambient-border);

    backdrop-filter: blur(18px) saturate(155%);
    -webkit-backdrop-filter: blur(18px) saturate(155%);

    box-shadow: var(--ambient-shadow);
}

.benefit-grid {
    gap: 19px;
}

.benefit:hover {
    transform: translateY(-6px);
}

.benefit-icon {
    border-radius: 15px;
    width: 48px;
    height: 48px;
}

/* ЗАГОЛОВКИ */

.section {
    position: relative;
    padding: 66px 0;
}

.section > .eyebrow {
    display: inline-flex;
    gap: 10px;
    align-items: center;
}

.section > .eyebrow::before {
    content: "";
    width: 23px;
    height: 2px;
    border-radius: 10px;
    background: currentColor;
}

.section h2 {
    letter-spacing: -.055em;
}

.page-title {
    margin: 10px 0 18px;
}

/* КАРТОЧКИ */

.cards {
    gap: 25px;
}

.card {
    position: relative;
    isolation: isolate;
    border: 1px solid var(--ambient-border);

    background: var(--ambient-glass);

    backdrop-filter: blur(22px) saturate(145%);
    -webkit-backdrop-filter: blur(22px) saturate(145%);

    box-shadow: var(--ambient-shadow);
}

.card:hover {
    box-shadow:
        0 27px 70px color-mix(
            in srgb,
            var(--accent) 13%,
            transparent
        ),
        0 8px 20px rgba(0,0,0,.035);
}

.card-content {
    background: rgba(255,255,255,.32);
    border-top: 1px solid var(--ambient-border);
}

body.dark .card-content {
    background: rgba(16,19,29,.36);
}

.card .visual {
    background:
        radial-gradient(
            circle at 47% 42%,
            color-mix(in srgb,var(--accent) 23%,transparent),
            transparent 66%
        ),
        linear-gradient(
            135deg,
            color-mix(in srgb,var(--accent) 12%,transparent),
            color-mix(in srgb,var(--accent) 3%,transparent)
        );
}

.card .visual::before {
    content: "";
    position: absolute;
    inset: 0;

    background-image:
        radial-gradient(
            color-mix(in srgb,var(--accent) 20%,transparent)
            1px,
            transparent 1px
        );

    background-size: 23px 23px;
    opacity: .40;

    mask-image: radial-gradient(
        ellipse,
        transparent 35%,
        black 95%
    );

    -webkit-mask-image: radial-gradient(
        ellipse,
        transparent 35%,
        black 95%
    );

    pointer-events: none;
    z-index: -1;
}

.card-model .puzzle-canvas {
    filter: drop-shadow(
        0 15px 14px rgba(20,35,65,.13)
    );
}

.card:hover .card-model {
    transform: scale(1.085) rotate(-3deg);
}

.model-label {
    background: var(--ambient-glass);
    border: 1px solid var(--ambient-border);
    box-shadow: 0 5px 18px #00000006;
}

.card-content h3 {
    letter-spacing: -.75px;
}

.card-content .pending {
    background: rgba(127,137,170,.08);
    border: 1px solid var(--line);
}

.card-content .details:hover {
    text-decoration: underline;
}

/* ПАНЕЛЬ ФИЛЬТРОВ */

.filters {
    padding: 12px;
    border: 1px solid var(--ambient-border);
    border-radius: 25px;
    background: var(--ambient-glass);

    backdrop-filter: blur(25px) saturate(150%);
    -webkit-backdrop-filter: blur(25px) saturate(150%);

    box-shadow: var(--ambient-shadow);
}

.filters input,
.filters select {
    border: 1px solid var(--line);
    border-radius: 16px;
    background: rgba(255,255,255,.58);
    min-height: 54px;
    outline: none;
    transition: border-color .25s, box-shadow .25s;
}

body.dark .filters input,
body.dark .filters select {
    background: rgba(255,255,255,.045);
}

.filters input:focus,
.filters select:focus {
    border-color: var(--blue);
    box-shadow: 0 0 0 4px rgba(0,113,227,.12);
}

/* СТРАНИЦЫ ТОВАРОВ */

.product-layout {
    border: 1px solid var(--ambient-border);
    border-radius: 40px;
    background: var(--ambient-glass);
    padding: 25px;
    gap: 42px;

    backdrop-filter: blur(25px) saturate(145%);
    -webkit-backdrop-filter: blur(25px) saturate(145%);

    box-shadow: var(--ambient-shadow);
}

.product-layout > div:last-child {
    padding: 20px 25px 20px 0;
}

.product-layout .large {
    border: 1px solid var(--ambient-border);
    border-radius: 29px;

    background:
        radial-gradient(
            circle at 50% 42%,
            color-mix(in srgb,var(--accent) 31%,transparent),
            transparent 73%
        ),
        color-mix(in srgb,var(--accent) 6%,transparent);
}

.product-model .puzzle-canvas {
    filter: drop-shadow(
        0 22px 22px rgba(25,40,75,.16)
    );
}

.content-box {
    background: var(--ambient-glass);
    border: 1px solid var(--ambient-border);
    box-shadow: var(--ambient-shadow);
    padding: 40px;

    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
}

/* КНОПКИ */

.button {
    position: relative;
    overflow: hidden;
    isolation: isolate;
}

.button::before {
    content: "";
    position: absolute;
    width: 60%;
    height: 230%;
    top: -65%;
    left: -90%;

    background: linear-gradient(
        90deg,
        transparent,
        rgba(255,255,255,.22),
        transparent
    );

    transform: rotate(25deg);
    transition: left .65s ease;
    pointer-events: none;
}

.button:hover::before {
    left: 140%;
}

.button:active {
    transform: scale(.97);
}

/* ТРИ ЭТАПА */

.steps article {
    background: var(--ambient-glass);
    border: 1px solid var(--ambient-border);
    box-shadow: var(--ambient-shadow);

    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
}

.steps article strong {
    background: linear-gradient(
        135deg,
        #0071e3,
        #7a67e9
    );

    background-clip: text;
    -webkit-background-clip: text;
    color: transparent;
}

/* ПОДВАЛ */

footer {
    position: relative;
    background: var(--ambient-glass);
    border-top: 1px solid var(--ambient-border);

    backdrop-filter: blur(26px);
    -webkit-backdrop-filter: blur(26px);
}

/* ПОЯВЛЕНИЕ БЛОКОВ */

@keyframes ambientReveal {
    from {
        opacity: 0;
        transform: translateY(22px);
    }

    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.cs-visible {
    animation: ambientReveal .58s ease-out backwards;
}

/* ДОСТУПНОСТЬ */

a:focus-visible,
button:focus-visible {
    outline: 3px solid var(--blue);
    outline-offset: 5px;
}

/* НЕБОЛЬШИЕ МОНИТОРЫ */

@media(max-width: 1500px) {
    .ambient-shape {
        opacity: .075;
    }

    .shape-one {
        left: -5%;
    }

    .shape-two {
        right: -3%;
    }
}

@media(max-width: 1000px) {
    .ambient-shape {
        display: none;
    }

    .product-layout {
        gap: 24px;
        padding: 20px;
    }

    .product-layout > div:last-child {
        padding: 15px 10px;
    }

    .model-stage {
        height: 350px;
    }
}

/* СМАРТФОНЫ */

@media(max-width: 750px) {

    .ambient-orb {
        animation: none;
        filter: blur(70px);
        will-change: auto;
        min-width: 320px;
        min-height: 320px;
    }

    .orb-blue {
        top: -8%;
        left: -35%;
    }

    .orb-purple {
        right: -42%;
        top: 28%;
    }

    .orb-green {
        bottom: -12%;
        left: -20%;
    }

    .orb-pink {
        display: none;
    }

    .ambient-grid {
        background-size: 46px 46px;
        opacity: .75;
    }

    .ambient-cursor {
        display: none;
    }

    .hero {
        min-height: 0;
        padding: 50px 0 35px;
    }

    .model-stage {
        height: 315px;
    }

    .section {
        padding: 50px 0;
    }

    .benefit-grid {
        gap: 13px;
        margin-bottom: 25px;
    }

    .product-layout {
        border-radius: 30px;
        padding: 13px;
    }

    .product-layout .large {
        border-radius: 23px;
    }

    .product-layout > div:last-child {
        padding: 15px;
    }

    .content-box {
        padding: 25px;
    }

    .filters {
        padding: 10px;
    }

    .card {
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
    }
}

@media(max-width: 420px) {
    .model-stage {
        height: 270px;
    }

    .hero h1 {
        font-size: clamp(49px,13vw,63px);
    }

    .product-layout > div:last-child {
        padding: 10px;
    }

    .product-title {
        font-size: 36px;
    }
}

@media (prefers-reduced-motion: reduce) {

    .ambient-orb,
    .cs-visible {
        animation: none !important;
    }

    .ambient-cursor {
        display: none;
    }

    .button::before {
        display: none;
    }
}