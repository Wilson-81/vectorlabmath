const maximumLength = 80;
const numberPattern = /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
const superscripts = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const vulgarFraction = /([0-9０-９]+[ \t]*)?([¼½¾⅐-⅞])/gu;
const unitPattern = /\s*(?:\(\s*(°|deg(?:rees?)?|度|rad(?:ians?)?|弧度)\s*\)|(°|deg(?:rees?)?|度|rad(?:ians?)?|弧度))$/i;
const finite = value => {
  if (!Number.isFinite(value)) throw new Error('Undefined expression');
  return value;
};

export function isAngle(part = {}) {
  return part.unit === 'angle' || part.unit === 'radians' || /[（(]度[）)]/.test(part.prompt ?? '');
}

export function isProbability(part = {}) {
  if (part.unit) return part.unit === 'probability';
  // Earlier saved attempts stored the question text without a unit.
  return /^求.+的概率[。？]$|^Find the probability (?:of|that)\b/i.test(part.prompt ?? '');
}

export function isMinutes(part = {}) {
  if (part.unit) return part.unit === 'minutes';
  return /几分钟[？?]$|\bhow many minutes\b/i.test(part.prompt ?? '');
}

export function answerSymbol(part = {}) {
  if (Object.hasOwn(part,'answerSymbol')) return part.answerSymbol;
  return part.answer?.match(/^([a-zA-Zαβθ])\s*=/u)?.[1]
    ?? part.prompt?.match(/^(?:求\s*|Find\s+)([a-zA-Zαβθ])[。.?!？]$/u)?.[1];
}

function evaluateExpression(source) {
  const tokens = [];
  const lexer = /\s+|(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|(?:sqrt|√)|(?:pi|π)|[+*/^()-]/gy;
  let cursor = 0;
  while (cursor < source.length) {
    lexer.lastIndex = cursor;
    const next = lexer.exec(source);
    if (!next) throw new Error('Unknown symbol');
    cursor = lexer.lastIndex;
    if (next[0].trim()) tokens.push(next[0]);
  }
  let index = 0;
  const peek = () => tokens[index];
  const take = () => tokens[index++];
  const match = symbol => peek() === symbol && Boolean(take());
  const isPi = token => token === 'pi' || token === 'π';
  const isRoot = token => token === 'sqrt' || token === '√';

  function atom() {
    const token = take();
    if (token === '(') {
      const value = sum();
      if (!match(')')) throw new Error('Unclosed parentheses');
      return value;
    }
    if (isRoot(token)) return finite(Math.sqrt(atom()));
    if (isPi(token)) return Math.PI;
    if (numberPattern.test(token ?? '')) return finite(Number(token));
    throw new Error('Missing value');
  }

  function power() {
    const value = atom();
    return match('^') ? finite(value ** signed()) : value;
  }

  function signed() {
    if (match('+')) return signed();
    if (match('-')) return -signed();
    return power();
  }

  function product() {
    let value = signed();
    while (index < tokens.length) {
      const token = peek();
      if (match('/')) value = finite(value / signed());
      else if (match('*')) value = finite(value * signed());
      else if (token === '(' || isRoot(token) || isPi(token) ||
        (numberPattern.test(token) && tokens[index - 1] === ')')) value = finite(value * signed());
      else break;
    }
    return value;
  }

  function sum() {
    let value = product();
    while (peek() === '+' || peek() === '-') {
      const add = take() === '+';
      const other = product();
      value = finite(add ? value + other : value - other);
    }
    return value;
  }

  const value = sum();
  if (index !== tokens.length) throw new Error('Unexpected input');
  return {value,hasPi:tokens.some(isPi)};
}

function readAnswer(raw,part) {
  if (typeof raw !== 'string' || raw.length > maximumLength) return null;
  let source = raw.replace(vulgarFraction,(match,whole,fraction,offset) => {
    if (whole && /[.．]/.test(raw[offset - 1] ?? '')) return '?';
    return '(' + (whole ? whole.trim() + '+' : '') + fraction.normalize('NFKC') + ')';
  }).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g,match => '^' +
    [...match].map(digit => digit === '⁻' ? '-' : superscripts.indexOf(digit)).join(''))
    .normalize('NFKC').trim()
    .replace(/[−–]/g,'-').replace(/[÷∕⁄]/g,'/').replace(/[×·⋅]/g,'*');
  const equals = source.indexOf('=');
  if (equals !== -1) {
    if (source.slice(0,equals).trim() !== answerSymbol(part)) return null;
    source = source.slice(equals + 1).trim();
  }
  source = source.toLowerCase();
  const minutes = source.match(/\s*(?:分钟|分鐘|min(?:ute)?s?)$/u);
  if (minutes) {
    if (!isMinutes(part)) return null;
    source = source.slice(0,minutes.index).trim();
  }
  const unitMatch = source.match(unitPattern);
  const unit = unitMatch?.[1] ?? unitMatch?.[2];
  const angle = isAngle(part);
  if (unit && !angle) return null;
  if (unitMatch) source = source.slice(0,unitMatch.index).trim();
  if (source.endsWith('%')) {
    const percent = source.slice(0,-1).trim();
    if (!isProbability(part) || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(percent)) return null;
    const value = Number(percent) / 100;
    if (!Number.isFinite(value)) return null;
    const places = percent.split('.')[1]?.length ?? 0;
    return {value,rounding:.005 * 10 ** -places};
  }
  try {
    const {value,hasPi} = evaluateExpression(source);
    const expectsRadians = part.unit === 'radians';
    const radians = angle && (unit ? /rad|弧度/.test(unit) : expectsRadians || hasPi);
    const scale = radians === expectsRadians ? 1 : expectsRadians ? Math.PI / 180 : 180 / Math.PI;
    const decimal = source.match(/^[+-]?(?:\d+(?:\.(\d*))?|\.(\d+))$/);
    const places = (decimal?.[1] ?? decimal?.[2] ?? '').length;
    // A degree answer rounded to two places may be displayed as a whole number.
    const roundedInput = places > 0 || (decimal && angle && !radians);
    const rounding = roundedInput ? .5 * 10 ** -Math.max(2,places) : 0;
    return {value:finite(value * scale),rounding:rounding * scale};
  } catch {
    return null;
  }
}

export function numericAnswer(raw,part = {}) {
  return readAnswer(raw,part)?.value ?? NaN;
}

export function gradePart(part,raw) {
  if (typeof raw !== 'string' || !raw.trim()) return 'blank';
  if (part.options) return raw === String(part.value) ? 'correct' : 'incorrect';
  const input = readAnswer(raw,part);
  if (!input) return 'invalid';
  if (isProbability(part) && (input.value < 0 || input.value > 1)) return 'incorrect';
  const epsilon = 16 * Number.EPSILON * Math.max(1,Math.abs(part.value));
  return Math.abs(input.value - part.value) <= input.rounding + epsilon ? 'correct' : 'incorrect';
}
