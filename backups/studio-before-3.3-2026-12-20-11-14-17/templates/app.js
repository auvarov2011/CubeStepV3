"use strict";

const themeButton = document.getElementById("theme");

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Сайт продолжает работать без сохранения настроек.
  }
}

const systemDark = window.matchMedia(
  "(prefers-color-scheme: dark)"
);

const savedTheme = readStorage("cubestep-theme");

function applyTheme(dark) {
  document.body.classList.toggle("dark", dark);

  if (themeButton) {
    themeButton.textContent = dark ? "☀" : "◐";

    themeButton.setAttribute(
      "aria-label",
      dark
        ? "Включить светлую тему"
        : "Включить тёмную тему"
    );
  }
}

applyTheme(
  savedTheme
    ? savedTheme === "dark"
    : systemDark.matches
);

themeButton?.addEventListener("click", () => {
  const dark = !document.body.classList.contains("dark");

  applyTheme(dark);

  writeStorage(
    "cubestep-theme",
    dark ? "dark" : "light"
  );
});

const search = document.getElementById("search");
const category = document.getElementById("category");
const availability = document.getElementById("availability");
const empty = document.getElementById("empty");

function normalize(text) {
  return String(text)
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[×х]/g, "x")
    .replace(/(\d)\s*на\s*(\d)/g, "$1x$2")
    .replace(/\s+/g, " ")
    .trim();
}

function filterProducts() {
  const query = normalize(search?.value || "");

  const selectedCategory =
    category?.value || "all";

  const selectedStatus =
    availability?.value || "all";

  const cards = document.querySelectorAll(
    ".card[data-search]"
  );

  let count = 0;

  cards.forEach(card => {
    const text = normalize(card.dataset.search);

    const matchSearch = query
      .split(" ")
      .every(word => text.includes(word));

    const matchCategory =
      selectedCategory === "all" ||
      selectedCategory === card.dataset.category;

    const matchStatus =
      selectedStatus === "all" ||
      selectedStatus === card.dataset.status;

    const show =
      matchSearch &&
      matchCategory &&
      matchStatus;

    card.hidden = !show;

    if (show) count++;
  });

  if (empty) {
    empty.hidden = count !== 0;
  }
}

search?.addEventListener("input", filterProducts);

category?.addEventListener("change", filterProducts);

availability?.addEventListener("change", filterProducts);

if (search) {
  filterProducts();
}