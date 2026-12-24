/* ======================================
   CUBESTEP 3.4
   AMBIENT LAYER
   Фон, декор, мягкое свечение, появление блоков
====================================== */

"use strict";

(() => {

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const finePointer = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    );

    function node(tag, className) {

        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        return element;
    }

    /* --------------------------------------
       ФОН: сферы, сетка, фигуры
    -------------------------------------- */

    function buildBackground() {

        if (document.querySelector(".ambient-background")) {
            return;
        }

        const background = node("div", "ambient-background");

        background.setAttribute("aria-hidden", "true");

        ["blue", "purple", "green", "pink"].forEach(name => {
            background.append(
                node("div", "ambient-orb orb-" + name)
            );
        });

        background.append(node("div", "ambient-grid"));

        const cubeOutline = `
            <svg viewBox="0 0 100 100" fill="none"
                 stroke="currentColor" stroke-width="1.5"
                 stroke-linejoin="round">
                <path d="M50 9 L88 29 L88 69 L50 89 L12 69 L12 29 Z"></path>
                <path d="M50 9 L50 49 L88 69"></path>
                <path d="M50 49 L12 69"></path>
                <path d="M12 29 L50 49 L88 29"></path>
            </svg>
        `;

        [
            "shape-one",
            "shape-two",
            "shape-three",
            "shape-four"
        ].forEach(name => {

            const shape = node(
                "div",
                "ambient-shape " + name
            );

            shape.innerHTML = cubeOutline;

            background.append(shape);
        });

        background.append(
            node("div", "ambient-cursor")
        );

        document.body.prepend(background);
    }

    /* --------------------------------------
       СВЕЧЕНИЕ КУРСОРА
    -------------------------------------- */

    function bindCursorGlow() {

        const cursor = document.querySelector(
            ".ambient-cursor"
        );

        if (!cursor || !finePointer.matches || reducedMotion.matches) {
            return;
        }

        let pointerX = window.innerWidth / 2;
        let pointerY = window.innerHeight / 2;
        let scheduled = false;

        function render() {

            scheduled = false;

            cursor.style.transform =
                "translate3d(" +
                (pointerX - 270) + "px," +
                (pointerY - 270) + "px,0)";
        }

        window.addEventListener("pointermove", event => {

            pointerX = event.clientX;
            pointerY = event.clientY;

            cursor.classList.add("active");

            if (scheduled) {
                return;
            }

            scheduled = true;

            requestAnimationFrame(render);

        }, { passive: true });

        document.addEventListener("pointerleave", () => {
            cursor.classList.remove("active");
        });

        window.addEventListener("blur", () => {
            cursor.classList.remove("active");
        });
    }

    /* --------------------------------------
       ПОЯВЛЕНИЕ БЛОКОВ ПРИ ПРОКРУТКЕ
    -------------------------------------- */

    function bindReveal() {

        const targets = document.querySelectorAll(
            ".section, .benefit, .tools-card"
        );

        if (!targets.length) {
            return;
        }

        if (
            reducedMotion.matches ||
            typeof IntersectionObserver !== "function"
        ) {
            return;
        }

        const observer = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                if (!entry.isIntersecting) {
                    return;
                }

                const element = entry.target;

                element.classList.remove("cs-pending");
                element.classList.add("cs-visible");

                observer.unobserve(element);
            });

        }, {
            rootMargin: "0px 0px -8% 0px",
            threshold: 0.06
        });

        targets.forEach((element, index) => {

            // Блоки в первом экране не прячем и не анимируем:
            // иначе страница «мигает» при загрузке.
            if (element.getBoundingClientRect().top < window.innerHeight * 0.92) {
                return;
            }

            element.style.animationDelay =
                ((index % 3) * 70) + "ms";

            element.classList.add("cs-pending");

            observer.observe(element);
        });
    }

    /* --------------------------------------
       ДОПОЛНИТЕЛЬНЫЕ ПОДПИСИ НА КАРТОЧКАХ
    -------------------------------------- */

    function createTag(text, className) {

        const item = document.createElement("span");

        item.className = className;
        item.textContent = text;

        return item;
    }

    function enhanceCards() {

        const cards = document.querySelectorAll(".card");

        cards.forEach(card => {

            const status = card.dataset.status;
            const category = card.dataset.category;

            const details = card.querySelector(".details");
            const pending = card.querySelector(".pending");

            if (!details) return;

            if (category === "bundle") {

                const url = card.querySelector(".visual")
                    ?.getAttribute("href") || "";

                if (
                    url.includes("/classic/") &&
                    !card.querySelector(".cs-bundle-members")
                ) {

                    const group = document.createElement("div");

                    group.className = "cs-bundle-members";

                    group.append(
                        createTag(
                            "Кубик Рубика 3×3",
                            "cs-bundle-member"
                        ),

                        createTag(
                            "+",
                            "cs-bundle-plus"
                        ),

                        createTag(
                            "Мегаминкс",
                            "cs-bundle-member"
                        )
                    );

                    details.before(group);

                    if (status !== "available" && pending) {
                        pending.textContent =
                            "Комплект готовится к выпуску";
                    }
                }

                return;
            }

            if (status === "available") return;

            if (card.querySelector(".cs-product-info")) {
                return;
            }

            const info = document.createElement("div");

            info.className = "cs-product-info";

            const difficulty = card.querySelectorAll(
                ".difficulty-dots .filled"
            ).length;

            let level = "Для начинающих";

            if (difficulty === 3) {
                level = "Средний уровень";
            }

            if (difficulty >= 4) {
                level = "Для опытных";
            }

            info.append(
                createTag(level, "cs-info-tag"),
                createTag("Пошаговый PDF", "cs-info-tag")
            );

            if (pending) {
                pending.before(info);
            } else {
                details.after(info);
            }
        });
    }

    /* --------------------------------------
       ЗАПУСК
    -------------------------------------- */

    function start() {

        buildBackground();
        bindCursorGlow();
        bindReveal();
        enhanceCards();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start, { once: true });
    } else {
        start();
    }

})();
