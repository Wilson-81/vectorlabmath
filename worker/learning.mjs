import { examQuestions } from './question-bank.mjs';
import { coreSkills, freshQuestion, skills } from './generated-questions.mjs';
import { hasStep, stepFor, stepNames } from './question-metadata.mjs';
import { gradePart } from './practice-score.mjs';

export const modes = {
  adaptive:'自适应练习',
  mixed:'综合换题',
  ib:'IB 真题改编',
  topic:'专项练习',
  challenge:'AA HL 综合难题',
  review:'错题重做',
  variant:'错题变式',
  recheck:'间隔复测',
  legacy:'旧版练习',
};
export const answerKey = (question,index) => question.id + '-' + index;
export const checkpointKey = (question,index) => answerKey(question,index) + '-step';

export function evaluateSet(questions,answers) {
  let earned = 0, total = 0, correct = 0, count = 0;
  const grades = [], partScores = [], checkpoints = [];
  for (const question of questions) {
    const scores = [], results = [], steps = [];
    for (const [index,part] of question.parts.entries()) {
      if (question.focusPart !== undefined && question.focusPart !== index) {
        results.push(null);
        scores.push(0);
        steps.push(null);
        continue;
      }
      const status = gradePart(part,answers[answerKey(question,index)]);
      const step = part.checkpoint ? gradePart(part.checkpoint,answers[checkpointKey(question,index)]) : null;
      const score = status === 'correct' ? part.marks : step === 'correct' ? part.checkpoint.marks : 0;
      results.push(status);
      scores.push(score);
      steps.push(step);
      count++;
      total += part.marks;
      earned += score;
      if (status === 'correct') correct++;
    }
    grades.push(results);
    partScores.push(scores);
    checkpoints.push(steps);
  }
  return {earned,total,correct,count,grades,partScores,checkpoints};
}

const isEvidence = status => status === 'correct' || status === 'incorrect';
function collectStep(pending,record,id,status) {
  if (!id || !isEvidence(status)) return;
  const entries = (record.steps[id] ??= new Map());
  pending.set(entries,(pending.get(entries) ?? true) && status === 'correct');
}

export function learningProfile(recent) {
  const records = Object.fromEntries(Object.keys(skills).map(id => [id,{
    answered:new Set(), questions:new Set(), correct:0, advanced:0, steps:{},
  }]));
  for (const {questions,grades,checkpoints,mode} of recent) {
    if (mode === 'review') continue;
    for (const [i,question] of questions.entries()) {
      const pending = new Map();
      for (const [j,part] of question.parts.entries()) {
        const status = grades[i]?.[j];
        const record = records[part.skill ?? question.skill];
        if (!record) continue;
        collectStep(pending,record,stepFor(question,j),status);
        if (part.checkpoint) collectStep(pending,record,part.checkpoint.step,checkpoints?.[i]?.[j]);
        if (!isEvidence(status)) continue;
        const key = answerKey(question,j);
        if (record.answered.size >= 16 || record.answered.has(key)) continue;
        record.answered.add(key);
        record.questions.add(question.id);
        if (status === 'correct') record.correct++;
        if (question.level >= 2) record.advanced++;
      }
      // Count one result per step per question, after checking all its answered parts.
      for (const [entries,correct] of pending) {
        if (entries.size < 12 && !entries.has(question.id)) entries.set(question.id,correct);
      }
    }
  }
  return Object.fromEntries(Object.entries(records).map(([id,record]) => {
    const assessed = record.answered.size;
    const accuracy = assessed ? Math.round(record.correct / assessed * 100) : null;
    const enough = assessed >= 5 && record.questions.size >= 3;
    const steps = Object.entries(record.steps).map(([step,entries]) => {
      const correct = [...entries.values()].filter(Boolean).length;
      const assessed = entries.size;
      return {id:step,name:stepNames[step],correct,assessed,accuracy:Math.round(correct/assessed*100)};
    }).sort((a,b) => a.accuracy - b.accuracy || b.assessed-a.assessed);
    const weakSteps = steps.filter(step => step.assessed >= 3 && step.accuracy < 65);
    let status = 'collecting', level = 1;
    if ((enough && accuracy < 65) || weakSteps.length) status = 'priority';
    else if (enough && accuracy >= 80 && record.advanced >= 3) {
      status = 'strong';
      level = 3;
    } else if (enough) {
      status = 'practicing';
      level = 2;
    }
    return [id,{...skills[id],correct:record.correct,assessed,accuracy,status,level,steps,weakSteps}];
  }));
}

function shuffle(list) {
  return [...list].map(value => ({value,random:Math.random()}))
    .sort((a,b) => a.random-b.random).map(item => item.value);
}

export function priorities(profile) {
  const score = id => Math.min(profile[id].accuracy ?? 100,profile[id].weakSteps[0]?.accuracy ?? 100);
  return Object.keys(profile).filter(id => profile[id].status === 'priority')
    .sort((a,b) => score(a) - score(b));
}

function usageOf(usage) {
  const counts = new Map(), mostRecent = new Map(), templateUses = new Map();
  for (const {id,template,times,last_at} of usage) {
    counts.set(id,times);
    mostRecent.set(id,last_at);
    templateUses.set(template,(templateUses.get(template) || 0) + times);
  }
  return {counts,mostRecent,templateUses};
}

export function buildVariant(question,partIndex,usage,stepOverride) {
  const step = stepOverride ?? stepFor(question,partIndex);
  const skill = question.parts[partIndex].skill ?? question.skill;
  const {counts,templateUses} = usageOf(usage);
  const seen = new Set([...counts.keys(),question.id]), chosen = new Set();
  const level = Math.max(1,question.level - 1);
  const variant = step
    ? freshQuestion(skill,level,seen,templateUses,chosen,step,true)
      ?? freshQuestion(null,level,seen,templateUses,chosen,step,true)
    : freshQuestion(skill,level,seen,templateUses,chosen);
  if (variant) return {question:variant,step};
  const original = examQuestions.find(q => q.id !== question.id && (step ? hasStep(q,step) : q.skill === skill));
  return original ? {question:original,step} : null;
}

export function variantPassed(question,step,report) {
  if (!step) return report.grades[0].every(grade => grade === 'correct');
  const relevant = question.parts.flatMap((part,index) => {
    if (stepFor(question,index) === step) return [report.grades[0][index]];
    if (part.checkpoint?.step === step) return [report.checkpoints[0][index]];
    return [];
  });
  return relevant.length > 0 && relevant.every(grade => grade === 'correct');
}

export function buildSet(mode,profile,usage,topic) {
  const {counts,mostRecent,templateUses} = usageOf(usage);
  if (mode === 'ib') {
    return shuffle(examQuestions).sort((a,b) => (counts.get(a.id) || 0) - (counts.get(b.id) || 0)
      || (mostRecent.get(a.id) || 0) - (mostRecent.get(b.id) || 0)).slice(0,4);
  }
  const weak = mode === 'adaptive' ? priorities(profile).slice(0,2) : [];
  const remaining = Object.keys(profile).filter(id =>
    mode !== 'adaptive' || coreSkills.includes(id) || profile[id].assessed > 0);
  const other = shuffle(remaining).filter(id => !weak.includes(id))
    .sort((a,b) => profile[a].assessed - profile[b].assessed);
  const plan = mode === 'topic' ? [topic,topic,topic] : [...weak,...weak,...other].slice(0,5);
  const seen = new Set(counts.keys()), chosenTemplates = new Set();
  const sequence = plan.map((id,index) => {
    const level = mode === 'adaptive' ? profile[id].level : (index % 3) + 1;
    const step = mode === 'adaptive' ? profile[id].weakSteps[index >= weak.length ? 1 : 0]?.id ??
      (weak.includes(id) ? profile[id].weakSteps[0]?.id : undefined) : undefined;
    const question = freshQuestion(id,level,seen,templateUses,chosenTemplates,step);
    if (!question) throw new Error('No new question for ' + id);
    seen.add(question.id);
    chosenTemplates.add(question.template);
    return question;
  });
  return sequence;
}
