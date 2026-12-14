const plain = line => line.replaceAll('：',':').replaceAll('，',', ').replaceAll('。','.');
const axisIn = prompt => prompt.match(/ [xyz] /)?.[0].trim() ?? 'x';

const generated = {
  'point-foot':[
    'Finding the foot of a perpendicular',
    ([line]) => [line[0].replace('直线 l','Line l'),plain(line[1].replace('点 P','Point P').replace('。垂足为 H。','. Let H be the foot of the perpendicular.'))],
    ['Find the parameter t at H.','Find the distance from P to l.'],
  ],
  'point-reverse':[
    'Recovering a point from its perpendicular foot',
    ([line]) => [plain(line[0].replace('直线 l','Line l')),plain(line[1].replace('点 P','Point P').replace(' 的垂足是',' has perpendicular foot'))],
    ['Find p.','Find the distance from P to l.'],
  ],
  'point-parallel':[
    'Distance after a parallel translation',
    ([line]) => line.map(text => plain(text.replace('直线 l','Line l'))),
    ['Compare the distances of P and Q from l.','Find the distance from Q to l.'],
  ],
  'project-signed':[
    'The sign of a projection',
    ([line]) => line.map(plain),
    ['Find the signed scalar projection of a onto b.','How is the projected vector oriented relative to b?'],
  ],
  'project-vector':[
    'A component of the vector projection',
    ([line]) => [plain(line[0].replace('设 a 在 b 上的向量投影是 kb。','Let the vector projection of a onto b be kb.'))],
    ['Find k.',prompt => 'Find the ' + axisIn(prompt) + '-component of the projected vector.'],
  ],
  'project-reverse':[
    'Recovering a vector from its projection',
    ([line]) => [plain(line[0]),plain(line[1].replace('a 在 b 上的向量投影为','The vector projection of a onto b is'))],
    ['Find p.','Find the length of the component of a perpendicular to b.'],
  ],
  'skew-distance':[
    'Distance between two skew lines',
    ([line]) => line.map(plain),
    ['Let n = u × v, where u and v are the two direction vectors. Find the z-component of n.','Find the shortest distance between the lines.'],
  ],
  'skew-relation':[
    'Do the two lines meet?',
    ([line]) => line.map(plain),
    ['Classify the two lines.','Find the shortest distance between the lines.'],
  ],
  'skew-change':[
    'Moving a line until it intersects another',
    ([line,question]) => [plain(line[0]),plain(line[1]),'Let A and C be the given points on l₁ and l₂. Translate l₂ by k along the ' + 'xyz'[Number(question.id.split('_').at(-1))] + '-axis.'],
    ['Find the distance between the lines before the translation.','Find k so the lines intersect.'],
  ],
  'common-direction':[
    'Direction of the common perpendicular',
    ([line]) => line.map(plain),
    ['Select a direction vector for the common perpendicular.','Find its dot product with the direction vector of l₂.'],
  ],
  'common-feet':[
    'Finding both perpendicular feet',
    ([line]) => [plain(line[0]),plain(line[1]),'The common perpendicular meets l₁ at H and l₂ at K.'],
    ['Find t at H.','Find s at K.'],
  ],
  'common-mid':[
    'Midpoint of the common perpendicular segment',
    ([line]) => [plain(line[0]),plain(line[1]),'The common perpendicular meets l₁ at H and l₂ at K. Let M be the midpoint of HK.'],
    [prompt => 'Find the ' + axisIn(prompt) + '-coordinate of H.',prompt => 'Find the ' + axisIn(prompt) + '-coordinate of M.'],
  ],
  'angle-calc':[
    'Using a dot product to find a line–plane angle',
    ([line]) => [plain(line[0].replace('直线方向','The direction vector is')),plain(line[1].replace('平面 Π','Plane Π'))],
    ['Find u · n, where n is the normal to Π.','Find the angle θ between the line and Π.'],
  ],
  'angle-relation':[
    'The position and angle of a line relative to a plane',
    ([line]) => line.map(plain),
    ['Describe the relationship between l and Π.','Find the angle between the line and the plane.'],
  ],
  'angle-reverse':[
    'Making the line parallel to a plane',
    ([line]) => [plain(line[0].replace('直线 l 过','Line l passes through').replace('，方向',' and has direction')),plain(line[1])],
    ['Find p when the line–plane angle is 0°.','Find the distance from a point on l to Π for this value of p.'],
  ],
  'lines-intersect':[
    'Finding an intersection from parameters',
    ([line]) => line.map(plain),
    ['The lines intersect. Find the parameter t at the intersection on l₁.','Find the smaller angle between the lines.'],
  ],
  'planes-intersection':[
    'Direction of the intersection of two planes',
    ([line]) => [...line.slice(0,3).map(plain),plain(line[3].replace('令 l 是 Π₁ 和 Π₂ 的交线，','Let l be the intersection of Π₁ and Π₂. ').replace(' 在 l 上',' lies on l'))],
    [prompt => 'Find the ' + axisIn(prompt) + '-component of n₁ × n₂, using the normals as printed.','Find the shortest distance from l to Π₃.'],
  ],
};

const previousExams = {
  'ib-point':[
    'From an angle to a shortest distance',
    ['Lines l₁ and l₂ meet at P and their acute angle is 60°. A direction vector of l₁ is (1, 1, 0). Point A lies on l₂.',
      'The vector PA is (2t, 0, 3 + t), with t > 0.'],
    ['Find t.','Find the shortest distance from A to l₁.'],
  ],
  'ib-planes':[
    'An intersection line and its distance from a plane',
    ['Π₁: 2x − y + z = 4, Π₂: x − 2y + 3z = 5, Π₃: −9x + 3y − 2z = 32.',
      'Let l be the intersection of Π₁ and Π₂. Point P = (1, −2, 0) is on l.'],
    ['Select a direction vector for l.','Find the shortest distance from l to Π₃.'],
  ],
  'ib-flight':[
    'Flight directions and arrival times',
    ['The equations describe two flight paths. The two parameters measure minutes from a common start time.',
      'A: r = (19, −1, 1) + t(−6, 2, 4), B: r = (1, 0, 12) + s(4, 2, −2).'],
    ['Find the acute angle between the flight paths.','The paths meet. How many minutes apart do the aircraft reach the intersection?'],
  ],
  'ib-angle':[
    'An angle determined by the plane normal',
    ['The direction vector is (1, 0, 0). The normal to the plane is (cos α, sin α, <math class="inline-math"><msqrt><mn>2</mn></msqrt></math>).',
      'The angle between the line and the plane is α, with 0° &lt; α &lt; 90°.'],
    ['Select the equation that gives the line–plane angle.','Find α.'],
  ],
  'ib-parallel-2021':[
    'Distance between parallel lines',
    ['l₁: r = (3, 2, −1) + t(2, −2, 2).','l₂: r = (2, 0, 4) + s(1, −1, 1).'],
    ['Classify the two lines.','Find the shortest distance between the lines.'],
  ],
  'ib-reflection-2023':[
    'A perpendicular foot and a reflection',
    ['Π: 2y − z = 7. Point B is (−3, 12, 2).','The line r = B + t(0, 2, −1) meets Π at C.'],
    ['Find the parameter t at C.','Find the distance from B to Π.','Find the z-coordinate of the reflection of B in Π.'],
  ],
  'ib-cartesian-2025':[
    'From Cartesian to vector form',
    ['l₁: (x − 1)/2 = (y + 2)/3 = z.','l₂: r = (0, 4, −8) + t(1, 0, 2).'],
    ['Select a direction vector for l₁.','Find the x-coordinate of the intersection.'],
  ],
  'ib-containing-plane-2025':[
    'A plane containing two intersecting lines',
    ['l₁: r = (5, 4, 2) + s(1, −1, 1).','l₂: (x + 1)/2 = y − 7 = (z + 5)/3.',
      'The lines lie in plane Π and meet at A.'],
    ['Find the y-coordinate of A.','Write Π as 4x + y − 3z = k and find k.',
      'Point S = (−11, 5, 7) lies on r = A + γ(4, 1, −3). Find γ.'],
  ],
  'skew-drill':[
    'Skew lines and a common perpendicular',
    ['l₁: r = t(1, 1, 0), l₂: r = (1, 2, 4) + s(0, 1, 1).'],
    ['Select a non-zero vector perpendicular to both lines.','Find the shortest distance between the lines.'],
  ],
  'projection-drill':[
    'The orientation of a projection',
    ['a = (2, −3, 1), b = (−1, 2, 2).'],
    ['Find the signed scalar projection of a onto b.','Select the vector projection of a onto b.'],
  ],
};

const optionsEnglish = {
  '同向':'Same direction','反向':'Opposite direction','零向量':'Zero vector',
  '两者相等':'Equal distances','P 较近':'P is closer','Q 较近':'Q is closer',
  '相交':'Intersecting','异面':'Skew','平行且不重合':'Distinct parallel lines','重合':'Coincident',
  '直线在平面内':'The line lies in the plane',
  '直线与平面平行且无交点':'The line is parallel to the plane with no intersection',
  '直线垂直于平面':'The line is perpendicular to the plane',
  '直线斜交于平面':'The line meets the plane obliquely',
};

export function localizedQuestion(question,language) {
  if (language !== 'en') return question;
  const [title,givens,prompts] = previousExams[question.id] ?? generated[question.template] ?? [];
  return {
    ...question,
    title:question.enTitle ?? title ?? question.title,
    givens:question.enGivens ?? (typeof givens === 'function' ? givens([question.givens,question]) : givens) ?? question.givens,
    parts:question.parts.map((part,i) => {
      const translated = prompts?.[i];
      return {
        ...part,prompt:part.en ?? (typeof translated === 'function' ? translated(part.prompt) : translated) ?? part.prompt,
        ...(part.options && {options:part.options.map(option => optionsEnglish[option] ?? option)}),
        ...(part.checkpoint && {checkpoint:{...part.checkpoint,prompt:part.checkpoint.en ?? part.checkpoint.prompt}}),
      };
    }),
  };
}
