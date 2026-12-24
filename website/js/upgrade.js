(() => {

    "use strict";

    const $ = selector => document.querySelector(selector);

    /* ТЁМНАЯ ТЕМА */

    const navButton = $(".navigation .button");

    if (navButton) {

        const tools = document.createElement("div");

        tools.className = "nav-tools";

        navButton.before(tools);

        const themeButton = document.createElement("button");

        themeButton.className = "theme-switch";

        themeButton.type = "button";

        themeButton.setAttribute(
            "aria-label",
            "Переключить тему сайта"
        );

        tools.append(themeButton, navButton);

        function applyTheme(dark) {

            document.body.classList.toggle(
                "dark-mode",
                dark
            );

            themeButton.textContent = dark ? "☀" : "☾";

            themeButton.setAttribute(
                "aria-pressed",
                String(dark)
            );

            const themeMeta = $(
                'meta[name="theme-color"]'
            );

            if (themeMeta) {

                themeMeta.content = dark
                    ? "#0c0e14"
                    : "#f5f5f7";
            }
        }

        try {

            applyTheme(
                localStorage.getItem(
                    "cubestep-theme"
                ) === "dark"
            );

        } catch {

            applyTheme(false);

        }

        themeButton.addEventListener("click", () => {

            const dark = !document.body.classList.contains(
                "dark-mode"
            );

            applyTheme(dark);

            try {

                localStorage.setItem(
                    "cubestep-theme",
                    dark ? "dark" : "light"
                );

            } catch {}
        });
    }

    /* КАК ПОЛУЧИТЬ ИНСТРУКЦИЮ */

    const lesson = $("#lesson");

    if (lesson) {

        const section = document.createElement("section");

        section.className = "steps-section container";

        section.id = "purchase-steps";

        section.innerHTML = `

            <div class="section-heading">

                <span class="section-tag">
                    ПРОСТО И УДОБНО
                </span>

                <h2>Три шага до старта.</h2>

                <p>
                    От выбора инструкции до первой
                    тренировки.
                </p>

            </div>

            <div class="steps-grid">

                <article class="step-card">

                    <div class="step-number">01</div>

                    <h3>Выбери инструкцию</h3>

                    <p>
                        Начни с классического кубика 3×3.
                        Он отлично подходит для знакомства
                        с миром головоломок.
                    </p>

                </article>

                <article class="step-card">

                    <div class="step-number">02</div>

                    <h3>Оплати один раз</h3>

                    <p>
                        Оплата проходит на странице Lava.
                        Без ежемесячной подписки.
                    </p>

                </article>

                <article class="step-card">

                    <div class="step-number">03</div>

                    <h3>Начни собирать</h3>

                    <p>
                        Скачай PDF после подтверждения
                        оплаты и проходи обучение
                        в собственном темпе.
                    </p>

                </article>

            </div>

        `;

        lesson.before(section);
    }

    /* ПРЕДПРОСМОТР УЧЕБНИКА */

    const previewFiles = [

        "assets/previews/cube-01.png",

        "assets/previews/cube-02.png",

        "assets/previews/cube-03.png"

    ];

    const purchase = $(".cube-product .purchase");

    function loadPreview(src) {

        return new Promise(resolve => {

            const img = new Image();

            img.onload = () => resolve(src);

            img.onerror = () => resolve(null);

            img.src = src;

        });
    }

    if (purchase) {

        Promise.all(
            previewFiles.map(loadPreview)
        ).then(results => {

            const files = results.filter(Boolean);

            if (!files.length) return;

            const button = document.createElement("button");

            button.className = "preview-button";

            button.type = "button";

            button.textContent = "Посмотреть внутри →";

            purchase.before(button);

            const dialog = document.createElement("dialog");

            dialog.className = "preview-modal";

            dialog.setAttribute(
                "aria-label",
                "Предпросмотр учебника"
            );

            dialog.innerHTML = `

                <div class="preview-header">

                    <strong>
                        Внутри CubeStep
                    </strong>

                    <button class="preview-close"
                            aria-label="Закрыть">
                        ×
                    </button>

                </div>

                <img class="preview-image"
                     alt="Бесплатный фрагмент учебника">

                <div class="preview-controls">

                    <button class="preview-prev">
                        ← Назад
                    </button>

                    <span class="preview-count"></span>

                    <button class="preview-next">
                        Далее →
                    </button>

                </div>

            `;

            document.body.append(dialog);

            let index = 0;

            const image = dialog.querySelector(
                ".preview-image"
            );

            function render() {

                image.src = files[index];

                dialog.querySelector(
                    ".preview-count"
                ).textContent =
                    `${index + 1} / ${files.length}`;

            }

            button.onclick = () => {

                index = 0;

                render();

                dialog.showModal();

            };

            dialog.querySelector(
                ".preview-close"
            ).onclick = () => dialog.close();

            dialog.querySelector(
                ".preview-prev"
            ).onclick = () => {

                index = (
                    index - 1 + files.length
                ) % files.length;

                render();

            };

            dialog.querySelector(
                ".preview-next"
            ).onclick = () => {

                index = (
                    index + 1
                ) % files.length;

                render();

            };

            dialog.addEventListener("keydown", event => {

                if (event.key === "ArrowRight") {

                    index = (index + 1) % files.length;

                    render();
                }

                if (event.key === "ArrowLeft") {

                    index = (
                        index - 1 + files.length
                    ) % files.length;

                    render();
                }

            });

        });

    }

    /* ПЛАВАЮЩАЯ КНОПКА */

    const originalBuy = $('[data-buy="cube"]');

    if (
        originalBuy &&
        originalBuy.hasAttribute("href") &&
        typeof CONFIG !== "undefined"
    ) {

        const floating = document.createElement("div");

        floating.className = "floating-buy";

        const info = document.createElement("div");

        const title = document.createElement("strong");

        title.textContent = "Кубик Рубика 3×3";

        const subtitle = document.createElement("small");

        subtitle.textContent = "PDF · Для начинающих";

        info.append(title, subtitle);

        const link = document.createElement("a");

        link.className = "button";

        link.href = originalBuy.href;

        link.textContent =
            `Купить за ${CONFIG.products.cube.price} ₽`;

        floating.append(info, link);

        document.body.append(floating);

        function updateFloating() {

            const productRect =
                originalBuy.getBoundingClientRect();

            const footer = $("footer");

            const timer = $("#timer");

            const timerRect =
                timer?.getBoundingClientRect();

            const inTimer = timerRect &&
                timerRect.top < window.innerHeight &&
                timerRect.bottom > 0;

            const footerVisible = footer &&
                footer.getBoundingClientRect().top <
                window.innerHeight;

            const show =
                productRect.bottom < 0 &&
                !inTimer &&
                !footerVisible;

            floating.classList.toggle("visible", show);

        }

        window.addEventListener(
            "scroll",
            updateFloating,
            { passive: true }
        );

        window.addEventListener("resize", updateFloating);

        updateFloating();
    }

    /* ГЕНЕРАТОР ПЕРЕМЕШИВАНИЯ */

    const timerContainer = $(".timer-content");

    if (timerContainer) {

        const tools = document.createElement("div");

        tools.className = "training-tools";

        tools.innerHTML = `

            <h3>Перемешай кубик</h3>

            <div class="scramble"></div>

            <button class="scramble-button">
                Новая комбинация ↻
            </button>

            <p style="font-size:13px;margin-top:16px">
                Случайная тренировочная последовательность.
                Не официальный соревновательный скрамбл.
            </p>

            <div class="history-block">

                <h3>Последние 10 сборок</h3>

                <div class="history-list"></div>

                <button class="history-reset">
                    Очистить историю и рекорд
                </button>

            </div>

        `;

        timerContainer.append(tools);

        const scrambleLabel = tools.querySelector(
            ".scramble"
        );

        function createScramble() {

            const faces = ["R", "L", "U", "D", "F", "B"];

            const endings = ["", "'", "2"];

            let previous = "";

            const sequence = [];

            for (let i = 0; i < 20; i++) {

                const options = faces.filter(
                    face => face !== previous
                );

                const face = options[
                    Math.floor(Math.random() * options.length)
                ];

                const suffix = endings[
                    Math.floor(Math.random() * endings.length)
                ];

                previous = face;

                sequence.push(face + suffix);
            }

            scrambleLabel.textContent = sequence.join(" ");
        }

        tools.querySelector(
            ".scramble-button"
        ).onclick = createScramble;

        createScramble();

        /* ИСТОРИЯ ТРЕНИРОВОК */

        let history = [];

        try {

            const stored = JSON.parse(
                localStorage.getItem(
                    "cubestep-history"
                ) || "[]"
            );

            if (Array.isArray(stored)) {

                history = stored.filter(
                    value => Number.isFinite(value) &&
                        value > 0
                ).slice(0, 10);
            }

        } catch {}

        const list = tools.querySelector(
            ".history-list"
        );

        function renderHistory() {

            list.replaceChildren();

            if (!history.length) {

                const message = document.createElement(
                    "div"
                );

                message.className = "history-empty";

                message.textContent =
                    "Здесь появятся результаты твоих тренировок.";

                list.append(message);

                return;
            }

            history.forEach((value, index) => {

                const row = document.createElement("div");

                row.className = "history-row";

                const name = document.createElement("span");

                name.textContent = index === 0
                    ? "Последняя сборка"
                    : `Сборка ${index + 1}`;

                const result = document.createElement(
                    "strong"
                );

                result.textContent = formatTime(value);

                row.append(name, result);

                list.append(row);

            });
        }

        renderHistory();

        document.addEventListener(
            "cubestep:solve",
            event => {

                const value = event.detail;

                if (!Number.isFinite(value) || value <= 0) {
                    return;
                }

                history.unshift(value);

                history = history.slice(0, 10);

                try {

                    localStorage.setItem(
                        "cubestep-history",
                        JSON.stringify(history)
                    );

                } catch {}

                renderHistory();

            }
        );

        tools.querySelector(
            ".history-reset"
        ).onclick = () => {

            if (!confirm(
                "Удалить всю историю тренировок и рекорд?"
            )) return;

            history = [];

            try {

                localStorage.removeItem("cubestep-history");

                localStorage.removeItem("cubestep-best");

            } catch {}

            if (typeof bestTime !== "undefined") {

                bestTime = null;

                showBest();

            }

            renderHistory();

        };

    }

    /* АНИМАЦИИ ПОЯВЛЕНИЯ */

    if (
        "IntersectionObserver" in window &&
        !window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches
    ) {

        const observer = new IntersectionObserver(

            entries => {

                entries.forEach(entry => {

                    if (!entry.isIntersecting) return;

                    entry.target.classList.add("shown");

                    observer.unobserve(entry.target);

                });

            },

            {
                threshold: 0.04,
                rootMargin: "0px 0px 60px 0px"
            }

        );

        document.querySelectorAll(

            ".benefits article, .product, .bundle, " +
            ".daisy-card, .step-card, .faq-list details"

        ).forEach(element => {

            element.classList.add("reveal");

            observer.observe(element);

        });

    }

})();
