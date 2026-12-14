import { extraExamQuestions } from './extra-exams.mjs';

const root = n => '<math class="inline-math"><msqrt><mn>' + n + '</mn></msqrt></math>';

export const questions = [
  {
    id: 'ib-point', title: '从夹角到最短距离', topic: '点线距离', minutes: 6,
    source: {label:'May 2023 · Paper 1 TZ1 · Q12(a–c)',
      url:'https://www.freeexampapers.com/exam-papers/IB/Mathematics/Higher/2023-Jun/Mathematics_analysis_and_approaches_paper_1__TZ1_HL.pdf'},
    givens: ['两条直线在 P 相交，锐角为 60°。第一条直线 l₁ 的方向为 (1, 1, 0)，第二条经过 A。',
      '从 P 到 A 的向量为 (2t, 0, 3 + t)，其中 t > 0。'],
    parts: [
      {prompt:'求 t。', marks:2, value:3, answer:'t = 3',
        work:['用点积公式，cos 60° = 2t / (|(1, 1, 0)| · |(2t, 0, 3 + t)|)。',
          '平方并整理得 t² − 2t − 3 = 0。解得 t = 3 或 −1，取正根。']},
      {prompt:'求 A 到 l₁ 的最短距离。', marks:3, value:3*Math.sqrt(6),
        answer:'d = 3' + root(6) + ' ≈ 7.35',
        work:['t = 3 时，从 P 到 A 的向量是 (6, 0, 6)。',
          '它在 (1, 1, 0) 上的投影是 (3, 3, 0)。垂直分量 (3, −3, 6) 的长度是 ' + root(54) + '。']}
    ]
  },
  {
    id: 'ib-planes', title: '两平面的交线与距离', topic: '平面与距离', minutes: 7,
    source: {label:'May 2022 · Paper 1 TZ1 · Q11(b–c)',
      url:'https://sudostudy.com/past-papers/ib/dp/mathematics-analysis-and-approaches-hl/s22-1t1'},
    givens: ['Π₁: 2x − y + z = 4，Π₂: x − 2y + 3z = 5，Π₃: −9x + 3y − 2z = 32。',
      '令 l 为 Π₁ 与 Π₂ 的交线。点 P = (1, −2, 0) 在 l 上。'],
    parts: [
      {prompt:'选出 l 的一个方向向量。', marks:2, options:['(1, 1, 1)','(1, 5, 3)','(2, −1, 1)','(−9, 3, −2)'], value:1,
        answer:'(1, 5, 3)', work:['交线方向同时垂直于两平面的法向量。',
          '(2, −1, 1) × (1, −2, 3) = (−1, −5, −3)，取反得到 (1, 5, 3)。']},
      {prompt:'求 l 到 Π₃ 的最短距离。', marks:3, value:47/Math.sqrt(94),
        answer:'47 / ' + root(94) + ' ≈ 4.85',
        work:['(1, 5, 3) · (−9, 3, −2) = 0，且 P 不在 Π₃ 上，所以 l 平行于 Π₃。',
          '用 P 到 Π₃ 的距离。d = |−9(1) + 3(−2) − 2(0) − 32| / ' + root(94) + ' = 47 / ' + root(94) + '。']}
    ]
  },
  {
    id: 'ib-flight', title: '飞行方向与到达时间', topic: '直线夹角与交点', minutes: 7,
    source: {label:'May 2022 · Paper 2 TZ2 · Q11(c–d)',
      url:'https://dl.ibdocs.re/IB%20PAST%20PAPERS%20-%20SUBJECT/Group%205%20-%20Mathematics/Mathematics_analysis_and_approaches_HL/2022%20May%20Examination%20Session/Mathematics_analysis_and_approaches_paper_2__TZ2_HL.pdf#page=14'},
    givens: ['两条航迹的参数方程如下，参数分别是两架飞机自同一时刻起飞后经过的分钟数。',
      'A: r = (19, −1, 1) + t(−6, 2, 4)，B: r = (1, 0, 12) + s(4, 2, −2)。'],
    parts: [
      {prompt:'求两条航迹的锐角（度）。', marks:3,
        value:Math.acos(28/Math.sqrt(56*24))*180/Math.PI,
        answer:(Math.acos(28/Math.sqrt(56*24))*180/Math.PI).toFixed(2) + '°',
        work:['u · v = −28，|u| = ' + root(56) + '，|v| = ' + root(24) + '。',
          '求锐角用 cos θ = |u · v| / (|u| · |v|)，再取反余弦。']},
      {prompt:'两条航迹相交。两架飞机到达交点相差几分钟？', unit:'minutes', marks:3, value:.5,
        answer:'0.50 分钟', work:['令两条航迹的坐标对应相等。由 y 坐标得 s = t − 0.5。',
          '代入 x 坐标得 t = 2、s = 1.5。代回 z 坐标，两者都是 9。交点为 (7, 3, 9)，到达时间差为 0.50 分钟。']}
    ]
  },
  {
    id: 'ib-angle', title: '反求线面夹角', topic: '直线与平面夹角', minutes: 5,
    source: {label:'May 2023 · Paper 2 TZ1 · Q8',
      url:'https://satprep.co.in/wp-content/uploads/2020/10/AA_HL_PAPER_2-copy.pdf#page=10'},
    givens: ['一条直线的方向为 (1, 0, 0)。平面的法向量是 (cos α, sin α, ' + root(2) + ')。',
      '已知这条直线与平面的夹角恰好等于 α，且 0° &lt; α &lt; 90°。'],
    parts: [
      {prompt:'用线面夹角公式，选出满足条件的方程。', marks:2,
        options:['cos α = sin α / ' + root(3),'sin α = cos α / ' + root(3),'sin α = cos α','sin α = ' + root(3)], value:1,
        answer:'sin α = cos α / ' + root(3),
        work:['方向向量长度为 1，法向量长度为 ' + root(3) + '，两者的点积为 cos α。',
          '在给定范围内 cos α 为正，所以线面夹角公式给出 sin α = cos α / ' + root(3) + '。']},
      {prompt:'求 α（度）。', marks:2, value:30, answer:'30°',
        work:['两边除以 cos α 得 tan α = 1 / ' + root(3) + '。在给定范围内 α = 30°。']}
    ]
  },
  {
    id: 'skew-drill', title: '异面距离与共同垂线', topic: '异面直线距离', minutes: 5,
    givens: ['l₁: r = t(1, 1, 0)，l₂: r = (1, 2, 4) + s(0, 1, 1)。'],
    parts: [
      {prompt:'选出同时垂直于两条直线的非零方向向量。', marks:2,
        options:['(1, 1, 1)','(1, 0, 1)','(1, −1, 1)','(−1, 1, 1)'],value:2,
        answer:'(1, −1, 1)',work:['u × v = (1, 1, 0) × (0, 1, 1) = (1, −1, 1)。']},
      {prompt:'求两条直线的最短距离。', marks:3,value:Math.sqrt(3),
        answer:root(3)+' ≈ 1.73',work:['取 A = (0, 0, 0)、B = (1, 2, 4)，则 AB · n = 1 − 2 + 4 = 3。',
          'd = |AB · n| / |n| = 3 / ' + root(3) + ' = ' + root(3) + '。']}
    ]
  },
  {
    id: 'projection-drill', title: '带方向的投影', topic: '向量投影', minutes: 4,
    givens: ['a = (2, −3, 1)，b = (−1, 2, 2)。'],
    parts: [
      {prompt:'求 a 在 b 方向上的带符号标量投影。', marks:2,value:-2,answer:'−2',
        work:['a · b = −2 − 6 + 2 = −6，|b| = 3，所以标量投影为 −6/3 = −2。']},
      {prompt:'选出 a 在 b 方向上的向量投影。', marks:2,
        options:['(2/3, −4/3, −4/3)','(−2/3, 4/3, 4/3)','(2, −4, −4)','(−2, 4, 4)'],value:0,
        answer:'(2/3, −4/3, −4/3)',work:['b · b = 9，故投影为 (−6/9)b = (2/3, −4/3, −4/3)。']}
    ]
  }
];

const examMetadata = {
  'ib-point': ['point',2],
  'ib-planes': ['planes',3],
  'ib-flight': ['lines',2],
  'ib-angle': ['angle',3],
  'skew-drill': ['skew',1],
  'projection-drill': ['projection',1],
};
for (const q of questions) {
  [q.skill,q.level] = examMetadata[q.id];
  q.template = q.id;
}
questions.find(q => q.id === 'skew-drill').parts[0].skill = 'common';

questions.push(
  {
    id:'ib-parallel-2021', skill:'lines', level:2, topic:'平行直线距离',
    title:'平行直线之间的距离', minutes:6,
    source:{label:'May 2021 · Paper 1 TZ2 · Q8',
      url:'https://sudostudy.com/past-papers/ib/dp/mathematics-analysis-and-approaches-hl/s21-1t2'},
    givens:['l₁：r = (3, 2, −1) + t(2, −2, 2)。','l₂：r = (2, 0, 4) + s(1, −1, 1)。'],
    parts:[
      {prompt:'判断两条直线的位置关系。',marks:2,options:['重合','相交','异面','平行且不重合'],value:3,
        answer:'平行且不重合',work:['两个方向向量成比例。两线上起点之差 (−1, −2, 5) 与方向向量不成比例。']},
      {prompt:'求两条直线的最短距离。',skill:'point',marks:3,value:3*Math.sqrt(2),
        answer:'3'+root(2),work:['取两线起点连线向量 q = (−1, −2, 5) 和方向 u = (1, −1, 1)。',
          '垂直分量长度平方为 |q|² − (q · u)²/|u|² = 30 − 36/3 = 18。']},
    ],
  },
  {
    id:'ib-reflection-2023', skill:'planes', level:3, topic:'平面垂足与镜像',
    title:'先找垂足，再找镜像', minutes:7,
    source:{label:'Nov 2023 · Paper 2 TZ1 · Q12(c–d)',
      url:'https://sudostudy.com/past-papers/ib/dp/mathematics-analysis-and-approaches-hl/w23-2t1'},
    givens:['Π：2y − z = 7。点 B = (−3, 12, 2)。','过 B 沿 n = (0, 2, −1) 作直线 r = B + tn，与 Π 交于 C。'],
    parts:[
      {prompt:'求 C 对应的参数 t。',marks:2,value:-3,answer:'−3',
        work:['C = (−3, 12 + 2t, 2 − t)。代入平面得到 22 + 5t = 7，故 t = −3。']},
      {prompt:'求 B 到 Π 的距离。',marks:2,value:3*Math.sqrt(5),answer:'3'+root(5),
        work:['BC = −3n，取模得到 3|n|。']},
      {prompt:'求 B 关于 Π 对称的点的 z 坐标。',marks:2,value:8,answer:'8',
        work:['C 是 B 与镜像点的中点。C 的 z 坐标为 5，镜像点的 z 坐标为 2 × 5 − 2 = 8。']},
    ],
  },
  {
    id:'ib-cartesian-2025', skill:'lines', level:1, topic:'直线方程与交点',
    title:'把对称式转成向量式', minutes:5,
    source:{label:'May 2025 · Paper 1 TZ2 · Q2',
      url:'https://sudostudy.com/past-papers/ib/dp/mathematics-analysis-and-approaches-hl/s25-1t2'},
    givens:['l₁：(x − 1)/2 = (y + 2)/3 = z。','l₂：r = (0, 4, −8) + t(1, 0, 2)。'],
    parts:[
      {prompt:'选出 l₁ 的一个方向向量。',marks:2,options:['(1, −2, 0)','(2, 3, 1)','(2, 3, 0)','(1, 0, 2)'],value:1,
        answer:'(2, 3, 1)',work:['把 l₁ 的三个比值记作 s，得 x = 1 + 2s、y = −2 + 3s、z = s。']},
      {prompt:'求两线交点的 x 坐标。',marks:3,value:5,answer:'5',
        work:['比较 y 坐标得 −2 + 3s = 4，所以 s = 2。',
          '代入得 (5, 4, 2)。在 l₂ 取 t = 5 同样得到这个点。']},
    ],
  },
  {
    id:'ib-containing-plane-2025', skill:'planes', level:3, topic:'共面直线与法向量',
    title:'从两条相交直线确定平面',
    minutes:7, source:{label:'Nov 2025 · Paper 2 TZ1 · Q12(a–b, e–f)',
      url:'https://sudostudy.com/past-papers/ib/dp/mathematics-analysis-and-approaches-hl/w25-2t1'},
    givens:['l₁：r = (5, 4, 2) + s(1, −1, 1)。','l₂：(x + 1)/2 = y − 7 = (z + 5)/3。',
      '两直线所在的平面为 Π，它们交于 A。'],
    parts:[
      {prompt:'求 A 的 y 坐标。',skill:'lines',marks:2,value:8,answer:'8',
        work:['用两条直线的参数式联立。交点在 l₁ 取 s = −4，在 l₂ 的三个比值取 1，得到 A = (1, 8, −2)。']},
      {prompt:'把 Π 写成 4x + y − 3z = k，求 k。',marks:3,value:18,answer:'18',
        work:['(1, −1, 1) × (2, 1, 3) = (−4, −1, 3)，其反向也可作为法向量。',
          '代入 A 算出 k = 4 + 8 + 6 = 18。']},
      {prompt:'点 S = (−11, 5, 7) 在 r = A + γ(4, 1, −3) 上。求 γ。',skill:'common',marks:2,value:-3,answer:'−3',
        work:['AS = (−12, −3, 9) = −3(4, 1, −3)。这条线的方向同时垂直于 l₁ 和 l₂。']},
    ],
  },
);
questions.push(...extraExamQuestions);
for (const q of questions) q.template ??= q.id;

export const examQuestions = questions.filter(q => q.source);
export const legacyQuestions = questions.slice(0,6);
