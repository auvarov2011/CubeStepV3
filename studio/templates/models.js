"use strict";

(() => {

const TAU = Math.PI * 2;

const COLORS = [
  "#19C875",
  "#2675FA",
  "#FF812E",
  "#F33E50",
  "#FFDA25",
  "#F7F9FF",
  "#9254ED",
  "#FF70B7",
  "#29D8D1",
  "#A4E64D",
  "#FFAD84",
  "#A6AEC3"
];

const add = (a,b) =>
  a.map((v,i)=>v+b[i]);

const sub = (a,b) =>
  a.map((v,i)=>v-b[i]);

const mul = (a,k) =>
  a.map(v=>v*k);

const dot = (a,b) =>
  a.reduce((s,v,i)=>s+v*b[i],0);

const cross = (a,b) => [
  a[1]*b[2]-a[2]*b[1],
  a[2]*b[0]-a[0]*b[2],
  a[0]*b[1]-a[1]*b[0]
];

const length = a =>
  Math.sqrt(dot(a,a));

const unit = a =>
  mul(a,1/(length(a)||1));

const mix = (a,b,t) =>
  add(mul(a,1-t),mul(b,t));

const average = points =>
  mul(points.reduce(add,[0,0,0]),1/points.length);

function shrink(points,factor) {
  const c = average(points);

  return points.map(p=>mix(c,p,factor));
}

function polygonNormal(points) {
  let n = unit(
    cross(
      sub(points[1],points[0]),
      sub(points[2],points[0])
    )
  );

  if (dot(n,average(points))<0) {
    n = mul(n,-1);
  }

  return n;
}

function face(points,color,stickers) {
  return {
    points,
    normal:polygonNormal(points),
    color,
    stickers
  };
}

function makeCube(n=3,skewb=false) {

  const faces=[];

  const defs=[
    [[0,0,1],[1,0,0],[0,1,0],0],
    [[0,0,-1],[-1,0,0],[0,1,0],1],
    [[1,0,0],[0,0,-1],[0,1,0],2],
    [[-1,0,0],[0,0,1],[0,1,0],3],
    [[0,1,0],[1,0,0],[0,0,-1],4],
    [[0,-1,0],[1,0,0],[0,0,1],5]
  ];

  for (const [origin,u,v,color] of defs) {

    const point=(x,y)=>
      add(origin,add(mul(u,x),mul(v,y)));

    const corners=[
      point(-1,-1),
      point(1,-1),
      point(1,1),
      point(-1,1)
    ];

    const stickers=[];

    if (skewb) {

      const mids=[
        point(0,-1),
        point(1,0),
        point(0,1),
        point(-1,0)
      ];

      stickers.push(shrink(mids,.94));

      for (let i=0;i<4;i++) {
        stickers.push(
          shrink([
            corners[i],
            mids[i],
            mids[(i+3)%4]
          ],.91)
        );
      }

    } else {

      const step=2/n;

      for (let x=0;x<n;x++) {
        for (let y=0;y<n;y++) {

          const x0=-1+x*step;
          const y0=-1+y*step;

          const x1=x0+step;
          const y1=y0+step;

          stickers.push(
            shrink([
              point(x0,y0),
              point(x1,y0),
              point(x1,y1),
              point(x0,y1)
            ],.925)
          );
        }
      }
    }

    faces.push(
      face(corners,COLORS[color],stickers)
    );
  }

  return faces;
}

function makePyraminx() {

  const vertices=[
    [0,1.65,0],
    [-1.4,-.75,.81],
    [1.4,-.75,.81],
    [0,-.75,-1.62]
  ];

  const indexes=[
    [0,1,2],
    [0,2,3],
    [0,3,1],
    [1,3,2]
  ];

  const colors=[
    COLORS[0],
    COLORS[1],
    COLORS[3],
    COLORS[4]
  ];

  return indexes.map((ids,index)=>{

    const [a,b,c]=ids.map(i=>vertices[i]);

    const point=(i,j)=>
      add(
        a,
        add(
          mul(sub(b,a),i/3),
          mul(sub(c,a),j/3)
        )
      );

    const stickers=[];

    for (let i=0;i<3;i++) {
      for (let j=0;j<3-i;j++) {

        stickers.push(shrink([
          point(i,j),
          point(i+1,j),
          point(i,j+1)
        ],.91));

        if (i+j<2) {
          stickers.push(shrink([
            point(i+1,j),
            point(i+1,j+1),
            point(i,j+1)
          ],.91));
        }
      }
    }

    return face(
      [a,b,c],
      colors[index],
      stickers
    );
  });
}

function makeMegaminx() {

  const phi=(1+Math.sqrt(5))/2;
  const inv=1/phi;

  const vertices=[];

  for (const x of [-1,1]) {
    for (const y of [-1,1]) {
      for (const z of [-1,1]) {
        vertices.push([x,y,z]);
      }
    }
  }

  for (const a of [-1,1]) {
    for (const b of [-1,1]) {
      vertices.push([0,a*inv,b*phi]);
      vertices.push([a*inv,b*phi,0]);
      vertices.push([a*phi,0,b*inv]);
    }
  }

  const found=new Set();
  const polygons=[];

  for (let i=0;i<vertices.length;i++) {
    for (let j=i+1;j<vertices.length;j++) {
      for (let k=j+1;k<vertices.length;k++) {

        const a=vertices[i];
        const b=vertices[j];
        const c=vertices[k];

        let n=cross(sub(b,a),sub(c,a));

        if (length(n)<.000001) continue;

        n=unit(n);

        let d=dot(n,a);

        if (d<0) {
          n=mul(n,-1);
          d=-d;
        }

        if (d<.01) continue;

        if (
          vertices.some(p=>dot(n,p)>d+.00001)
        ) continue;

        const ids=[];

        vertices.forEach((p,id)=>{
          if (Math.abs(dot(n,p)-d)<.00001) {
            ids.push(id);
          }
        });

        if (ids.length!==5) continue;

        const key=ids.join("-");

        if (found.has(key)) continue;

        found.add(key);

        const points=ids.map(id=>vertices[id]);
        const center=average(points);

        const axis=unit(sub(points[0],center));
        const other=cross(n,axis);

        points.sort((a,b)=>{

          const av=sub(a,center);
          const bv=sub(b,center);

          return Math.atan2(dot(av,other),dot(av,axis))
            - Math.atan2(dot(bv,other),dot(bv,axis));
        });

        polygons.push(points);
      }
    }
  }

  return polygons.map((points,index)=>{

    const center=average(points);

    const inside=points.map(p=>
      mix(center,p,.46)
    );

    const stickers=[
      shrink(inside,.91)
    ];

    for (let i=0;i<5;i++) {

      const current=points[i];
      const next=points[(i+1)%5];
      const previous=points[(i+4)%5];

      const a=mix(current,next,.32);
      const b=mix(current,next,.68);

      stickers.push(
        shrink([
          a,
          b,
          inside[(i+1)%5],
          inside[i]
        ],.90)
      );

      stickers.push(
        shrink([
          mix(current,previous,.32),
          current,
          a,
          inside[i]
        ],.89)
      );
    }

    return face(
      points,
      COLORS[index%COLORS.length],
      stickers
    );
  });
}

const models={
  cube2:makeCube(2),
  cube3:makeCube(3),
  cube4:makeCube(4),
  skewb:makeCube(2,true),
  pyraminx:makePyraminx(),
  megaminx:makeMegaminx()
};

function rotate(p,rx,ry) {

  const [x,y,z]=p;

  const cy=Math.cos(ry);
  const sy=Math.sin(ry);
  const cx=Math.cos(rx);
  const sx=Math.sin(rx);

  const xx=x*cy+z*sy;
  const zz=-x*sy+z*cy;

  return [
    xx,
    y*cx-zz*sx,
    y*sx+zz*cx
  ];
}

function shade(hex,brightness) {

  const value=parseInt(hex.slice(1),16);

  const r=(value>>16)&255;
  const g=(value>>8)&255;
  const b=value&255;

  const channel=v=>
    Math.max(0,Math.min(255,Math.round(v*brightness)));

  return `rgb(${channel(r)},${channel(g)},${channel(b)})`;
}

function roundedPolygon(ctx,points,radius) {

  if (!points.length) return;

  ctx.beginPath();

  for (let i=0;i<points.length;i++) {

    const prev=points[(i+points.length-1)%points.length];
    const current=points[i];
    const next=points[(i+1)%points.length];

    const d1=Math.hypot(
      current[0]-prev[0],
      current[1]-prev[1]
    );

    const d2=Math.hypot(
      current[0]-next[0],
      current[1]-next[1]
    );

    const r=Math.min(radius,d1*.28,d2*.28);

    const t1=r/(d1||1);
    const t2=r/(d2||1);

    const start=[
      current[0]+(prev[0]-current[0])*t1,
      current[1]+(prev[1]-current[1])*t1
    ];

    const end=[
      current[0]+(next[0]-current[0])*t2,
      current[1]+(next[1]-current[1])*t2
    ];

    if (i===0) {
      ctx.moveTo(...start);
    } else {
      ctx.lineTo(...start);
    }

    ctx.quadraticCurveTo(
      current[0],
      current[1],
      end[0],
      end[1]
    );
  }

  ctx.closePath();
}

function drawModel(
  ctx,
  model,
  size,
  x,
  y,
  rx,
  ry,
  scaleFactor=1
) {

  const polygons=models[model]||models.cube3;

  const camera=8;

  const scale=size*.241*scaleFactor;

  const project=p=>{

    const perspective=camera/(camera-p[2]);

    return [
      x+p[0]*scale*perspective,
      y-p[1]*scale*perspective
    ];
  };

  const rotatePoint=p=>rotate(p,rx,ry);

  const visible=[];

  for (const polygon of polygons) {

    const points=polygon.points.map(rotatePoint);

    const center=average(points);

    const n=rotatePoint(polygon.normal);

    if (
      dot(n,sub([0,0,camera],center))<=0
    ) continue;

    visible.push({
      polygon,
      points,
      depth:center[2],
      normal:n
    });
  }

  visible.sort((a,b)=>a.depth-b.depth);

  const light=unit([-.42,.85,1]);

  for (const item of visible) {

    const {polygon,points,normal}=item;

    const brightness=
      .74+
      .34*Math.max(0,dot(normal,light));

    roundedPolygon(
      ctx,
      points.map(project),
      size*.009
    );

    ctx.fillStyle="#111722";
    ctx.fill();

    ctx.strokeStyle="#111722";
    ctx.lineWidth=Math.max(1,size*.004);
    ctx.stroke();

    for (const sticker of polygon.stickers) {

      const pts=sticker
        .map(rotatePoint)
        .map(project);

      roundedPolygon(
        ctx,
        pts,
        size*.012*scaleFactor
      );

      const minY=Math.min(...pts.map(p=>p[1]));
      const maxY=Math.max(...pts.map(p=>p[1]));

      const gradient=ctx.createLinearGradient(
        0,minY,
        0,Math.max(minY+1,maxY)
      );

      gradient.addColorStop(
        0,
        shade(polygon.color,brightness*1.09)
      );

      gradient.addColorStop(
        1,
        shade(polygon.color,brightness*.95)
      );

      ctx.fillStyle=gradient;
      ctx.fill();

      ctx.strokeStyle="rgba(255,255,255,.22)";
      ctx.lineWidth=Math.max(.5,size*.0016);
      ctx.stroke();
    }
  }
}

class PuzzleView {

  constructor(element,model,options={}) {

    this.element=element;
    this.model=model;

    this.canvas=document.createElement("canvas");

    this.canvas.className="puzzle-canvas";

    this.canvas.setAttribute("aria-hidden","true");

    this.ctx=this.canvas.getContext("2d");

    if (!this.ctx) return;

    this.rx=.39;
    this.ry=-.62;

    this.playing=options.animate===true;
    this.interactive=options.interactive===true;

    this.dragging=false;
    this.visible=true;
    this.paused=false;
    this.resumeAt=0;

    this.previousTime=0;
    this.frame=0;

    this.reduced=window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    element.replaceChildren(this.canvas);

    if (this.interactive) {
      this.bindControls();
    }

    this.resizeObserver=new ResizeObserver(()=>{
      this.resize();
    });

    this.resizeObserver.observe(element);

    this.observer=new IntersectionObserver(entries=>{

      this.visible=entries[0].isIntersecting;

      if (this.visible) {
        this.resize();
        this.start();
      } else {
        this.stop();
      }
    });

    this.observer.observe(element);

    this.resize();
    this.start();
  }

  setModel(model) {

    this.model=model;
    this.rx=model==="pyraminx"?.12:.39;
    this.ry=-.62;

    this.render();
  }

  resize() {

    const rect=this.element.getBoundingClientRect();

    const size=Math.min(rect.width,rect.height);

    if (size<1) return;

    const ratio=Math.min(
      window.devicePixelRatio||1,
      2
    );

    this.size=Math.round(size*ratio);

    this.canvas.width=this.size;
    this.canvas.height=this.size;

    this.canvas.style.width=size+"px";
    this.canvas.style.height=size+"px";

    this.render();
  }

  bindControls() {

    this.canvas.classList.add("interactive");

    let lastX=0;
    let lastY=0;

    this.canvas.addEventListener("pointerdown",event=>{

      if (event.button!==0) return;

      this.dragging=true;

      lastX=event.clientX;
      lastY=event.clientY;

      this.canvas.setPointerCapture(event.pointerId);

      this.canvas.classList.add("dragging");
    });

    this.canvas.addEventListener("pointermove",event=>{

      if (!this.dragging) return;

      const dx=event.clientX-lastX;
      const dy=event.clientY-lastY;

      this.ry+=dx*.012;
      this.rx+=dy*.012;

      lastX=event.clientX;
      lastY=event.clientY;

      this.render();
    });

    const finish=()=>{

      this.dragging=false;
      this.resumeAt=performance.now()+3500;

      this.canvas.classList.remove("dragging");
    };

    this.canvas.addEventListener("pointerup",finish);
    this.canvas.addEventListener("pointercancel",finish);
    this.canvas.addEventListener("lostpointercapture",finish);
  }

  render() {

    if (!this.size||!this.ctx) return;

    const s=this.size;
    const ctx=this.ctx;

    ctx.clearRect(0,0,s,s);

    if (this.model==="bundle") {

      drawModel(
        ctx,"megaminx",
        s,s*.68,s*.43,
        this.rx,this.ry+.3,.61
      );

      drawModel(
        ctx,"cube3",
        s,s*.32,s*.60,
        this.rx,this.ry,.62
      );

    } else {

      drawModel(
        ctx,
        this.model,
        s,
        s*.5,
        s*.5,
        this.rx,
        this.ry,
        1
      );
    }
  }

  start() {

    if (
      this.frame||
      !this.playing||
      this.paused||
      this.reduced.matches||
      !this.visible
    ) return;

    this.previousTime=performance.now();

    const loop=time=>{

      if (!this.visible||this.paused) {
        this.frame=0;
        return;
      }

      const delta=time-this.previousTime;

      if (delta>=33) {

        this.previousTime=time;

        if (
          !this.dragging&&
          time>this.resumeAt
        ) {

          this.ry+=Math.min(delta,50)*.00024;

          this.render();
        }
      }

      this.frame=requestAnimationFrame(loop);
    };

    this.frame=requestAnimationFrame(loop);
  }

  stop() {

    cancelAnimationFrame(this.frame);

    this.frame=0;
  }

  toggle() {

    this.paused=!this.paused;

    if (this.paused) {
      this.stop();
    } else {
      this.start();
    }

    return !this.paused;
  }

  reset() {

    this.rx=this.model==="pyraminx"?.12:.39;
    this.ry=-.62;

    this.resumeAt=performance.now()+3000;

    this.render();
  }

  destroy() {

    this.stop();
    this.observer?.disconnect();
    this.resizeObserver?.disconnect();
  }
}

window.CubeStep3D={
  PuzzleView,
  models
};

})();