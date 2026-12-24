"use strict";

/* =========================
   3D-КУБИК
========================= */

const cubeColors = {
    front: "#20c878",
    back: "#2675ff",
    right: "#ff8229",
    left: "#f63d50",
    top: "#ffdb27",
    bottom: "#ffffff"
};

function createCube(element) {

    if (!element) return;

    Object.entries(cubeColors).forEach(([side, color]) => {

        const face = document.createElement("div");

        face.className = `cube-face ${side}`;

        for (let i = 0; i < 9; i++) {

            const sticker = document.createElement("div");

            sticker.className = "sticker";

            sticker.style.setProperty("--color", color);

            face.appendChild(sticker);
        }

        element.appendChild(face);
    });
}

const cube = document.getElementById("cube");
const stage = document.getElementById("stage");

createCube(cube);
createCube(document.getElementById("miniCube"));

let rotationX = -25;
let rotationY = -35;

let dragging = false;
let pointerId = null;
let lastX = 0;
let lastY = 0;
let pauseUntil = 0;

let previousFrame = performance.now();

const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
);

function renderCube() {

    cube.style.transform =
        `rotateX(${rotationX}deg) rotateY(${rotationY}deg)`;
}

function animateCube(now) {

    const delta = Math.min(
        50,
        now - previousFrame
    );

    previousFrame = now;

    if (
        !dragging &&
        !reducedMotion.matches &&
        now > pauseUntil &&
        !document.hidden
    ) {
        rotationY += delta * 0.006;
    }

    renderCube();

    requestAnimationFrame(animateCube);
}

stage.addEventListener("pointerdown", (event) => {

    if (pointerId !== null) return;

    dragging = true;
    pointerId = event.pointerId;

    lastX = event.clientX;
    lastY = event.clientY;

    stage.setPointerCapture(event.pointerId);
});

stage.addEventListener("pointermove", (event) => {

    if (!dragging || pointerId !== event.pointerId) return;

    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;

    rotationY += dx * 0.55;

    rotationX = Math.max(
        -80,
        Math.min(80, rotationX - dy * 0.45)
    );

    lastX = event.clientX;
    lastY = event.clientY;

    renderCube();
});

function stopDragging(event) {

    if (event.pointerId !== pointerId) return;

    dragging = false;
    pointerId = null;

    pauseUntil = performance.now() + 3500;
}

stage.addEventListener("pointerup", stopDragging);
stage.addEventListener("pointercancel", stopDragging);
stage.addEventListener("lostpointercapture", stopDragging);

requestAnimationFrame(animateCube);


/* =========================
   МАГАЗИН
========================= */

function formatPrice(amount) {

    /* =====================================
   CUBESTEP STORE V2.1
===================================== */

function formatPrice(amount) {

    return new Intl.NumberFormat("ru-RU")
        .format(amount) + " ₽";

}

function validLavaLink(value) {

    if (typeof value !== "string") return false;

    try {

        const url = new URL(value.trim());

        return (

            url.protocol === "https:" &&

            !url.username &&

            !url.password &&

            (

                url.hostname === "lava.top" ||

                url.hostname.endsWith(".lava.top")

            )

        );

    } catch {

        return false;

    }

}

function initializeStore() {

    if (typeof CONFIG === "undefined") {

        console.error(
            "CubeStep: не загружен config.js"
        );

        return;

    }

    /* Цены */

    document.querySelectorAll("[data-price]")
        .forEach(element => {

            const key = element.dataset.price;

            const product = CONFIG.products[key];

            if (!product) return;

            element.textContent =
                formatPrice(product.price);

        });

    /* Кнопки покупки */

    document.querySelectorAll("[data-buy]")
        .forEach(button => {

            const key = button.dataset.buy;

            const product = CONFIG.products[key];

            if (!product) {

                console.error(
                    "CubeStep: товар не найден",
                    key
                );

                return;

            }

            const validURL =
                validLavaLink(product.paymentUrl);

            const canBuy = (

                CONFIG.salesEnabled === true &&

                product.available === true &&

                validURL

            );

            console.log(
                "CubeStep | " + product.name,
                {
                    salesEnabled: CONFIG.salesEnabled,
                    available: product.available,
                    validURL: validURL,
                    canBuy: canBuy
                }
            );

            if (canBuy) {

                button.href =
                    product.paymentUrl.trim();

                button.textContent = "Купить →";

                button.classList.remove("disabled");

                button.removeAttribute("aria-disabled");

                button.setAttribute(
                    "aria-label",
                    `Купить ${product.name} за ${
                        formatPrice(product.price)
                    }`
                );

            } else {

                button.removeAttribute("href");

                button.classList.add("disabled");

                button.setAttribute(
                    "aria-disabled",
                    "true"
                );

                button.textContent = "Скоро";

            }

            if (key === "cube") {

                const paymentInfo =
                    document.getElementById(
                        "cubePaymentInfo"
                    );

                if (paymentInfo) {

                    paymentInfo.hidden = !canBuy;

                }

            }

        });

    /* Расчёт стоимости комплекта */

    const separatePrice =

        CONFIG.products.cube.price +

        CONFIG.products.megaminx.price;

    const saving =

        separatePrice -

        CONFIG.products.bundle.price;

    const oldPrice =
        document.getElementById("oldPrice");

    const savingLabel =
        document.getElementById("saving");

    if (oldPrice) {

        oldPrice.textContent =
            formatPrice(separatePrice);

    }

    if (savingLabel) {

        savingLabel.textContent =
            saving > 0
                ? `Экономия ${formatPrice(saving)}`
                : "";

    }

}

initializeStore();

const emailLink = document.getElementById("emailLink");

const email = CONFIG.contacts.email.trim();

if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

    emailLink.hidden = false;

    emailLink.href = `mailto:${email}`;

    emailLink.textContent = "Поддержка";
}

const youtubeLink =
    document.getElementById("youtubeLink");

try {

    const youtube = new URL(CONFIG.contacts.youtube);

    if (
        youtube.protocol === "https:" &&
        (
            youtube.hostname === "youtube.com" ||
            youtube.hostname.endsWith(".youtube.com")
        )
    ) {

        youtubeLink.hidden = false;
        youtubeLink.href = youtube.href;
        youtubeLink.target = "_blank";
        youtubeLink.rel = "noopener noreferrer";
    }

} catch {
    // Канал пока не подключён
}


/* =========================
   ТАЙМЕР
========================= */

const clock = document.getElementById("clock");

const startButton =
    document.getElementById("startTimer");

const resetButton =
    document.getElementById("resetTimer");

const bestLabel =
    document.getElementById("bestTime");

let timerRunning = false;
let startTime = 0;
let elapsedTime = 0;
let timerFrame = null;
let bestTime = null;

try {

    const savedBest = Number(
        localStorage.getItem("cubestep-best")
    );

    if (Number.isFinite(savedBest) && savedBest > 0) {

        bestTime = savedBest;

    }

} catch {
    // Таймер работает и без localStorage
}

function formatTime(ms) {

    const total = Math.max(0, Math.floor(ms));

    const minutes = Math.floor(total / 60000);

    const seconds = Math.floor(
        (total % 60000) / 1000
    );

    const milliseconds = total % 1000;

    return (
        String(minutes).padStart(2, "0") +
        ":" +
        String(seconds).padStart(2, "0") +
        "." +
        String(milliseconds).padStart(3, "0")
    );
}

function showBest() {

    bestLabel.textContent =
        bestTime === null
            ? "—"
            : formatTime(bestTime);
}

function updateTimer() {

    if (!timerRunning) return;

    elapsedTime = performance.now() - startTime;

    clock.textContent = formatTime(elapsedTime);

    timerFrame = requestAnimationFrame(updateTimer);
}

function toggleTimer() {

    if (!timerRunning) {

        timerRunning = true;

        elapsedTime = 0;

        startTime = performance.now();

        startButton.textContent = "Стоп";

        startButton.classList.add("running");

        updateTimer();

    } else {

        elapsedTime = performance.now() - startTime;

        timerRunning = false;

        cancelAnimationFrame(timerFrame);

        document.dispatchEvent(
    new CustomEvent("cubestep:solve", {
        detail: elapsedTime
    })
);

        clock.textContent = formatTime(elapsedTime);

        startButton.textContent = "Старт";

        startButton.classList.remove("running");

        if (
            elapsedTime > 0 &&
            (
                bestTime === null ||
                elapsedTime < bestTime
            )
        ) {

            bestTime = elapsedTime;

            try {

                localStorage.setItem(
                    "cubestep-best",
                    String(bestTime)
                );

            } catch {
                // Сохранение недоступно
            }

            showBest();
        }
    }
}

function resetTimer() {

    timerRunning = false;

    cancelAnimationFrame(timerFrame);

    elapsedTime = 0;

    clock.textContent = formatTime(0);

    startButton.textContent = "Старт";

    startButton.classList.remove("running");
}

startButton.addEventListener("click", toggleTimer);

resetButton.addEventListener("click", resetTimer);

document.addEventListener("keydown", event => {

    if (event.code !== "Space" || event.repeat) return;

    if (
        event.target.closest(
            "button,a,input,textarea,select,summary,[contenteditable]"
        )
    ) return;

    const rect = clock.getBoundingClientRect();

    if (
        rect.top < window.innerHeight &&
        rect.bottom > 0
    ) {
        event.preventDefault();
        toggleTimer();
    }

});

showBest();
const cubePaymentInfo =
    document.getElementById("cubePaymentInfo");

if (cubePaymentInfo) {

    cubePaymentInfo.hidden = !(
        CONFIG.salesEnabled &&
        CONFIG.products.cube.available &&
        validLavaLink(CONFIG.products.cube.paymentUrl)
    );

}