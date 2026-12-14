import { add, sub, scale, dot, cross, length } from './geometry.mjs';
import { hasStep } from './question-metadata.mjs';

export const skills = {
  point: { name:'点线距离', tip:'设垂足 H，再用 PH · u = 0 求参数。' },
  projection: { name:'向量投影', tip:'先看点积的正负，再区分标量投影和向量投影。' },
  skew: { name:'异面直线距离', tip:'先判两线关系，再用 |AB · n| / |n| 求距离。' },
  common: { name:'共同垂线', tip:'设两个垂足的参数，用两条点积等于 0 的方程联立。' },
  angle: { name:'直线与平面夹角', tip:'用 sin θ = |u · n| / (|u| |n|) 求线面夹角。' },
  lines: { name:'直线夹角与位置', tip:'先比较方向，再联立三个坐标判断相交。' },
  planes: { name:'平面交线与距离', tip:'两平面法向量的叉乘给出交线方向。' },
};
export const coreSkills = ['point','projection','skew','common','angle'];
export const levels = {1:'基础',2:'进阶',3:'挑战'};

const int = (a,b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = list => list[int(0,list.length - 1)];
const nonzero = () => pick([-3,-2,-1,1,2,3]);
const anchor = () => [int(-4,4),int(-4,4),int(-4,4)];
const axes = ['x','y','z'];
const gamma = value => String(Object.is(value,-0) ? 0 : value).replace('-','−');
const vec = values => '(' + values.map(gamma).join(', ') + ')';
const msqrt = value => '<math class="inline-math"><msqrt><mn>' + value + '</mn></msqrt></math>';
const square = vector => dot(vector,vector);
const norm = vector => Number.isInteger(Math.sqrt(square(vector)))
  ? gamma(Math.sqrt(square(vector))) : msqrt(square(vector));
const deg = radians => radians * 180 / Math.PI;
const rounded = value => gamma(Number(value.toFixed(2)));
const param = (label,A,t,u) => label + '：r = ' + vec(A) + ' + ' + t + vec(u);
const plane = (label,n,k) => label + '：r · ' + vec(n) + ' = ' + gamma(k);
const num = (prompt,marks,value,work,answer = gamma(value)) => ({prompt,marks,value,answer,work});
const choices = (prompt,marks,answer,wrong,work) => {
  const options = [...wrong];
  const value = int(0,options.length);
  options.splice(value,0,answer);
  return {prompt,marks,answer,options,value,work};
};

function direction() {
  return [nonzero(),nonzero(),int(-2,2)];
}

function directions() {
  const u = direction();
  let v = direction();
  while (square(cross(u,v)) === 0) v = direction();
  return [u,v];
}

function divisor(a,b) {
  return b === 0 ? Math.abs(a) : divisor(b,a % b);
}

function normal(u,v) {
  const w = cross(u,v);
  return scale(w,1 / w.reduce(divisor,0)).map(Math.round);
}

function question(id,skill,level,title,givens,parts,values) {
  return {
    id:id + '_' + values.flat().join('_'),
    template:id, skill, level, title, givens, parts,
    topic:skills[skill].name, minutes:level + 2,
  };
}

function pointFoot() {
  const A = anchor(), u = direction(), t = nonzero(), k = nonzero();
  const H = add(A,scale(u,t)), offset = scale([u[1],-u[0],0],k), P = add(H,offset);
  const d = Math.sqrt(square(offset));
  return question('point-foot','point',1,'先找到垂足',
    [param('直线 l',A,'t',u),'点 P = ' + vec(P) + '。垂足为 H。'],
    [
      num('求 H 对应的参数 t。',2,t,
        ['设 H = ' + vec(A) + ' + t' + vec(u) + '。',
          'PH · u = 0，解得 t = (P − A) · u / (u · u) = ' + gamma(dot(sub(P,A),u)) + '/' + square(u) + ' = ' + gamma(t) + '。']),
      num('求 P 到 l 的距离。',2,d,
        ['H = ' + vec(H) + '，H − P = ' + vec(sub(H,P)) + '。','d = |PH| = ' + norm(offset) + '。'],norm(offset)),
    ],[A,u,P]);
}

function pointReverse() {
  const A = anchor(), u = direction(), t = nonzero(), k = nonzero();
  const H = add(A,scale(u,t)), P = add(H,scale([u[1],-u[0],0],k));
  return question('point-reverse','point',2,'从垂足反求点',
    [param('直线 l',A,'t',u),'点 P = (p, ' + gamma(P[1]) + ', ' + gamma(P[2]) + ') 的垂足是 H = ' + vec(H) + '。'],
    [
      num('求 p。',3,P[0],['设 (P − H) · u = 0。','利用 u 的 x 分量，解得 p = ' + gamma(P[0]) + '。']),
      num('求 P 到 l 的距离。',2,Math.sqrt(square(sub(H,P))),
        ['代回 p，得 P − H = ' + vec(sub(P,H)) + '。','取模得到距离。'],norm(sub(H,P))),
    ],[A,u,H,P[1],P[2]]);
}

function pointParallel() {
  const A = anchor(), u = direction(), k = nonzero();
  const AP = [u[1],-u[0],nonzero()], P = add(A,AP);
  const B = add(P,scale(u,k));
  const squared = square(AP) - dot(AP,u) ** 2 / square(u);
  const d = Math.sqrt(squared);
  return question('point-parallel','point',3,'一段位移会改变距离吗',
    [param('直线 l',A,'t',u),'P = ' + vec(P) + '，Q = ' + vec(B) + '。'],
    [
      choices('比较两点到 l 的距离。',2,'两者相等',['P 较近','Q 较近'],
        ['PQ = ' + vec(sub(B,P)) + ' = ' + gamma(k) + 'u，平行于 l。','两点相对于 l 的垂直分量相同。']),
      num('求 Q 到 l 的距离。',3,d,
        ['用 P 来算，AP = ' + vec(AP) + '。','d² = |AP|² − (AP · u)² / |u|² = ' + square(AP) + ' − ' + dot(AP,u) ** 2 + '/' + square(u) + '。'],
        'd ≈ ' + rounded(d)),
    ],[A,u,P,B]);
}

function projectionSigned() {
  const b = direction(), a = anchor();
  const d = dot(a,b), L = Math.sqrt(square(b));
  const sign = d < 0 ? '反向' : d > 0 ? '同向' : '零向量';
  const signed = d / L;
  return question('project-signed','projection',1,'看清投影的正负',
    ['a = ' + vec(a) + '，b = ' + vec(b) + '。'],
    [
      num('求 a 在 b 方向上的带符号标量投影。',2,signed,
        ['a · b = ' + gamma(d) + '，|b| = ' + norm(b) + '。','标量投影 s = (a · b) / |b|。'],
        (Number.isInteger(signed) ? gamma(signed) : gamma(d) + ' / ' + norm(b) + ' ≈ ' + rounded(signed))),
      choices('投影向量相对于 b 的方向是？',2,sign,['同向','反向','零向量'].filter(x => x !== sign),
        ['标量投影的符号给出方向。正值同向，负值反向，零对应零向量。']),
    ],[a,b]);
}

function projectionComponent() {
  const b = direction(), a = anchor(), i = int(0,1);
  const d = dot(a,b), sq = square(b), component = d * b[i] / sq;
  return question('project-vector','projection',2,'算向量投影的分量',
    ['a = ' + vec(a) + '，b = ' + vec(b) + '。设 a 在 b 上的向量投影是 kb。'],
    [
      num('求 k。',2,d/sq,['k = (a · b) / (b · b) = ' + gamma(d) + '/' + sq + '。'],
        gamma(d) + '/' + sq),
      num('求投影向量的 ' + axes[i] + ' 分量。',2,component,
        ['取 kb 的对应分量，得到 k × (' + gamma(b[i]) + ')。'],gamma(d * b[i]) + '/' + sq),
    ],[a,b,i]);
}

function projectionReverse() {
  const b = direction(), k = nonzero(), q = nonzero();
  const r = scale([b[1],-b[0],0],q), a = add(scale(b,k),r);
  return question('project-reverse','projection',3,'从投影反推原向量',
    ['b = ' + vec(b) + '，a = (p, ' + gamma(a[1]) + ', ' + gamma(a[2]) + ')。',
      'a 在 b 上的向量投影为 ' + vec(scale(b,k)) + '。'],
    [
      num('求 p。',3,a[0],['投影为 ' + gamma(k) + 'b，所以 a · b = ' + gamma(k) + '(b · b) = ' + gamma(k * square(b)) + '。',
        '把含 p 的 a 代入点积，解得 p = ' + gamma(a[0]) + '。']),
      num('求 a 垂直于 b 的分量的长度。',2,Math.sqrt(square(r)),
        ['垂直分量等于 a 减去向量投影，结果为 ' + vec(r) + '。'],norm(r)),
    ],[b,k,a[1],a[2]]);
}

function linePair(gap = nonzero()) {
  const [u,v] = directions(), n = normal(u,v), A = anchor(), t = nonzero(), s = nonzero();
  const H = add(A,scale(u,t)), K = add(H,scale(n,gap)), B = sub(K,scale(v,s));
  return {A,B,u,v,n,t,s,H,K,gap};
}

function pairGivens({A,B,u,v}) {
  return [param('l₁',A,'t',u),param('l₂',B,'s',v)];
}

function skewDistance() {
  const p = linePair();
  const {A,B,u,v,n,gap} = p;
  const crossProduct = cross(u,v);
  const signed = dot(sub(B,A),crossProduct);
  const d = Math.abs(gap) * Math.sqrt(square(n));
  return question('skew-distance','skew',1,'求两条异面直线的距离',
    pairGivens(p),
    [
      num('取 n = u × v，求 n 的 z 分量。',2,crossProduct[2],
        ['把两条直线的方向向量作叉乘，u × v = ' + vec(crossProduct) + '。']),
      {...num('求两条直线的最短距离。',3,d,
        ['取 n = u × v = ' + vec(crossProduct) + '。AB · n = ' + gamma(signed) + '。',
          'd = |AB · n| / |n| = ' + Math.abs(signed) + ' / ' + norm(crossProduct) + '。'],
        Number.isInteger(d) ? gamma(d) : (Math.abs(gap) === 1 ? '' : Math.abs(gap)) + norm(n)),
        checkpoint:{prompt:'带符号的 AB · (u × v)',en:'The signed value AB · (u × v)',step:'triple-product',
          marks:1,value:signed,answer:gamma(signed)}},
    ],[A,B,u,v]);
}

function skewRelation() {
  const k = pick([0,0,nonzero()]);
  const p = linePair(k), {A,B,u,v,n} = p;
  const d = Math.abs(k) * Math.sqrt(square(n));
  const relation = k ? '异面' : '相交';
  return question('skew-relation','skew',2,'先判断相交还是异面',
    pairGivens(p),
    [
      choices('两条直线的位置关系是？',2,relation,['相交','异面','平行且不重合','重合'].filter(x => x !== relation),
        ['u × v ≠ 0，取公共法方向 n = ' + vec(n) + '。',
          'AB · n = ' + gamma(dot(sub(B,A),n)) + '，故两线' + relation + '。']),
      num('求两条直线的最短距离。',3,d,['d = |AB · n| / |n|。'],
        k ? Math.abs(dot(sub(B,A),n)) + ' / ' + norm(n) : '0'),
    ],[A,B,u,v]);
}

function skewChange() {
  const p = linePair();
  const {A,B,u,v} = p;
  const n = cross(u,v);
  const i = n.findIndex(x => x !== 0);
  const signedGap = dot(sub(B,A),n);
  const move = Math.sign(signedGap * n[i]) * Math.abs(nonzero());
  const C = B.map((value,index) => index === i ? value + move : value);
  const change = dot(sub(C,A),n), normValue = Math.sqrt(square(n));
  const variable = -change / n[i];
  return question('skew-change','skew',3,'移动直线使它们相交',
    [param('l₁',A,'t',u),param('l₂',C,'s',v),'给 l₂ 的取点 C 沿 ' + axes[i] + ' 轴加上 k，其他条件保持。记 A 是 l₁ 的取点。'],
    [
      num('平移前，两线距离是多少？',2,Math.abs(change)/normValue,
        ['取 n = ' + vec(n) + '。两起点的连线向量在 n 上的标量投影绝对值是 ' + Math.abs(change) + ' / ' + norm(n) + '。'],
        Math.abs(change) + ' / ' + norm(n)),
      {...num('求恰好使两线相交的 k。',3,variable,
        ['非平行两线相交时，平移后的起点差与 n 点积为 0。',
          '所以 ' + gamma(change) + ' + (' + gamma(n[i]) + ')k = 0。'],gamma(-change) + ' / (' + gamma(n[i]) + ')'),
        checkpoint:{prompt:'平移前的 (C − A) · n，取 n = u × v',en:'Before moving the line, (C − A) · n with n = u × v',
          step:'triple-product',marks:1,value:change,answer:gamma(change)}},
    ],[A,C,u,v,i]);
}

function commonDirection() {
  const p = linePair(), {A,B,u,v,n} = p;
  return question('common-direction','common',1,'找共同垂线的方向',
    pairGivens(p),
    [
      choices('选出共同垂线的一个方向向量。',2,vec(n),[vec(u),vec(v),vec(add(u,v))],
        ['共同垂线同时垂直两条直线。取 u × v = ' + vec(cross(u,v)) + ' 的约简方向 ' + vec(n) + '。']),
      num('共同垂线方向与 l₂ 的方向向量点积是多少？',1,0,
        [vec(n) + ' · ' + vec(v) + ' = 0，对应垂直。']),
    ],[A,B,u,v]);
}

function perpendicularEquations({A,B,u,v}) {
  const delta = sub(B,A);
  return ['令 H = A + tu、K = B + sv。',
    'HK · u = 0 给出 ' + gamma(dot(delta,u)) + ' + (' + gamma(dot(v,u)) + ')s − ' + square(u) + 't = 0。',
    'HK · v = 0 给出 ' + gamma(dot(delta,v)) + ' + ' + square(v) + 's − (' + gamma(dot(u,v)) + ')t = 0。'];
}

function commonFeet() {
  const p = linePair(), {A,B,u,v,t,s,H,K} = p;
  return question('common-feet','common',2,'求两个垂足的参数',
    [...pairGivens(p),'共同垂线分别在 H、K 与 l₁、l₂ 相交。'],
    [
      num('求 H 对应的 t。',3,t,[...perpendicularEquations(p),'联立得 t = ' + gamma(t) + '，s = ' + gamma(s) + '。']),
      num('求 K 对应的 s。',2,s,['代回另一条点积方程。两个垂足分别为 H = ' + vec(H) + '、K = ' + vec(K) + '。']),
    ],[A,B,u,v]);
}

function commonMidpoint() {
  const p = linePair(), {A,B,u,v,n,t,s,H,K} = p;
  const i = n.findIndex(x => x !== 0);
  const mid = (H[i] + K[i]) / 2;
  return question('common-mid','common',3,'共同垂线段的中点',
    [...pairGivens(p),'共同垂线与 l₁、l₂ 分别交于 H、K。设 M 为 HK 的中点。'],
    [
      {...num('求 H 的 ' + axes[i] + ' 坐标。',3,H[i],
        [...perpendicularEquations(p),'解得 t = ' + gamma(t) + '，s = ' + gamma(s) + '，所以 H = ' + vec(H) + '。']),
        checkpoint:{prompt:'垂足 H 对应的 t',en:'The parameter t at H',step:'common-feet',marks:1,value:t,answer:gamma(t)}},
      num('求 M 的 ' + axes[i] + ' 坐标。',2,mid,
        ['K = ' + vec(K) + '。中点对应坐标为 (' + gamma(H[i]) + ' + (' + gamma(K[i]) + ')) / 2。']),
    ],[A,B,u,v]);
}

function angleCalculation() {
  const [directionVector,n] = directions(), k = int(-6,6);
  const u = int(1,5) === 1 ? scale(n,nonzero()) : directionVector;
  const d = dot(u,n);
  const theta = deg(Math.atan2(Math.abs(d),length(cross(u,n))));
  return question('angle-calc','angle',1,'用点积求线面夹角',
    ['直线方向 u = ' + vec(u) + '。',plane('平面 Π',n,k)],
    [
      num('求 u · n。',2,d,[u.map((x,i) => '(' + gamma(x) + ') × (' + gamma(n[i]) + ')').join(' + ') + ' = ' + gamma(d) + '。']),
      num('求直线与 Π 的夹角 θ（度）。',2,theta,
        ['sin θ = |u · n| / (|u| |n|) = ' + Math.abs(d) + ' / (' + norm(u) + ' × ' + norm(n) + ')。',
          '取反正弦，夹角落在 0° 到 90°。'],rounded(theta) + '°'),
    ],[u,n,k]);
}

function angleRelation() {
  const n = direction(), A = anchor(), p = nonzero(), N = [n[1],-n[0],0];
  const relation = pick(['直线在平面内','直线与平面平行且无交点','直线垂直于平面','直线斜交于平面']);
  const idx = ['直线在平面内','直线与平面平行且无交点','直线垂直于平面','直线斜交于平面'].indexOf(relation);
  const u = [N,N,scale(n,p),add(N,scale(n,p))][idx];
  const k = dot(A,n) + (idx === 0 ? 0 : nonzero());
  const theta = deg(Math.atan2(Math.abs(dot(u,n)),length(cross(u,n))));
  const reason = idx < 2
    ? 'u · n = 0，且 A · n ' + (idx === 0 ? '= ' : '≠ ') + gamma(k) + '。'
    : 'u · n ≠ 0，且 u × n ' + (idx === 2 ? '= 0，方向平行于法向量。' : '≠ 0。');
  return question('angle-relation','angle',2,'线面位置与夹角',
    [param('l',A,'t',u),plane('Π',n,k)],
    [
      choices('l 与 Π 的位置关系是？',2,relation,
        ['直线在平面内','直线与平面平行且无交点','直线垂直于平面','直线斜交于平面'].filter(x => x !== relation),[reason]),
      num('求线面夹角（度）。',2,theta,
        ['sin θ = |u · n| / (|u| |n|)，且 0° ≤ θ ≤ 90°。'],rounded(theta) + '°'),
    ],[A,u,n,k]);
}

function angleReverse() {
  const n = direction(), k = nonzero(), u = direction(), j = int(0,1);
  const val = -u.reduce((sum,x,i) => i === j ? sum : sum + x*n[i],0) / n[j];
  const A = anchor(), d = Math.abs(dot(A,n) - k) / Math.sqrt(square(n));
  const unknown = u.map((x,i) => i === j ? 'p' : gamma(x));
  return question('angle-reverse','angle',3,'让直线与平面夹角为零',
    ['直线 l 过 A = ' + vec(A) + '，方向 u = (' + unknown.join(', ') + ')。',plane('Π',n,k)],
    [
      num('线面夹角为 0° 时，求 p。',3,val,
        ['sin θ = 0，故 u · n = 0。','代入 n，解含 p 的一次方程。'],rounded(val)),
      num('此时 l 上的点到 Π 的距离是多少？',2,d,
        ['l 与 Π 方向平行。取 A，距离为 |A · n − ' + gamma(k) + '| / |n|。'],
        Math.abs(dot(A,n)-k) + ' / ' + norm(n)),
    ],[A,unknown.map(x => x.replace('−','-')),n,k]);
}

function linesIntersect() {
  const p = linePair(0), {A,B,u,v,t,H} = p;
  const theta = deg(Math.atan2(length(cross(u,v)),Math.abs(dot(u,v))));
  return question('lines-intersect','lines',2,'从直线参数找到交点',
    pairGivens(p),
    [
      num('两条直线相交。求交点在 l₁ 上的参数 t。',2,t,
        ['令 A + tu = B + sv，取两条独立的坐标方程，联立再检查第三条。',
          '得到交点 ' + vec(H) + '。']),
      num('求两条直线的较小夹角（度）。',2,theta,
        ['cos θ = |u · v| / (|u| |v|)。'],rounded(theta) + '°'),
    ],[A,B,u,v]);
}

function planeIntersection() {
  const [n,m] = directions(), A = anchor(), v = normal(n,m);
  const r = int(0,1), B = anchor(), h = dot(B,m);
  const d = Math.abs(dot(A,m) - h) / Math.sqrt(square(m));
  return question('planes-intersection','planes',2,'平面交线的方向',
    [plane('Π₁',n,dot(A,n)),plane('Π₂',m,dot(A,m)),
      plane('Π₃',m,h),'令 l 是 Π₁ 和 Π₂ 的交线，A = ' + vec(A) + ' 在 l 上。'],
    [
      num('取 n₁ × n₂ 为 l 的方向向量，求它的 ' + axes[r] + ' 分量。',2,cross(n,m)[r],
        ['交线的方向同时与 n₁、n₂ 垂直。n₁ × n₂ = ' + vec(cross(n,m)) + '。']),
      num('求 l 到 Π₃ 的最短距离。',3,d,
        ['交线方向 ' + vec(v) + ' 和 Π₃ 的法向量点积为 0。取 l 上的 A 求点到平面距离。',
          'd = |A · n₃ − ' + gamma(h) + '| / |n₃|。'],
        Math.abs(dot(A,m)-h) + ' / ' + norm(m)),
    ],[A,n,m,h,r]);
}

function lineCoordinates() {
  const A = anchor(), u = [nonzero(),nonzero(),nonzero()], t = nonzero();
  const B = add(A,scale(u,t));
  return {
    ...question('line-coordinates','lines',1,'从坐标式读出方向',
      ['直线 l 上任一点 (x, y, z) 对应同一个参数 t。',
       't = (x − (' + gamma(A[0]) + '))/(' + gamma(u[0]) + ') = (y − (' + gamma(A[1]) + '))/(' + gamma(u[1]) + ') = (z − (' + gamma(A[2]) + '))/(' + gamma(u[2]) + ')。'],
      [
        {...choices('选出一个方向向量。',2,vec(u),[vec([u[0],-u[1],u[2]]),vec([u[0],u[1],-u[2]])],
          ['从各坐标关于 t 的系数读出方向 ' + vec(u) + '。']),en:'Select a direction vector.',step:'line-direction'},
        {...num('直线上一点的 x = ' + gamma(B[0]) + '，求它的 z 坐标。',2,B[2],
          ['从 x 坐标式解得 t = ' + gamma(t) + '，代入 z 坐标式。']),
          en:'A point on the line has x = ' + gamma(B[0]) + '. Find its z-coordinate.',step:'line-intersection'},
      ],[A,u,B[0]]),
    enTitle:'Reading a direction from Cartesian form',
    enGivens:['A point (x, y, z) on line l has a shared parameter t.',
      't = (x − (' + gamma(A[0]) + '))/(' + gamma(u[0]) + ') = (y − (' + gamma(A[1]) + '))/(' + gamma(u[1]) + ') = (z − (' + gamma(A[2]) + '))/(' + gamma(u[2]) + ').'],
  };
}

function linePlaneMeeting() {
  const n = direction(), u = add(n,[n[1],-n[0],0]), A = anchor(), t = nonzero();
  const H = add(A,scale(u,t)), k = dot(n,H);
  return {
    ...question('plane-meeting','planes',2,'代入直线求线面交点',
      [param('l',A,'t',u),'平面 Π 通过 H = ' + vec(H) + '，法向量为 n = ' + vec(n) + '。'],
      [
        {...num('把平面写成 r · n = k，求 k。',2,k,['k = H · n = ' + gamma(k) + '。']),
          en:'Write the plane as r · n = k and find k.',step:'plane-equation'},
        {...num('求 l 与 Π 的交点对应的 t。',3,t,
          ['代入 A + tu，得到 A · n + t(u · n) = k。',
           '代入数值得 ' + gamma(dot(A,n)) + ' + t(' + gamma(dot(u,n)) + ') = ' + gamma(k) + '。']),
          en:'Find t at the intersection of l and Π.',step:'line-plane-intersection',
          checkpoint:{prompt:'u · n，其中 u 为 l 的方向向量',en:'u · n, where u is the direction of l',step:'plane-dot',
            marks:1,value:dot(u,n),answer:gamma(dot(u,n))}},
      ],[A,u,H,n]),
    enTitle:'Substituting a line into a plane',
    enGivens:[param('l',A,'t',u),'Plane Π contains H = ' + vec(H) + ' and has normal n = ' + vec(n) + '.'],
    scene:{mode:'angle',data:{A,u,n,k}},
  };
}

function planeMirror() {
  const n = direction(), H = anchor(), t = nonzero(), B = add(H,scale(n,t)), k = dot(H,n);
  const i = int(0,1), C = sub(H,scale(n,t));
  return {
    ...question('plane-mirror','planes',3,'沿法向量找镜像',
      [plane('Π',n,k),'点 B = ' + vec(B) + '，C 是 B 关于 Π 的镜像。'],
      [
        {...num('求 B 到 Π 的距离。',2,length(sub(B,H)),
          ['从 B 沿法向量找到垂足，距离 d = |B · n − k| / |n|。'],norm(sub(B,H))),
          en:'Find the distance from B to Π.',step:'plane-distance'},
        {...num('求 C 的 ' + axes[i] + ' 坐标。',3,C[i],
          ['B + sn 在平面上时，s = (k − B · n)/(n · n) = ' + gamma(-t) + '。',
           '这个点是垂足 H = ' + vec(H) + '。C = 2H − B = ' + vec(C) + '。']),
          en:'Find the ' + axes[i] + '-coordinate of C.',step:'plane-reflection'},
      ],[n,k,B,i]),
    enTitle:'Reflection across a plane',
    enGivens:[plane('Π',n,k),'Point C is the reflection of B = ' + vec(B) + ' across Π.'],
    scene:{mode:'angle',data:{A:B,u:n,n,k},note:'图中的 T 是垂足。C 在垂线上，与 B 关于 T 对称。'},
  };
}

function planeNormals() {
  const [n,m] = directions(), A = anchor(), w = normal(n,m);
  const theta = deg(Math.atan2(length(cross(n,m)),Math.abs(dot(n,m))));
  const k = dot(A,w), k1 = nonzero(), k2 = nonzero();
  return {
    ...question('plane-normals','planes',2,'用法向量确定平面夹角',
      [plane('Π₁',n,k1),plane('Π₂',m,k2),
       '平面 Π₃ 垂直于 Π₁ 和 Π₂，通过 A = ' + vec(A) + '。其法向量可取 w = ' + vec(w) + '。'],
      [
        {...num('求 Π₁ 与 Π₂ 的较小夹角。',3,theta,
          ['cos θ = |n₁ · n₂| / (|n₁| |n₂|)。用两个平面的法向量代入。'],rounded(theta) + '°'),
          en:'Find the smaller angle between Π₁ and Π₂.',unit:'angle',step:'plane-angle'},
        {...num('把 Π₃ 写成 r · w = k，求 k。',2,k,['代入 A，k = A · w。']),
          en:'Write Π₃ as r · w = k and find k.',step:'plane-equation'},
      ],[n,m,A,k1,k2]),
    enTitle:'Finding a plane angle from the normals',
    enGivens:[plane('Π₁',n,k1),plane('Π₂',m,k2),
      'Plane Π₃ is perpendicular to Π₁ and Π₂ and contains A = ' + vec(A) + '. A normal to Π₃ is w = ' + vec(w) + '.'],
  };
}

function triangleArea() {
  const p = int(1,5), y = nonzero(), z = nonzero(), d = nonzero();
  const known = p ** 2 + y ** 2 + z ** 2, w = [0,d*z,-d*y];
  const givens = ['u = (p, ' + gamma(y) + ', ' + gamma(z) + ')，v = ' + vec([d,0,0]) + '，p > 0。',
    '由 u 与 v 构成的三角形面积为 ' + norm(w) + '/2，且 u · v = ' + gamma(p*d) + '。'];
  return {
    ...question('triangle-parameter','planes',3,'叉乘面积与未知分量',givens,
      [
        {...num('求 |u × v|。',2,length(w),['面积乘以 2 得叉乘的模。'],norm(w)),
          en:'Find |u × v|.',step:'cross-area'},
        {...num('求 |u|²。',2,known,['|u|²|v|² = (u · v)² + |u × v|²。将已知值代入。']),
          en:'Find |u|².',step:'cross-identity'},
        {...num('求 p。',2,p,['用 |u|² = p² + ' + y ** 2 + ' + ' + z ** 2 + '，取正根。']),
          en:'Find p.',step:'vertex-parameter'},
      ],[p,y,z,d]),
    enTitle:'Cross product and an unknown component',
    enGivens:['u = (p, ' + gamma(y) + ', ' + gamma(z) + '), v = ' + vec([d,0,0]) + ', and p > 0.',
      'The triangle formed by u and v has area ' + norm(w) + '/2. The dot product u · v is ' + gamma(p*d) + '.'],
  };
}

function pointToSegment() {
  const A = anchor(), u = direction(), AB = scale(u,4), B = add(A,AB);
  const j = pick([-3,-2,-1,1,2,3,5,6,7]), t = j / 4;
  const offset = scale([u[1],-u[0],0],nonzero());
  const H = add(A,scale(u,j)), P = add(H,offset);
  const nearest = t < 0 ? A : t > 1 ? B : H;
  const location = t < 0 ? 't < 0，垂足落在 A 外侧，最近点是 A'
    : t > 1 ? 't > 1，垂足落在 B 外侧，最近点是 B' : '0 < t < 1，垂足 H 在线段上，它就是最近点';
  const points = 'A = ' + vec(A) + ', B = ' + vec(B) + ', P = ' + vec(P);
  const delta = sub(P,nearest);
  return {
    ...question('point-segment','point',2,'垂足在线段上吗',
      [points,'用 X = A + t(B − A) 表示直线 AB 上的点。'],
      [
        {...num('P 到直线 AB 的垂足对应哪个 t？',2,t,
          ['令 (P − X) · (B − A) = 0。代入 t = [(P − A) · (B − A)] / |B − A|² = '
            + gamma(dot(sub(P,A),AB)) + '/' + square(AB) + ' = ' + gamma(t) + '。']),
          en:'Find the parameter t of the perpendicular foot from P to the line AB.',step:'point-foot'},
        {...num('求 P 到有限线段 AB 的最短距离。',3,length(delta),
          ['线段上 0 ≤ t ≤ 1。本题 ' + location + '。',
            '从最近点指向 P 的向量为 ' + vec(delta) + '，取模得 ' + norm(delta) + '。'],norm(delta)),
          en:'Find the shortest distance from P to the finite segment AB.',step:'point-segment'},
      ],[A,B,P]),
    enTitle:'Does the perpendicular foot lie on the segment?',
    enGivens:[points,'Write a point on the line AB as X = A + t(B − A).'],
    scene:{mode:'point',data:{A,u:AB,P},note:'图画出的是整条直线和垂足 H。线段 AB 只对应参数 0 到 1。'},
  };
}

function reverseProjectionAxis() {
  const b = direction(), k = nonzero(), c = scale(b,-int(2,4));
  const a = add(scale(b,k),scale([b[1],-b[0],0],nonzero()));
  const signed = dot(a,c)/length(c), i = int(0,1);
  const vectors = 'a = ' + vec(a) + ', b = ' + vec(b) + ', c = ' + vec(c);
  return {
    ...question('project-reversed-axis','projection',2,'反转投影方向以后',
      [vectors,'先把 a 投影到 b 的方向，再考虑 c 的方向。'],
      [
        {...num('求 a 在 c 方向上的带符号标量投影。',2,signed,
          ['c 是 b 的负倍数，两个单位方向相反。',
            'a · c = ' + gamma(dot(a,c)) + '，除以 |c| 得 ' + gamma(dot(a,c)) + ' / ' + norm(c) + '。'],
          gamma(dot(a,c)) + ' / ' + norm(c)),en:'Find the signed scalar projection of a in the direction of c.',step:'projection-scalar'},
        {...num('求 a 在 c 上的向量投影的 ' + axes[i] + ' 分量。',2,k*b[i],
          ['用向量投影公式 [(a · c)/(c · c)]c，得到 ' + vec(scale(b,k)) + '。',
            '也可以直接投影到 b 上。同一条轴反向时，标量投影和单位向量同时变号，乘积保持相同。']),
          en:'Find the ' + axes[i] + '-component of the vector projection of a onto c.',step:'projection-vector'},
      ],[a,b,c,i]),
    enTitle:'Reversing the direction of projection',
    enGivens:[vectors,'Compare projecting a in the direction of b with projecting it in the direction of c.'],
    scene:{mode:'projection',data:{a,b:c},note:'图中作为投影方向的第二个向量对应题中的 c。'},
  };
}

function parallelPlaneGap() {
  const n = direction(), k = int(-5,5), h = nonzero(), m = pick([-3,-2,2,3]);
  const equations = [plane('Π₁',n,k),plane('Π₂',scale(n,m),m*(k+h))];
  return {
    ...question('plane-parallel-gap','planes',1,'平行平面的方程差了一个倍数',
      equations,
      [
        {...num('用 Π₁ 的法向量把 Π₂ 改写成 r · ' + vec(n) + ' = c，求 c。',2,k+h,
          ['Π₂ 的法向量是 Π₁ 法向量的 ' + gamma(m) + ' 倍。把等式两边同时除以 ' + gamma(m) + '，得 c = ' + gamma(k+h) + '。']),
          en:'Rewrite Π₂ as r · ' + vec(n) + ' = c using the normal of Π₁. Find c.',step:'plane-equation'},
        {...num('求两个平面之间的垂直距离。',2,Math.abs(h)/length(n),
          ['写成相同法向量后，两个常数项之差的绝对值是 ' + Math.abs(h) + '。',
            '沿单位法向量量距离，还要除以法向量长度 ' + norm(n) + '。'],Math.abs(h) + ' / ' + norm(n)),
          en:'Find the perpendicular distance between the two planes.',step:'plane-distance'},
      ],[n,k,h,m]),
    enTitle:'Parallel planes with differently scaled equations',enGivens:equations,
  };
}

function parallelLineGap() {
  const A = anchor(), u = direction(), v = scale(u,pick([-3,-2,2,3]));
  const shift = pick([-2,-1,0,0,1,2]);
  const perpendicular = scale([u[1],-u[0],0],shift);
  const B = add(add(A,scale(u,nonzero())),perpendicular);
  const relation = shift === 0 ? '重合' : '平行且不重合';
  const equations = pairGivens({A,B,u,v});
  return {
    ...question('skew-parallel-gap','skew',2,'方向成比例的两条直线',equations,[
      {...choices('两条直线的位置关系是？',2,relation,
        ['相交','异面','平行且不重合','重合'].filter(other => other !== relation),
        ['两个方向向量成比例。计算 (B − A) × u = ' + vec(cross(sub(B,A),u)) + '。',
          shift === 0 ? '结果为零，B 也在第一条线上，两条线重合。' : '结果非零，B 在第一条线外，两条直线平行且不重合。']),
        en:'Classify the two lines.',step:'line-relation'},
      {...num('求两条直线之间的最短距离。',3,length(perpendicular),
        ['在第二条线上取给定的点 B，将 B − A 沿 u 的分量减去。',
          '剩下的垂直分量为 ' + vec(perpendicular) + '，其长度为 ' + norm(perpendicular) + '。'],norm(perpendicular)),
        en:'Find the shortest distance between the two lines.',step:'point-distance'},
    ],[A,B,u,v]),
    enTitle:'When two line directions are proportional',enGivens:equations,
    scene:{mode:'skew',data:{A,B,u,v}},
  };
}

function movingPaths() {
  const C = anchor(), u = [nonzero(),nonzero(),0], v = [-u[1],u[0],0];
  const early = int(1,4), late = early + int(1,5);
  const [tP,tQ] = pick([[early,late],[late,early]]);
  const A = sub(C,scale(u,tP)), B = sub(C,scale(v,tQ));
  const paths = ['P(t) = ' + vec(A) + ' + t' + vec(u),'Q(t) = ' + vec(B) + ' + t' + vec(v)];
  const closest = (tP + tQ)/2;
  return {
    ...question('lines-same-clock','lines',3,'经过同一路口的两辆车',[
      '两辆车同时出发并沿直线匀速行驶。下式给出出发 t 分钟后的位置，t ≥ 0。',...paths,
    ],[
      {...num('两辆车经过路径交点的时间相差几分钟？',2,late-early,
        ['先让两辆车各用自己的参数。解 A + pu = B + qv，交点是 ' + vec(C) + '。',
          'P 在第 ' + tP + ' 分钟到达，Q 在第 ' + tQ + ' 分钟到达，时间差为 ' + (late-early) + ' 分钟。']),
        en:'How many minutes apart do the cars reach the crossing?',unit:'minutes',step:'line-intersection'},
      {...num('从出发起经过几分钟，两辆车在同一时刻的间距最小？',3,closest,
        ['以交点为参考，两车此刻的位移是 (t − ' + tP + ')u 和 (t − ' + tQ + ')v。',
          '因为 u · v = 0 且 |u|² = |v|² = ' + square(u) + '，间距平方等于 '
            + square(u) + '[(t − ' + tP + ')² + (t − ' + tQ + ')²]。',
          '这个二次式的顶点在两个到达时刻的中点 t = ' + closest + '，落在 t ≥ 0 内。']),
        en:'How many minutes after departure are the two cars closest to each other at the same instant?',unit:'minutes',step:'relative-motion'},
    ],[A,B,u,v]),
    enTitle:'Two cars at the same crossing',enGivens:[
      'Two cars start simultaneously and travel at constant velocities. Their positions t minutes after departure are given below, for t ≥ 0.',...paths,
    ],
    scene:{mode:'skew',data:{A,B,u,v},note:'图中显示两条完整路径及其交点。第二问要比较两辆车在同一时刻的位置。'},
  };
}

function normalAndPlaneAngles() {
  const A = anchor(), n = [nonzero(),nonzero(),0], w = [-n[1],n[0],0];
  const u = add(scale(n,nonzero()),scale(w,int(1,3))), k = dot(A,n);
  const product = dot(u,n);
  const beta = deg(Math.atan2(length(cross(u,n)),product));
  const theta = Math.abs(90-beta);
  const givens = [param('l',A,'t',u),plane('Π',n,k)];
  return {
    ...question('angle-directed-normal','angle',2,'法向量夹角与线面夹角',givens,[
      {...num('按题中给出的方向，求 u 与法向量 n 的夹角 β（0° 到 180°）。',2,beta,
        ['按题中给定的法向量 n = ' + vec(n) + ' 计算 u · n = ' + gamma(product) + '，保留符号。',
          'cos β = (u · n)/(|u||n|)。点积' + (product < 0 ? '为负，因此 β 是钝角。' : '为正，因此 β 是锐角。')],rounded(beta) + '°'),
        en:'Find the angle β between the printed direction u and normal n, from 0° to 180°.',unit:'angle',answerSymbol:'β',step:'dot-angle'},
      {...num('求直线 l 与平面 Π 的较小夹角 θ。',2,theta,
        ['平面与法向量垂直，因此 θ = |90° − β|。',
          '也可以直接代入 sin θ = |u · n|/(|u||n|)。'],rounded(theta) + '°'),
        en:'Find the smaller angle θ between l and plane Π.',unit:'angle',answerSymbol:'θ',step:'line-plane-angle'},
    ],[A,u,n,k]),
    enTitle:'Angle to a normal and angle to its plane',enGivens:givens,
    scene:{mode:'angle',data:{A,u,n,k},note:'θ 位于直线与平面之间。在图中选中 n，可以查看与题中法向量之间的 β。'},
  };
}

export const templates = {
  point:[pointFoot,pointReverse,pointParallel,pointToSegment],
  projection:[projectionSigned,projectionComponent,projectionReverse,reverseProjectionAxis],
  skew:[skewDistance,skewRelation,skewChange,parallelLineGap],
  common:[commonDirection,commonFeet,commonMidpoint],
  angle:[angleCalculation,angleRelation,angleReverse,normalAndPlaneAngles],
  lines:[lineCoordinates,linesIntersect,movingPaths],
  planes:[linePlaneMeeting,planeIntersection,planeMirror,planeNormals,triangleArea,parallelPlaneGap],
};

export function freshQuestion(skill,level,seen,templateUses,chosenTemplates,step,strict = false) {
  const available = skill ? templates[skill] : Object.values(templates).flat();
  const candidates = available.flatMap(generate => Array.from({length:4},generate))
    .filter(q => !seen.has(q.id) && (!strict || hasStep(q,step)));
  if (candidates.length) {
    const ranked = candidates.map(question => {
      const uses = templateUses.get(question.template) || 0;
      const priority = 5 * Math.abs(question.level - level) + 100 * Number(chosenTemplates.has(question.template))
        + Math.min(uses * 2,12) + (step && !hasStep(question,step) ? 38 : 0);
      return {question,priority,uses,tie:Math.random()};
    });
    ranked.sort((a,b) => a.priority - b.priority || a.uses - b.uses || a.tie - b.tie);
    return ranked[0].question;
  }
  for (let i = 0; i < 24; i++) {
    const candidate = pick(available)();
    if (!seen.has(candidate.id) && (!strict || hasStep(candidate,step))) return candidate;
  }
  return null;
}
