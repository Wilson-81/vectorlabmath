import { cross } from './geometry.mjs';

export const stepNames = {
  'point-foot':'找垂足参数',
  'point-distance':'计算点线距离',
  'point-segment':'判断线段上的最近点',
  'point-perpendicular':'建立垂直条件',
  'projection-scalar':'求带符号标量投影',
  'projection-sign':'判断投影方向',
  'projection-vector':'求向量投影',
  'projection-residual':'求垂直分量',
  'common-direction':'求公共垂直方向',
  'common-feet':'联立求两个垂足',
  'common-midpoint':'求垂线段中点',
  'triple-product':'算三重积',
  'line-relation':'判别两线关系',
  'skew-distance':'投影求异面距离',
  'skew-move':'反求两线相交参数',
  'plane-dot':'方向向量与法向量点积',
  'line-plane-angle':'求线面夹角',
  'line-plane-relation':'判别线面位置',
  'line-plane-intersection':'联立求线面交点',
  'plane-distance':'沿法向量求到平面的距离',
  'dot-angle':'用点积求夹角或垂直条件',
  'line-intersection':'联立求两直线交点',
  'relative-motion':'求同一时刻的最近距离或时间',
  'line-direction':'提取直线方向',
  'plane-equation':'写平面方程',
  'plane-intersection':'求平面的公共交线',
  'plane-angle':'用法向量求平面夹角',
  'plane-reflection':'求平面镜像',
  'cross-area':'用叉乘求面积',
  'cross-identity':'用点积和叉乘反求向量长度',
  'vertex-parameter':'反求顶点参数',
};

const byTemplate = {
  'point-foot':['point-foot','point-distance'],
  'point-reverse':['point-perpendicular','point-distance'],
  'point-parallel':['point-perpendicular','point-distance'],
  'project-signed':['projection-scalar','projection-sign'],
  'project-vector':['projection-vector','projection-vector'],
  'project-reverse':['projection-vector','projection-residual'],
  'skew-distance':['common-direction','skew-distance'],
  'skew-relation':['line-relation','skew-distance'],
  'skew-change':['skew-distance','skew-move'],
  'common-direction':['common-direction','point-perpendicular'],
  'common-feet':['common-feet','common-feet'],
  'common-mid':['common-feet','common-midpoint'],
  'angle-calc':['plane-dot','line-plane-angle'],
  'angle-relation':['line-plane-relation','line-plane-angle'],
  'angle-reverse':['line-plane-relation','plane-distance'],
  'lines-intersect':['line-intersection','dot-angle'],
  'planes-intersection':['plane-intersection','plane-distance'],
  'ib-point':['dot-angle','point-distance'],
  'ib-planes':['plane-intersection','plane-distance'],
  'ib-flight':['dot-angle','line-intersection'],
  'ib-angle':['line-plane-angle','line-plane-angle'],
  'skew-drill':['common-direction','skew-distance'],
  'projection-drill':['projection-scalar','projection-vector'],
  'ib-parallel-2021':['line-relation','point-distance'],
  'ib-reflection-2023':['line-plane-intersection','plane-distance','plane-reflection'],
  'ib-cartesian-2025':['line-direction','line-intersection'],
  'ib-containing-plane-2025':['line-intersection','plane-equation','line-plane-intersection'],
};

export function stepFor(question,index) {
  return question.parts[index].step ?? byTemplate[question.template ?? question.id]?.[index];
}

export function hasStep(question,step) {
  return question.parts.some((part,index) => stepFor(question,index) === step || part.checkpoint?.step === step);
}

const knownScenes = {
  'ib-point':{mode:'point',data:{A:[0,0,0],u:[1,1,0],P:[6,0,6]},note:'把 P 作为参考原点，用求得的 PA 作图。图中的 P 对应题中的 A。'},
  'ib-planes':{mode:'angle',data:{A:[1,-2,0],u:[1,5,3],n:[-9,3,-2],k:32},note:'图中的直线是 Π₁ 与 Π₂ 的交线，绿色平面对应 Π₃。'},
  'ib-reflection-2023':{mode:'angle',data:{A:[-3,12,2],u:[0,2,-1],n:[0,2,-1],k:7},note:'图中的 T 对应题中的垂足 C。'},
  'ib-flight':{mode:'skew',data:{A:[19,-1,1],u:[-6,2,4],B:[1,0,12],v:[4,2,-2]}},
  'ib-angle':{mode:'angle',data:{A:[0,0,0],u:[1,0,0],n:[Math.sqrt(3)/2,1/2,Math.sqrt(2)],k:0},note:'代入求得的 α = 30°，平面取经过原点。'},
  'skew-drill':{mode:'skew',data:{A:[0,0,0],u:[1,1,0],B:[1,2,4],v:[0,1,1]}},
  'projection-drill':{mode:'projection',data:{a:[2,-3,1],b:[-1,2,2]}},
  'ib-parallel-2021':{mode:'skew',data:{A:[3,2,-1],u:[2,-2,2],B:[2,0,4],v:[1,-1,1]}},
  'ib-cartesian-2025':{mode:'skew',data:{A:[1,-2,0],u:[2,3,1],B:[0,4,-8],v:[1,0,2]}},
  'ib-containing-plane-2025':{mode:'common',data:{A:[5,4,2],u:[1,-1,1],B:[-1,7,-5],v:[2,1,3]}},
};

export function sceneFor(question) {
  if (question.scene) return question.scene;
  if (knownScenes[question.id]) return knownScenes[question.id];
  const [template,...raw] = question.id.split('_');
  if (!raw.length || !Object.hasOwn(byTemplate,template)) return null;
  const v = raw.map(Number);
  const [a,b,c,d] = [v.slice(0,3),v.slice(3,6),v.slice(6,9),v.slice(9,12)];
  if (template.startsWith('skew-') || template.startsWith('common-') || template === 'lines-intersect') {
    return {mode:template.startsWith('common-') ? 'common' : 'skew',data:{A:a,B:b,u:c,v:d}};
  }
  if (template.startsWith('point-')) {
    const P = template === 'point-reverse' ? [question.parts[0].value,v[9],v[10]] : template === 'point-parallel' ? d : c;
    return {mode:'point',data:{A:a,u:b,P},note:template === 'point-parallel' ? '图中的 P 对应题中的 Q。' : ''};
  }
  if (template.startsWith('project-')) {
    if (template !== 'project-reverse') return {mode:'projection',data:{a,b}};
    return {mode:'projection',data:{a:[question.parts[0].value,v[4],v[5]],b:a}};
  }
  if (template === 'angle-calc') return {mode:'angle',data:{A:[0,0,0],u:a,n:b,k:v[6]},note:'取过原点的代表直线来画夹角。'};
  if (template === 'angle-reverse') {
    return {mode:'angle',data:{A:a,u:b.map(value => Number.isNaN(value) ? question.parts[0].value : value),n:c,k:v[9]}};
  }
  if (template === 'angle-relation') return {mode:'angle',data:{A:a,u:b,n:c,k:v[9]}};
  if (template === 'planes-intersection') {
    return {mode:'angle',data:{A:a,u:cross(b,c),n:c,k:v[9]},note:'图中的直线是 Π₁ 与 Π₂ 的交线，绿色平面对应 Π₃。'};
  }
  return null;
}
