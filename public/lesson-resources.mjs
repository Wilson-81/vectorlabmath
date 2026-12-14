const exams = 'https://www.examsolutions.net/tutorials/';
const bili = 'https://www.bilibili.com/video/';
const khan = 'https://www.khanacademy.org/math/';

// Each link opens the lesson on its publisher's own page.
const videos = {
  dot:['点积与对偶性','3Blue1Brown · B站官方双语','看一个向量怎样投影到另一个方向，以及负号从哪里来。',bili+'BV13s411t7fe/'],
  cross:['叉积的标准介绍','3Blue1Brown · B站官方双语','先看箭头的方向，再看为什么它的长度等于平行四边形的面积。',bili+'BV1js411t7qS/'],
  skew:['异面直线的最短距离','ExamSolutions · 英语','动画中找出同时垂直于两条线的线段，再跟一遍坐标例题。',exams+'shortest-distance-between-two-skew-lines/'],
  foot:['从原点到直线的垂足和最短距离','ExamSolutions · 英语','跟着例题设直线上的点，用垂直条件求出垂足。',exams+'vectors-closest-point-to-a-line-and-shortest-distance-origin/'],
  angle:['用空间向量求线面角','梁老师高中数学 · B站中文','配合图中的 θ 和 β，分清直线与平面的夹角、方向向量与法向量的夹角。',bili+'BV1MG411774Z/'],
  roots:['复数的 n 次方根','ExamSolutions · 英语','在复平面上看根如何等角分布，再把相邻两根连起来。',exams+'nth-roots-complex-number/'],
  locus:['复平面上的圆形轨迹','ExamSolutions · 英语','把复数的模看成距离，把模方程还原成圆。',exams+'loci-complex-plane-circle/'],
  inverse:['反三角函数及其图像','ExamSolutions · 英语','关注 arccos 的定义域、值域和单调性，再判断端点。',exams+'inverse-trigonometric-functions-arcsin-x-arccos-x-arctan-x/'],
  series:['微积分的本质 · 泰勒级数','3Blue1Brown · B站官方双语','观察多项式增加一项时，在展开点附近如何更贴近原函数。',bili+'BV1Gx411Y7cz/'],
  phase:['2025 新高考Ⅰ卷第 19 题第（3）问','高中数学秒杀大招 · B站中文','原题讲解。对照任意相位的下界和达到下界的具体相位。',bili+'BV13hMyzJE1x/'],
  walk:['Gambler’s Ruin · 首步分析','Harvard Stat 110 · 英语','看第 7 讲开头。先按第一步往上或往下分类，再写每个起点的胜率。','https://www.youtube.com/watch?v=PNrqCdslGi4'],
  counting:['容斥原理与错排','MIT OpenCourseWare · 英语','用错排例子看清楚为什么减去重复计数后还要加回交集。','https://ocw.mit.edu/courses/18-200-principles-of-discrete-applied-mathematics-spring-2024/resources/18200-lecture-3-version-2_mp4/'],
  inflection:['用二阶导数判断拐点','Khan Academy · 英语','找出二阶导数为零的位置，再检查两侧的凹凸性。','https://www.khanacademy.org/math/ap-calculus-ab/ab-diff-analytical-applications-new/ab-5-6b/v/inflection-points-algebraically'],
  symmetry:['定积分的对称换元','Prime Newtons · 英语','把 x 关于区间中点反射，观察两种写法相加时哪些项消去。','https://www.youtube.com/watch?v=hHY0bnMdevY'],
  recurrence:['求递推数列的极限','TLMaths · 英语','打开 5.04，看数列趋于稳定时，相邻两项满足什么方程。','https://www.tlmaths.com/home/legacy-a-level-maths-further-maths-2004/aqa-c2/5-sequences-series#:~:text=5.04%20Finding%20the%20Limit%20of%20a%20Sequence'],
  inverseSlope:['由原函数求反函数的导数','Khan Academy · 英语','留意取倒数之前，要先找到原函数上对应的点。','https://www.khanacademy.org/math/calculus-home/taking-derivatives-calc/v/derivatives-of-inverse-functions-implicit'],
  ambiguousSine:['正弦定理的两解情形','ExamSolutions · 英语','看 The Ambiguous Case 一节，对照锐角解和它的补角。',exams+'sine-rule/'],
  bayes:['用图形理解贝叶斯定理','3Blue1Brown · 英语','看观测到新证据后，原先的概率如何重新分配。','https://www.3blue1brown.com/lessons/bayes-theorem/'],
  binomialTerms:['二项式展开中某一项的系数','Khan Academy · 英语','先看如何定位分子中的某一项，再把它与等比级数中的项配对。',khan+'algebra-home/alg-polynomials/alg-binomial-theorem/v/coefficient-in-binomial-expansion'],
  holes:['有理函数图像上的空点','Khan Academy · 英语','约去公因式之后，检查原来的分母在哪里等于零。',khan+'get-ready-for-ap-calc/xa350bf684c056c5c%3Aget-ready-for-limits-and-continuity/xa350bf684c056c5c%3Adiscontinuities-of-rational-functions/v/discontinuities-of-rational-functions'],
  segmentArea:['弧、扇形与弓形','ExamSolutions · 英语','看 Area of a segment 一节，对照扇形、三角形与弓形的位置。',exams+'arcs-sectors-segments/'],
  shots:['多次投篮中恰好命中几次','Khan Academy · 英语','先跟一遍独立投篮的二项概率，再考虑题目筛掉了哪种结果。',khan+'ap-statistics/xfb5d8e68%3Aprobability-random-variables-and-probability-distributions/xfb5d8e68%3Athe-binomial-distribution/v/probability-of-making-2-shots-in-6-attempts'],
  variance:['从平方和推导方差公式','Khan Academy · 英语','看为什么方差等于平方的均值减去均值的平方，再分别恢复两组数据的平方和。',khan+'statistics-probability/summarizing-quantitative-data/variance-standard-deviation-population/v/statistics-alternate-variance-formulas'],
  washers:['圆环法与旋转轴','Khan Academy · 英语','观察截面垂直于旋转轴时，内、外半径如何决定截面积。',khan+'calculus-2/cs2-applications-of-integrals/cs2-volume-washer-method-revolving-around-x-and-y-axes/v/generalizing-the-washer-method'],
  closestTime:['两艘船何时相距最近','ThePhysics Guru · 英语','两艘船垂直航行。用同一个时间写出两个位置，再找距离的最小值。','https://www.youtube.com/watch?v=_R9bZ2ZCTOk'],
};

const byLesson = {
  skew:['skew','cross'], common:['skew','cross'], point:['foot','dot'], projection:['dot'], angle:['angle','dot'],
  'challenge-root-midpoints':['roots'], 'challenge-complex-locus':['locus'], 'challenge-reciprocal-polynomial':['roots'],
  'challenge-arccos-parameter':['inverse'], 'challenge-rational-approximation':['series'], 'challenge-phase-minimax':['phase'],
  'challenge-finite-segments':['foot'], 'challenge-boundary-probability':['walk'], 'challenge-circle-couples':['counting'],
  'challenge-inflection-ratio':['inflection'], 'challenge-symmetric-integral':['symmetry'], 'challenge-cosine-limit':['series'],
  'challenge-recurrence-threshold':['recurrence'], 'challenge-inverse-branch':['inverseSlope'],
  'challenge-two-triangles':['ambiguousSine'], 'challenge-bag-update':['bayes'], 'challenge-stationary-rise':['inflection'],
  'challenge-series-tail':['binomialTerms'], 'challenge-missing-input':['holes'], 'challenge-minor-segment':['segmentArea'],
  'challenge-conditional-goals':['shots'], 'challenge-combined-variance':['variance'], 'challenge-washer-y':['washers'],
  'skew-parallel-gap':['foot','dot'], 'lines-same-clock':['closestTime'], 'angle-directed-normal':['angle','dot'],
};

export function practiceVideoPanel(question,asHint = false) {
  const template = question.id.split('_')[0];
  return videoPanel(Object.hasOwn(byLesson,template) ? template : question.scene?.mode,asHint);
}

export function videoPanel(topic,asHint = false) {
  const entries = byLesson[topic];
  if (!entries) return null;
  const panel = document.createElement(asHint ? 'details' : 'section');
  panel.className = 'video-panel';
  const heading = document.createElement(asHint ? 'summary' : 'h3');
  heading.textContent = asHint ? '看视频提示（可能含解题步骤）' : '配套视频';
  panel.append(heading);
  const list = document.createElement('ul');
  for (const key of entries) {
    const [title,publisher,focus,url] = videos[key];
    const item = document.createElement('li');
    const source = document.createElement('small');
    source.textContent = publisher;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = title;
    link.setAttribute('aria-label',title + '，' + publisher + '，在新标签页观看');
    const note = document.createElement('p');
    note.textContent = focus;
    item.append(source,link,note);
    list.append(item);
  }
  panel.append(list);
  return panel;
}
