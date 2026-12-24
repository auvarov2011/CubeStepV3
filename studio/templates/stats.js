/* ======================================
   CUBESTEP 3.4
   РАСЧЁТ СТАТИСТИКИ ПОПЫТОК
   Чистые функции: форматирование времени,
   средние по WCA (с отбросом крайних), лучшая попытка.
====================================== */

"use strict";

(() => {

    /**
     * Время с учётом штрафа.
     * null — попытка не засчитана (DNF).
     */
    function singleTime(solve) {

        if (!solve || solve.penalty === "DNF") {
            return null;
        }

        const penalty = solve.penalty === "+2" ? 2000 : 0;

        return Math.max(0, Number(solve.ms) || 0) + penalty;
    }

    function format(ms) {

        if (ms === null || ms === undefined) return "DNF";

        const value = Math.max(0, Math.floor(ms));
        const minutes = Math.floor(value / 60000);
        const seconds = Math.floor((value % 60000) / 1000);
        const millis = value % 1000;

        if (minutes > 0) {
            return minutes + ":" +
                String(seconds).padStart(2, "0") + "." +
                String(millis).padStart(3, "0");
        }

        return seconds + "." +
            String(millis).padStart(3, "0");
    }

    function formatSolve(solve) {

        if (!solve) return "—";

        if (solve.penalty === "DNF") {
            return "DNF(" + format(solve.ms) + ")";
        }

        return format(singleTime(solve)) +
            (solve.penalty === "+2" ? "+" : "");
    }

    /**
     * Среднее по WCA: из последних size попыток отбрасываем
     * лучшую и худшую. Одна DNF считается худшей,
     * две и более — среднее не засчитано.
     * undefined — попыток меньше, чем нужно.
     */
    function averageOf(solves, size) {

        if (!Array.isArray(solves) || solves.length < size) {
            return undefined;
        }

        const times = solves
            .slice(-size)
            .map(singleTime);

        if (times.filter(time => time === null).length > 1) {
            return null;
        }

        const sorted = times
            .map(time => time === null ? Infinity : time)
            .sort((a, b) => a - b);

        const trimmed = sorted.slice(1, size - 1);

        const sum = trimmed.reduce(
            (total, time) => total + (time === Infinity ? 0 : time),
            0
        );

        return sum / trimmed.length;
    }

    function meanOf(solves) {

        if (!Array.isArray(solves) || !solves.length) {
            return undefined;
        }

        const times = solves
            .map(singleTime)
            .filter(time => time !== null);

        if (!times.length) {
            return undefined;
        }

        return times.reduce((total, time) => total + time, 0) / times.length;
    }

    function bestOf(solves) {

        if (!Array.isArray(solves) || !solves.length) {
            return undefined;
        }

        const times = solves
            .map(singleTime)
            .filter(time => time !== null);

        return times.length ? Math.min(...times) : undefined;
    }

    /**
     * Текстовое значение для карточки статистики.
     * undefined — ещё нет данных, null — DNF.
     */
    function statText(value) {

        if (value === undefined) return "—";
        if (value === null) return "DNF";

        return format(value);
    }

    window.CubeStepStats = {
        singleTime,
        format,
        formatSolve,
        averageOf,
        meanOf,
        bestOf,
        statText
    };
})();
