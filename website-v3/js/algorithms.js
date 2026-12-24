/* ======================================
   CUBESTEP 3.4
   ШПАРГАЛКА ФОРМУЛ
   Копирование алгоритма в один клик и режим тренировки,
   в котором формулы скрыты до наведения.
====================================== */

"use strict";

(() => {

    const steps = document.querySelector("[data-alg-steps]");

    if (!steps) return;

    const toggle = document.querySelector("[data-toggle-formulas]");
    const STORAGE_KEY = "cubestep.algorithms.hide";

    function readHidden() {

        try {
            return localStorage.getItem(STORAGE_KEY) === "1";
        } catch {
            return false;
        }
    }

    function writeHidden(value) {

        try {
            localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
        } catch {
            // Настройка не сохранится — режим всё равно работает.
        }
    }

    function applyHidden(hidden) {

        steps.classList.toggle("hide-formulas", hidden);

        if (toggle) {
            toggle.textContent = hidden
                ? "Показать формулы"
                : "Скрыть формулы";

            toggle.setAttribute("aria-pressed", String(hidden));
        }
    }

    applyHidden(readHidden());

    toggle?.addEventListener("click", () => {

        const hidden = !steps.classList.contains("hide-formulas");

        applyHidden(hidden);
        writeHidden(hidden);

        toggle.blur();
    });

    /* Копирование по клику на формулу. */

    steps.addEventListener("click", async event => {

        const algo = event.target.closest(".alg, [data-alg]");

        if (!algo) return;

        const text = algo.textContent.trim();

        if (!text) return;

        try {
            await navigator.clipboard.writeText(text);
        } catch {
            // Копирование может быть запрещено — показываем текст как есть.
        }

        algo.classList.add("copied");

        window.setTimeout(() => {
            algo.classList.remove("copied");
        }, 1800);
    });

})();
