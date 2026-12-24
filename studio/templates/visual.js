"use strict";

(() => {

const engine=window.CubeStep3D;

const brandMark=`

<svg
  class="brand-mark"
  viewBox="0 0 64 70"
  xmlns="http://www.w3.org/2000/svg"
  aria-hidden="true"
>

  <path
    d="M4 18 L32 3 L60 18 L32 34 Z"
    fill="#68C9FF"
  />

  <path
    d="M4 18 L32 34 L32 66 L4 50 Z"
    fill="#0071E3"
  />

  <path
    d="M32 34 L60 18 L60 50 L32 66 Z"
    fill="#0053BE"
  />

  <path
    d="M13 42 L21 46 L21 36
       L30 41 L30 30
       L40 35 L40 25
       L50 20"
    stroke="#FFFFFF"
    stroke-width="4.1"
    stroke-linejoin="round"
    stroke-linecap="round"
    fill="none"
  />

</svg>
`;

document.querySelectorAll(".logo").forEach(logo=>{

  if (!logo.querySelector(".brand-mark")) {
    logo.insertAdjacentHTML("afterbegin",brandMark);
  }
});

const footer=document.querySelector("footer");

if (footer&&!footer.querySelector(".brand-mark")) {
  footer.insertAdjacentHTML("afterbegin",brandMark);
}

const favicon=document.createElement("link");

favicon.rel="icon";
favicon.type="image/svg+xml";

favicon.href=
  "data:image/svg+xml;charset=utf-8,"+
  encodeURIComponent(brandMark.trim());

document.head.append(favicon);

const products={

  "cube-3x3":{
    model:"cube3",
    name:"Кубик Рубика 3×3",
    short:"3×3",
    color:"#0071e3"
  },

  "cube-2x2":{
    model:"cube2",
    name:"Кубик Рубика 2×2",
    short:"2×2",
    color:"#ff9500"
  },

  "cube-4x4":{
    model:"cube4",
    name:"Кубик Рубика 4×4",
    short:"4×4",
    color:"#ff453a"
  },

  "megaminx":{
    model:"megaminx",
    name:"Мегаминкс",
    short:"Мегаминкс",
    color:"#8953ed"
  },

  "pyraminx":{
    model:"pyraminx",
    name:"Пираминкс",
    short:"Пирамида",
    color:"#18b978"
  },

  "skewb":{
    model:"skewb",
    name:"Скьюб",
    short:"Скьюб",
    color:"#32ade6"
  },

  "classic":{
    model:"bundle",
    name:"CubeStep Classic",
    short:"Classic",
    color:"#dda52a"
  }
};

function node(tag,className,text) {

  const el=document.createElement(tag);

  if (className) {
    el.className=className;
  }

  if (text!==undefined) {
    el.textContent=text;
  }

  return el;
}

function getProductId(url) {

  const match=String(url).match(
    /products\/([a-z0-9-]+)(?:\/|$)/
  );

  return match?match[1]:null;
}

function getModelData(element,id) {

  const known=products[id];

  const model=element?.dataset.model||known?.model;

  if (!model) return null;

  return {
    model,
    name:known?.name||id,
    color:known?.color||"#0071e3"
  };
}

function addTools(parent,view) {

  const tools=node("div","model-tools");

  const pause=node("button","model-tool","Ⅱ");

  pause.type="button";

  pause.title="Остановить вращение";

  pause.setAttribute(
    "aria-label",
    "Остановить вращение"
  );

  const reset=node("button","model-tool","↺");

  reset.type="button";

  reset.title="Вернуть исходное положение";

  reset.setAttribute(
    "aria-label",
    "Вернуть исходное положение"
  );

  pause.onclick=()=>{

    const playing=view.toggle();

    pause.textContent=playing?"Ⅱ":"▶";

    const label=playing
      ?"Остановить вращение"
      :"Продолжить вращение";

    pause.title=label;

    pause.setAttribute("aria-label",label);
  };

  reset.onclick=()=>view.reset();

  if (!view.reduced.matches) {
    tools.append(pause);
  }

  tools.append(reset);

  parent.append(tools);
}

function initHero() {

  if (!engine) return;

  const hero=document.querySelector(".hero-visual");

  if (!hero) return;

  const ids=[
    "cube-3x3",
    "cube-2x2",
    "pyraminx",
    "megaminx"
  ];

  hero.replaceChildren();

  const stage=node("div","model-stage");

  const title=node(
    "div",
    "hero-model-name",
    products[ids[0]].name
  );

  const selector=node("div","model-selector");

  selector.setAttribute(
    "aria-label",
    "Выбор головоломки"
  );

  const hint=node(
    "div",
    "hero-model-hint",
    "Потяни за головоломку, чтобы повернуть её"
  );

  hero.append(stage,title,selector,hint);

  const view=new engine.PuzzleView(
    stage,
    "cube3",
    {
      animate:true,
      interactive:true
    }
  );

  if (!view.ctx) {
    stage.textContent="3×3";
    return;
  }

  addTools(hero,view);

  ids.forEach((id,index)=>{

    const p=products[id];

    const button=node(
      "button",
      "model-option",
      p.short
    );

    button.type="button";

    button.classList.toggle(
      "selected",
      index===0
    );

    button.setAttribute(
      "aria-pressed",
      String(index===0)
    );

    button.onclick=()=>{

      selector.querySelectorAll("button")
        .forEach(item=>{

          const selected=item===button;

          item.classList.toggle(
            "selected",
            selected
          );

          item.setAttribute(
            "aria-pressed",
            String(selected)
          );
        });

      hero.style.setProperty(
        "--accent",
        p.color
      );

      title.textContent=p.name;

      stage.classList.remove("model-switching");

      void stage.offsetWidth;

      stage.classList.add("model-switching");

      view.setModel(p.model);
    };

    selector.append(button);
  });
}

function initBenefits() {

  const hero=document.querySelector(".hero");

  if (!hero||document.querySelector(".benefit-grid")) {
    return;
  }

  const items=[
    {
      icon:"✦",
      color:"#0071e3",
      title:"Понятно с нуля",
      text:"Начни без знания формул и специальной терминологии."
    },
    {
      icon:"◇",
      color:"#8953ed",
      title:"Наглядные схемы",
      text:"Разбирай движения по цветным иллюстрациям."
    },
    {
      icon:"◷",
      color:"#ff9500",
      title:"В своём темпе",
      text:"Возвращайся к нужному этапу в любое время."
    },
    {
      icon:"✓",
      color:"#18b978",
      title:"Без подписки",
      text:"Однократная оплата выбранной инструкции."
    }
  ];

  const grid=node("section","benefit-grid");

  items.forEach(item=>{

    const card=node("article","benefit");

    card.style.setProperty(
      "--benefit",
      item.color
    );

    const icon=node(
      "div",
      "benefit-icon",
      item.icon
    );

    const title=node("h3","",item.title);

    const text=node("p","",item.text);

    card.append(icon,title,text);

    grid.append(card);
  });

  hero.after(grid);
}

function initCards() {

  const cards=document.querySelectorAll(".card");

  cards.forEach(card=>{

    const visual=card.querySelector(".visual");

    if (!visual) return;

    const id=getProductId(
      visual.getAttribute("href")
    );

    const product=getModelData(card,id);

    const heading=card.querySelector("h3");

    if (heading) {

      visual.setAttribute(
        "aria-label",
        "Открыть товар: "+heading.textContent
      );
    }

    if (engine&&product) {

      const stage=node("div","card-model");

      const oldContent=visual.innerHTML;

      visual.replaceChildren(stage);

      const view=new engine.PuzzleView(
        stage,
        product.model,
        {
          animate:false,
          interactive:false
        }
      );

      if (!view.ctx) {
        visual.innerHTML=oldContent;
      }
    }

    const status=card.dataset.status;

    const labels={
      available:"В продаже",
      coming:"Готовится",
      planned:"Планируется"
    };

    if (labels[status]) {

      const label=node(
        "div",
        "model-label",
        labels[status]
      );

      if (status==="available") {
        label.classList.add("product-status");
      }

      visual.append(label);
    }

    const meta=card.querySelector(".meta");

    if (meta) {

      const match=meta.textContent.match(
        /([1-5])\/5/
      );

      if (match) {

        const difficulty=Number(match[1]);

        meta.textContent="PDF · Сложность";

        const dots=node(
          "span",
          "difficulty-dots"
        );

        dots.setAttribute(
          "aria-label",
          difficulty+" из 5"
        );

        for (let i=0;i<5;i++) {

          const dot=node(
            "i",
            i<difficulty?"filled":""
          );

          dots.append(dot);
        }

        meta.append(dots);
      }
    }
  });
}

function initProductPage() {

  if (!engine) return;

  const layout=document.querySelector(
    ".product-layout"
  );

  if (!layout) return;

  const id=getProductId(location.pathname);

  const product=getModelData(layout,id);

  if (!product) return;

  const visual=layout.querySelector(".large");

  if (!visual) return;

  const oldContent=visual.innerHTML;

  const stage=node(
    "div",
    "product-model"
  );

  visual.replaceChildren(stage);

  const view=new engine.PuzzleView(
    stage,
    product.model,
    {
      animate:true,
      interactive:true
    }
  );

  if (!view.ctx) {
    visual.innerHTML=oldContent;
    return;
  }

  addTools(visual,view);
}

initHero();
initBenefits();
initCards();
initProductPage();

})();