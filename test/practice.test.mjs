import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../dist/server/index.js';
import { localDatabase } from '../scripts/local-database.mjs';
import { freshQuestion, templates } from '../dist/server/generated-questions.mjs';
import { examQuestions } from '../dist/server/question-bank.mjs';
import { challengeQuestions } from '../dist/server/challenge-bank.mjs';
import { longChallengeQuestions } from '../dist/server/long-challenges.mjs';
import { gradePart, numericAnswer } from '../public/practice-score.mjs';
import { cross, dot, length, sub } from '../public/geometry.mjs';
import { buildSet, learningProfile } from '../dist/server/learning.mjs';
import { hasStep } from '../dist/server/question-metadata.mjs';
import { localizedQuestion } from '../dist/server/question-language.mjs';

const base = '/api/practice';
const path = id => base + '/attempts/' + id;

function createClient(db,student) {
  return async (url,method = 'GET',data,expected = 200,withHeaders = {}) => {
    const headers = {
      ...(student && {'oai-authenticated-user-id':student,'oai-authenticated-user-email':student + '@example.test'}),
      ...withHeaders,
    };
    if (data !== undefined) headers['Content-Type'] = 'application/json';
    const request = new Request('https://example.test' + url,{method,headers,body:JSON.stringify(data)});
    const response = await worker.fetch(request,{DB:db});
    const payload = await response.json();
    assert.equal(response.status,expected,JSON.stringify(payload));
    assert.equal(response.headers.get('cache-control'),'private, no-store');
    return payload;
  };
}

function allAnswersTo(questions,incorrectSkill) {
  const answers = {};
  for (const question of questions) {
    for (const [i,part] of question.parts.entries()) {
      const wrong = (part.skill ?? question.skill) === incorrectSkill;
      const value = wrong ? (part.options ? (part.value + 1) % part.options.length : part.value + 1) : part.value;
      answers[question.id + '-' + i] = String(part.options ? value : Number(value.toFixed(5)));
    }
  }
  return answers;
}

async function storedQuestions(db,id) {
  return JSON.parse((await db.prepare('SELECT questions FROM practice_attempts WHERE id = ?').bind(id).first()).questions);
}

test('keeps accounts and drafts separate and grades repeat submissions once',async () => {
  const db = localDatabase();
  const first = createClient(db,'student-first'), second = createClient(db,'student-second');
  const anon = createClient(db,null);
  await anon(base,'GET',undefined,401);
  await first(base + '/start','POST',{mode:'adaptive'},403,{origin:'https://unrelated.test'});
  const starters = await Promise.all([first(base + '/start','POST',{mode:'ib'}),first(base + '/start','POST',{mode:'ib'})]);
  const exercise = starters[0];
  assert.equal(exercise.id,starters[1].id);
  assert.equal(exercise.questions.length,4);
  assert.ok(exercise.questions.every(question => question.parts.every(part => !('answer' in part) && !('value' in part))));
  assert.equal((await second(base)).active,null);
  await second(path(exercise.id),'GET',undefined,404);
  await second(path(exercise.id),'PUT',{answers:{},index:0,revision:0},404);
  await second(path(exercise.id) + '/submit','POST',{answers:{},index:0,revision:0},404);

  const q = await storedQuestions(db,exercise.id);
  const answers = allAnswersTo(q);
  const firstKey = q[0].id + '-0';
  const item = q[0].parts[0];
  answers[firstKey] = String(item.options ? (item.value + 1) % item.options.length : 99.9);
  const saved = await first(path(exercise.id),'PUT',{answers,index:2,revision:exercise.revision});
  assert.deepEqual((await first(path(exercise.id))).answers,answers);
  assert.equal((await first(path(exercise.id))).index,2);
  await first(path(exercise.id),'PUT',{answers:{},index:0,revision:0},409);
  await first(path(exercise.id) + '/submit','POST',{answers,index:2,revision:0},409);
  const submit = {answers,index:2,revision:saved.revision};
  const submissions = await Promise.all([
    first(path(exercise.id) + '/submit','POST',submit),
    first(path(exercise.id) + '/submit','POST',submit),
  ]);
  const scored = submissions[0];
  assert.deepEqual(scored.report,submissions[1].report);
  assert.equal(scored.report.earned,scored.report.total - item.marks);
  assert.ok(scored.questions[0].parts[0].work);
  const history = await first(base + '/history');
  assert.equal(history.items[0].id,exercise.id);
  assert.equal((await second(base + '/history')).items.length,0);
  assert.equal((await second(base + '/mistakes')).items.length,0);

  let mistakes = (await first(base + '/mistakes')).items;
  assert.equal(mistakes.length,1);
  assert.equal(mistakes[0].misses,1);
  await second(base + '/start','POST',{mode:'review',questionId:mistakes[0].id},404);
  const redo = await first(base + '/start','POST',{mode:'review',questionId:mistakes[0].id});
  assert.equal(redo.questions.length,1);
  assert.equal(redo.questions[0].id,mistakes[0].id);
  await first(path(redo.id) + '/submit','POST',{answers:allAnswersTo([q[0]]),index:0,revision:0});
  mistakes = (await first(base + '/mistakes')).items;
  assert.equal(mistakes.length,0);
  assert.equal((await first(base + '/mistakes?state=resolved')).items.length,1);

  const next = await first(base + '/start','POST',{mode:'ib'});
  const previous = new Set(q.map(question => question.id));
  assert.equal(examQuestions.length,14);
  assert.ok(next.questions.every(question => !previous.has(question.id)));
});

test('adapts to independent practice evidence and rotates generated questions',async () => {
  const db = localDatabase();
  const student = createClient(db,'student-profile');
  let dashboard = await student(base);
  assert.deepEqual(dashboard.recommended,[]);
  assert.ok(dashboard.profile.every(skill => skill.status === 'collecting'));
  const seen = new Set();
  for (let i=0;i<6;i++) {
    const set = await student(base + '/start','POST',{mode:'adaptive'});
    assert.equal(set.questions.length,5);
    for (const question of set.questions) {
      assert.ok(!seen.has(question.id));
      seen.add(question.id);
    }
    const data = await storedQuestions(db,set.id);
    if (i>=3) {
      const focus = data.filter(q => q.skill === 'projection');
      assert.equal(focus.length,2);
      assert.equal(new Set(focus.map(q => q.template)).size,2);
    }
    const res = await student(path(set.id) + '/submit','POST',{answers:allAnswersTo(data,'projection'),index:4,revision:0});
    assert.ok(res.report.earned > 0);
  }
  dashboard = await student(base);
  assert.deepEqual(dashboard.recommended,['向量投影']);
  assert.equal(dashboard.profile.find(s => s.id === 'projection').status,'priority');
  assert.ok(dashboard.profile.some(s => s.status === 'strong'));
  assert.equal(dashboard.rounds,6);
});

test('can explicitly import one earlier browser record and preserves the timestamp',async () => {
  const db = localDatabase(), student = createClient(db,'student-legacy');
  const end = Date.now() - 60000, start = end - 33000;
  const prior = {set:'ib',start,end,index:3,answers:{'ib-point-0':'3','ib-point-1':'3sqrt(6)'}};
  const imported = await student(base + '/legacy','POST',prior);
  const repeated = await student(base + '/legacy','POST',prior);
  assert.equal(imported.id,repeated.id);
  assert.equal(imported.finishedAt-imported.startedAt,33000);
  assert.equal(imported.report.earned,5);
  assert.equal((await student(base)).legacyImported,true);
  assert.equal((await student(base + '/history')).items.length,1);
});

test('all generated templates yield finite answers and unique choices',() => {
  for (const generate of Object.values(templates).flat()) {
    for (let i=0;i<160;i++) {
      const {parts,id} = generate();
      assert.match(id,/^[a-z0-9_-]{1,112}$/i);
      for (const part of parts) {
        assert.ok(Number.isFinite(part.value),id);
        assert.ok(!part.answer.includes('NaN'),id);
        if (part.options) {
          assert.equal(part.options[part.value],part.answer,id);
          assert.equal(new Set(part.options).size,part.options.length,id);
        }
      }
    }
  }
});

test('recognizes equivalent expressions, full-width inputs and angle units',() => {
  const scalar = {value:.4}, radical = {value:4/Math.sqrt(6)}, angle = {value:90,unit:'angle'};
  for (const raw of ['0.4','2/5','４／１０','(2/(5))','8÷20','2²/10','⅖','2⁄5']) assert.equal(gradePart(scalar,raw),'correct');
  for (const [value,raw] of [[1.5,'1½'],[-7/3,'−２⅓'],[4,'2/½'],[.25,'½²'],[.5,'½']]) {
    assert.equal(gradePart({value},raw),'correct',raw);
  }
  assert.equal(gradePart({value:1.5},'1.5½'),'invalid');
  for (const raw of ['4/(√6)','4/sqrt(6)','2√6/3','４／（√６）','1.633']) assert.equal(gradePart(radical,raw),'correct');
  for (const raw of ['90','90°','π/2','pi/2（rad）','1.571 rad','９０度','1.57弧度','(180 / 2) deg']) {
    assert.equal(gradePart(angle,raw),'correct',raw);
  }
  for (const raw of ['1 2','1/(1/0)','sqrt(-1)','not a number','1.2.3']) assert.equal(gradePart(angle,raw),'invalid');
  for (const raw of ['.41','0.403','41/100']) assert.equal(gradePart(scalar,raw),'incorrect');
  for (const raw of ['π/2°','1.57°','3 rad','90 rad']) assert.equal(gradePart(angle,raw),'incorrect');
  assert.equal(gradePart(scalar,'0.4 rad'),'invalid');
  const nearWhole = {unit:'angle',value:11.004461318014366};
  for (const raw of ['11','11°','11.00°']) assert.equal(gradePart(nearWhole,raw),'correct',raw);
  for (const raw of ['10.99°','11.01°','11.000°']) assert.equal(gradePart(nearWhole,raw),'incorrect',raw);
  assert.equal(gradePart({value:11.004},'11'),'incorrect');
});

test('gives both weak skills two slots including their weak steps',() => {
  const profile = learningProfile([]);
  const targets = {skew:'skew-distance',common:'common-feet'};
  for (const [skill,id] of Object.entries(targets)) {
    profile[skill].status = 'priority';
    profile[skill].weakSteps = [{id,accuracy:20,assessed:4}];
  }
  for (let i=0;i<18;i++) {
    const next = buildSet('adaptive',profile,[]);
    assert.equal(next.length,5);
    for (const [skill,step] of Object.entries(targets)) {
      const focus = next.filter(q => q.skill === skill);
      assert.equal(focus.length,2);
      assert.ok(focus.every(q => hasStep(q,step)));
      assert.equal(new Set(focus.map(q=>q.template)).size,2);
    }
  }
});

test('reads percentages only for probability answers and separates formatting from a wrong value',() => {
  const part = {unit:'probability',value:.4};
  for (const value of ['40%','４０％','40.00 %','.4','2/5']) assert.equal(gradePart(part,value),'correct',value);
  for (const value of ['40','41%','400%','-40%']) assert.equal(gradePart(part,value),'incorrect',value);
  for (const value of ['%','40%%','1+39%','40%°','40% rad']) assert.equal(gradePart(part,value),'invalid',value);
  assert.equal(gradePart({unit:'angle',value:40},'40%'),'invalid');
  assert.equal(gradePart({prompt:'求排列的个数。',value:.4},'40%'),'invalid');
  assert.equal(gradePart({prompt:'求先达到 5 分的概率。',value:24/31},'77.42%'),'correct');
  assert.equal(gradePart({unit:'probability',value:1},'100.001%'),'incorrect');
});

test('only diagnoses a specific step after distinct evidence',() => {
  const q = templates.skew[0]();
  const history = Array.from({length:3},(_,i) => ({
    mode:'adaptive',questions:[{...q,id:q.id + '_' + i}],grades:[['correct','incorrect']],checkpoints:[['correct','correct']],
  }));
  assert.equal(learningProfile(history.slice(0,2)).skew.status,'collecting');
  const stats = learningProfile(history).skew;
  assert.equal(stats.status,'priority');
  assert.equal(stats.weakSteps[0].id,'skew-distance');
  assert.equal(stats.steps.find(step => step.id === 'common-direction').correct,3);
});

test('saves partial marks, preserves a wrong question and closes its timed retest',async t => {
  const start = Date.parse('2026-11-23T10:00:00Z');
  t.mock.timers.enable({apis:['Date'],now:start});
  const db = localDatabase(), who = createClient(db,'student-retest');
  const drill = await who(base + '/start','POST',{mode:'topic',topic:'skew',language:'en',clock:'study'});
  assert.match(drill.title,/异面直线距离/);
  assert.equal(drill.questions.length,3);
  const hidden = drill.questions.find(q => q.id.startsWith('skew-distance_'));
  assert.match(hidden.title,/skew lines/i);
  assert.ok(hidden.parts[1].checkpoint);
  assert.ok(!('answer' in hidden.parts[1].checkpoint) && !('value' in hidden.parts[1].checkpoint));
  assert.ok(!hidden.scene);
  const q = await storedQuestions(db,drill.id);
  const number = q.findIndex(q => q.id === hidden.id);
  const answers = allAnswersTo(q);
  answers[hidden.id+'-1'] = '999';
  answers[hidden.id+'-1-step'] = String(q[number].parts[1].checkpoint.value);
  const graded = await who(path(drill.id) + '/submit','POST',{index:0,answers,revision:0});
  assert.equal(graded.report.partScores[number][1],1);
  assert.equal(graded.report.checkpoints[number][1],'correct');
  assert.equal(graded.report.earned,graded.report.total - 2);
  assert.equal(graded.questions[number].scene.mode,'skew');
  const miss = (await who(base + '/mistakes')).items[0];
  assert.equal(miss.stepName,'投影求异面距离');
  assert.ok(miss.givens.length >= 2 && miss.scene.mode === 'skew');
  const response = {questionId:miss.id,partIndex:miss.partIndex};
  await who(base + '/start','POST',{...response,mode:'recheck'},409);
  const variant = await who(base + '/start','POST',{...response,mode:'variant'});
  const fresh = await storedQuestions(db,variant.id);
  assert.notEqual(fresh[0].id,hidden.id);
  assert.ok(hasStep(fresh[0],'skew-distance'));
  await who(path(variant.id) + '/submit','POST',{answers:allAnswersTo(fresh),revision:0,index:0});
  const day = 24 * 60 * 60 * 1000;
  assert.equal((await who(base + '/mistakes?state=resolved')).items[0].reviewAt,start + 3 * day);
  assert.equal((await who(base + '/mistakes?state=due')).items.length,0);
  t.mock.timers.setTime(start + 3 * day);
  assert.equal((await who(base + '/mistakes?state=due')).items[0].id,miss.id);
  const testAgain = await who(base + '/start','POST',{...response,mode:'recheck'});
  const freshAgain = await storedQuestions(db,testAgain.id);
  assert.notEqual(freshAgain[0].id,fresh[0].id);
  await who(path(testAgain.id) + '/submit','POST',{answers:allAnswersTo(freshAgain),revision:0,index:0});
  assert.equal((await who(base + '/mistakes?state=due')).items.length,0);
  assert.equal((await who(base + '/mistakes?state=resolved')).items[0].recheckedAt,start + 3 * day);
});

test('pauses daily time, keeps exam time continuous and allows ending a draft',async t => {
  const start = Date.parse('2026-11-23T09:00:00Z');
  t.mock.timers.enable({apis:['Date'],now:start});
  const db = localDatabase(), who = createClient(db,'student-time'), other = createClient(db,'student-other');
  const drill = await who(base + '/start','POST',{mode:'topic',topic:'point',clock:'study'});
  t.mock.timers.setTime(start + 2000);
  await other(path(drill.id) + '/pause','POST',{revision:0},404);
  const paused = await who(path(drill.id) + '/pause','POST',{revision:0});
  assert.equal(paused.elapsedMs,2000);
  t.mock.timers.setTime(start + 32000);
  assert.equal((await who(path(drill.id))).elapsedMs,2000);
  const resumed = await who(path(drill.id) + '/resume','POST',{revision:paused.revision});
  t.mock.timers.setTime(start + 35000);
  const graded = await who(path(drill.id) + '/submit','POST',{index:0,answers:{},revision:resumed.revision});
  assert.equal(graded.elapsedMs,5000);
  assert.equal((await who(base + '/history')).items[0].elapsedMs,5000);
  const exam = await who(base + '/start','POST',{mode:'mixed',clock:'exam'});
  t.mock.timers.setTime(start + 48000);
  await who(path(exam.id) + '/pause','POST',{revision:0},409);
  assert.equal((await who(path(exam.id))).elapsedMs,13000);
  await who(path(exam.id) + '/abandon','POST',{revision:0});
  assert.equal((await who(base)).active,null);
  assert.equal((await who(base + '/history')).items.length,1);
  await who(path(exam.id),'GET',undefined,404);
  assert.notEqual((await who(base + '/start','POST',{mode:'ib'})).id,exam.id);
});

test('all randomized and sourced questions present English prompts',() => {
  const all = [...examQuestions,...challengeQuestions,...Object.values(templates).flat().map(generate=>generate())];
  const chinese = /\p{Script=Han}/u;
  for (const q of all) {
    const english = localizedQuestion(q,'en');
    assert.ok(!chinese.test(english.title) && english.givens.length > 0 && english.givens.every(line=>!chinese.test(line)),q.id);
    assert.ok(english.parts.every(p => !chinese.test(p.prompt) && (!p.options || p.options.every(option=>!chinese.test(option)))),q.id);
  }
});

test('runs a challenge through grading and review without affecting the vector profile',async t => {
  const start = Date.parse('2026-11-23T10:00:00Z');
  t.mock.timers.enable({apis:['Date'],now:start});
  const db = localDatabase();
  const student = createClient(db,'student-challenge'), other = createClient(db,'student-other');
  const initial = await student(base);
  assert.equal(Object.keys(initial.challenges.chapters).length,5);
  assert.deepEqual(initial.challenges.questions.map(q => q.id),challengeQuestions.map(q => q.id));
  await student(base + '/start','POST',{mode:'challenge',chapter:['probability']},400);
  const questionId = 'challenge-boundary-probability';
  const draft = await student(base + '/start','POST',{mode:'challenge',questionId,clock:'study'});
  const [question] = draft.questions;
  assert.equal(question.id,questionId);
  assert.equal(question.hints.length,2);
  assert.equal(question.parts[0].unit,'probability');
  assert.equal(question.reasoning,undefined);
  assert.ok(['answer','value','work'].every(key => !(key in question.parts[0])));

  const submit = (attempt,answer) => student(path(attempt.id) + '/submit','POST',{
    answers:{[attempt.questions[0].id + '-0']:answer},index:0,revision:attempt.revision,
  });
  const missed = await submit(draft,'1/2');
  assert.equal(missed.report.earned,0);
  assert.ok(missed.questions[0].parts[0].work.length > 0);
  assert.deepEqual(missed.questions[0].reasoning.increments,{start:2,weights:[16,8,4,2,1]});
  assert.equal((await student(base + '/history')).items[0].id,draft.id);
  const [mistake] = (await student(base + '/mistakes')).items;
  assert.equal(mistake.id,questionId);
  assert.equal(mistake.chapter,'probability');
  assert.equal(mistake.reasoning.approach,missed.questions[0].reasoning.approach);
  assert.equal((await other(base + '/mistakes')).items.length,0);
  const redo = await student(base + '/start','POST',{mode:'review',questionId});
  const fixed = await submit(redo,'77.42%');
  assert.equal(fixed.report.earned,fixed.report.total);

  t.mock.timers.setTime(start + 3 * 24 * 60 * 60 * 1000);
  const retest = await student(base + '/start','POST',{mode:'recheck',questionId,partIndex:0});
  assert.equal(retest.questions[0].id,questionId);
  await submit(retest,'24/31');
  assert.equal((await student(base + '/mistakes?state=due')).items.length,0);
  const next = await student(base + '/start','POST',{mode:'challenge',chapter:'probability',language:'en',clock:'exam'});
  assert.notEqual(next.questions[0].id,questionId);
  assert.equal(next.questions[0].chapter,'probability');
  assert.equal(next.questions[0].hints,undefined);
  assert.equal(next.questions[0].reasoning,undefined);
  const selected = challengeQuestions.find(q => q.id === next.questions[0].id);
  assert.equal(next.questions[0].parts[0].unit,selected.parts[0].unit);
  assert.deepEqual((await student(base)).profile,initial.profile);
});

test('mixed practice covers all seven topics over two completed sets for a new student',() => {
  const first = buildSet('mixed',learningProfile([]),[]);
  const recent = [{mode:'mixed',questions:first,grades:first.map(q => q.parts.map(() => 'correct'))}];
  const usage = first.map(q => ({id:q.id,template:q.template,times:1,last_at:1}));
  const next = buildSet('mixed',learningProfile(recent),usage);
  assert.equal(first.length,5);
  assert.equal(next.length,5);
  assert.equal(new Set([...first,...next].map(q => q.skill)).size,7);
  assert.equal(new Set([...first,...next].map(q => q.id)).size,10);
});

test('checks segment endpoints, reversed projections and scaled planes against their givens',t => {
  let seed = 820;
  t.mock.method(Math,'random',() => ((seed = (1664525 * seed + 1013904223) >>> 0) / 2**32));
  const segment = templates.point.find(make => make().template === 'point-segment');
  const projection = templates.projection.find(make => make().template === 'project-reversed-axis');
  const parallel = templates.planes.find(make => make().template === 'plane-parallel-gap');
  const regions = new Set(), scales = new Set();
  for (let i = 0; i < 100; i++) {
    const q = segment(), {A,u,P} = q.scene.data;
    const lengthAt = t => Math.hypot(...P.map((v,j) => v - A[j] - t*u[j]));
    const trials = [-3,-2,-1,0,1,2,3,4,5,6,7].map(j => j / 4);
    const foot = trials.reduce((best,t) => lengthAt(t) < lengthAt(best) ? t : best);
    assert.equal(q.parts[0].value,foot);
    const distance = Math.min(...trials.filter(t => t >= 0 && t <= 1).map(lengthAt));
    assert.ok(Math.abs(q.parts[1].value - distance) < 1e-10);
    regions.add(foot < 0 ? 'A' : foot > 1 ? 'B' : 'inside');

    const p = projection(), {a,b:c} = p.scene.data;
    const axis = c.map(x => x / Math.hypot(...c));
    const scalar = a.reduce((sum,x,j) => sum + x*axis[j],0);
    const component = p.parts[1].en.includes('x-component') ? 0 : 1;
    assert.ok(Math.abs(scalar - p.parts[0].value) < 1e-10);
    assert.ok(Math.abs(scalar * axis[component] - p.parts[1].value) < 1e-10);

    const g = parallel();
    const [first,second] = g.givens.map(line => line.replaceAll('−','-').match(/-?\d+/g).map(Number));
    const ratio = second[0]/first[0];
    scales.add(Math.sign(ratio));
    assert.ok(g.parts[0].value === second[3]/ratio);
    const gap = Math.abs(second[3]/ratio - first[3])/Math.hypot(...first.slice(0,3));
    assert.ok(Math.abs(g.parts[1].value - gap) < 1e-10);
  }
  assert.equal(regions.size,3);
  assert.equal(scales.size,2);
});

test('multi-part original challenges can be selected, answered and reviewed by a student',async () => {
  const student = createClient(localDatabase(),'student-new-challenges');
  const solutions = {
    'challenge-recurrence-threshold':['12','10'],
    'challenge-inverse-branch':['4','4/3'],
    'challenge-two-triangles':['2','51'],
    'challenge-bag-update':['75%','⅜'],
    'challenge-stationary-rise':['2','27/4'],
    'challenge-series-tail':['33','81'],
    'challenge-missing-input':['4','−2'],
    'challenge-minor-segment':['2π/3 rad','4π/3−√3'],
    'challenge-conditional-goals':['40%','32/15'],
    'challenge-combined-variance':['11','13'],
    'challenge-washer-y':['¾','8π/3'],
  };
  const catalog = (await student(base)).challenges.questions;
  assert.equal(new Set(catalog.map(q => q.id)).size,catalog.length);
  for (const [id,values] of Object.entries(solutions)) {
    const q = catalog.find(q => q.id === id);
    assert.equal(q.sourceKind,'原创挑战');
    const attempt = await student(base + '/start','POST',{mode:'challenge',questionId:id,language:'en'});
    const draft = attempt.questions[0];
    assert.equal(draft.hints.length,2);
    assert.ok(draft.parts.every(p => !('work' in p) && !('value' in p)));
    const answers = Object.fromEntries(values.map((v,i) => [id + '-' + i,v]));
    const result = await student(path(attempt.id) + '/submit','POST',{answers,index:0,revision:0});
    assert.equal(result.report.correct,2,id);
    assert.equal(result.report.earned,result.report.total,id);
    assert.ok(result.questions[0].parts.every(p => p.work.length && p.answer));
    assert.ok(result.questions[0].reasoning.pitfall);
  }
});

test('matches printed variable and minute formats, including saved questions without unit metadata',async () => {
  const [parameter,distance] = examQuestions.find(q => q.id === 'ib-point').parts;
  const {unit,...legacyTime} = examQuestions.find(q => q.id === 'ib-flight').parts[1];
  for (const raw of ['3','t = 3','ｔ＝３']) assert.equal(gradePart(parameter,raw),'correct',raw);
  for (const raw of ['s = 3','=3','t=3=3','T=3','t=3 min']) assert.equal(gradePart(parameter,raw),'invalid',raw);
  assert.equal(gradePart(distance,'d = 3√6'),'correct');
  for (const part of [legacyTime,{...legacyTime,unit}]) {
    for (const raw of ['0.50 分钟','½ min','0.5 minutes']) assert.equal(gradePart(part,raw),'correct',raw);
    assert.equal(gradePart(part,'1 min'),'incorrect');
    assert.equal(gradePart(part,'0.50 hours'),'invalid');
  }
  const student = createClient(localDatabase(),'student-entered-units');
  const started = await student(base + '/start','POST',{mode:'topic',topic:'lines',language:'en'});
  const cars = started.questions.find(q => q.id.startsWith('lines-same-clock_'));
  assert.ok(cars.parts.every(p => p.unit === 'minutes' && numericAnswer('1 min',p) === 1));
  assert.ok(Number.isNaN(numericAnswer('t = 1',{prompt:'Find t.',answerSymbol:null})));
});

test('assesses every answered part of a shared step once for each distinct question',() => {
  const q = templates.common[1]();
  const questions = ['one','two','three'].map(id => ({...q,id}));
  const recent = questions.map((x,i) => ({mode:'topic',questions:[x],
    grades:[i === 0 ? ['correct','incorrect'] : i === 1 ? ['incorrect','correct'] : ['correct','correct']]}));
  const step = learningProfile([...recent,...recent]).common.weakSteps.find(s => s.id === 'common-feet');
  assert.equal(step.assessed,3);
  assert.equal(step.correct,1);
  const blank = {mode:'topic',questions:[questions[0]],grades:[['blank','correct']]};
  assert.equal(learningProfile([blank,...recent]).common.steps[0].correct,2);
});

test('rotates templates even after usage exceeds the difficulty penalty cap',() => {
  const uses = new Map(templates.projection.map(generate => [generate().template,20]));
  uses.set('project-vector',50);
  const draw = () => freshQuestion('projection',2,new Set(),uses,new Set()).template;
  assert.equal(draw(),'project-reversed-axis');
  uses.set('project-reversed-axis',51);
  assert.equal(draw(),'project-vector');
});

test('checks new vector answers against independent geometric calculations',t => {
  let seed = 723;
  t.mock.method(Math,'random',() => ((seed = (1664525 * seed + 1013904223) >>> 0) / 2**32));
  const get = (skill,id) => templates[skill].find(generate => generate().template === id);
  const parallel = get('skew','skew-parallel-gap'), cars = get('lines','lines-same-clock');
  const angles = get('angle','angle-directed-normal');
  const relations = new Set(), signs = new Set();
  const near = (actual,expected) => assert.ok(Math.abs(actual-expected) < 1e-9,actual + ' versus ' + expected);
  for (let i = 0; i < 100; i++) {
    const p = parallel(), lines = p.scene.data;
    const gap = length(cross(sub(lines.B,lines.A),lines.u))/length(lines.u);
    assert.equal(p.parts[0].answer,gap === 0 ? '重合' : '平行且不重合');
    near(p.parts[1].value,gap);
    relations.add(p.parts[0].answer);
    const c = cars(), {A,B,u,v} = c.scene.data, velocity = sub(u,v);
    assert.equal(dot(u,v),0);
    const tP = dot(sub(B,A),u)/dot(u,u), tQ = dot(sub(A,B),v)/dot(v,v);
    near(c.parts[0].value,Math.abs(tP-tQ));
    near(c.parts[1].value,-dot(sub(A,B),velocity)/dot(velocity,velocity));
    const a = angles(), plane = a.scene.data;
    const cosine = dot(plane.u,plane.n)/(length(plane.u)*length(plane.n));
    near(a.parts[0].value,Math.acos(cosine)*180/Math.PI);
    near(a.parts[1].value,Math.asin(Math.abs(cosine))*180/Math.PI);
    signs.add(Math.sign(cosine));
  }
  assert.equal(relations.size,2);
  assert.equal(signs.size,2);
});

test('rechecks only the chosen challenge part and keeps the full question for a later redo',async t => {
  const start = Date.parse('2026-11-23T10:00:00Z');
  t.mock.timers.enable({apis:['Date'],now:start});
  const who = createClient(localDatabase(),'student-bag-recheck');
  const id = 'challenge-bag-update';
  const begin = (mode,partIndex) => who(base + '/start','POST',{mode,questionId:id,partIndex});
  const submit = (a,answers) => who(path(a.id) + '/submit','POST',{index:0,revision:0,answers});
  await submit(await begin('challenge'),{[id+'-0']:'½',[id+'-1']:'½'});
  await submit(await begin('review'),{[id+'-0']:'¾',[id+'-1']:'37.5%'});
  t.mock.timers.setTime(start + 3*24*60*60*1000);
  const second = await begin('recheck',1);
  assert.equal(second.questions[0].focusPart,1);
  const passed = await submit(second,{[id+'-1']:'3⁄8'});
  assert.deepEqual(passed.report.grades,[[null,'correct']]);
  assert.equal(passed.report.count,1);
  assert.equal(passed.report.earned,passed.report.total);
  assert.deepEqual((await who(base + '/mistakes?state=due')).items.map(m => m.partIndex),[0]);
  const failed = await submit(await begin('recheck',0),{[id+'-0']:'½'});
  assert.deepEqual(failed.report.grades,[['incorrect',null]]);
  assert.deepEqual((await who(base + '/mistakes')).items.map(m => m.partIndex),[0]);
  const redo = await begin('review',0);
  assert.equal(redo.questions[0].focusPart,undefined);
  assert.equal(redo.questions[0].parts.length,2);
});

test('the long bank balances the short bank and each worked answer is accepted',() => {
  const answers = {
    'complex-map':['2','2','-3/5','-16/65'],
    'opposite-binomials':['4','12','-12','-17'],
    'recurrence-differences':['17','2','3791','1.5'],
    'loan-extra':['14095.50','29','7292.87','26'],
    'geometric-roots':['2','4','14','(7+sqrt(7))/3'],
    'log-symmetry':['2','3','16','3-sqrt(6)'],
    'rational-fixed-points':['1','3','3','5'],
    'absolute-levels':['1','9/2','1','0.5'],
    'exponential-product':['8','3','1.5','72'],
    'skew-midplane':['-1','2/sqrt(3)','4/3','1'],
    'three-planes':['7/3','7','1','3/sqrt(13)'],
    'reflection-route':['3','0','sqrt(21)','18/13'],
    'sinusoid-area':['2','30°','2π/3 rad','2sqrt(3)-2π/3'],
    'bisector-incenter':['5','84','3sqrt(65)/2','6'],
    'conditioned-streaks':['80/243','10%','0.6','13/24'],
    'coin-mixture':['50%','90%','70%','9/8'],
    'die-stopping':['5/6','5/9','50%','61/18'],
    'normal-symmetry':['4','0.683','37.5%','75%'],
    'tangent-enclosure':['9','-4','108','0.5'],
    'series-cancellation':['1','23/60','23/60','167/1200'],
    'logistic-odds':['8/9','3','4.8','4'],
    'three-revolutions':['1/6','2π/15','π/6','7π/15'],
    'rational-tangents':['4','8/3','-2','5-sqrt(7)'],
  };
  assert.equal(longChallengeQuestions.length,23);
  assert.equal(challengeQuestions.filter(q => q.parts.length <= 2).length,23);
  assert.equal(new Set(challengeQuestions.map(q => q.id)).size,challengeQuestions.length);
  assert.equal(new Set(longChallengeQuestions.map(q => q.chapter)).size,5);
  for (const question of longChallengeQuestions) {
    assert.equal(question.parts.length,4,question.id);
    const expected = answers[question.id.replace('challenge-long-','')];
    assert.equal(expected.length,question.parts.length);
    for (const [i,part] of question.parts.entries()) {
      assert.ok(part.hint && part.work.length > 0 && part.marks > 0,question.id);
      assert.equal(gradePart(part,expected[i]),'correct',question.id + ' part ' + i);
    }
  }
  const radians = longChallengeQuestions.find(q => q.id === 'challenge-long-sinusoid-area').parts[1];
  for (const raw of ['π/6','0.524','0.5236 rad','30度']) assert.equal(gradePart(radians,raw),'correct',raw);
  assert.equal(gradePart(radians,'30'),'incorrect');
});

test('draws by chapter and format, and saves and marks each long subquestion',async () => {
  const db = localDatabase(), student = createClient(db,'student-long-challenge');
  const begin = options => student(base + '/start','POST',{mode:'challenge',...options});
  await student(base + '/start','POST',{mode:'challenge',format:['long']},400);
  const exam = await begin({chapter:'geometry',format:'long',clock:'exam',language:'en'});
  const drawn = exam.questions[0];
  assert.equal(drawn.chapter,'geometry');
  assert.equal(drawn.parts.length,4);
  assert.ok(drawn.parts.every(p => !['hint','answer','work','value'].some(key => key in p)));
  assert.equal(drawn.reasoning,undefined);
  await student(path(exam.id) + '/abandon','POST',{revision:0});
  const short = await begin({chapter:'geometry',format:'short'});
  assert.equal(short.questions[0].chapter,'geometry');
  assert.ok(short.questions[0].parts.length <= 2);
  await student(path(short.id) + '/abandon','POST',{revision:0});

  const id = 'challenge-long-skew-midplane';
  const attempt = await begin({questionId:id,format:'long',clock:'study'});
  assert.ok(attempt.questions[0].parts.every(p => typeof p.hint === 'string'));
  assert.equal(attempt.questions[0].scene,undefined);
  const answers = {[id+'-0']:'−1',[id+'-1']:'2√3/3'};
  const saved = await student(path(attempt.id),'PUT',{index:0,revision:0,answers});
  const paused = await student(path(attempt.id) + '/pause','POST',{revision:saved.revision});
  const resumed = await student(path(attempt.id) + '/resume','POST',{revision:paused.revision});
  assert.deepEqual(resumed.answers,answers);
  answers[id+'-2'] = '3';
  const results = await student(path(attempt.id) + '/submit','POST',{index:0,revision:resumed.revision,answers});
  assert.deepEqual(results.report.grades,[['correct','correct','incorrect','blank']]);
  assert.deepEqual(results.report.partScores,[[2,3,0,0]]);
  assert.equal(results.report.total,13);
  assert.equal(results.questions[0].scene.mode,'common');
  assert.deepEqual((await student(base + '/mistakes')).items.map(m => m.partIndex).sort(),[2,3]);
  const catalog = (await student(base)).challenges.questions;
  assert.deepEqual(catalog.filter(q => q.format === 'long').length,23);
  assert.deepEqual(catalog.filter(q => q.format === 'short').length,23);
  const card = catalog.find(q => q.id === id);
  assert.equal(card.partCount,4);
  assert.equal(card.marks,13);
});
