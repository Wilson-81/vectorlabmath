import { longChallengeQuestions } from './long-challenges.mjs';

export const challengeChapters = {
  algebra:'数与代数',
  functions:'函数',
  geometry:'几何与三角',
  probability:'统计与概率',
  calculus:'微积分',
};

const ib = (paper,label) => ({
  kind:'IB 真题改编',label,
  url:'https://sudostudy.com/past-papers/ib/dp/mathematics-analysis-and-approaches-hl/' + paper,
});
const math = content => '<math class="inline-math">' + content + '</math>';
const radical = radicand => math('<msqrt>' + radicand + '</msqrt>');
const root = n => radical('<mn>' + n + '</mn>');
const rootLinear = radical('<mrow><mn>1</mn><mo>+</mo><mn>5</mn><mi>x</mi></mrow>');
const rootN = radical('<mi>n</mi>');
const rootDifference = radical('<mrow><mn>3</mn><mo>−</mo><mi>k</mi></mrow>');
const inflectionRatio = math('<mi>r</mi><mo>=</mo><mfrac><mrow><msub><mi>x</mi><mi>B</mi></msub><mo>−</mo><msub><mi>x</mi><mi>A</mi></msub></mrow><mrow><msub><mi>x</mi><mi>C</mi></msub><mo>−</mo><msub><mi>x</mi><mi>B</mi></msub></mrow></mfrac>');
const part = (prompt,en,marks,value,answer,work) => ({prompt,en,marks,value,answer,work});
const probability = (...args) => ({...part(...args),unit:'probability'});

const shortChallengeQuestions = [
  {
    id:'challenge-root-midpoints',
    approach:'按圆周顺序取一个根和它逆时针的邻点。乘 i 正好转过 90°，因此只要算出这一条边的中点，其余中点也可以逐个旋转得到。取幂时，模决定大小，辐角决定结果能否落在正实轴上。',
    pitfall:'落在负实轴也有零虚部，但 2 的任何实数次幂都为正。辐角要回到 2π 的整数倍。',
    chapter:'algebra',topic:'复数 · 幂与辐角',title:'复根正方形的边中点',enTitle:'Midpoints of a square of complex roots',
    minutes:10,source:ib('w24-1','Nov 2024 · Paper 1 · Q12(e)'),
    givens:['把 z⁴ = 16i 的四个根按圆周顺序连成正方形。四条边的中点在复平面上都满足 w<sup>p</sup> = 2<sup>q</sup>，其中 p、q 是正整数。'],
    enGivens:['Join the four roots of z⁴ = 16i in cyclic order. The complex number w at each side midpoint satisfies w<sup>p</sup> = 2<sup>q</sup>, for positive integers p and q.'],
    hints:['相邻两个复根之比是 i。把第一个根与它的相邻根相加，再除以 2。',
      '其中一个中点的辐角是 3π/8。要得到正实数，乘上 p 后必须是 2π 的整数倍。'],
    parts:[
      part('求 p 的最小值。','Find the least possible p.',5,16,'16',[
        '取一个根 z₀ = 2e<sup>iπ/8</sup>。相邻的根是 iz₀，所以中点为 z₀(1+i)/2，模为 ' + root(2) + '，辐角为 3π/8。',
        '另外三个中点的辐角依次相差 π/2。因 3πp/8 必须是 2π 的倍数，所以 p 是 16 的倍数。取 p = 16 也符合另外三个中点。',
        '此时四个中点的 16 次幂都等于 2⁸，对应 q = 8。',
      ]),
    ],
  },
  {
    id:'challenge-complex-locus',
    approach:'同一个根要同时落在两条轨迹上。把两个条件都写成 x、y 的方程，会发现二次项相同；相减就把求两条曲线的交点变成了直线与圆相交。',
    pitfall:'代入后只找到了题目指定的两个根。用四根之和找系数前，还得利用实系数补上两个共轭根。',
    chapter:'algebra',topic:'复数 · 轨迹与共轭根',title:'两个复根决定三次项',enTitle:'Two complex roots and a quartic coefficient',
    minutes:11,source:ib('s25-1t3','May 2025 · Paper 1 TZ3 · Q12(c–d)'),
    givens:['实系数多项式 z⁴ + az³ + bz² + cz + d 有两个不同的根同时满足 |z − (2 + i)| = 3，且 (z + 4)/(z − 1) 的实部等于虚部。'],
    enGivens:['Two distinct roots of the real monic quartic z⁴ + az³ + bz² + cz + d satisfy |z − (2 + i)| = 3 and have equal real and imaginary parts in the quotient (z + 4)/(z − 1).'],
    hints:['设 z = x + yi。把分母有理化，和圆的方程比较。',
      '两式相减后只剩 x + y = 0。实系数多项式的其余根可以用共轭关系确定。'],
    parts:[
      part('求 a。','Find a.',6,-2,'−2',[
        '圆给出 x² + y² − 4x − 2y − 4 = 0。将商乘以分母的共轭，得到实部等于虚部的条件 x² + y² + 3x + 5y − 4 = 0。',
        '两式相减得 y = −x。代回得 (x − 2)(x + 1) = 0，所以两个根为 2 − 2i 和 −1 + i。',
        '另两个根是 2 + 2i 和 −1 − i。四根之和为 2，故 a = −2。',
      ]),
    ],
  },
  {
    id:'challenge-reciprocal-polynomial',
    approach:'从两端读系数都是 1、−2、k、−2、1。除以中间的 z²，就能把正负次幂配对。单位圆上 z = cos θ + i sin θ，1/z 是它的共轭，两者相加只剩 2cos θ。这样就能在实数区间上数根。',
    pitfall:'t = 2 时只有 z = 1，t = −2 时只有 z = −1。在区间内部才有上下对称的两个 z；两个 t 如果重合，也只数一次。',
    chapter:'algebra',topic:'复数 · 单位圆根的个数',title:'四次方程在单位圆上的根',enTitle:'A quartic with roots on the unit circle',
    minutes:12,source:ib('w24-3','Nov 2024 · Paper 3 · Q2 变式'),
    givens:['k 为整数。方程 z⁴ − 2z³ + kz² − 2z + 1 = 0 在单位圆 |z| = 1 上恰有两个不同的根。'],
    enGivens:['Let k be an integer. The equation z⁴ − 2z³ + kz² − 2z + 1 = 0 has exactly two distinct roots on |z| = 1.'],
    hints:['除以 z² 后，用 t = z + 1/z 降阶。在单位圆上 t 是实数。',
      '每个 −2 &lt; t &lt; 2 对应两个不同的 z，端点 t = ±2 各只对应一个。还要考虑 t 的重根。'],
    parts:[
      part('这样的 k 有多少个？','How many integers k have this property?',7,8,'8',[
        '除以 z²，得 t² − 2t + k − 2 = 0。两个 t 为 1 ± ' + rootDifference + '（k ≤ 3）。',
        '当 −6 &lt; k &lt; 2，只有较小的 t 在 (−2, 2) 内。从单位圆上的 t = 2cos θ 可知，这给两个 z。',
        '在 k = −6 和 k = 2 时分别有 1 和 3 个单位圆根。(2, 3) 内有 4 个。k = 3 时 t = 1 为重根，只给两个不同的 z。',
        '满足的整数是 −5 到 1（含端点），以及 3，共 8 个。',
      ]),
    ],
  },
  {
    id:'challenge-arccos-parameter',
    approach:'两个反余弦都随 x 增大而减小，所以先看共同定义域的最左端能达到多大。在 x = 0 时总和为 π，目标 5π/3 大于 π。若左端能达到或超过目标，连续性就保证途中有解。',
    pitfall:'k 大于 1 时，是 |kx| ≤ 1 先限制了 x。只检查 x = −1 会把定义域外的点算进去。',
    chapter:'functions',topic:'反三角函数 · 参数与值域',title:'反余弦方程什么时候有解',enTitle:'When does an arccos equation have a solution?',
    minutes:10,source:ib('s25-1t2','May 2025 · Paper 1 TZ2 · Q8(b) 变式'),
    givens:['设 k &gt; 0。在两个反余弦都有定义时，方程 arccos x + arccos(kx) = 5π/3 对某些 k 有实数解。'],
    enGivens:['Let k &gt; 0. For some values of k, arccos x + arccos(kx) = 5π/3 has a real solution in the common domain of both terms.'],
    hints:['先写出共同定义域。左侧在这个区间上严格递减。',
      '在左端点，有一个反余弦等于 π，另一个的输入是 −min(k, 1/k)。'],
    parts:[
      part('求所有可行 k 所成区间的长度。','Find the length of the interval of feasible values of k.',6,1.5,'3/2',[
        '设 a = min(1, 1/k)，定义域为 [−a,a]。左侧连续且递减，在 x = 0 时等于 π，所以有解恰当且仅当左端点的值至少为 5π/3。',
        '左端点的值是 π + arccos(−min(k,1/k))。因此 min(k,1/k) ≥ 1/2。',
        '这给 [1/2,2]，区间长度为 3/2。',
      ]),
    ],
  },
  {
    id:'challenge-rational-approximation',
    approach:'题目要求两条曲线在 0 附近吻合。逐次比较系数，常数项已经相同，两个未知数正好用一次项和二次项确定。再往后看三次项，才会看见第一次有差异。',
    pitfall:'最后求的是 F 减 R。先各自算出 x³ 的系数，再按这个顺序做减法。',
    chapter:'functions',topic:'函数逼近 · 系数匹配',title:'分式逼近的首个误差项',enTitle:'The first error in a rational approximation',
    minutes:11,source:ib('s25-1t2','May 2025 · Paper 1 TZ2 · Q11 变式'),
    givens:['F(x) = ' + rootLinear + '，R(x) = (1 + px)/(1 + qx)。取 p、q 使 F(x) 和 R(x) 的 Maclaurin 展开到 x² 项完全一致。'],
    enGivens:['Choose p and q so that the Maclaurin series of R(x) = (1 + px)/(1 + qx) and F(x) = ' + rootLinear + ' agree through the x² term.'],
    hints:['先比对一次项和二次项求 p−q 与 q。',
      '把 R(x) 写成 1 + (p−q)x/(1+qx)，三次项就只需要几何级数的二次项。'],
    parts:[
      part('求 F(x) − R(x) 的 x³ 项系数。','Find the coefficient of x³ in F(x) − R(x).',6,125/32,'125/32',[
        '根式的前四个系数为 1、5/2、−25/8、125/16。',
        'R(x) 的对应系数为 1、p−q、−q(p−q)、q²(p−q)。匹配得 p−q = 5/2、q = 5/4。',
        '因此 R(x) 的三次系数是 125/32，根式减去它得到 125/32。',
      ]),
    ],
  },
  {
    id:'challenge-phase-minimax',
    approach:'先固定 t，允许 x 变化。要证明所有 t 都躲不开某个高度，只需对每个 t 找到一个足够高的 x。下界建立以后，还要展示一个具体的 t，使整条曲线的最高点正好落在这里。',
    pitfall:'只算 t = 0 能求出一个候选值；其他相位会不会把最高点再压低，还需要对任意 t 的下界证明。',
    chapter:'geometry',topic:'三角函数 · 最值与相位',title:'怎样平移才能压低最高点',enTitle:'Choose the phase that minimizes the peak',
    minutes:15,source:{
      kind:'高考压轴改编',label:'2025 新高考全国Ⅰ卷 · 第 19 题 (3)',
      url:'https://cdn.zizzs.com/zixunzhan/2012-2025%E5%B9%B4%E5%85%A8%E5%9B%BD%E5%8D%B7%E9%AB%98%E8%80%83%E5%AF%BC%E6%95%B0%E5%A4%A7%E9%A2%98%E9%9B%86%E9%94%A61775186723230.pdf',
    },
    givens:['对实数 t，记 M(t) = maxₓ [5cos x − cos(5x+t)]，其中 x 遍历所有实数。'],
    enGivens:['For t real, let M(t) be the maximum of 5 cos x − cos(5x+t) over all real x.'],
    hints:['先找所有 M(t) 的共同下界，再找一个能取到下界的 t。',
      '让 x 在 [−π/6, π/6] 内变化。5x+t 扫过的区间长度正好等于 cos y &gt; −√3/2 的一个连续区间的长度。'],
    parts:[
      part('求 M(t) 的最小值。','Find the minimum of M(t).',8,3*Math.sqrt(3),'3' + root(3),[
        '取 x ∈ [−π/6,π/6]，有 cos x ≥ ' + root(3) + '/2。此时 5x+t 扫过长度为 5π/3 的闭区间。',
        'cos y &gt; −' + root(3) + '/2 的每段连续开区间都长 5π/3。它容不下同长的闭区间，所以总能取到 cos(5x+t) ≤ −' + root(3) + '/2。于是 M(t) ≥ 3' + root(3) + '。',
        '取 t = 0，令 c = cos x。用倍角公式得 5c − cos(5x) = 20c³ − 16c⁵。在 [−1,1] 上比较驻点和端点，最大值在 c = ' + root(3) + '/2 取得，为 3' + root(3) + '。',
      ]),
    ],
  },
  {
    id:'challenge-finite-segments',
    approach:'把两把尺子的读数分别记为 t、s，端点对应 0 和 1。先固定第一把尺子上的点。沿 CD 从 C 走向 D 时，y 和 z 两个方向的差都增大，所以最近点已锁定为 C。现在只剩一道点到线段的距离题。',
    pitfall:'投影先给出无限直线上的垂足。只有算出的 t 在 [0,1] 内，垂足才在线段 AB 上。',
    chapter:'geometry',topic:'空间向量 · 受约束的最短距离',title:'两条有限线段的最近点',enTitle:'Closest points of two finite segments',
    minutes:8,
    givens:['线段 AB 的端点为 A(0,0,0)、B(2,2,0)。线段 CD 的端点为 C(0,3,2)、D(0,4,3)。'],
    enGivens:['Segment AB has endpoints A(0,0,0) and B(2,2,0). Segment CD has endpoints C(0,3,2) and D(0,4,3).'],
    hints:['两个参数都只在 [0,1] 内。先固定 AB 上的一点，看 CD 上往哪个方向走距离会变大。',
      'CD 上每一点的 y、z 坐标都不小于 C 的对应坐标。再求 C 到 AB 的垂足。'],
    parts:[
      part('求两条线段之间的最短距离。','Find the shortest distance between the segments.',5,Math.sqrt(34)/2,root(34) + '/2',[
        '设 P = (2t,2t,0)、Q = (0,3+s,2+s)，其中 0 ≤ t,s ≤ 1。',
        '|PQ|² = (2t)² + (3+s−2t)² + (2+s)²。对固定的 t，后两项随 s 增大，所以最近的 Q 是 C。',
        '把 C 投影到 AB，得 t = [(0,3,2) · (2,2,0)]/8 = 3/4，垂足在 AB 内。此时 |PC|² = 17/2，故最短距离为 ' + root(34) + '/2。',
      ]),
    ],
  },
  {
    id:'challenge-boundary-probability',
    increments:{weights:[16,8,4,2,1],start:2},
    approach:'R₂ 是从 2 分开始反复玩，最终先到 5 分的概率。R₁ 回答的是同一个问题，只把起点改成 1 分。因此 R₂ − R₁ 衡量起点多 1 分带来的胜率变化。每轮加分的概率始终是 2/3。',
    pitfall:'从 2 到 5 虽然相差 3 分，但中间可以后退再前进。只算连续加 3 次分，会漏掉很多最终也到 5 的路径。',
    chapter:'probability',topic:'条件概率 · 状态递推',title:'先到 5 分还是先归零',enTitle:'Reach five points before zero',
    minutes:9,source:ib('s26-3t2','May 2026 · Paper 3 TZ2 · Q1 变式'),
    givens:['从 2 分开始。每轮独立地以 2/3 的概率加 1 分，否则减 1 分。到 0 或 5 分时停止。'],
    enGivens:['Start at 2 points. Each independent round adds 1 with probability 2/3 and otherwise subtracts 1. Stop upon reaching either 0 or 5.'],
    hints:['想象从 2 分出发，下一轮只可能变成 3 分或 1 分。分别用 R₃ 和 R₁ 代表从那以后获胜的概率，再按第一轮两种结果的概率加权。',
      '把式子移项，比较相邻起点的胜率差。先写 (R₁ − R₀) + (R₂ − R₁)，看看哪个数出现了两次、符号相反。'],
    parts:[
      probability('求先达到 5 分的概率。','Find the probability of reaching 5 first.',6,24/31,'24/31',[
        '从 0 分开始已经输了，R₀ = 0；从 5 分开始已经赢了，R₅ = 1。从 k 分走一步，再按所在位置继续玩，因此 Rₖ = (2/3)Rₖ₊₁ + (1/3)Rₖ₋₁。',
        '两边乘 3 得 3Rₖ = 2Rₖ₊₁ + Rₖ₋₁，移项得 2(Rₖ₊₁ − Rₖ) = Rₖ − Rₖ₋₁。每往右移动一格，新的胜率增量是前一格的一半。',
        '把最小的一格看作 1 份，倒着翻倍，五格增量从左至右就是 16、8、4、2、1 份。它们相加时中间各项抵消，只剩 R₅ − R₀ = 1。31 份合起来才是完整的 1。',
        '把起点从 0 改为 2，只需累计前两个增量。(R₁ − R₀) + (R₂ − R₁) = R₂ − R₀ = R₂。因此 R₂ = (16 + 8)/31 = 24/31。',
      ]),
    ],
  },
  {
    id:'challenge-circle-couples',
    approach:'先给座位确定一个参照方向，把旋转后的同一圈只数一次。再指定一对搭档相邻，把这两人捆成一个座位。这样能算出一个条件成立的排法，也能算两对、三对同时相邻的排法。',
    pitfall:'若一张座位表恰好有两对相邻，逐对扣除时它被扣了两次。加回两对同时相邻的交集，它对最终计数的贡献才回到零。',
    chapter:'probability',topic:'排列与概率 · 容斥',title:'圆桌上四对搭档',enTitle:'Four pairs around a circular table',
    minutes:10,
    givens:['8 个不同的人组成 4 对搭档，随机围坐在圆桌边。'],
    enGivens:['Eight distinct people, grouped into four pairs, take random seats around a circular table.'],
    hints:['先数至少有指定的 k 对搭档相邻的排法，每对可以捆成一个整体。',
      '从全部排法中减掉单对相邻，再补回双对相邻，继续交替加减。'],
    parts:[
      probability('求没有任何一对搭档相邻的概率。','Find the probability that no pair sits next to one another.',6,31/105,'31/105',[
        '忽略整体旋转，共有 7! 种排法。指定 k 对紧挨时，把每对捆起来，有 2<sup>k</sup>(7−k)! 种排法。',
        '容斥得到 7! − 4·2·6! + 6·4·5! − 4·8·4! + 16·3! = 1488 种。',
        '除以 7!，得到概率 31/105。',
      ]),
    ],
  },
  {
    id:'challenge-inflection-ratio',
    approach:'先用二阶导数定位 B 和 C，再把割线从四次函数中减掉。差函数的每一个零点都是交点。已经知道 B、C 两个零点，就能直接写出两个因式，把寻找 A、D 降为二次方程。',
    pitfall:'二阶导数等于零只给候选点。在这道题中 0 和 m/2 都是二阶导数的单根，左右确实变号。',
    chapter:'calculus',topic:'拐点 · 割线与多项式',title:'过两个拐点的直线',enTitle:'The secant through two inflection points',
    minutes:12,source:ib('s24-3t1','May 2024 · Paper 3 TZ1 · Q2(e–i)'),
    givens:['曲线 y = x⁴ − mx³ + nx（m &gt; 0）有两个拐点 B、C。过 B、C 的直线又与曲线交于 A、D，四点从左到右为 A、B、C、D。','设 ' + inflectionRatio + '。'],
    enGivens:['The quartic y = x⁴ − mx³ + nx, with m &gt; 0, has inflection points B and C. Their secant meets the curve again at A and D, with x<sub>A</sub> &lt; x<sub>B</sub> &lt; x<sub>C</sub> &lt; x<sub>D</sub>.','Let ' + inflectionRatio + '.'],
    hints:['先用二阶导数求出 B、C 的 x 坐标，并写出那条割线。',
      '令曲线和割线的 y 值相等。已知的两个交点能直接给交点方程的两个因式。'],
    parts:[
      part('求 r。','Find r.',7,(Math.sqrt(5)-1)/2,'(' + root(5) + ' − 1)/2',[
        '二阶导数为 6x(2x−m)，得 x<sub>B</sub> = 0、x<sub>C</sub> = m/2，两处二阶导数都变号。',
        '割线为 y = (n−m³/8)x。联立后得 x(x−m/2)(x²−mx/2−m²/4) = 0。',
        '最左根 x<sub>A</sub> = m(1−' + root(5) + ')/4，带入比值即得答案。m、n 均消掉。',
      ]),
    ],
  },
  {
    id:'challenge-symmetric-integral',
    approach:'把区间关于中点 π/4 对折。位置 x 与 π/2 − x 的分母相同，分子相加恰好是常数 π/2。这就是把同一个积分写两遍再相加能消去分子 x 的原因。',
    pitfall:'相加的左边是 2I。把右边常数 π/2 提出来以后，还要再除以 2。',
    chapter:'calculus',topic:'定积分 · 对称换元',title:'把带 x 的积分算成精确值',enTitle:'An exact weighted trigonometric integral',
    minutes:12,
    givens:['设 I = ∫<sub>0</sub><sup>π/2</sup> x/(2 + sin 2x) dx。'],
    enGivens:['Let I = ∫<sub>0</sub><sup>π/2</sup> x/(2 + sin 2x) dx.'],
    hints:['试把 x 换成 π/2 − x，再与原积分相加。',
      '处理剩下的积分时，先令 u = x − π/4，再令 t = tan u。'],
    parts:[
      part('求 I 的精确值。','Find the exact value of I.',7,Math.PI**2/(12*Math.sqrt(3)),'π²/(12' + root(3) + ')',[
        '因为 sin[2(π/2−x)] = sin 2x，两次积分相加得到 I = (π/4)J，其中 J = ∫<sub>0</sub><sup>π/2</sup> 1/(2+sin 2x) dx。',
        '令 u = x − π/4，再令 t = tan u。有 sin 2x = cos 2u = (1−t²)/(1+t²)，上下界化为 −1 和 1。',
        'J = ∫<sub>−1</sub><sup>1</sup> 1/(3+t²) dt = [arctan(t/' + root(3) + ')/' + root(3) + ']<sub>−1</sub><sup>1</sup> = π/(3' + root(3) + ')。',
        '乘回 π/4 得 I = π²/(12' + root(3) + ')。',
      ]),
    ],
  },
  {
    id:'challenge-cosine-limit',
    approach:'分母是 x⁴，因此先检查分子中低于四次的项能否消掉。为了从 n 个余弦因式凑出 x⁴，可以从一个因式取四次项，也可以从两个不同因式各取二次项。',
    pitfall:'第二种取法有 n(n−1)/2 种。漏掉它，既会丢掉一个四次项，也会算错极限。',
    chapter:'calculus',topic:'Maclaurin · 高阶抵消',title:'一个四阶极限里的指数',enTitle:'An unknown exponent in a fourth-order limit',
    minutes:9,source:ib('s25-1t1','May 2025 · Paper 1 TZ1 · Q12(e) 变式'),
    givens:['正整数 n 满足 lim<sub>x→0</sub> [(cos x)<sup>n</sup> − cos(' + rootN + ' x)]/x⁴ = 5/2。'],
    enGivens:['A positive integer n satisfies lim<sub>x→0</sub> [(cos x)<sup>n</sup> − cos(' + rootN + ' x)]/x⁴ = 5/2.'],
    hints:['两项展开后的 x² 系数相同，所以要展开到 x⁴。',
      '算 (cos x)<sup>n</sup> 的 x⁴ 项时，除了从一个因式取 x⁴，也要算从两个因式各取 x²。'],
    parts:[
      part('求 n。','Find n.',6,6,'6',[
        'cos x = 1 − x²/2 + x⁴/24 + O(x⁶)。所以 (cos x)<sup>n</sup> 的 x⁴ 系数是 n/24 + n(n−1)/8。',
        'cos(' + rootN + ' x) 的二次项相同，四次项系数是 n²/24。',
        '相减所得系数为 n(n−1)/12，所以 n(n−1) = 30。取正整数 n = 6。',
      ]),
    ],
  },
  {
    id:'challenge-recurrence-threshold',chapter:'algebra',topic:'递推数列 · 首次越过阈值',
    title:'哪一项第一次超过 11',enTitle:'Which term first exceeds 11?',minutes:6,
    givens:['设 a₁ = 2，且对所有正整数 n，aₙ₊₁ = (3/4)aₙ + 3。'],
    enGivens:['Let a₁ = 2 and aₙ₊₁ = (3/4)aₙ + 3 for every positive integer n.'],
    hints:['如果某一项等于 L，下一项也等于 L，L 必须满足什么方程？',
      '考察 L − aₙ。这个差每一步乘同一个数。寻找首次超过 11 的项时，检查相邻的两个整数下标。'],
    approach:'直接迭代时，各项既要乘又要加。把每项与不动点的差写出来，加上的常数就消掉了。这把递推式变成一个等比数列。',
    pitfall:'a₁ 对应零次迭代。又因为第九项非常接近 11，过早把它四舍五入可能看错越过阈值的那一步。',
    parts:[
      part('求满足 L = (3/4)L + 3 的不动点 L。','Find the fixed point L satisfying L = (3/4)L + 3.',2,12,'12',[
        '移项得到 L/4 = 3，所以 L = 12。']),
      part('求使 aₙ > 11 的最小正整数 n。','Find the smallest positive integer n for which aₙ > 11.',4,10,'10',[
        '12 − aₙ₊₁ = (3/4)(12 − aₙ)。初始差是 10，所以 aₙ = 12 − 10(3/4)ⁿ⁻¹。',
        '要让 aₙ > 11，需要 (3/4)ⁿ⁻¹ < 0.1。八次幂约为 0.100113，九次幂约为 0.075085。',
        '差值随 n 增大而减小。第九项仍低于 11，第十项首次超过 11。']),
    ],
  },
  {
    id:'challenge-inverse-branch',chapter:'functions',topic:'反函数 · 定义域与斜率',
    title:'反函数应该选哪个根',enTitle:'Which root belongs to the inverse?',minutes:6,
    givens:['f(x) = x + 4/x 的定义域是 x ≥ 2。在这个区间上 f 有反函数 g。'],
    enGivens:['Let f(x) = x + 4/x for x ≥ 2. On this domain f has inverse g.'],
    hints:['求 g(5) 时，先解 f(x) = 5，再检查两个候选值是否都在定义域内。',
      '从 f(g(y)) = y 出发，对 y 求导。特别注意 f′ 应该在哪一个点取值。'],
    approach:'把函数图像关于 y = x 反射，原图上的点 (x,5) 变为反函数上的点 (5,x)。同一对对应点的两条切线也互为反射，因此斜率互为倒数。',
    pitfall:'g′(5) 的倒数对应 f′(g(5))。把 5 直接代进 f′，取到的是原图上的另一个点。',
    parts:[
      part('求 g(5)。','Find g(5).',2,4,'4',[
        'x + 4/x = 5 给出 (x − 1)(x − 4) = 0。在 x ≥ 2 中只有 x = 4，所以 g(5) = 4。']),
      part('求 g′(5) 的精确值。','Find the exact value of g′(5).',3,4/3,'4/3',[
        'f′(x) = 1 − 4/x²，因此 f′(4) = 3/4。',
        '对 f(g(y)) = y 求导得到 f′(g(y))g′(y) = 1，故 g′(5) = 1/(3/4) = 4/3。']),
    ],
  },
  {
    id:'challenge-two-triangles',chapter:'geometry',topic:'正弦定理 · 两解情形',
    title:'同样的三条信息能拼出几个三角形',enTitle:'How many triangles fit the same measurements?',minutes:8,
    givens:['在三角形 ABC 中，边 a、b、c 分别与角 A、B、C 相对。已知 A = 30°，a = 7，b = 10。'],
    enGivens:['In triangle ABC, sides a, b and c are opposite angles A, B and C respectively. Given A = 30°, a = 7 and b = 10.'],
    hints:['正弦定理给出 sin B。同一个正弦值在 0° 到 180° 之间可能对应两个角；各自检查 A + B。',
      '用余弦定理从角 A 写出关于 c 的二次方程。两个可能边长的乘积可以从系数直接读出。'],
    approach:'正弦定理解释为什么会有两种形状。接着用余弦定理，把两种形状的第三边写成同一个方程的两个根，就能保留精确值。',
    pitfall:'计算器的 arcsin 只返回一个主值。补角能否组成三角形，要用内角和再检查一次。',
    parts:[
      part('共有多少个互不全等的三角形满足条件？','How many non-congruent triangles satisfy the conditions?',3,2,'2',[
        'sin B = 10sin 30°/7 = 5/7。锐角解约为 45.6°，补角约为 134.4°。',
        '两者分别加上 30° 都小于 180°，并且第三个角不同，所以有两个互不全等的三角形。']),
      part('求所有可能的边长 c 的乘积。','Find the product of all possible lengths of side c.',3,51,'51',[
        '余弦定理给 49 = 100 + c² − 20c cos 30°，即 c² − 10' + root(3) + 'c + 51 = 0。',
        '两个边长正好是二次方程的两个根。根的乘积为常数项除以首项系数，即 51。']),
    ],
  },
  {
    id:'challenge-bag-update',chapter:'probability',topic:'条件概率 · 不放回抽取',
    title:'看见两颗红球以后',enTitle:'After seeing two red balls',minutes:7,
    givens:['袋 A 有 3 红 1 蓝，袋 B 有 2 红 2 蓝。等概率选定一个袋子，此后始终从同一个袋子随机抽球，不放回。前两颗都是红球。'],
    enGivens:['Bag A contains 3 red balls and 1 blue ball. Bag B contains 2 red and 2 blue. Choose a bag with equal probability, then draw at random from that same bag without replacement. The first two balls are red.'],
    hints:['分别算从 A 连抽两红和从 B 连抽两红的概率。把各自结果乘上最初选中该袋的概率。',
      '已知两红后，把每个袋子里余下的两颗球写出来。两个袋子现在应当用什么权重？'],
    approach:'观测到两红会改变袋子是 A 或 B 的可信程度。先更新袋子的概率，再以这些概率为权重，预测第三次抽取。',
    pitfall:'抽前两个袋子各占一半。看到两红后，A 更能解释这个结果，继续用一半作权重会低估再抽到红球的概率。',
    parts:[
      probability('已知前两颗都是红球，求选中袋 A 的概率。','Given the two red balls, find the probability that bag A was selected.',3,3/4,'3/4',[
        '用 R₂ 表示前两颗均为红球。P(R₂ | A) = (3/4)(2/3) = 1/2；P(R₂ | B) = (2/4)(1/3) = 1/6。',
        '因此 P(A | R₂) = [(1/2)(1/2)] / [(1/2)(1/2) + (1/2)(1/6)] = 3/4。']),
      probability('仍然已知前两颗都是红球，求第三颗也是红球的概率。','Given the first two reds, find the probability that the third ball is also red.',3,3/8,'3/8',[
        '若选 A，余下 1 红 1 蓝，下一颗红球概率为 1/2。若选 B，余下 2 蓝，下一颗红球概率为 0。',
        '用更新后的袋子概率加权，得到 (3/4)(1/2) + (1/4)(0) = 3/8。']),
    ],
  },
  {
    id:'challenge-stationary-rise',chapter:'calculus',topic:'驻点 · 拐点与净变化',
    title:'水平切线处一定会掉头吗',enTitle:'Does a horizontal tangent always mean a turn?',minutes:8,
    givens:['曲线 y = f(x) 满足 f′(x) = (x + 1)(x − 2)²。'],
    enGivens:['A curve y = f(x) has derivative f′(x) = (x + 1)(x − 2)².'],
    hints:['先列出切线水平的两个位置。画 f′ 的符号表，再用 f″ 的符号判断凹凸性。',
      '两个驻点之间的高度差等于该区间上 f′ 的定积分。可以展开，也可以令 u = x + 1。'],
    approach:'导数的正负决定函数上升还是下降，二阶导数的正负决定曲线的凹凸性。分别检查这两件事，就能区分普通极值和水平拐点。',
    pitfall:'直接用两个端点的导数相减只会得到 0。求原函数的高度变化，需要把中间每一小段的斜率累加起来。',
    parts:[
      part('求水平拐点的 x 坐标。','Find the x-coordinate of the stationary point of inflection.',3,2,'2',[
        'f′ 在 −1 和 2 处为零。在 −1 左右，f′ 由负变正，因此那里是极小值。',
        '在 2 左右，f′ 都为正；而 f″(x) = 3x(x − 2) 在 2 处由负变正，所以 x = 2 是水平拐点。']),
      part('求从较左驻点到较右驻点，f(x) 的净增加量。','Find the net increase in f(x) from the left stationary point to the right one.',4,27/4,'27/4',[
        '所求为 f(2) − f(−1) = ∫<sub>−1</sub><sup>2</sup>(x + 1)(x − 2)² dx。',
        '令 u = x + 1，区间变为 [0,3]，被积函数为 u³ − 6u² + 9u。',
        '将 0 和 3 代入 u⁴/4 − 2u³ + 9u²/2，相减得到 27/4。']),
    ],
  },
  {
    id:'challenge-series-tail',chapter:'algebra',topic:'二项式展开 · 幂级数系数',
    title:'为什么后面的系数都一样',enTitle:'Why do the later coefficients agree?',minutes:7,
    givens:['在 |x| &lt; 1 时，把 (1 + 2x)⁴/(1 − x) 展开为 a₀ + a₁x + a₂x² + ⋯。'],
    enGivens:['For |x| &lt; 1, expand (1 + 2x)⁴/(1 − x) as a₀ + a₁x + a₂x² + ⋯.'],
    hints:['把 1/(1 − x) 展开为等比级数。要凑出 x²，分子中能取哪些项？',
      '分子最高只有四次。要凑出 x¹⁰，分子的每一项在等比级数里都能找到一个搭档。'],
    approach:'乘两个多项式时，贡献给同一项的两个指数相加必须等于目标次数。这里第二个因子的每项系数都是 1，所以只需确定分子里哪些系数能参与。',
    pitfall:'只读分子的 x² 系数会漏掉常数项与 x²、一次项与 x 的乘积。',
    parts:[
      part('求 a₂。','Find a₂.',3,33,'33',[
        '分子的前几项为 1 + 8x + 24x²。它们分别乘等比级数中的 x²、x、1。',
        '因此 a₂ = 1 + 8 + 24 = 33。']),
      part('求 a₁₀。','Find a₁₀.',3,81,'81',[
        '分子中从 x⁰ 到 x⁴ 的每一项都恰好贡献一次。所以 a₁₀ 等于分子全部系数的和。',
        '只在分子多项式中代 x = 1 求系数和，得 (1 + 2)⁴ = 81。这个理由适用于所有 n ≥ 4。']),
    ],
  },
  {
    id:'challenge-missing-input',chapter:'functions',topic:'复合函数 · 定义域',
    title:'约分后，图上的空点去了哪里',enTitle:'Tracking a hole through composition',minutes:5,
    givens:['定义 f(x) = (x² − 4)/(x − 2)，取它的自然定义域。再令 g(x) = f(f(f(x)))。'],
    enGivens:['Let f(x) = (x² − 4)/(x − 2) on its natural real domain. Define g(x) = f(f(f(x))).'],
    hints:['先把分子因式分解。新式子与原式相等时，x 需要满足什么条件？',
      '把三次输入依次写在纸上。只要其中一次输入为 2，整次复合就没有定义。'],
    approach:'画出 f 的直线并把原分母为零的点挖去。复合时，每经过一次 f 都要重新检查输入，前一步的输出可能正好落在空点上。',
    pitfall:'化简成 x + 6 可以算出 g 在有效输入处的值，但这个式子本身没有记录运算途中遇到的空点。',
    parts:[
      part('哪个实数不在 f 的值域内？','Which real number is missing from the range of f?',2,4,'4',[
        '当 x ≠ 2 时，f(x) = x + 2。输出 4 只能来自被排除的输入 2；其余任意 y 都有输入 x = y − 2。']),
      part('求所有使 g(x) 无定义的实数中最小的一个。','Find the smallest real input for which g(x) is undefined.',3,-2,'−2',[
        '三次送入 f 的数依次是 x、x + 2、x + 4，各自都须避开 2。',
        '这三步分别排除 2、0、−2。最小的是 −2；它先变成 0，再变成 2，第三次代入失败。']),
    ],
  },
  {
    id:'challenge-minor-segment',chapter:'geometry',topic:'圆的弓形 · 弦与面积',
    title:'一根弦截下多少面积',enTitle:'How much area does a chord cut off?',minutes:6,
    givens:['半径为 2 的圆中，弦 AB 的长度是 2' + root(3) + '。O 为圆心，取较小的圆心角 AOB。'],
    enGivens:['A chord AB of a circle of radius 2 has length 2' + root(3) + '. Let O be the centre and take the smaller angle AOB.'],
    hints:['把 O 连到弦中点。在所得的直角三角形中，半弦长对应哪个角？',
      '小弓形是小扇形减去三角形 AOB。写扇形面积公式前，先确认角度单位。'],
    approach:'一条从圆心到弦中点的垂线把等腰三角形分成两半。半角关系给出圆心角，接着用同一个角分别计算扇形面积和三角形面积。',
    pitfall:'代入扇形面积 r²θ/2 时，θ 用弧度。直接代入度数会把面积放大很多倍。',
    parts:[
      {...part('求较小的圆心角 AOB（度）。','Find the smaller central angle AOB in degrees.',2,120,'120°',[
        '半弦长为 ' + root(3) + '。若圆心角为 θ，则 sin(θ/2) = ' + root(3) + '/2。',
        '半角在 0° 到 90° 之间，于是 θ/2 = 60°，θ = 120°。']),unit:'angle'},
      part('求弦 AB 与小弧 AB 围成的面积，给出精确值。','Find the exact area enclosed by chord AB and the minor arc AB.',3,4*Math.PI/3-Math.sqrt(3),'4π/3 − ' + root(3),[
        '圆心角为 2π/3 弧度，扇形面积是 2² × (2π/3)/2 = 4π/3。',
        '三角形面积是 2 × 2 × sin(120°)/2 = ' + root(3) + '。相减得 4π/3 − ' + root(3) + '。']),
    ],
  },
  {
    id:'challenge-conditional-goals',chapter:'probability',topic:'二项分布 · 条件期望',
    title:'只看至少进一球的训练组',enTitle:'Keeping only sets with at least one goal',minutes:7,
    givens:['每组罚 4 个点球。各次独立，每球命中概率是 1/2。记 X 为一组的进球数。教练只保留 X ≥ 1 的组。'],
    enGivens:['Each set consists of four independent penalties with a scoring probability of 1/2 per shot. Let X be the number of goals. The coach keeps only sets with X ≥ 1.'],
    hints:['四次射门共有 16 种等可能的进失序列。保留条件删去了其中几种？',
      '删去的那一种序列贡献了多少个进球？再想想，算平均时分母发生了什么变化。'],
    approach:'可以把每个保留下来的进失序列看成一行。条件概率是符合要求的行数除以保留行数，条件期望是这些行的进球总数除以同一个分母。',
    pitfall:'四次射门在原模型中独立。已知至少进一球后，给保留组计算平均进球数时要换分母。',
    parts:[
      probability('在保留的组中，求恰好进两球的概率。','Given that a set is kept, find the probability of exactly two goals.',3,2/5,'2/5',[
        '剔除四球全失的序列后，还剩 15 种等可能的序列。恰进两球有 C(4,2) = 6 种，所以概率是 6/15 = 2/5。']),
      part('求保留组的条件期望 E(X | X ≥ 1)。','Find the conditional expectation E(X | X ≥ 1).',3,32/15,'32/15',[
        '在全部 16 种序列中，每个射门位置恰在 8 种序列中进球，共有 4 × 8 = 32 个进球。',
        '剔除全失的序列后，进球总数仍为 32，现在分给 15 组。条件期望为 32/15。']),
    ],
  },
  {
    id:'challenge-combined-variance',chapter:'probability',topic:'描述统计 · 合并两组数据',
    title:'合并两组记录后，方差是多少',enTitle:'Variance after combining two groups',minutes:8,
    givens:['甲组有 4 个观测值，均值为 8、方差为 4。乙组有 6 个观测值，均值为 13、方差为 9。这里的方差都用总体方差，即除以该组观测值个数。'],
    enGivens:['Group A has 4 observations with mean 8 and variance 4. Group B has 6 observations with mean 13 and variance 9. All variances are population variances, dividing by the number of observations in the group.'],
    hints:['先恢复两组数据各自的总和，再求 10 个值的均值。',
      '由方差 = 平方的均值 − 均值的平方，反求每组的平方和。两组平方和可以直接相加。'],
    approach:'合并后，离散程度既来自各组内部的差异，也来自两个组的均值相隔多远。用平方和计算，可以同时保留这两部分信息。',
    pitfall:'按人数平均两个方差只得到 7。这只计入了组内差异，还需要计入两组均值之间的差异。',
    parts:[
      part('求合并后 10 个观测值的均值。','Find the mean of all ten observations.',2,11,'11',[
        '总和为 4 × 8 + 6 × 13 = 110。合并均值为 110/10 = 11。']),
      part('求合并后的总体方差。','Find the population variance of the combined data.',4,13,'13',[
        '甲组平方和为 4(4 + 8²) = 272。乙组平方和为 6(9 + 13²) = 1068。',
        '合并后的平方均值为 (272 + 1068)/10 = 134。总体方差为 134 − 11² = 13。']),
    ],
  },
  {
    id:'challenge-washer-y',chapter:'calculus',topic:'旋转体 · 绕 y 轴的圆环截面',
    title:'绕 y 轴旋转，圆环中间的孔有多大',enTitle:'A washer with a hole about the y-axis',minutes:8,
    givens:['将第一象限中由 y = x² 与 y = 2x 围成的有限区域绕 y 轴旋转一周。'],
    enGivens:['The finite region enclosed by y = x² and y = 2x in the first quadrant is rotated through one full turn about the y-axis.'],
    hints:['水平切一刀，把两条边界都写成 x 关于 y 的式子。较大的 x 到 y 轴更远。',
      '每个圆环的面积是 π(R² − r²)。先求两曲线交点的 y 坐标，再用它们作积分上下限。'],
    approach:'固定一个高度 y，原区域在这一层占据一条水平线段。旋转时，线段两端到 y 轴的距离分别扫出内圆和外圆。把这些薄圆环的体积沿高度累加。',
    pitfall:'π(R − r)² 算的是另一个圆的面积。圆环需要用外圆面积 πR² 减去内圆面积 πr²。',
    parts:[
      part('在 y = 1 处，求水平截面的面积除以 π 的值。','At y = 1, find the horizontal cross-sectional area divided by π.',2,3/4,'3/4',[
        '这时抛物线给 x = 1，直线给 x = 1/2。外半径为 1，内半径为 1/2。',
        '截面面积除以 π 等于 1² − (1/2)² = 3/4。']),
      part('求整个旋转体的精确体积。','Find the exact volume of the solid.',4,8*Math.PI/3,'8π/3',[
        '交点由 x² = 2x 得到，分别是 (0,0) 和 (2,4)。在 0 ≤ y ≤ 4 时，外半径为 √y，内半径为 y/2。',
        '体积为 π∫<sub>0</sub><sup>4</sup>(y − y²/4) dy = π[y²/2 − y³/12] 从 0 到 4 的差。',
        '代入上下限得到 π(8 − 64/12) = 8π/3。']),
    ],
  },
].map(question => ({...question,level:3,template:question.id,skill:'challenge-' + question.chapter}));

export const challengeQuestions = [...shortChallengeQuestions,...longChallengeQuestions];
export const challengeById = new Map(challengeQuestions.map(question => [question.id,question]));
export const challengeFormat = question => question.parts.length > 2 ? 'long' : 'short';
