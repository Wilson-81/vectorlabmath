import { O, solve, cross, dot, length, sub, vec, format as fmt } from './geometry.mjs';
import { rationalPoint, reduceRadical, reduceRatio } from './lesson-math.mjs';
import { Scene, colors, makeScene } from './scene.mjs';
import { videoPanel } from './lesson-resources.mjs';

const sharedFields = [['A','直线 1 取点'],['u','直线 1 方向'],['B','直线 2 取点'],['v','直线 2 方向']];
const skewKeys = [
  ['u','l₁ / u','blue'],['v','l₂ / v','green'],['ab','连接向量 AB','quiet'],
  ['normal','u × v','purple'],['distance','最短线段 HK','gold']
];
const topics = {
  skew: { name:'异面直线距离', en:'Skew line distance', fields:sharedFields, keys:skewKeys,
    label:'最短距离 d',
    description:'蓝色 l₁、绿色 l₂ 是两条原直线。金色 HK 在 H、K 处分别垂直于它们，长度就是最短距离。' },
  point: { name:'点线距离', en:'Point-to-line distance', fields:[['A','直线上取点'],['u','直线方向'],['P','给定点']],
    keys:[['u','直线 l / u','blue'],['p','点 P','green'],['ap','连接向量 AP','purple'],['distance','垂直线段 PH','gold']],
    label:'最短距离 d',
    description:'A 在蓝色直线 l 上。金色 PH 垂直于 l，H 是垂足，PH 的长度就是点线距离。' },
  projection: { name:'向量投影', en:'Vector projection', fields:[['a','被投影向量'],['b','投影方向']],
    keys:[['a','原向量 a','blue'],['b','投影方向 b','green'],['projection','向量投影 OH','gold'],['drop','垂足辅助线','purple']],
    label:'向量投影 projᵦ a',
    description:'从蓝色 a 的箭头端向绿色 b 所在的直线作垂线，得到垂足 H。金色 OH 是向量投影。' },
  angle: { name:'直线与平面夹角', en:'Line–plane angle', fields:[['A','直线上取点'],['u','直线方向'],['n','平面法向量'],['k','平面常数']],
    keys:[['u','直线 l / u','blue'],['plane','平面 π','green'],['n','法向量 n','purple'],['angle','线面角 θ','gold'],['beta','与法向量的角 β','purple']],
    label:'线面夹角 θ',
    description:'金色 θ 夹在蓝色方向 u 和它在平面 π 上的投影之间。点紫色图例 n 可查看 u 与 n 的夹角 β。' },
  common: { name:'共同垂线', en:'Common perpendicular', fields:sharedFields,
    keys:[['u','l₁ / u','blue'],['v','l₂ / v','green'],['ab','连接向量 AB','quiet'],['normal','共同垂线','purple'],['distance','最短线段 HK','gold']],
    label:'共同垂线方向' }
};

const exercises = [
  { id:'skew-main', mode:'skew', title:'两条异面直线的最短距离',
    data:{A:[-2,0,0],u:[1,1,0],B:[1,-1,4],v:[1,-1,1]},
    question:'直线 l₁ 经过 A = (−2, 0, 0)，方向为 (1, 1, 0)。直线 l₂ 经过 B = (1, −1, 4)，方向为 (1, −1, 1)。证明两直线异面，并求最短距离的准确值。' },
  { id:'skew-parallel', mode:'skew', title:'方向向量成比例时',
    data:{A:[0,0,0],u:[1,1,0],B:[0,0,2],v:[2,2,0]},
    question:'直线 l₁ 经过 (0, 0, 0)，方向为 (1, 1, 0)。直线 l₂ 经过 (0, 0, 2)，方向为 (2, 2, 0)。判断两直线的位置关系，求最短距离。' },
  { id:'point-main', mode:'point', title:'求垂足和点线距离',
    data:{A:[0,0,0],u:[1,-2,-1],P:[3,1,2]},
    question:'已知直线 l 的方程为 r = t(1, −2, −1)，点 P = (3, 1, 2)。求 P 在 l 上的垂足 H，以及 P 到 l 的准确距离。' },
  { id:'point-offset', mode:'point', title:'直线不经过原点',
    data:{A:[1,0,-1],u:[2,1,2],P:[4,3,2]},
    question:'直线 l 的方程为 r = (1, 0, −1) + t(2, 1, 2)。求 P = (4, 3, 2) 到该直线的准确距离。' },
  { id:'point-triangle', mode:'point', title:'用直角三角形看清 AP 和 PH',
    data:{A:[0,0,0],u:[1,1,0],P:[3,1,2]},
    question:'已知 l 的方程为 r = t(1, 1, 0)，点 P = (3, 1, 2)。求垂足 H，比较连接线段 AP 与最短线段 PH 的长度。' },
  { id:'projection-main', mode:'projection', title:'向量投影与标量投影',
    data:{a:[3,1,2],b:[2,1,0]},
    question:'设 a = (3, 1, 2)，b = (2, 1, 0)。求 a 在 b 方向上的向量投影 (vector projection) 与带符号的标量投影 (scalar projection)。' },
  { id:'projection-negative', mode:'projection', title:'点积为负时投向哪里',
    data:{a:[-3,1,2],b:[2,1,0]},
    question:'设 a = (−3, 1, 2)，b = (2, 1, 0)。求 a 在 b 方向上的向量投影，并说明投影方向与 b 的关系。' },
  { id:'angle-main', mode:'angle', title:'法向量夹角为钝角时',
    data:{A:[0,0,0],u:[1,-2,-1],n:[0,1,1],k:0},
    question:'直线 l 的方程为 r = t(1, −2, −1)，平面 π 为 y + z = 0。求 l 与 π 的夹角，并说明为什么直接计算 u 与 n 的夹角会得到钝角。' },
  { id:'angle-parallel', mode:'angle', title:'直线与偏移平面平行',
    data:{A:[0,0,0],u:[1,1,0],n:[0,0,1],k:2},
    question:'已知 l 为 r = t(1, 1, 0)，平面 π 为 z = 2。求线面夹角，并判断直线是否在平面内。' },
  { id:'common-main', mode:'common', title:'用两个垂足写共同垂线',
    data:{A:[0,0,0],u:[1,1,0],B:[2,-1,3],v:[0,1,1]},
    question:'设 l₁ 为 r = t(1, 1, 0)，l₂ 为 r = (2, −1, 3) + s(0, 1, 1)。求两条直线的共同垂线的向量方程，并写出两个垂足。' },
  { id:'common-intersect', mode:'common', title:'两直线相交时的共同垂线',
    data:{A:[-2,0,0],u:[1,1,0],B:[0,2,0],v:[0,1,1]},
    question:'设 l₁ 为 r = (−2, 0, 0) + t(1, 1, 0)，l₂ 为 r = (0, 2, 0) + s(0, 1, 1)。求两直线的交点，再写出共同垂线的向量方程。' }
];

function practiceExample() {
  try {
    const imported = JSON.parse(new URLSearchParams(location.search).get('scene'));
    if (!imported || !Object.hasOwn(topics,imported.mode)) return null;
    const data = {};
    const valid = value => Number.isFinite(value) && Math.abs(value) <= 10000;
    for (const [key] of topics[imported.mode].fields) {
      const value = imported.data?.[key];
      const allowed = key === 'k' ? valid(value) : Array.isArray(value) && value.length === 3 && value.every(valid);
      if (!allowed) return null;
      data[key] = value;
    }
    return {
      id:'practice',mode:imported.mode,data,
      title:typeof imported.title === 'string' ? imported.title.slice(0,130) : '练习题几何图',
      question:typeof imported.note === 'string' && imported.note ? imported.note.slice(0,180) : '图中参数来自刚才的练习题。',
    };
  } catch {
    return null;
  }
}
const importedExample = practiceExample();
if (importedExample) exercises.unshift(importedExample);

const $ = id => document.getElementById(id);
const form = $('parameters');
const example = $('example');
const nav = $('topics');
const result = $('result');
const views = $('views');
const defaultView = views.querySelector('[data-view=iso]');
let selection, mode, highlight, model, solution;
let availableHighlights = new Set();
let lastFormula;
const remembered = new Map();
const scene = new Scene($('canvas'), markView);
$('axis-indicator').textContent = '正交视图';
function markView(name) {
  for (const button of views.querySelectorAll('button')) {
    button.setAttribute('aria-pressed',button.dataset.view===name);
  }
}

for (const [key,t] of Object.entries(topics)) {
  const button = document.createElement('button');
  button.className = 'topic';
  button.type = 'button';
  button.id = 'topic-' + key;
  button.dataset.mode = key;
  button.setAttribute('role','tab');
  button.setAttribute('aria-controls','workbench');
  button.innerHTML = t.name + '<small>' + t.en + '</small>';
  nav.append(button);
  const group = document.createElement('optgroup');
  group.label = t.name;
  for (const exercise of exercises.filter(e => e.mode === key)) {
    group.append(new Option(exercise.title,exercise.id));
  }
  example.append(group);
}

const highlightChip = (key,label,name = label) => '<button type="button" data-highlight="' + key
  + '" aria-controls="stage" aria-pressed="false" aria-label="在图中查看 ' + name + '" title="在图中突出显示">' + label + '</button>';
const number = (value, digits = 6) => (Number.isSafeInteger(value) ? String(value) : fmt(value,digits)).replace(/^-/,'−');
const numericTerm = value => value < 0 ? '(' + number(value) + ')' : number(value);
const dotTerms = (a,b) => a.map((value,i) => numericTerm(value) + ' × ' + numericTerm(b[i])).join(' + ');
const inlineMath = content => '<math class="inline-math">' + content + '</math>';
const radical = radicand => inlineMath('<msqrt>' + radicand + '</msqrt>');
const sqrt = value => radical('<mn>' + value + '</mn>');
const directed = name => inlineMath('<mover accent="true"><mi mathvariant="normal">' + name
  + '</mi><mo stretchy="true">→</mo></mover>');
const [AP,PH,AB,HK,OH] = ['AP','PH','AB','HK','OH'].map(directed);
const fraction = (top,bottom) => '<span class="fraction"><span>' + top
  + '</span><span class="sr-only"> 除以 </span><span class="denominator">' + bottom + '</span></span>';
const eq = (...terms) => terms.map(term => '<span>' + term + '</span>').join(' ');
const fractionText = ([top,bottom]) => bottom === 1 ? number(top)
  : (top < 0 ? '−' : '') + fraction(Math.abs(top),bottom);
const rationalVector = ({components,denominator}) => '(' + components.map(component =>
  fractionText(reduceRatio(component,denominator))).join(', ') + ')';

function simplifiedRoot(coefficient,numerator,denominator = 1) {
  const reduced = reduceRadical(coefficient,numerator,denominator);
  if (!reduced) return null;
  const {coefficient:factor,radicand,denominator:bottom} = reduced;
  const magnitude = Math.abs(factor);
  const top = radicand === 1 ? String(magnitude) : (magnitude === 1 ? '' : magnitude) + sqrt(radicand);
  return (factor < 0 ? '−' : '') + (bottom === 1 ? top : fraction(top,bottom));
}

function withWork(raw,exact,value,digits = 3) {
  if (exact === null) return raw + ' ≈ ' + number(value,digits);
  const simplified = exact === raw ? raw : raw + ' = ' + exact;
  return exact === number(value,digits) ? simplified : simplified + ' ≈ ' + number(value,digits);
}

function linearExpression(constant,...terms) {
  return [...terms,[constant,'']].filter(([coefficient]) => coefficient !== 0)
    .map(([coefficient,variable],i) => {
      const magnitude = Math.abs(coefficient);
      const sign = i ? coefficient < 0 ? ' − ' : ' + ' : coefficient < 0 ? '−' : '';
      return sign + (variable && magnitude === 1 ? '' : number(magnitude)) + variable;
    }).join('') || '0';
}

const lineTerms = (direction,base,parameter = 't') =>
  direction.map((component,i) => linearExpression(base[i],[component,parameter]));
const tuple = terms => '(' + terms.join(', ') + ')';
const exactParameter = (name,value,ratio) => name + (ratio ? ' = ' + fractionText(ratio) : ' ≈ ' + number(value));
const exactPoint = (name,position,point) => name + (point ? ' = ' + rationalVector(point) : ' ≈ ' + vec(position,6));
const normSquaredRoot = vector => sqrt(number(dot(vector,vector)));
const squareSumRoot = components => radical('<mrow>' + components.map(component =>
  '<msup><mn>' + Math.abs(component) + '</mn><mn>2</mn></msup>').join('<mo>+</mo>') + '</mrow>');

function renderFormulas(relation) {
  const cacheKey = mode + ':' + relation;
  if (cacheKey === lastFormula) return;
  lastFormula = cacheKey;
  const h = highlightChip;
  const parallel = relation === 'parallel' || relation === 'coincident';
  const row = (label,formula,current = false) => '<div class="formula-block' + (current ? ' current-case' : '') + '">'
    + '<b>' + label + '</b><div class="formula">' + formula + '</div></div>';
  let formulas;
  const u = h('u','u'), v = h('v','v'), n = h('normal','n');
  const d = h('distance','d','最短距离 d'), ab = h('ab',AB,'连接向量 AB');
  const hk = h('distance',HK,'两垂足间的向量 HK');
  if (mode === 'skew') {
    formulas = [
      row('方向不平行 · n ≠ 0',eq(n + ' = ' + u + ' × ' + v,ab + ' = B − A',d + ' = ' + fraction('|' + ab + ' · ' + n + '|','|' + n + '|')),Boolean(relation) && !parallel),
      row('平行或重合 · n = 0',eq(d + ' = ' + fraction('|' + ab + ' × ' + u + '|','|' + u + '|')),parallel),
    ];
  } else if (mode === 'point') {
    formulas = [
      row('设垂足 H',eq('H = A + t' + u,h('distance',PH,'PH') + ' = H − ' + h('p','P'))),
      row('用垂直条件解 t',eq(h('distance',PH,'PH') + ' · ' + u + ' = 0')),
      row('代回求距离',eq(d + ' = |' + h('distance',PH,'PH') + '|')),
    ];
  } else if (mode === 'projection') {
    formulas = [
      row('向量投影',eq(h('projection',OH,'OH') + ' = k' + h('b','b'),h('drop','(a − kb)','垂直分量 a − kb') + ' · ' + h('b','b') + ' = 0',
        'k = ' + fraction(h('a','a') + ' · ' + h('b','b'),'|b|²'))),
      row('带符号的标量投影',eq('s = k|' + h('b','b') + '|')),
    ];
  } else if (mode === 'angle') {
    const normal = h('n','n','平面法向量'), theta = h('angle','θ','线面夹角'), beta = h('beta','β','u 与 n 的向量夹角');
    formulas = [
      row('直线与平面的夹角',eq('sin ' + theta + ' = ' + fraction('|' + u + ' · ' + normal + '|','|' + u + '| · |' + normal + '|'),normal + ' ⟂ ' + h('plane','π'),'0° ≤ θ ≤ 90°')),
      row('从法向量换算',eq(beta + ' = ∠(' + u + ', ' + normal + ')',theta + ' = |90° − ' + beta + '|')),
    ];
  } else if (relation === 'coincident') {
    formulas = [row('两线重合',eq('r = H + λn','H ∈ l₁','n · ' + u + ' = 0','n ≠ 0'))];
  } else if (parallel) {
    formulas = [row('两线平行',eq('H = A','K = B + s' + v,hk + ' · ' + v + ' = 0','r = H + λ' + hk))];
  } else {
    formulas = [
      row('求两垂足',eq('H = A + t' + u,'K = B + s' + v,hk + ' = K − H',hk + ' · ' + u + ' = ' + hk + ' · ' + v + ' = 0')),
      row('写直线',eq(n + ' = ' + u + ' × ' + v,'r = H + λ' + n)),
    ];
  }
  $('formula-context').textContent = topics[mode].name;
  $('formula-content').innerHTML = formulas.join('');
}

function focusExplanation() {
  if (!model) return '输入有效参数后，可以点选公式里的符号。';
  if (!highlight) return '点公式中的带框符号，在图上找到它。再点一次可恢复全图。';
  if (mode === 'angle') {
    const theta = number(solution.theta,2) + '°', beta = number(solution.beta,2) + '°';
    if (highlight === 'angle') return solution.isNormal ? 'θ = 90°。直线垂直于平面，面内投影为零。金色直角用平面内的一条参考线标出。'
      : '金色 θ 是直线与它的面内投影的较小夹角，本例 θ = ' + theta + '。';
    if (highlight === 'beta' || highlight === 'n') return '紫色 n 垂直于平面。β 从蓝色 u 量到紫色 n，得 ' + beta
      + '。线面角 θ = |90° − ' + beta + '| = ' + theta + '。';
  }
  const descriptions = {
    u:'蓝色箭头 u 是直线的方向向量，有些教材记作 d。',v:'绿色 v 是第二条直线的方向向量。',
    ab:'灰色 AB 从第一条线上的 A 连到第二条线上的 B。这个向量通常并不垂直于两条线。',
    normal:solution.type === 'parallel' ? '紫色虚线沿两垂足的连线延长，同时垂直于两条平行线。' : '紫色方向 n = u × v，同时垂直于两条直线。',
    distance:mode === 'point' ? '金色 PH 从点 P 连到垂足 H。d 是这段线的长度，点在直线上时 d = 0。'
      : 'H 和 K 是两条线上的垂足。d 是金色线段 HK 的长度，两线相交或重合时 d = 0。',
    plane:'绿色网格是平面 π。平面内的每个方向都与法向量 n 垂直。',
    p:'P 是题目给定的点。改变 P 的坐标，观察垂足和距离如何变化。',
    b:'绿色 b 决定投影的正方向。',a:'蓝色 a 是要分解的原向量。',
    projection:'金色 OH 是 a 沿 b 所在直线的向量分量。标量投影为负时，OH 与 b 反向。',
    drop:'紫色虚线连接投影的垂足与 a 的终点。这一分量 a − kb 垂直于 b。',
  };
  return descriptions[highlight];
}

function explain(f,s) {
  const integerInputs = Object.values(f).flat().every(Number.isSafeInteger);
  const categorical = {
    skew:'异面直线 · Skew lines', intersect:'相交直线 · Intersecting lines',
    parallel:'平行直线 · Parallel lines', coincident:'重合直线 · Coincident lines',
    'on-line':'P 在直线上', 'off-line':'垂足 H · Foot of perpendicular',
    zero:'投影为零向量', positive:'投影与 b 同向', negative:'投影与 b 反向',
    contained:'直线在平面内', 'parallel-plane':'直线平行于平面且位于平面外',
    normal:'直线垂直于平面', inclined:'直线斜交于平面'
  }[s.type];
  if (mode === 'point') {
    const base = sub(f.A,f.P);
    const phTerms = lineTerms(f.u,base);
    const uu = dot(f.u,f.u);
    const apDotU = dot(s.q,f.u);
    const t = integerInputs ? reduceRatio(apDotU,uu) : null;
    const H = rationalPoint(f.A,f.u,t);
    const ph = rationalPoint(base,f.u,t);
    const expanded = phTerms.map((term,i) => '(' + term + ') × ' + numericTerm(f.u[i])).join(' + ');
    const equation = linearExpression(-apDotU,[uu,'t']);
    let distance = ' ≈ ' + number(s.d,3);
    if (ph) {
      const squaredLength = dot(ph.components,ph.components);
      const numerator = squareSumRoot(ph.components);
      const raw = ph.denominator === 1 ? numerator : fraction(numerator,ph.denominator);
      distance = ' = ' + withWork(raw,simplifiedRoot(1,squaredLength,ph.denominator ** 2),s.d);
    }
    const onLine = s.type === 'on-line';
    const steps = [
      eq('H = ' + tuple(lineTerms(f.u,f.A)),PH + ' = H − P = ' + tuple(phTerms)),
      eq(PH + ' · u = ' + expanded + ' = ' + equation + ' = 0','⇒ ' + exactParameter('t',s.t,t)),
      eq(exactPoint('H',s.H,H),exactPoint(PH,sub(s.H,f.P),ph)),
      eq('d = |' + PH + '|' + distance),
    ];
    if (selection.id === 'point-triangle') {
      const apLength = length(s.q);
      const ap = integerInputs ? simplifiedRoot(1,dot(s.q,s.q)) : null;
      steps.push(eq('|' + AP + '|' + (ap ? ' = ' + ap : ' ≈ ' + number(apLength,3)),
        Math.abs(apLength - s.d) <= 1e-10 ? '|' + AP + '| = |' + PH + '|' : '|' + AP + '| &gt; |' + PH + '|'));
    }
    return {
      value:fmt(s.d), categorical: onLine ? categorical : exactPoint('垂足 H',s.H,H) + ' · Foot of perpendicular',
      steps,
      proof:[
        PH + ' = H − P = tu − ' + AP + '。点乘 u 后，方程化为 t|u|² − ' + AP + ' · u = 0。',
        '因此 t = ' + fraction(AP + ' · u','|u|²') + '。这组参数给出 ' + AP + ' · u = ' + number(apDotU)
          + '，|u|² = ' + number(uu) + '。先算出两个数，再按公因数约分。',
        '任取直线上的点 X，有 |PX|² = |PH|² + |HX|²，所以 H 处的距离最短。若 H = A，仍用题目给的非零方向 u 写垂直条件。'
      ],
      description:onLine ? 'P = H，d = 0。' : topics.point.description
    };
  }
  if (mode === 'projection') {
    const ab = dot(f.a,f.b);
    const bb = dot(f.b,f.b);
    const k = integerInputs ? reduceRatio(ab,bb) : null;
    const projection = rationalPoint(O,f.b,k);
    const scalar = integerInputs ? simplifiedRoot(ab,1,bb) : null;
    const rawScalar = (k ? fractionText(k) : number(s.factor)) + ' × ' + normSquaredRoot(f.b);
    return {
      value:vec(s.H), vector:true, categorical,
      steps:[
        eq('a · b = ' + dotTerms(f.a,f.b) + ' = ' + number(ab),'|b|² = ' + number(bb)),
        eq('(a − kb) · b = 0','⇒ ' + linearExpression(0,[bb,'k']) + ' = ' + number(ab),'⇒ ' + exactParameter('k',s.factor,k)),
        eq(exactPoint(OH + ' = kb',s.H,projection)),
        eq('s = k|b| = ' + withWork(rawScalar,scalar,s.scalar),'投影长度 = |s|'),
      ],
      proof:[
        '投影 ' + OH + ' 沿 b 所在方向，所以可以写成 kb。余下的分量 a − kb 垂直于 b，点乘后得到 k|b|² = a · b。',
        'b 的单位方向是 b/|b|。带符号的标量投影 s = k|b| = ' + fraction('a · b','|b|') + '，s 为负时投影与 b 反向。'
      ],
      description:s.type === 'zero' ? '垂足 H 与原点 O 重合，向量投影为零。' : topics.projection.description
    };
  }
  if (mode === 'angle') {
    const uDotN = dot(f.u,f.n);
    const un = normSquaredRoot(f.u) + ' · ' + normSquaredRoot(f.n);
    const normProduct = dot(f.u,f.u) * dot(f.n,f.n);
    const cosine = uDotN / (length(f.u)*length(f.n));
    const sine = integerInputs ? simplifiedRoot(Math.abs(uDotN),1,normProduct) : null;
    const rawSine = fraction(number(Math.abs(uDotN)),un);
    const sineSquared = integerInputs ? reduceRatio(uDotN ** 2,normProduct) : null;
    const exactAngle = sineSquared ? {'0/1':0,'1/4':30,'1/2':45,'3/4':60,'1/1':90}[sineSquared.join('/')] : undefined;
    const theta = exactAngle === undefined ? ' ≈ ' + number(s.theta,3) + '°' : ' = ' + exactAngle + '°';
    const beta = exactAngle === undefined ? ' ≈ ' + number(s.beta,3) + '°' : ' = ' + (90 + (uDotN < 0 ? exactAngle : -exactAngle)) + '°';
    const planeOffset = s.type === 'contained' || s.type === 'parallel-plane'
      ? [eq('A · n = ' + number(dot(f.A,f.n)), 'k = ' + number(f.k))] : [];
    return {
      value:fmt(s.theta) + '°', categorical,
      steps:[
        eq('u · n = ' + dotTerms(f.u,f.n) + ' = ' + number(uDotN)),
        eq('sin θ = ' + rawSine + (sine && sine !== rawSine ? ' = ' + sine : '')),
        eq('θ = arcsin(' + (sine ?? rawSine) + ')' + theta),
        ...(uDotN < 0 ? [eq('cos β = ' + (sine ? '−' + sine : fraction(number(uDotN),un)), '⇒ β' + beta)] : []),
        ...planeOffset
      ],
      proof:[
        '平面 n · r = ' + fmt(f.k) + ' 的法向量 n = ' + vec(f.n) + '，来自 x、y、z 的系数。法向量与平面垂直，故 θ = |90° − β|。',
        'cos β = ' + fraction('u · n','|u| · |n|') + ' = ' + fraction(number(uDotN),un) + ' ≈ ' + number(cosine)
          + '，所以 β' + beta + '。线面夹角在 0° 到 90° 之间，因此 sin θ = |cos β|。'
      ],
      description:s.type === 'normal' ? '蓝色直线 l 垂直于平面 π，线面夹角为 90°。'
        : topics.angle.description
    };
  }

  const distinctParallel = s.type === 'parallel';
  const parallel = distinctParallel || s.type === 'coincident';
  const ab = AB + ' = B − A = ' + vec(s.q);
  if (mode === 'common') {
    if (s.type === 'coincident') {
      return {
        value:'不唯一', categorical,
        steps:[eq('u × v = 0',AB + ' × u = 0'),eq('H ∈ l₁','n · u = 0','n ≠ 0','r = H + λn')],
        proof:['两直线重合。在直线上任取一点 H，再取任意垂直于 u 的非零方向 n，就得到一条共同垂线。'],
        description:'l₁、l₂ 重合。'
      };
    }
    const direction = distinctParallel ? sub(s.K,s.H) : s.n;
    const uu = dot(f.u,f.u), uv = dot(f.u,f.v), vv = dot(f.v,f.v);
    const qu = dot(s.q,f.u), qv = dot(s.q,f.v);
    const determinant = dot(s.n,s.n);
    const products = [qu * vv,qv * uv,qu * uv,qv * uu];
    const exact = integerInputs && [determinant,...products].every(Number.isSafeInteger);
    const t = distinctParallel ? [0,1] : exact ? reduceRatio(products[0]-products[1],determinant) : null;
    const parameterS = distinctParallel && integerInputs ? reduceRatio(-qv,vv)
      : exact ? reduceRatio(products[2]-products[3],determinant) : null;
    const H = rationalPoint(f.A,f.u,t);
    const K = rationalPoint(f.B,f.v,parameterS);
    const hk = rationalPoint(s.q,f.v,distinctParallel ? parameterS : null);
    const footEquation = HK + ' · v = ' + linearExpression(qv,...(distinctParallel ? [] : [[-uv,'t']]),[vv,'s']) + ' = 0';
    const hkTerms = s.q.map((value,i) => linearExpression(value,[-f.u[i],'t'],[f.v[i],'s']));
    const feet = distinctParallel
      ? [eq('H = A','K = ' + tuple(lineTerms(f.v,f.B,'s'))),eq(footEquation)]
      : [eq('H = ' + tuple(lineTerms(f.u,f.A)),'K = ' + tuple(lineTerms(f.v,f.B,'s'))),
        eq(HK + ' = K − H = ' + tuple(hkTerms)),
        eq(HK + ' · u = ' + linearExpression(qu,[-uu,'t'],[uv,'s']) + ' = 0',footEquation)];
    const directionLabel = distinctParallel ? HK : 'n';
    const distinct = s.type !== 'intersect';
    const caption = distinct
      ? '金色 HK 连起蓝线的垂足 H 和绿线的垂足 K，两处都是直角。两端沿紫色虚线延伸，就是整条共同垂线。灰色辅助线 AB 连接题目给的 A、B。'
        + (distinctParallel ? '两线平行，图中选 H = A。' : s.t === 0 ? '这里 t = 0，所以 H 与 A 重合。' : '')
      : 'H = K 是两条直线的交点。紫色共同垂线过这个点，方向 n 同时垂直于蓝线与绿线。';
    const lineDirection = hk ? rationalVector(hk) : vec(direction,6);
    const exactDirection = distinctParallel ? Boolean(hk) : integerInputs;
    const lineBase = H ? rationalVector(H) : vec(s.H,6);
    const baseTerm = H?.components.every(value => value === 0) ? '' : lineBase + ' + ';
    return {
      value:vec(direction), vector:true, categorical,
      steps:[
        ...feet,
        eq(exactParameter('t',s.t,t),exactParameter('s',s.s,parameterS)),
        eq(exactPoint('H',s.H,H),exactPoint('K',s.K,K)),
        eq(directionLabel + (distinctParallel ? ' = K − H' : ' = u × v') + (exactDirection ? ' = ' : ' ≈ ') + lineDirection,
          'r' + (H && exactDirection ? ' = ' : ' ≈ ') + baseTerm + 'λ' + lineDirection),
      ],
      proof:distinctParallel ? [
        '两条直线平行。选 H = A，把 H 投影到 l₂ 得到 K。沿着原直线平移 H、K，可以得到无穷多条共同垂线。'
      ] : [
        'H 和 K 分别在两条线上。将 ' + HK + ' = K − H 分别与 u、v 点乘并令结果为 0，就能解出 t 和 s。',
        ...(s.type === 'skew' ? ['灰色 ' + AB + ' 与 u、v 的点积分别为 ' + number(qu) + ' 和 ' + number(qv)
          + '。要同时垂直于两条直线，两个点积都必须为 0。'] : []),
        '共同垂线的方向取 n = u × v。两线相交时，H 与 K 合在交点，n 仍给出方向。'
      ],
      description:caption
    };
  }
  if (parallel) {
    const area = cross(s.q,f.u);
    const raw = fraction(normSquaredRoot(area),normSquaredRoot(f.u));
    const exact = integerInputs ? simplifiedRoot(1,dot(area,area),dot(f.u,f.u)) : null;
    return {
      value:fmt(s.d), categorical,
      steps:[
        eq(ab),
        eq('n = u × v = 0',AB + ' × u = ' + vec(area)),
        eq('d = ' + withWork(raw,exact,s.d)),
      ],
      proof:[
        '平行时，取一条线上的点 A，求 A 到另一条线的距离。叉积的模 |AB × u| 是以 |u| 为底的平行四边形面积，除以底长就是高。两线重合时，高为 0。'
      ],
      description:distinctParallel ? '金色 HK ⟂ l₁、l₂。' : 'l₁、l₂ 重合，d = 0。'
    };
  }

  const tripleProduct = dot(s.q,s.n);
  const raw = fraction(number(Math.abs(tripleProduct)),normSquaredRoot(s.n));
  const exact = integerInputs ? simplifiedRoot(Math.abs(tripleProduct),1,dot(s.n,s.n)) : null;
  const intersects = s.type === 'intersect';
  return {
    value:fmt(s.d), categorical,
    steps:[
      eq('n = u × v = ' + vec(s.n),ab),
      eq(AB + ' · n = ' + dotTerms(s.q,s.n) + ' = ' + number(tripleProduct)),
      eq('d = ' + withWork(raw,exact,s.d))
    ],
    proof:[
      '沿图走 A → H → K → B。AB = AH + HK + KB。AH、KB 都沿各自的直线，所以与 n 点乘得零，只剩 AB · n = HK · n。',
      '把 n 除以 |n| 得到单位向量。点乘它给出带符号的投影。负号表示方向相反，绝对值给出长度。连接两条线的线段都有同样长的垂直投影，HK 整段沿垂直方向，刚好达到这个长度。',
      '当 n ≠ 0 时，AB · n = 0 说明两线相交，AB · n ≠ 0 说明两线异面。'
    ],
    description:intersects ? 'H = K，d = 0。' : topics.skew.description
  };
}

function setParameters(data) {
  let inputs = '<div class="coordinate-head" aria-hidden="true"><span></span><span>x</span><span>y</span><span>z</span></div>';
  for (const [key,label] of topics[mode].fields) {
    const scalar = key === 'k';
    const values = scalar ? [data[key]] : data[key];
    inputs += '<div class="field-row' + (scalar ? ' scalar' : '') + '"><span class="field-name">' + label + ' <em>' + key + '</em></span>';
    for (const [i,value] of values.entries()) {
      const axis = scalar ? '' : ' ' + 'xyz'[i];
      inputs += '<input aria-label="' + label + ' ' + key + axis + '" name="' + key + i
        + '" type="number" step="any" min="-10000" max="10000" required value="' + value + '">';
    }
    inputs += '</div>';
  }
  form.innerHTML = inputs;
}

function load(id) {
  selection = exercises.find(e => e.id === id);
  mode = selection.mode;
  remembered.set(mode,id);
  example.value = id;
  highlight = null;
  for (const button of nav.querySelectorAll('button')) {
    const active = button.dataset.mode === mode;
    button.setAttribute('aria-selected',active);
    button.tabIndex = active ? 0 : -1;
  }
  $('workbench').setAttribute('aria-labelledby','topic-' + mode);
  $('scene-title').textContent = topics[mode].name;
  $('scene-subtitle').textContent = topics[mode].en;
  $('problem-title').textContent = selection.title;
  $('problem').textContent = selection.question;
  $('lesson-videos').replaceChildren(videoPanel(mode));
  setParameters(selection.data);
  $('reason').open = false;
  refresh();
  scene.setView('iso');
  markView('iso');
}

function refresh() {
  let invalid = false;
  const f = {};
  for (const [key] of topics[mode].fields) {
    const values = [];
    for (let i=0;i<(key==='k' ? 1 : 3);i++) {
      const input = form.elements.namedItem(key + i);
      input.setAttribute('aria-invalid',!input.validity.valid);
      if (!input.validity.valid) invalid = true;
      values.push(input.valueAsNumber);
    }
    f[key] = key==='k' ? values[0] : values;
  }
  const s = invalid ? {error:'请输入 −10,000 到 10,000 范围内的数值。'} : solve(mode,f);
  solution = s;
  renderFormulas(s.type);
  $('input-error').hidden = !s.error;
  $('input-error').textContent = s.error || '';
  const original = !invalid && JSON.stringify(f) === JSON.stringify(selection.data);
  $('problem-state').hidden = original;
  if (s.error) {
    model = null;
    highlight = null;
    availableHighlights = new Set();
    result.innerHTML = '<b>' + topics[mode].label + '</b><output>—</output><p class="relationship">输入有效参数后显示计算结果。</p>';
    $('scene-description').textContent = '';
    $('legend').replaceChildren();
    $('steps').replaceChildren();
    $('steps-title').textContent = '等待有效参数';
    $('reason').hidden = true;
  } else {
    const ex = explain(f,s);
    model = makeScene(mode,f,s);
    result.innerHTML = '<b>' + topics[mode].label + '</b><output class="' + (ex.vector ? 'vector' : '') + '">' + ex.value
      + '</output><p class="relationship">' + ex.categorical + '</p>';
    $('scene-description').textContent = ex.description;
    $('steps-title').textContent = '代入计算';
    $('steps').replaceChildren(...ex.steps.map(step => {
      const li = document.createElement('li');
      li.innerHTML = step;
      return li;
    }));
    $('reason').hidden = false;
    $('proof').replaceChildren(...ex.proof.map(line => {
      const paragraph = document.createElement('p');
      paragraph.innerHTML = line;
      return paragraph;
    }));
    availableHighlights = new Set([...model.paths,...model.points,...model.labels,model.plane]
      .filter(Boolean).flatMap(object => [object.group,object.related].filter(Boolean)));
    if (!availableHighlights.has(highlight)) highlight = null;
    $('legend').replaceChildren(...topics[mode].keys.filter(([key]) => availableHighlights.has(key)).map(([key,label,tone]) => {
      const chip = document.createElement('button');
      chip.className = 'key';
      chip.type = 'button';
      chip.dataset.highlight = key;
      chip.style.setProperty('--key',colors[tone]);
      const swatch = document.createElement('i');
      swatch.setAttribute('aria-hidden','true');
      chip.append(swatch,key === 'distance' && s.type === 'intersect' ? '交点 H = K' : label);
      return chip;
    }));
  }
  updateHighlight();
  defaultView.textContent = mode === 'point' && model?.preferredView ? '正视 APH' : '斜视';
  if (model?.preferredView && defaultView.getAttribute('aria-pressed') === 'true') scene.setView('iso',false);
}

function updateHighlight() {
  for (const chip of document.querySelectorAll('[data-highlight]')) {
    chip.setAttribute('aria-pressed',chip.dataset.highlight === highlight);
    chip.disabled = !availableHighlights.has(chip.dataset.highlight);
  }
  scene.update(model,$('aux').getAttribute('aria-pressed') === 'true',highlight);
  $('formula-focus').textContent = focusExplanation();
}

nav.addEventListener('click',e => {
  const key = e.target.closest('[data-mode]')?.dataset.mode;
  if (key && key !== mode) load(remembered.get(key) || exercises.find(e => e.mode === key).id);
});
nav.addEventListener('keydown',e => {
  const keys = Object.keys(topics);
  const current = keys.indexOf(mode);
  const targets = {ArrowLeft:(current-1+keys.length)%keys.length,ArrowRight:(current+1)%keys.length,Home:0,End:keys.length-1};
  if (targets[e.key] === undefined) return;
  e.preventDefault();
  const tab = $('topic-' + keys[targets[e.key]]);
  tab.click();
  tab.focus();
});
$('workbench').addEventListener('click',e => {
  const key = e.target.closest('[data-highlight]')?.dataset.highlight;
  if (!key || !model) return;
  highlight = key === highlight ? null : key;
  updateHighlight();
});
example.addEventListener('change',() => load(example.value));
form.addEventListener('input',refresh);
form.addEventListener('submit',e => e.preventDefault());
$('reset').addEventListener('click',() => {
  highlight = null;
  setParameters(selection.data);
  refresh();
});
$('aux').addEventListener('click',() => {
  const button = $('aux');
  button.setAttribute('aria-pressed',button.getAttribute('aria-pressed') !== 'true');
  highlight = null;
  updateHighlight();
});
views.addEventListener('click',e => {
  const name = e.target.closest('[data-view]')?.dataset.view;
  if (!name) return;
  scene.setView(name);
  markView(name);
});
load(importedExample?.id ?? 'skew-main');
