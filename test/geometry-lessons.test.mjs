import assert from 'node:assert/strict';
import test from 'node:test';
import { solve, sub } from '../public/geometry.mjs';
import { rationalPoint, reduceRadical, reduceRatio } from '../public/lesson-math.mjs';
import { colors, makeScene } from '../public/scene.mjs';

test('preserves and simplifies the exact fractions used in the worked examples',() => {
  const A = [0,0,0], P = [3,1,2], u = [1,-2,-1];
  const t = reduceRatio(-1,6);
  assert.deepEqual(t,[-1,6]);
  assert.deepEqual(rationalPoint(A,u,t),{components:[-1,2,1],denominator:6});
  assert.deepEqual(rationalPoint(sub(A,P),u,t),{components:[-19,-4,-11],denominator:6});
  assert.deepEqual(reduceRatio(18,9),[2,1]);
  assert.deepEqual(reduceRadical(1,498,36),{coefficient:1,radicand:498,denominator:6});
  assert.deepEqual(reduceRadical(4,1,6),{coefficient:2,radicand:6,denominator:3});
  assert.deepEqual(reduceRadical(1,8,2),{coefficient:2,radicand:1,denominator:1});
  assert.deepEqual(reduceRadical(-5,1,5),{coefficient:-1,radicand:5,denominator:1});
  assert.deepEqual(reduceRadical(3,1,12),{coefficient:1,radicand:3,denominator:2});
  assert.equal(reduceRatio(1,0),null);
  assert.equal(reduceRadical(1,1,Number.MAX_SAFE_INTEGER + 1),null);
});

test('labels the common perpendicular, keeps its feet and right angles visible, and separates HK from AB',() => {
  const parameters = {A:[0,0,0],u:[1,1,0],B:[2,-1,3],v:[0,1,1]};
  const solution = solve('common',parameters);
  const scene = makeScene('common',parameters,solution);
  assert.deepEqual(scene.points.map(point => point.text),['B','H = A','K']);
  assert.deepEqual(scene.labels.filter(label => !label.focusOnly).map(label => label.text),['l₁ / u','l₂ / v','n','HK']);
  const segment = scene.paths.find(path => path.group === 'distance' && path.vertices.length === 2);
  assert.equal(segment.color,colors.gold);
  assert.deepEqual(segment.vertices,[solution.H,solution.K]);
  assert.equal(scene.paths.filter(path => path.group === 'distance' && path.vertices.length === 3 && !path.aux).length,2);
  assert.equal(scene.paths.filter(path => path.group === 'normal' && path.color === colors.purple && path.dash).length,2);
  assert.equal(scene.paths.find(path => path.group === 'ab').aux,true);

  const intersecting = {...parameters,A:[-2,0,0],B:[0,2,0]};
  const crossing = makeScene('common',intersecting,solve('common',intersecting));
  assert.equal(crossing.points.filter(point => point.text === 'H = K = B').length,1);
  assert.ok(!crossing.paths.some(path => path.group === 'distance'));
});

test('keeps the angle to the plane separate from the directed normal angle, including the endpoints',() => {
  for (const [u,n,theta,beta] of [
    [[1,-2,-1],[0,1,1],60,150], [[1,0,0],[0,0,1],0,90],
    [[0,0,1],[0,0,1],90,0], [[0,0,-1],[0,0,1],90,180],
  ]) {
    const data = {A:[0,0,0],u,n,k:0};
    const result = solve('angle',data);
    assert.ok(Math.abs(result.theta - theta) < 1e-7);
    assert.ok(Math.abs(result.beta - beta) < 1e-7);
    const scene = makeScene('angle',data,result);
    assert.ok(scene.labels.some(label => label.group === 'beta' && label.focusOnly && label.related === 'n'));
    assert.ok(scene.labels.some(label => label.group === 'angle' && label.text.includes('θ')));
    assert.ok(scene.paths.every(path => path.vertices.flat().every(Number.isFinite)));
  }
});
