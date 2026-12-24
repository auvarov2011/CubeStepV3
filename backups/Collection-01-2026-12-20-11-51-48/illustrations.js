"use strict";

window.CSArt = (() => {

  const palette = {
    w: "#ffffff",
    y: "#ffda25",
    g: "#19c875",
    b: "#2775fa",
    r: "#f33e50",
    o: "#ff832e",
    x: "#d9e2ee",
    a: "#62b3ff",
    p: "#9254ed"
  };

  function cube({
    n = 3,
    top = "",
    front = "",
    right = "",
    label = ""
  } = {}) {

    const faces = [
      {
        pattern: top,
        origin: [140, 10],
        dx: [110, 53],
        dy: [-110, 53]
      },
      {
        pattern: front,
        origin: [30, 63],
        dx: [110, 53],
        dy: [0, 124]
      },
      {
        pattern: right,
        origin: [140, 116],
        dx: [110, -53],
        dy: [0, 124]
      }
    ];

    let html = "";

    for (const face of faces) {

      for (let row = 0; row < n; row++) {

        for (let col = 0; col < n; col++) {

          const color =
            palette[face.pattern[row * n + col]]
            || palette.x;

          const point = (u, v) => [

            face.origin[0] +
              face.dx[0] * u / n +
              face.dy[0] * v / n,

            face.origin[1] +
              face.dx[1] * u / n +
              face.dy[1] * v / n

          ];

          const gap = .028;

          const points = [

            point(col + gap, row + gap),

            point(col + 1 - gap, row + gap),

            point(col + 1 - gap, row + 1 - gap),

            point(col + gap, row + 1 - gap)

          ].map(p => p.join(",")).join(" ");

          html += `
            <polygon
              points="${points}"
              fill="${color}"
              stroke="#46556b"
              stroke-width="1.4"
              stroke-linejoin="round"
            />
          `;
        }
      }
    }

    return `
      <div class="cs-art">

        <svg viewBox="0 0 280 255"
             xmlns="http://www.w3.org/2000/svg">

          ${html}

        </svg>

        <div class="cs-caption">
          ${label}
        </div>

      </div>
    `;
  }

  function move(code, n = 3) {

    const moves = {

      R: {
        side: "right",
        text: "Правую вверх",
        direction: "up"
      },

      "R′": {
        side: "right",
        text: "Правую вниз",
        direction: "down"
      },

      U: {
        side: "top",
        text: "Верхнюю влево",
        direction: "left"
      },

      "U′": {
        side: "top",
        text: "Верхнюю вправо",
        direction: "right"
      },

      L: {
        side: "left",
        text: "Левую вниз",
        direction: "down"
      },

      "L′": {
        side: "left",
        text: "Левую вверх",
        direction: "up"
      },

      D: {
        side: "bottom",
        text: "Нижнюю вправо",
        direction: "right"
      },

      "D′": {
        side: "bottom",
        text: "Нижнюю влево",
        direction: "left"
      },

      F: {
        side: "front",
        text: "Переднюю по часовой",
        direction: "cw"
      },

      "F′": {
        side: "front",
        text: "Переднюю против часовой",
        direction: "ccw"
      }
    };

    const item = moves[code];

    if (!item) return "";

    const size = 120 / n;

    let cells = "";

    for (let row = 0; row < n; row++) {

      for (let col = 0; col < n; col++) {

        const active =
          item.side === "front" ||
          (item.side === "right" && col === n - 1) ||
          (item.side === "left" && col === 0) ||
          (item.side === "top" && row === 0) ||
          (item.side === "bottom" && row === n - 1);

        cells += `
          <rect
            x="${10 + col * size + 1.5}"
            y="${10 + row * size + 1.5}"
            width="${size - 3}"
            height="${size - 3}"
            rx="4"
            fill="${active ? palette.a : palette.x}"
            stroke="#677991"
            stroke-width=".8"
          />
        `;
      }
    }

    const x = item.side === "left"
      ? 10 + size / 2
      : 130 - size / 2;

    const y = item.side === "top"
      ? 10 + size / 2
      : 130 - size / 2;

    const arrows = {

      up:
        `M${x} 112 L${x} 28
         M${x - 10} 40 L${x} 28 L${x + 10} 40`,

      down:
        `M${x} 28 L${x} 112
         M${x - 10} 100 L${x} 112 L${x + 10} 100`,

      left:
        `M112 ${y} L28 ${y}
         M40 ${y - 10} L28 ${y} L40 ${y + 10}`,

      right:
        `M28 ${y} L112 ${y}
         M100 ${y - 10} L112 ${y} L100 ${y + 10}`,

      cw:
        `M43 105 A43 43 0 1 1 110 86
         M100 77 L110 86 L121 78`,

      ccw:
        `M97 105 A43 43 0 1 0 30 86
         M20 78 L30 86 L40 77`
    };

    return `
      <div class="cs-move">

        <svg viewBox="0 0 140 140"
             xmlns="http://www.w3.org/2000/svg">

          ${cells}

          <path
            d="${arrows[item.direction]}"
            stroke="#143570"
            stroke-width="5"
            fill="none"
            stroke-linejoin="round"
            stroke-linecap="round"
          />

        </svg>

        <strong>${code}</strong>

        <small>${item.text}</small>

      </div>
    `;
  }

  function sequence(codes, n = 3) {

    return `
      <div class="cs-sequence">

        ${codes.map(code => move(code, n)).join("")}

      </div>
    `;
  }

  function gallery(...items) {

    return `
      <div class="cs-gallery">
        ${items.join("")}
      </div>
    `;
  }

  function compare(before, after) {

    return `
      <div class="cs-compare">

        <div>
          <div class="cs-compare-title">Было</div>
          ${before}
        </div>

        <div class="cs-compare-arrow">→</div>

        <div>
          <div class="cs-compare-title">Стало</div>
          ${after}
        </div>

      </div>
    `;
  }

  function progress(current, total) {

    return `
      <div class="cs-progress">

        ${Array.from(
          {length: total},
          (_, index) => `
            <div class="${
              index < current ? "complete" : ""
            }"></div>
          `
        ).join("")}

      </div>
    `;
  }

  function tracker(rows = 8) {

    return `
      <table class="cs-tracker">

        <thead>
          <tr>
            <th>№</th>
            <th>Дата</th>
            <th>Время</th>
            <th>Что получилось</th>
          </tr>
        </thead>

        <tbody>

          ${Array.from(
            {length: rows},
            (_, index) => `
              <tr>
                <td>${index + 1}</td>
                <td></td>
                <td></td>
                <td></td>
              </tr>
            `
          ).join("")}

        </tbody>

      </table>
    `;
  }

  function achievements(items) {

    return `
      <div class="cs-achievements">

        ${items.map(text => `
          <div>
            <span>□</span>
            ${text}
          </div>
        `).join("")}

      </div>
    `;
  }

  function register(id, book) {

    books[id] = book;

    const option = document.querySelector(
      '#bookSelect option[value="' + id + '"]'
    );

    if (option) {
      option.textContent = book.title;
    }

    if (document.getElementById("bookSelect").value === id) {
      renderBook();
    }
  }

  return {

    cube,
    move,
    sequence,
    gallery,
    compare,
    progress,
    tracker,
    achievements,
    register

  };

})();