import { assets } from './assets.mjs';
import { examQuestions, legacyQuestions } from './question-bank.mjs';
import { coreSkills, skills, templates } from './generated-questions.mjs';
import { sceneFor, stepFor, stepNames } from './question-metadata.mjs';
import { localizedQuestion } from './question-language.mjs';
import { challengeById, challengeChapters, challengeFormat, challengeQuestions } from './challenge-bank.mjs';
import { answerSymbol, isAngle, isMinutes, isProbability } from './practice-score.mjs';
import { answerKey, checkpointKey, buildSet, buildVariant, evaluateSet, learningProfile, modes, priorities, variantPassed } from './learning.mjs';

const pageSize = 12;
const reviewGap = 3 * 24 * 60 * 60 * 1000;
const validId = /^[a-z0-9_-]{1,112}$/i;
const privateHeaders = {'cache-control':'private, no-store','x-content-type-options':'nosniff'};

class ApiError extends Error {
  constructor(status,message) {
    super(message);
    this.status = status;
  }
}

function json(data,status = 200) {
  return Response.json(data,{status,headers:privateHeaders});
}

function identity(request) {
  const id = request.headers.get('oai-authenticated-user-id');
  const email = request.headers.get('oai-authenticated-user-email');
  if (!id || !email) throw new ApiError(401,'请登录 ChatGPT 后继续。');
  let name = '';
  const encoded = request.headers.get('oai-authenticated-user-full-name');
  if (encoded && request.headers.get('oai-authenticated-user-full-name-encoding') === 'percent-encoded-utf-8') {
    try { name = decodeURIComponent(encoded); } catch { /* fall back to email */ }
  }
  return {id, name:name || email};
}

async function input(request,url) {
  const site = request.headers.get('sec-fetch-site');
  const origin = request.headers.get('origin');
  if (site === 'cross-site' || site === 'same-site' || (origin && origin !== url.origin)) {
    throw new ApiError(403,'请从练习页提交。');
  }
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    throw new ApiError(415,'无法读取本次提交。');
  }
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400,'无法读取本次提交。');
  const decoder = new TextDecoder();
  let data = '', size = 0;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 16384) {
        await reader.cancel();
        throw new ApiError(413,'提交的内容过长。');
      }
      data += decoder.decode(value,{stream:true});
    }
    data += decoder.decode();
    const parsed = JSON.parse(data);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
    return parsed;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400,'无法读取本次提交。');
  }
}

const rows = async statement => (await statement.all()).results;
const decode = row => ({
  ...row, questions:JSON.parse(row.questions), answers:JSON.parse(row.answers),
  report:row.report === null ? null : JSON.parse(row.report),
});
const activeRow = (db,student) => db.prepare(
  'SELECT * FROM practice_attempts WHERE student_id = ? AND finished_at IS NULL AND abandoned_at IS NULL'
).bind(student).first();
const attemptRow = (db,student,id) => db.prepare(
  'SELECT * FROM practice_attempts WHERE student_id = ? AND id = ? AND abandoned_at IS NULL'
).bind(student,id).first();

function publicPart(part,finished,original = part) {
  const {value,answer,work,checkpoint,en,hint,...shown} = part;
  let unit = original.unit;
  if (!unit && isAngle(original)) unit = 'angle';
  if (!unit && isProbability(original)) unit = 'probability';
  if (!unit && isMinutes(original)) unit = 'minutes';
  return {
    ...shown,unit,answerSymbol:answerSymbol(original) ?? null,
    ...(finished && {answer,work}),
    ...(checkpoint && {checkpoint:publicPart(checkpoint,finished,original.checkpoint)}),
  };
}

function presentQuestion(question,locale,finished,targetStep,canHint = false) {
  const localized = localizedQuestion(question,locale);
  const lesson = challengeById.get(question.id);
  return {
    id:question.id, title:localized.title, topic:question.topic, source:question.source,
    minutes:question.minutes, level:question.level, givens:localized.givens, chapter:question.chapter, focusPart:question.focusPart,
    ...(canHint && question.hints && {hints:lesson?.hints ?? question.hints}),
    ...(finished && lesson && {reasoning:{approach:lesson.approach,pitfall:lesson.pitfall,increments:lesson.increments}}),
    parts:localized.parts.map((part,index) => {
      const displayed = publicPart(part,finished,question.parts[index]);
      // A saved answer keeps its original mark scheme. Show revised working for the same fixed question.
      const current = lesson?.parts[index];
      if (finished && current && current.value === part.value && current.prompt === question.parts[index].prompt) displayed.work = current.work;
      if (targetStep && displayed.checkpoint?.step === targetStep) displayed.checkpoint.focused = true;
      const hint = canHint && (question.focusPart === undefined || question.focusPart === index) ? part.hint : undefined;
      return {...displayed,...(hint && {hint}),...(finished && {stepName:stepNames[stepFor(question,index)]})};
    }),
    ...(finished && {scene:sceneFor(question)}),
  };
}

function sendAttempt(row) {
  const attempt = decode(row);
  const now = Date.now(), finished = attempt.finished_at !== null;
  const end = attempt.finished_at ?? attempt.paused_at ?? now;
  const targetStep = attempt.review_target ? JSON.parse(attempt.review_target).step : undefined;
  return {
    id:attempt.id, mode:attempt.mode, title:attempt.title,
    questions:attempt.questions.map(q => presentQuestion(q,attempt.locale,finished,targetStep,!finished && attempt.timer_kind === 'study')), answers:attempt.answers,
    index:attempt.question_index, revision:attempt.revision, startedAt:attempt.started_at,
    finishedAt:attempt.finished_at, report:attempt.report, serverNow:now,
    clock:attempt.timer_kind, pausedAt:attempt.paused_at, pausedMs:attempt.paused_ms,
    elapsedMs:Math.max(0,end - attempt.started_at - attempt.paused_ms),
  };
}

async function profileFor(db,student) {
  const recent = await rows(db.prepare(
    "SELECT mode, questions, report FROM practice_attempts WHERE student_id = ? AND finished_at IS NOT NULL AND mode <> ? AND json_extract(questions, '$[0].chapter') IS NULL ORDER BY finished_at DESC, id DESC LIMIT 40"
  ).bind(student,'review'));
  return learningProfile(recent.map(row => ({
    mode:row.mode, questions:JSON.parse(row.questions), ...JSON.parse(row.report),
  })));
}

function pageOffset(url) {
  const offset = Number(url.searchParams.get('offset') || 0);
  if (!Number.isSafeInteger(offset) || offset < 0) throw new ApiError(400,'无效的页码。');
  return offset;
}

function pageResult(list,offset) {
  return {items:list.slice(0,pageSize),nextOffset:list.length > pageSize ? offset + pageSize : null};
}

async function history(db,student,offset) {
  const list = await rows(db.prepare(
    'SELECT id, title, started_at AS startedAt, finished_at AS finishedAt, finished_at - started_at - paused_ms AS elapsedMs, timer_kind AS clock, score, total FROM practice_attempts WHERE student_id = ? AND finished_at IS NOT NULL ORDER BY finished_at DESC, id DESC LIMIT ? OFFSET ?'
  ).bind(student,pageSize + 1,offset));
  return pageResult(list,offset);
}

async function mistakeList(db,student,offset,state) {
  const now = Date.now();
  const conditions = {
    open:'m.resolved_at IS NULL',
    resolved:'m.resolved_at IS NOT NULL',
    due:'m.resolved_at IS NOT NULL AND m.rechecked_at IS NULL AND m.resolved_at <= ?',
  };
  const selected = Object.hasOwn(conditions,state) ? state : 'open';
  const list = await rows(db.prepare(`
    SELECT m.question_id, m.part_index, m.miss_count, m.missed_at, m.resolved_at, m.rechecked_at, m.attempt_id,
      a.questions, a.answers, a.report, a.locale
    FROM practice_mistakes m
    JOIN practice_attempts a ON a.id = m.attempt_id AND a.student_id = m.student_id
    WHERE m.student_id = ? AND ${conditions[selected]}
    ORDER BY m.missed_at DESC, m.question_id, m.part_index LIMIT ? OFFSET ?
  `).bind(student,...(selected === 'due' ? [now - reviewGap] : []),pageSize + 1,offset));
  return pageResult(list.map(row => {
    const attempt = decode(row);
    const index = attempt.questions.findIndex(q => q.id === row.question_id);
    const source = attempt.questions[index];
    const question = presentQuestion(source,row.locale,true);
    const part = question.parts[row.part_index];
    const weakerStep = failedCheckpoint(source,row.part_index,attempt.report,index);
    const reviewAt = row.resolved_at !== null && row.rechecked_at === null ? row.resolved_at + reviewGap : null;
    return {
      id:question.id, title:question.title, topic:question.topic, givens:question.givens, chapter:question.chapter,
      scene:question.scene, reasoning:question.reasoning, part, partIndex:row.part_index,
      stepName:stepNames[weakerStep] ?? part.stepName,
      attemptId:row.attempt_id, missedAt:row.missed_at, resolvedAt:row.resolved_at, misses:row.miss_count,
      reviewAt, due:reviewAt !== null && reviewAt <= now, recheckedAt:row.rechecked_at,
      answer:attempt.answers[answerKey(question,row.part_index)] || '',
      grade:attempt.report.grades[index][row.part_index],
    };
  }),offset);
}

function failedCheckpoint(question,index,report,q) {
  return report.checkpoints?.[q]?.[index] === 'incorrect' ? question.parts[index].checkpoint?.step : undefined;
}

async function dashboard(db,student) {
  const [open,profile,counts] = await Promise.all([
    activeRow(db,student.id),profileFor(db,student.id),
    db.prepare(`
      SELECT
        (SELECT COUNT(*) FROM practice_attempts WHERE student_id = ? AND finished_at IS NOT NULL) AS rounds,
        (SELECT COUNT(*) FROM practice_mistakes WHERE student_id = ? AND resolved_at IS NULL) AS mistakes,
        (SELECT COUNT(*) FROM practice_attempts WHERE student_id = ? AND mode = 'legacy') AS legacy,
        (SELECT COUNT(*) FROM practice_mistakes WHERE student_id = ? AND rechecked_at IS NULL AND resolved_at <= ?) AS due
    `).bind(student.id,student.id,student.id,student.id,Date.now()-reviewGap).first(),
  ]);
  return {
    name:student.name,
    active:open ? {id:open.id,title:open.title,index:open.question_index,startedAt:open.started_at, clock:open.timer_kind, pausedAt:open.paused_at} : null,
    rounds:counts.rounds, mistakes:counts.mistakes, due:counts.due, legacyImported:counts.legacy > 0,
    profile:Object.entries(profile).filter(([id,skill]) => coreSkills.includes(id) || skill.assessed > 0)
      .map(([id,skill]) => ({id,...skill})),
    recommended:priorities(profile).slice(0,2).map(id => profile[id].name),
    recommendedSteps:priorities(profile).slice(0,2).map(id => profile[id].weakSteps[0]?.name ?? profile[id].name),
    topics:Object.entries(skills).map(([id,skill]) => ({id,name:skill.name})),
    bank:{ib:examQuestions.length, templates:Object.values(templates).flat().length},
    challenges:challengeCatalog(),
  };
}

function challengeCatalog() {
  return {
    chapters:challengeChapters,
    questions:challengeQuestions.map(question => {
      const {id,chapter,topic,title,minutes,source,parts} = question;
      return {id,chapter,topic,title,minutes,sourceKind:source?.kind ?? '原创挑战',
        format:challengeFormat(question),partCount:parts.length,marks:parts.reduce((sum,part) => sum + part.marks,0)};
    }),
  };
}

function challengeChoice(data,usage) {
  const matches = question => (data.chapter === undefined || question.chapter === data.chapter)
    && (data.format === undefined || challengeFormat(question) === data.format);
  if (data.questionId !== undefined) {
    const question = challengeById.get(data.questionId);
    if (!question || !matches(question)) throw new ApiError(404,'没有找到符合条件的难题。');
    return question;
  }
  const counts = new Map(usage.map(row => [row.id,row]));
  const questions = challengeQuestions.filter(matches);
  if (!questions.length) throw new ApiError(404,'这个筛选条件下没有难题。');
  return questions.map(question => ({question,random:Math.random()})).sort((a,b) => {
    const prior = counts.get(a.question.id), other = counts.get(b.question.id);
    return (prior?.times ?? 0) - (other?.times ?? 0)
      || (prior?.last_at ?? 0) - (other?.last_at ?? 0)
      || a.random - b.random;
  })[0].question;
}

const usageFor = (db,student) => rows(db.prepare(`
  SELECT json_extract(q.value,'$.id') AS id, json_extract(q.value,'$.template') AS template,
    COUNT(*) AS times, MAX(a.started_at) AS last_at
  FROM practice_attempts a, json_each(a.questions) q
  WHERE a.student_id = ? AND a.mode <> 'review'
  GROUP BY json_extract(q.value,'$.id'), json_extract(q.value,'$.template')
`).bind(student));

async function reviewSet(db,student,data) {
  if (typeof data.questionId !== 'string' || !validId.test(data.questionId) ||
    (data.mode !== 'review' && !Number.isInteger(data.partIndex))) {
    throw new ApiError(400,'请选择要复习的错题。');
  }
  const row = await db.prepare(`
    SELECT m.part_index, m.resolved_at, m.rechecked_at, a.questions, a.report
    FROM practice_mistakes m
    JOIN practice_attempts a ON m.attempt_id = a.id AND m.student_id = a.student_id
    WHERE m.student_id = ? AND m.question_id = ? AND (? IS NULL OR m.part_index = ?)
    ORDER BY m.resolved_at IS NOT NULL LIMIT 1
  `).bind(student,data.questionId,data.partIndex ?? null,data.partIndex ?? null).first();
  if (!row) throw new ApiError(404,'没有找到这道错题。');
  const questions = JSON.parse(row.questions);
  const index = questions.findIndex(question => question.id === data.questionId);
  const question = questions[index];
  // The last miss can come from a one-part recheck. A full redo uses all the original parts.
  delete question.focusPart;
  if (data.mode === 'review') return {questions:[question],target:null};
  if (data.mode === 'recheck' &&
    (row.resolved_at === null || row.rechecked_at !== null || row.resolved_at + reviewGap > Date.now())) {
    throw new ApiError(409,'这道题还没到复测时间。');
  }
  if (question.chapter) {
    if (data.mode !== 'recheck') throw new ApiError(409,'请在「' + modes.challenge + '」选择新题，或在错题本重做原题。');
    return {questions:[{...question,focusPart:row.part_index}],target:{id:question.id,index:row.part_index}};
  }
  const step = failedCheckpoint(question,row.part_index,JSON.parse(row.report),index);
  const variant = buildVariant(question,row.part_index,await usageFor(db,student),step);
  if (!variant) throw new ApiError(409,'暂时没有该步骤的新变式，可以先重做原题。');
  return {questions:[variant.question],target:{id:question.id,index:row.part_index,step:variant.step}};
}

async function start(db,student,data) {
  if (typeof data.mode !== 'string' || !Object.hasOwn(modes,data.mode) || data.mode === 'legacy') throw new ApiError(400,'请选择练习类型。');
  if (data.mode === 'topic' && (typeof data.topic !== 'string' || !Object.hasOwn(skills,data.topic))) throw new ApiError(400,'请选择一个知识点。');
  if (data.mode === 'challenge' && data.chapter !== undefined && (typeof data.chapter !== 'string' || !Object.hasOwn(challengeChapters,data.chapter))) {
    throw new ApiError(400,'请选择有效的挑战章节。');
  }
  if (data.mode === 'challenge' && data.format !== undefined && !['short','long'].includes(data.format)) {
    throw new ApiError(400,'请选择有效的难题题型。');
  }
  const open = await activeRow(db,student);
  if (open) return sendAttempt(open);
  let questions, target = null;
  const reviewing = ['review','variant','recheck'].includes(data.mode);
  if (reviewing) {
    ({questions,target} = await reviewSet(db,student,data));
  } else if (data.mode === 'challenge') {
    questions = [challengeChoice(data,data.questionId === undefined ? await usageFor(db,student) : [])];
  } else {
    const [profile,usage] = await Promise.all([profileFor(db,student),usageFor(db,student)]);
    questions = buildSet(data.mode,profile,usage,data.topic);
  }
  const detail = data.mode === 'topic' ? skills[data.topic].name : data.mode === 'challenge' ? questions[0].title : stepNames[target?.step];
  const title = modes[data.mode] + (detail ? ' · ' + detail : '');
  const clock = data.clock === 'exam' && !reviewing ? 'exam' : 'study';
  await db.prepare(`
    INSERT INTO practice_attempts(id,student_id,mode,title,questions,started_at,locale,timer_kind,review_target)
    VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING
  `).bind(crypto.randomUUID(),student,data.mode,title,JSON.stringify(questions),Date.now(),
    data.language === 'en' ? 'en' : 'zh',clock,target ? JSON.stringify(target) : null).run();
  const current = await activeRow(db,student);
  if (!current) throw new ApiError(409,'练习已在另一处更新。请刷新后重试。');
  return sendAttempt(current);
}

function draftInput(questions,data) {
  let index = data.index;
  if (!Number.isInteger(index) || index < 0 || index >= questions.length) index = 0;
  const source = data.answers;
  if (!source || typeof source !== 'object' || Array.isArray(source)) throw new ApiError(400,'无法读取作答。');
  const answers = {};
  for (const question of questions) {
    for (const [index,part] of question.parts.entries()) {
      const key = answerKey(question,index);
      const raw = Object.hasOwn(source,key) ? source[key] : '';
      if (typeof raw !== 'string' || raw.length > 80 || (part.options && raw && !part.options.some((_,i) => String(i) === raw))) {
        throw new ApiError(400,'答案格式有误。');
      }
      if (raw) answers[key] = raw;
      if (part.checkpoint) {
        const stepKey = checkpointKey(question,index);
        if (!Object.hasOwn(source,stepKey)) continue;
        if (typeof source[stepKey] !== 'string' || source[stepKey].length > 80) throw new ApiError(400,'步骤答案格式有误。');
        if (source[stepKey]) answers[stepKey] = source[stepKey];
      }
    }
  }
  return {answers,index};
}

function conflict() {
  return new ApiError(409,'这份练习已在另一页面或设备更新。请载入最新进度。');
}

async function saveDraft(db,row,data) {
  if (row.finished_at !== null) return sendAttempt(row);
  if (row.revision !== data.revision) throw conflict();
  const {answers,index} = draftInput(JSON.parse(row.questions),data);
  const serialized = JSON.stringify(answers);
  const saved = await db.prepare(`
    UPDATE practice_attempts SET answers = ?, question_index = ?, revision = revision + 1
    WHERE id = ? AND student_id = ? AND revision = ? AND finished_at IS NULL AND abandoned_at IS NULL
  `).bind(serialized,index,row.id,row.student_id,row.revision).run();
  if (!saved.meta.changes) throw conflict();
  return {id:row.id,revision:row.revision + 1};
}

function mistakeUpdates(db,attempt,questions,report,finished,submission) {
  const {id,student_id:student,mode} = attempt;
  return questions.flatMap((question,q) => question.parts.flatMap((_,partIndex) => {
    const grade = report.grades[q][partIndex];
    if (grade === 'correct') {
      return [db.prepare(`
        UPDATE practice_mistakes SET resolved_at = ?, rechecked_at = NULL
        WHERE student_id = ? AND question_id = ? AND part_index = ? AND resolved_at IS NULL
          AND EXISTS(SELECT 1 FROM practice_attempts WHERE id = ? AND student_id = ? AND submission_key = ?)
      `).bind(finished,student,question.id,partIndex,id,student,submission)];
    }
    if (grade !== 'incorrect' && (grade !== 'blank' || ['review','variant','recheck'].includes(mode))) return [];
    return [db.prepare(`
      INSERT INTO practice_mistakes(student_id,question_id,part_index,attempt_id,missed_at)
      SELECT ?,?,?,?,? WHERE EXISTS(
        SELECT 1 FROM practice_attempts WHERE id = ? AND student_id = ? AND submission_key = ?
      )
      ON CONFLICT(student_id,question_id,part_index) DO UPDATE SET
        attempt_id = excluded.attempt_id, missed_at = excluded.missed_at,
        miss_count = practice_mistakes.miss_count + 1, resolved_at = NULL, rechecked_at = NULL
    `).bind(student,question.id,partIndex,id,finished,id,student,submission)];
  }));
}

function finishVariant(db,row,questions,report,finished,submission) {
  if (!row.review_target) return [];
  const {id,index,step} = JSON.parse(row.review_target);
  const passed = questions[0].chapter && questions[0].id === id
    ? report.grades[0][index] === 'correct' : variantPassed(questions[0],step,report);
  if (row.mode !== 'recheck' && !passed) return [];
  let update, value;
  if (row.mode === 'recheck') {
    update = passed ? 'rechecked_at = ?' : 'rechecked_at = ?, resolved_at = NULL';
    value = passed ? finished : null;
  } else {
    update = 'resolved_at = COALESCE(resolved_at, ?)';
    value = finished;
  }
  return [db.prepare(`
    UPDATE practice_mistakes SET ${update}
    WHERE student_id = ? AND question_id = ? AND part_index = ?
      AND EXISTS(SELECT 1 FROM practice_attempts WHERE id = ? AND student_id = ? AND submission_key = ?)
  `).bind(value,row.student_id,id,index,row.id,row.student_id,submission)];
}

async function changeAttempt(db,row,data,action) {
  if (row.finished_at !== null) return sendAttempt(row);
  if (action !== 'abandon' && row.timer_kind !== 'study') throw new ApiError(409,'模拟模式从开始持续计时。');
  if ((action === 'pause' && row.paused_at !== null) || (action === 'resume' && row.paused_at === null)) return sendAttempt(row);
  if (row.revision !== data.revision) throw conflict();
  const now = Date.now();
  const pausedAt = action === 'pause' ? now : null;
  const pausedMs = row.paused_ms + (row.paused_at === null ? 0 : Math.max(0,now - row.paused_at));
  const changed = await db.prepare(`
    UPDATE practice_attempts SET paused_at = ?, paused_ms = ?, abandoned_at = ?, revision = revision + 1
    WHERE id = ? AND student_id = ? AND revision = ? AND finished_at IS NULL AND abandoned_at IS NULL
  `).bind(pausedAt,pausedMs,action === 'abandon' ? now : null,row.id,row.student_id,row.revision).run();
  if (!changed.meta.changes) throw conflict();
  if (action === 'abandon') return {id:row.id,abandoned:true};
  const current = await attemptRow(db,row.student_id,row.id);
  if (!current) throw conflict();
  return sendAttempt(current);
}

async function submit(db,row,data,finished = Date.now()) {
  if (row.finished_at !== null) return sendAttempt(row);
  if (row.revision !== data.revision) throw conflict();
  if (row.paused_at !== null) throw new ApiError(409,'请先恢复计时，再交卷。');
  const questions = JSON.parse(row.questions);
  const {answers,index} = draftInput(questions,data);
  const report = evaluateSet(questions,answers);
  const submission = crypto.randomUUID();
  const update = db.prepare(`
    UPDATE practice_attempts SET answers = ?, question_index = ?, finished_at = ?,
      score = ?, total = ?, report = ?, submission_key = ?, revision = revision + 1
    WHERE id = ? AND student_id = ? AND revision = ? AND finished_at IS NULL AND abandoned_at IS NULL
  `).bind(JSON.stringify(answers),index,finished,report.earned,report.total,JSON.stringify(report),submission,
    row.id,row.student_id,row.revision);
  await db.batch([update,...mistakeUpdates(db,row,questions,report,finished,submission),
    ...finishVariant(db,row,questions,report,finished,submission)]);
  const recorded = await attemptRow(db,row.student_id,row.id);
  if (!recorded || recorded.finished_at === null) throw conflict();
  return sendAttempt(recorded);
}

async function importLegacy(db,student,data) {
  const prior = await db.prepare(
    'SELECT * FROM practice_attempts WHERE student_id = ? AND mode = ? LIMIT 1'
  ).bind(student,'legacy').first();
  if (prior) return sendAttempt(prior);
  const start = data.start, end = data.end;
  if (data.set !== 'ib' && data.set !== 'all') throw new ApiError(400,'旧版记录格式有误。');
  if (!Number.isSafeInteger(start) || start <= 0 || start > Date.now() ||
    !Number.isSafeInteger(end) || (end !== 0 && (end < start || end > Date.now()))) {
    throw new ApiError(400,'旧版记录时间有误。');
  }
  const questions = data.set === 'ib' ? legacyQuestions.filter(q => q.source) : legacyQuestions;
  const {answers,index} = draftInput(questions,data);
  const id = crypto.randomUUID();
  const title = '旧版 · ' + (data.set === 'ib' ? modes.ib : '综合练习');
  await db.prepare(`
    INSERT INTO practice_attempts(id,student_id,mode,title,questions,answers,question_index,started_at)
    VALUES(?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING
  `).bind(id,student,'legacy',title,JSON.stringify(questions),JSON.stringify(answers),index,start).run();
  const current = await db.prepare(
    'SELECT * FROM practice_attempts WHERE student_id = ? AND mode = ? LIMIT 1'
  ).bind(student,'legacy').first();
  if (!current) throw new ApiError(409,'请先完成正在进行的练习，再导入旧记录。');
  return end && current.id === id ? submit(db,current,{answers,index,revision:0},end) : sendAttempt(current);
}

async function practiceApi(request,env,url) {
  const student = identity(request), {DB:db} = env;
  if (!db) throw new ApiError(503,'练习存储暂时不可用，请稍后重试。');
  const {pathname} = url, {method} = request;
  const base = '/api/practice';
  if (method === 'GET') {
    if (pathname === base) return json(await dashboard(db,student));
    if (pathname === base + '/history') return json(await history(db,student.id,pageOffset(url)));
    if (pathname === base + '/mistakes') return json(await mistakeList(db,student.id,pageOffset(url),url.searchParams.get('state')));
  }
  if (method === 'POST' && pathname === base + '/start') return json(await start(db,student.id,await input(request,url)));
  if (method === 'POST' && pathname === base + '/legacy') return json(await importLegacy(db,student.id,await input(request,url)));

  const match = pathname.match(/^\/api\/practice\/attempts\/([a-z0-9-]{36})(?:\/(submit|pause|resume|abandon))?$/);
  if (!match) throw new ApiError(404,'没有找到这个页面。');
  const row = await attemptRow(db,student.id,match[1]);
  if (!row) throw new ApiError(404,'没有找到这份练习。');
  if (method === 'GET' && !match[2]) return json(sendAttempt(row));
  if (method === 'PUT' && !match[2]) return json(await saveDraft(db,row,await input(request,url)));
  if (method === 'POST' && match[2]) {
    const data = await input(request,url);
    return json(match[2] === 'submit' ? await submit(db,row,data) : await changeAttempt(db,row,data,match[2]));
  }
  throw new ApiError(405,'不支持此操作。');
}

export default {
  async fetch(request,env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await practiceApi(request,env,url);
      } catch (error) {
        if (error instanceof ApiError) return json({error:error.message},error.status);
        console.error('Practice request failed',error instanceof Error ? error.message : 'Unknown error');
        return json({error:'保存或读取练习时出现问题，请重试。'},500);
      }
    }
    const asset = assets[url.pathname === '/' ? '/index.html' : url.pathname];
    if (asset && ['GET','HEAD'].includes(request.method)) {
      return new Response(request.method === 'HEAD' ? null : asset.body,{headers:{
        ...privateHeaders,'content-type':asset.type,'referrer-policy':'same-origin',
      }});
    }
    return new Response('页面不存在',{status:404,headers:{...privateHeaders,'content-type':'text/plain; charset=utf-8'}});
  },
};
