import { O, add, sub, scale, dot, cross, length, unit, format } from './geometry.mjs';

export const colors = {
  blue: '#81c8ff', green: '#65e0bd', gold: '#ffd477', purple: '#c6aaff',
  quiet: '#90a7be', axis: '#718ca7'
};
const views = {
  iso: [-1.03, .47], xy: [-Math.PI/2, Math.PI/2],
  xz: [-Math.PI/2, 0], yz: [0, 0]
};
const toward = (from, dir, amount) => add(from, scale(dir, amount));
const clamp = (x, low, high) => Math.min(high, Math.max(low, x));

function bounds(points) {
  const center = O.map((_, i) => (Math.min(...points.map(p => p[i])) + Math.max(...points.map(p => p[i]))) / 2);
  const radius = Math.max(2.05, ...points.map(p => length(sub(p, center))));
  return { center, radius };
}

function faceOnView(right,up) {
  const front = unit(cross(right,up));
  const a = Math.atan2(front[1],front[0]);
  const e = Math.atan2(front[2],Math.hypot(front[0],front[1]));
  const levelRight = [-Math.sin(a),Math.cos(a),0];
  const levelUp = cross(front,levelRight);
  return [a,e,Math.atan2(dot(right,levelUp),dot(right,levelRight))];
}

export function makeScene(mode, f, sol) {
  const paths = [], points = [], labels = [];
  let frame;
  let plane;
  let preferredView;
  const line = (a, b, color, group, opts = {}) => paths.push({vertices:[a,b],color,group,...opts});
  const label = (p,text,color,group,opts = {}) => labels.push({p,text,color,group,priority:1,...opts});
  const arrow = (a, b, color, group, text, opts = {}) => {
    line(a,b,color,group,{width:2.5,arrow:true,...opts});
    if (text) label(b,text,color,group,{aux:opts.aux,focusOnly:opts.focusOnly,related:opts.related});
  };
  const point = (p, text, color, group, opts = {}) => points.push({p,text,color,group,...opts});
  const infinite = (at, dir, color, group, center = frame.center) => {
    const p = toward(at,dir,dot(sub(center,at),dir));
    line(toward(p,dir,-2.6*frame.radius),toward(p,dir,2.6*frame.radius),color,group,{width:1.65,alpha:.72});
  };
  const rightAngle = (at, d1, d2, group, size, opts = {}) => {
    const a = toward(at, d1, size);
    const b = toward(at, d2, size);
    paths.push({vertices:[a,toward(a,d2,size),b],color:colors.gold,group,width:1.35,alpha:.94,...opts});
  };
  const styledDistance = (a, b, text, related) => {
    line(a,b,colors.gold,'distance',{width:3.7,related});
    label(scale(add(a,b),.5),text,colors.gold,'distance',{related});
  };

  if (mode === 'skew' || mode === 'common') {
    const { H,K,d,n,type } = sol;
    const common = mode === 'common';
    const separateFeet = type === 'skew' || type === 'parallel';
    const N = type === 'parallel' ? unit(sub(K,H)) : type === 'coincident' ? null : unit(n);
    const anchors = [f.A,f.B,H,K];
    frame = bounds(anchors);
    if (common && N) {
      const center = scale(add(H,K),.5);
      frame = { center, radius: Math.max(2.05,...anchors.map(p => length(sub(p,center)))) };
      const [x,y,z] = N[2] >= 0 ? N : scale(N,-1);
      const azimuth = Math.atan2(y,x) + Math.PI + .16;
      // Look slightly out of the directions' plane so the two lines stay visually distinct.
      const elevation = clamp(Math.atan2(Math.hypot(x,y),z) - .36,.23,1.2);
      preferredView = [azimuth,elevation];
    }
    const r = frame.radius;
    const U = unit(f.u), V = unit(f.v);
    infinite(H,U,colors.blue,'u');
    infinite(K,V,colors.green,'v');
    arrow(f.A,toward(f.A,U,r*.75),colors.blue,'u','l₁ / u');
    arrow(f.B,toward(f.B,V,r*.75),colors.green,'v','l₂ / v');
    line(f.A,f.B,colors.quiet,'ab',{aux:true,dash:[5,5],width:1.45,alpha:.67});
    label(scale(add(f.A,f.B),.5),'AB',colors.quiet,'ab',{focusOnly:true});

    const aIsH = N && length(sub(f.A,H)) <= r*1e-10;
    const bIsK = N && length(sub(f.B,K)) <= r*1e-10;
    if (!aIsH) point(f.A,'A',colors.blue,'u',{related:'ab'});
    if (!bIsK) point(f.B,'B',colors.green,'v',{related:'ab'});
    if (N && !common && type !== 'parallel') {
      const base = toward(H,U,r*.28);
      arrow(base,toward(base,N,r*.52),colors.purple,'normal','n');
    }
    if (separateFeet) {
      const s = Math.min(r*.17, d*.29);
      const D = unit(sub(K,H));
      if (common) {
        const extension = Math.min(r*.68,1.16*r-length(sub(K,H))/2);
        const sameDirection = dot(N,D) > 0;
        const tail = sameDirection ? H : K;
        const head = sameDirection ? K : H;
        const opts = {dash:[6,5],width:2,alpha:.97};
        line(tail,toward(tail,N,-extension),colors.purple,'normal',opts);
        const tip = toward(head,N,extension);
        arrow(head,tip,colors.purple,'normal',type === 'skew' ? 'n' : '共同垂线',opts);
      }
      const related = common ? 'normal' : undefined;
      styledDistance(H,K,'HK',related);
      rightAngle(H,U,D,'distance',s,{related});
      rightAngle(K,V,scale(D,-1),'distance',s,{related});
      point(H,aIsH ? 'H = A' : 'H',colors.gold,'distance',{related});
      point(K,bIsK ? 'K = B' : 'K',colors.gold,'distance',{related});
    } else if (type === 'intersect') {
      const coincidentNames = 'H = K' + (aIsH ? ' = A' : '') + (bIsK ? ' = B' : '');
      point(H,coincidentNames,colors.gold,'distance',{related:common ? 'normal' : undefined});
      if (common) {
        const opts = {dash:[6,5],width:2,alpha:.97};
        line(H,toward(H,N,-r*.88),colors.purple,'normal',opts);
        const tip = toward(H,N,r*.88);
        arrow(H,tip,colors.purple,'normal','n',opts);
        rightAngle(H,U,N,'normal',r*.19);
        rightAngle(H,V,scale(N,-1),'normal',r*.19);
      }
    } else if (type === 'coincident' && !common) {
      point(H,'H = K = A',colors.gold,'distance',{focusOnly:true});
    }
  } else if (mode === 'point') {
    const { H,d,type,t } = sol;
    const U = unit(f.u);
    frame = bounds([f.A,f.P,H]);
    const r = frame.radius;
    const aIsH = length(sub(f.A,H)) <= r*1e-10;
    infinite(H,U,colors.blue,'u');
    arrow(f.A,toward(f.A,U,r*.82),colors.blue,'u','l / u');
    if (type === 'off-line') {
      const HP = unit(sub(f.P,H));
      const AH = t < 0 ? scale(U,-1) : U;
      preferredView = faceOnView(AH,HP);
      if (!aIsH) {
        paths.push({vertices:[f.A,H,f.P],color:colors.purple,group:'ap',
          width:1,alpha:.12,fill:true,aux:true});
        line(f.A,f.P,colors.purple,'ap',{aux:true,dash:[5,5],width:1.8});
        label(scale(add(f.A,f.P),.5),'AP',colors.purple,'ap',{focusOnly:true});
      }
      styledDistance(H,f.P,'PH');
      rightAngle(H,scale(AH,-1),HP,'distance',Math.min(r*.16,d*.23));
      point(H,aIsH ? 'A = H' : 'H',colors.gold,'distance');
      point(f.P,'P',colors.green,'p',{related:'distance'});
    } else {
      point(H,aIsH ? 'A = P = H' : 'P = H',colors.gold,'distance',{related:'p'});
    }
    if (!aIsH) point(f.A,'A',colors.blue,'u',{preferLeft:true,related:'ap'});
  } else if (mode === 'projection') {
    const { H,type } = sol;
    const B = unit(f.b);
    frame = bounds([O,f.a,H]);
    const r = frame.radius;
    infinite(O,B,colors.green,'b');
    const bLen = Math.max(r*.62,Math.min(length(f.b),r*1.2));
    arrow(O,toward(O,B,bLen),colors.green,'b','b');
    if (length(f.a) > 0) {
      arrow(O,f.a,colors.blue,'a','a');
      if (length(sub(f.a,H)) > 1e-10) {
        line(f.a,H,colors.purple,'drop',{width:1.45,dash:[5,5],aux:true});
        rightAngle(H,B,unit(sub(f.a,H)),'drop',Math.min(r*.19,length(sub(f.a,H))*.27),{aux:true});
      }
    }
    if (type === 'zero') {
      point(O,'O = H',colors.gold,'projection');
    } else {
      arrow(O,H,colors.gold,'projection',null,{width:3.5});
      label(scale(H,.5),'OH',colors.gold,'projection');
      point(H,'H',colors.gold,'projection');
      point(O,'O',colors.quiet,'projection');
    }
  } else {
    const { U,N,alongPlane,foot,T,isNormal,theta,beta } = sol;
    const near = Math.max(2.7,length(sub(f.A,foot)));
    const useIntersection = T && length(sub(f.A,T)) < near*2.5;
    const vertex = useIntersection ? T : foot;
    const F = Math.abs(N[2]) < .85 ? unit(cross(N,[0,0,1])) : unit(cross(N,[0,1,0]));
    const G = cross(N,F);
    frame = bounds([f.A,vertex]);
    const r = frame.radius;
    plane = { origin: vertex, F, G, size: r*.93, color:colors.green, group:'plane' };
    label(add(toward(vertex,F,r*.7),scale(G,r*.7)),'π',colors.green,'plane');
    infinite(f.A,U,colors.blue,'u');
    arrow(f.A,toward(f.A,U,r*.82),colors.blue,'u','l / u');
    if (!useIntersection && length(sub(vertex,f.A)) > 1e-10) {
      const base = toward(vertex,U,-r*.83);
      arrow(base,toward(vertex,U,r*.83),colors.blue,'u',null,{aux:true,dash:[5,5],alpha:.5});
      line(f.A,vertex,colors.quiet,'plane',{aux:true,dash:[4,5],alpha:.8});
    }
    const normalBase = toward(vertex,F,-r*.6);
    arrow(normalBase,toward(normalBase,N,r*.68),colors.purple,'n','n');
    const betaStyle = {focusOnly:true,related:'n',dash:[4,4]};
    arrow(vertex,toward(vertex,N,r*.76),colors.purple,'beta',null,betaStyle);
    arrow(vertex,toward(vertex,U,r*.82),colors.blue,'beta',null,betaStyle);
    if (beta > 1e-7) {
      const alongBeta = isNormal ? F : unit(sub(N, scale(U,dot(U,N))));
      const betaArc = Array.from({length:31},(_,i) => {
        const a = (beta*Math.PI/180)*i/30;
        return add(vertex,add(scale(U,r*.64*Math.cos(a)),scale(alongBeta,r*.64*Math.sin(a))));
      });
      paths.push({vertices:betaArc,color:colors.purple,group:'beta',width:2,...betaStyle});
      label(betaArc[15],'β = '+format(beta)+'°',colors.purple,'beta',{...betaStyle,priority:0});
    } else label(toward(vertex,U,r*.59),'β = 0°',colors.purple,'beta',{...betaStyle,priority:0});
    const along = isNormal ? F : unit(alongPlane);
    const lineSide = U;
    arrow(vertex,toward(vertex,along,r*.78),colors.green,'plane',isNormal ? null : '面内投影',{aux:true,related:'angle'});
    arrow(vertex,toward(vertex,U,r*.82),colors.blue,'angle',null,{focusOnly:true});
    if (theta > 1e-7) {
      const off = unit(sub(lineSide,scale(along,dot(lineSide,along))));
      const end = theta*Math.PI/180;
      const arcRadius = r*.47;
      const vertices = Array.from({length:21},(_,i) => {
        const a = end*i/20;
        return add(vertex,add(scale(along,arcRadius*Math.cos(a)),scale(off,arcRadius*Math.sin(a))));
      });
      paths.push({vertices,color:colors.gold,group:'angle',width:2.5,alpha:1});
      label(vertices[10],'θ = '+format(theta)+'°',colors.gold,'angle',{priority:0});
      if (isNormal) rightAngle(vertex,along,lineSide,'angle',r*.22);
    } else {
      label(toward(vertex,along,r*.4),'θ = 0°',colors.gold,'angle',{priority:0});
    }
    const vertexLabel = useIntersection ? 'T' : 'Q';
    const aIsVertex = length(sub(f.A,vertex)) <= r*1e-10;
    point(vertex,vertexLabel + (aIsVertex ? ' = A' : ''),colors.gold,'angle');
    if (!aIsVertex) point(f.A,'A',colors.blue,'u');
  }
  return { ...frame,paths,points,labels,plane,preferredView };
}

export class Scene {
  constructor(canvas, onOrbit) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onOrbit = onOrbit;
    this.view = [...views.iso];
    this.zoom = 1;
    this.aux = true;
    this.highlight = null;
    this.fit();
    new ResizeObserver(() => this.fit()).observe(canvas);
    this.attachControls();
  }
  fit() {
    const {width,height} = this.canvas.getBoundingClientRect();
    this.width = width;
    this.height = height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(width*this.dpr);
    this.canvas.height = Math.round(height*this.dpr);
    this.draw();
  }
  attachControls() {
    const c = this.canvas;
    const pointers = new Map();
    const pinchDistance = () => {
      const [a,b] = [...pointers.values()];
      return Math.hypot(a[0]-b[0],a[1]-b[1]);
    };
    c.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      c.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,[e.clientX,e.clientY]);
    });
    c.addEventListener('pointermove', e => {
      const old = pointers.get(e.pointerId);
      if (!old) return;
      const previousDistance = pointers.size === 2 ? pinchDistance() : 0;
      pointers.set(e.pointerId,[e.clientX,e.clientY]);
      if (previousDistance > 0) return this.adjustZoom(pinchDistance()/previousDistance);
      if (pointers.size === 1) this.orbit((e.clientX-old[0])*.009,(e.clientY-old[1])*.009);
    });
    for (const evt of ['pointerup','pointercancel','lostpointercapture']) {
      c.addEventListener(evt, e => pointers.delete(e.pointerId));
    }
    c.addEventListener('wheel', e => {
      e.preventDefault();
      this.adjustZoom(Math.exp(-clamp(e.deltaY,-135,135)*.0025));
    }, { passive:false });
    c.addEventListener('keydown', e => {
      const dirs = {ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,-.14],ArrowDown:[0,.14]};
      if (dirs[e.key]) this.orbit(...dirs[e.key]);
      else if (e.key === '+' || e.key === '=') this.adjustZoom(1.18);
      else if (e.key === '-') this.adjustZoom(1/1.18);
      else if (e.key === '0') { this.setView('iso'); this.onOrbit('iso'); }
      else return;
      e.preventDefault();
    });
  }
  orbit(dx,dy) {
    const [a,e,roll] = this.view;
    this.view = [a+dx,clamp(e-dy,-Math.PI/2,Math.PI/2),roll];
    this.onOrbit(null);
    this.draw();
  }
  adjustZoom(factor) {
    this.zoom = clamp(this.zoom*factor,.38,4.2);
    this.draw();
  }
  setView(name,resetZoom = true) {
    const view = name === 'iso' && this.model?.preferredView ? this.model.preferredView : views[name];
    this.view = [...view];
    if (resetZoom) this.zoom = 1;
    this.draw();
  }
  update(model,aux,highlight) {
    this.model = model;
    this.aux = aux;
    this.highlight = highlight;
    this.draw();
  }
  draw() {
    const {ctx,width:w,height:h,model} = this;
    if (!ctx || !w || !h) return;
    ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
    ctx.clearRect(0,0,w,h);
    if (!model) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c4d8ec';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText('输入有效参数后显示图形',w/2,h/2);
      return;
    }
    const [a,e,roll = 0] = this.view;
    const levelRight = [-Math.sin(a),Math.cos(a),0];
    const front = [Math.cos(e)*Math.cos(a),Math.cos(e)*Math.sin(a),Math.sin(e)];
    const levelUp = cross(front,levelRight);
    const right = add(scale(levelRight,Math.cos(roll)),scale(levelUp,Math.sin(roll)));
    const up = cross(front,right);
    const { center,radius } = model;
    const k = Math.min(w,h)*.395/radius*this.zoom;
    const project = p => {
      const v = sub(p,center);
      return [w*.5+dot(v,right)*k,h*.51-dot(v,up)*k];
    };
    const isHighlighted = (group,related) => this.highlight === group || this.highlight === related;
    const alpha = (group,opacity,related) => !this.highlight || isHighlighted(group,related) ? opacity : opacity*.42;
    const visible = item => item.focusOnly ? isHighlighted(item.group,item.related) : !item.aux || this.aux || isHighlighted(item.group,item.related);
    const route = (vertices, color, width = 1, opacity = 1, dash = [], closed = false) => {
      const screen = vertices.map(project);
      ctx.beginPath();
      ctx.moveTo(...screen[0]);
      for (const p of screen.slice(1)) ctx.lineTo(...p);
      if (closed) ctx.closePath();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = opacity;
      ctx.setLineDash(dash);
      ctx.stroke();
      return screen;
    };
    const baseStep = 10**Math.floor(Math.log10(radius/2));
    const step = [baseStep,2*baseStep,5*baseStep,10*baseStep].find(s => s >= radius/3);
    const x0 = Math.round(center[0]/step)*step;
    const y0 = Math.round(center[1]/step)*step;
    const grid = step*8;
    if (Math.abs(center[2]) < 3*radius) {
      for (let i=-8;i<=8;i++) {
        route([[x0+i*step,y0-grid,0],[x0+i*step,y0+grid,0]],'#436481',.8,.38);
        route([[x0-grid,y0+i*step,0],[x0+grid,y0+i*step,0]],'#436481',.8,.38);
      }
    }
    if (length(center) <= 3*radius) {
      for (let i=0;i<3;i++) {
        const neg = O.map((_,j) => i===j ? -2.3*radius : 0);
        const pos = scale(neg,-1);
        route([neg,pos],colors.axis,1,model.preferredView ? .32 : .52);
      }
    }
    if (model.plane) {
      const {origin,F,G,size,color,group} = model.plane;
      const p = (x,y) => add(origin,add(scale(F,x*size),scale(G,y*size)));
      route([p(-1,-1),p(1,-1),p(1,1),p(-1,1)],color,1.15,alpha(group,.52),[],true);
      ctx.globalAlpha = alpha(group,.15);
      ctx.fillStyle = color;
      ctx.fill();
      for (const t of [-.66,-.33,0,.33,.66]) {
        route([p(t,-1),p(t,1)],color,.8,alpha(group,.28));
        route([p(-1,t),p(1,t)],color,.8,alpha(group,.28));
      }
    }
    for (const item of model.paths.filter(visible)) {
      const {vertices,color,width,group,dash} = item;
      const opacity = alpha(group,item.alpha ?? 1,item.related);
      const strokeWidth = group === this.highlight && !item.fill ? (width ?? 1) + .85 : width;
      const screen = route(vertices,color,strokeWidth,opacity,dash,item.fill);
      if (item.fill) {
        ctx.fillStyle = color;
        ctx.fill();
      }
      if (!item.arrow) continue;
      const [start,end] = screen;
      const span = Math.hypot(end[1]-start[1],end[0]-start[0]);
      if (span < 6) continue;
      const heading = Math.atan2(end[1]-start[1],end[0]-start[0]);
      const size = Math.min(11,span*.35);
      ctx.beginPath();
      ctx.moveTo(...end);
      for (const wing of [-.48,.48]) {
        ctx.lineTo(end[0]-Math.cos(heading+wing)*size,end[1]-Math.sin(heading+wing)*size);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    const dots = model.points.filter(visible);
    for (const p of dots) {
      ctx.globalAlpha = alpha(p.group,1,p.related);
      ctx.beginPath();
      ctx.arc(...project(p.p),4,0,2*Math.PI);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.setLineDash([]);
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = '#14263c';
      ctx.stroke();
    }
    const labels = [...dots,...model.labels.filter(visible)].sort((a,b) =>
      Number(isHighlighted(b.group,b.related)) - Number(isHighlighted(a.group,a.related)) || (a.priority ?? 0)-(b.priority ?? 0));
    this.drawLabels(labels,project);
    this.drawTriad(right,up);
    ctx.globalAlpha = 1;
  }
  drawLabels(labels,project) {
    const {ctx,width:w,height:h} = this;
    ctx.font = '650 14px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const occupied = [[Math.max(10,w-190),0,w,42],[0,0,85,34],[0,h-34,175,h],[w-75,h-75,w,h]];
    const overlap = (a,b) => a[0]<b[2] && a[2]>b[0] && a[1]<b[3] && a[3]>b[1];
    for (const item of labels) {
      const [x,y] = project(item.p);
      if (x < 0 || y < 0 || x > w || y > h) continue;
      const width = ctx.measureText(item.text).width+10;
      const candidates = [[8,-23],[8,5],[-width-8,-23],[-width-8,5],[-width/2,-34],[-width/2,15],[18,-10],[-width-18,-10]];
      if (item.preferLeft) candidates.unshift(...candidates.splice(2,2));
      const rect = candidates.map(([dx,dy]) => [x+dx,y+dy,x+dx+width,y+dy+20])
        .find(b => b[0]>3 && b[1]>3 && b[2]<w-3 && b[3]<h-3 && !occupied.some(o => overlap(b,o)));
      if (!rect) continue;
      occupied.push(rect);
      ctx.globalAlpha = .97;
      ctx.fillStyle = '#12243a';
      ctx.beginPath();
      ctx.roundRect(rect[0],rect[1],width,20,3);
      ctx.fill();
      ctx.fillStyle = item.color;
      ctx.fillText(item.text,rect[0]+5,rect[1]+10);
    }
  }
  drawTriad(right,up) {
    const {ctx,width:w,height:h} = this;
    const origin = [w-42,h-39];
    ctx.globalAlpha = .92;
    ctx.setLineDash([]);
    ctx.font = '650 11px monospace';
    ctx.lineWidth = 1.5;
    ctx.textAlign = 'center';
    for (const [i,label,color] of [[0,'x','#f6a693'],[1,'y','#78debd'],[2,'z','#a5c8ff']]) {
      const x = right[i]*19, y = -up[i]*19;
      if (Math.hypot(x,y)<4) continue;
      ctx.beginPath();
      ctx.moveTo(...origin);
      ctx.lineTo(origin[0]+x,origin[1]+y);
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillText(label,origin[0]+x*1.42,origin[1]+y*1.42);
    }
    ctx.beginPath();
    ctx.arc(...origin,2.7,0,2*Math.PI);
    ctx.fillStyle = '#a7b9cc';
    ctx.fill();
  }
}
