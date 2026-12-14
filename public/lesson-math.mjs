export function reduceRatio(numerator, denominator) {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator) || denominator === 0) return null;
  if (numerator === 0) return [0,1];
  let a = Math.abs(numerator);
  let b = Math.abs(denominator);
  while (b !== 0) [a,b] = [b,a % b];
  const sign = Math.sign(denominator);
  return [sign * numerator / a, sign * denominator / a];
}

function extractSquares(value) {
  let factor = 1;
  // Factor small squares promptly while users edit parameters. A remaining
  // large factor can stay inside the radical without changing the value.
  for (let k = 2; k <= 1000 && k * k <= value; k++) {
    const square = k * k;
    while (value % square === 0) {
      value /= square;
      factor *= k;
    }
  }
  const root = Math.trunc(Math.sqrt(value));
  return root * root === value ? [factor * root,1] : [factor,value];
}

// coefficient times the square root of numerator / denominator.
export function reduceRadical(coefficient, numerator, denominator) {
  const ratio = reduceRatio(numerator,denominator);
  if (!ratio || ratio[0] < 0 || !Number.isSafeInteger(coefficient)) return null;
  if (coefficient === 0 || ratio[0] === 0) return {coefficient:0,radicand:1,denominator:1};

  const [top,topRadical] = extractSquares(ratio[0]);
  const [bottom,bottomRadical] = extractSquares(ratio[1]);
  const radicand = topRadical * bottomRadical;
  const rational = reduceRatio(coefficient * top,bottom * bottomRadical);
  return rational && Number.isSafeInteger(radicand)
    ? {coefficient:rational[0],radicand,denominator:rational[1]}
    : null;
}

export function rationalPoint(base, direction, parameter) {
  if (!parameter) return null;
  const [numerator,denominator] = parameter;
  const offsets = direction.map(value => value * numerator);
  const origins = base.map(value => value * denominator);
  const components = origins.map((value,i) => value + offsets[i]);
  return [...origins,...offsets,...components].every(Number.isSafeInteger) ? {components,denominator} : null;
}
