import { isAngle, isProbability, numericAnswer } from './practice-score.mjs';
import { practiceVideoPanel } from './lesson-resources.mjs';

const $ = id => document.getElementById(id);
const letters = 'abcdefghijklmnopqrstuvwxyz';
const levelNames = {1:'基础',2:'进阶',3:'挑战'};
const statusText = {correct:'正确',incorrect:'错误',blank:'未作答',invalid:'答案格式未识别'};
const abilityText = {collecting:'积累样本中',priority:'优先补强',practicing:'持续练习',strong:'强项'};
const base = '/api/practice';
const preferenceKey = 'aa-hl-vectors-preferences';
const clockNames = {study:'日常练习',exam:'考试模拟'};
if (!location.hash && new URLSearchParams(location.search).get('view') === 'challenge') {
  history.replaceState(null,'',location.pathname + '#challenge');
}

let info, draft, result, clock, serverOffset = 0;
let edits = 0, savedEdits = 0, saveTimer, saving, submitting = false;
let currentScreen, routeVersion = 0, historyOffset, mistakeOffset, mistakeState = 'open', mistakeVersion = 0;
const busy = new Set();
let chosenTopic = 'skew';
let challengeChapter = '';
let challengeFormat = '';
try {
  const options = JSON.parse(localStorage.getItem(preferenceKey));
  if (options?.language === 'en') $('language').value = 'en';
  if (options?.clock === 'exam') $('timer-kind').value = 'exam';
  if (typeof options?.topic === 'string') chosenTopic = options.topic;
} catch {
  // Default selections apply when device preferences are unavailable.
}

function rememberPreferences() {
  try {
    localStorage.setItem(preferenceKey,JSON.stringify({
      language:$('language').value,clock:$('timer-kind').value,topic:chosenTopic,
    }));
  } catch {
    // The current choices still apply.
  }
}
for (const id of ['language','timer-kind']) $(id).addEventListener('change',rememberPreferences);

function makeElement(tag,className,text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

function link(label,href,className = 'plain-link') {
  const anchor = makeElement('a',className,label);
  anchor.href = href;
  return anchor;
}

function action(label,callback,className = 'practice-button') {
  const button = makeElement('button',className,label);
  button.type = 'button';
  button.addEventListener('click',callback);
  return button;
}

async function api(path = '',method = 'GET',data,keepalive = false) {
  const options = {method,cache:'no-store',keepalive};
  if (data !== undefined) {
    options.headers = {'Content-Type':'application/json'};
    options.body = JSON.stringify(data);
  }
  const response = await fetch(base + path,options);
  const json = response.headers.get('content-type')?.includes('application/json');
  const payload = json ? await response.json() : {};
  if (response.redirected || response.status === 401) {
    throw Object.assign(new Error('请登录 ChatGPT 后继续。'),{status:401});
  }
  if (!response.ok || !json) {
    throw Object.assign(new Error(payload.error || '暂时无法读取练习，请重试。'),{status:response.status});
  }
  return payload;
}

function showMessage(text = '',status = 0) {
  $('app-status').hidden = !text;
  $('app-message').textContent = text;
  $('signin').hidden = status !== 401;
  $('retry').hidden = !status || status === 401;
}

function reportError(error) {
  showMessage(error.message === 'Failed to fetch' ? '连接中断，请稍后重试。' : error.message,error.status || 503);
}

function display(screen) {
  currentScreen = screen;
  for (const id of ['setup','challenge','attempt','results','learning']) $(id).hidden = id !== screen;
  const choosing = screen === 'setup' || screen === 'challenge';
  if (choosing) $(screen + '-settings').append($('practice-settings'));
  else $('resume').hidden = true;
  const learning = screen === 'learning';
  const challenge = screen === 'challenge' || (screen === 'attempt' && draft?.questions[0]?.chapter)
    || (screen === 'results' && result?.questions[0]?.chapter);
  const activeLink = learning ? 'learning-link' : challenge ? 'challenge-link' : 'practice-link';
  const title = learning ? '我的向量学习' : $(activeLink).textContent;
  $('page-title').textContent = title;
  document.title = title + ' · AA HL 向量实验室';
  for (const id of ['learning-link','challenge-link','practice-link']) {
    if (id === activeLink) $(id).setAttribute('aria-current','page');
    else $(id).removeAttribute('aria-current');
  }
  if (screen !== 'attempt') clearInterval(clock);
}

function duration(ms) {
  const seconds = Math.max(0,Math.floor(ms/1000));
  return String(Math.floor(seconds/60)).padStart(2,'0') + ':' + String(seconds%60).padStart(2,'0');
}
const dateLabel = new Intl.DateTimeFormat('zh-CN',{dateStyle:'medium',timeStyle:'short'});

function paintClock() {
  if (draft) {
    const end = draft.pausedAt ?? Date.now() + serverOffset;
    $('timer').textContent = duration(end - draft.startedAt - draft.pausedMs);
  }
}

function recordFromV1() {
  try {
    const old = JSON.parse(localStorage.getItem('aa-hl-vectors-practice-v1'));
    if (!old || !['ib','all'].includes(old.set) || !old.answers ||
      !Number.isFinite(old.start) || !Number.isFinite(old.end)) return null;
    return old;
  } catch {
    return null;
  }
}

async function loadInfo() {
  info = await api();
  $('account-name').textContent = '已登录 · ' + info.name;
  $('account').hidden = false;
}

function attemptPath(id) {
  return '/attempts/' + id;
}

function practiceList(attempt) {
  return attempt.questions[0]?.chapter ? 'challenge' : '';
}

function navigate(hash = '') {
  const url = hash ? '#' + hash : location.pathname;
  if (location.hash !== (hash ? '#' + hash : '')) history.pushState(null,'',url);
  void route(true);
}

function acceptResult(data) {
  if (draft?.id === data.id) draft = null;
  info = null;
  result = data;
  navigate('result-' + data.id);
}

function loadDraft(data) {
  draft = data;
  edits = 0;
  savedEdits = 0;
  serverOffset = data.serverNow - Date.now();
  draftStatus('进度已保存');
}

async function run(key,button,callback) {
  if (busy.has(key)) return;
  busy.add(key);
  if (button) button.disabled = true;
  showMessage();
  try {
    await callback();
  } catch (error) {
    reportError(error);
  } finally {
    if (button) button.disabled = false;
    busy.delete(key);
  }
}

async function begin(mode,button,options = {}) {
  await run('start',button,async () => {
    if (info.active || draft) {
      await resumeAttempt();
      return;
    }
    const data = await api('/start','POST',{mode,language:$('language').value,clock:$('timer-kind').value,...options});
    loadDraft(data);
    info = null;
    navigate('attempt');
  });
}

async function resumeAttempt() {
  await run('resume',$('resume-button'),async () => {
    let data = draft;
    if (!data) data = await api(attemptPath(info.active.id));
    if (data.pausedAt !== null) data = await api(attemptPath(data.id) + '/resume','POST',{revision:data.revision});
    if (data.finishedAt !== null) {
      acceptResult(data);
      return;
    }
    if (data !== draft) loadDraft(data);
    navigate('attempt');
  });
}

function showResume() {
  const active = info.active;
  $('resume').hidden = !active;
  if (active) {
    const state = active.pausedAt ? ' · 已暂停' : active.clock === 'exam' ? ' · 计时中' : '';
    $('resume-text').textContent = active.title + ' · 第 ' + (active.index + 1) + ' 题' + state;
  }
}

function showSetup(focus) {
  display('setup');
  showResume();
  const active = info.active;
  const suggested = info.recommendedSteps.length ? '优先补练 ' + info.recommendedSteps.join('、') + '。' : '按各解题步骤的答题记录调整难度。';
  const cards = [
    ['adaptive','自适应练习',suggested,'5 题 · 约 15–25 分钟'],
    ['mixed','综合换题','轮换题型和数值，优先出新题。','5 题 · 约 20 分钟'],
    ['ib','IB 真题改编','从 ' + info.bank.ib + ' 道题中抽取，交卷后可打开题源。','4 题 · 约 25 分钟'],
    ['topic','专项练习','','3 题 · 约 12 分钟'],
  ];
  $('sets').replaceChildren(...cards.map(([mode,name,description,detail]) => {
    const tile = makeElement('article','set-tile' + (mode === 'adaptive' ? ' recommended' : ''));
    const button = action('开始' + name,() => begin(mode,button,mode === 'topic' ? {topic:chosenTopic} : {}),'practice-button primary');
    button.disabled = Boolean(active);
    tile.append(makeElement('h3','',name));
    if (mode === 'topic') {
      const label = makeElement('label','topic-select','考点');
      const select = makeElement('select');
      for (const {id,name} of info.topics) {
        const option = makeElement('option','',name);
        option.value = id;
        select.append(option);
      }
      if (info.topics.some(topic => topic.id === chosenTopic)) select.value = chosenTopic;
      else chosenTopic = select.value;
      select.addEventListener('change',() => {
        chosenTopic = select.value;
        rememberPreferences();
      });
      label.append(select);
      tile.append(label);
    } else {
      tile.append(makeElement('p','',description));
    }
    tile.append(makeElement('p','set-detail',detail),button);
    return tile;
  }));
  $('legacy-import').hidden = Boolean(active) || info.legacyImported || !recordFromV1();
  if (focus) $('setup-title').focus();
}

function renderChallengeList() {
  const {questions} = info.challenges;
  const inChapter = questions.filter(question => !challengeChapter || question.chapter === challengeChapter)
    .sort((a,b) => a.minutes - b.minutes);
  const short = inChapter.filter(question => question.format === 'short');
  const long = inChapter.filter(question => question.format === 'long');
  const shown = challengeFormat ? (challengeFormat === 'short' ? short : long)
    : Array.from({length:Math.max(short.length,long.length)},(_,i) => [short[i],long[i]]).flat().filter(Boolean);
  $('challenge-count').textContent = challengeFormat ? '共 ' + shown.length + ' 道'
    : short.length + ' 道短题 · ' + long.length + ' 道多问长题';
  $('draw-challenge').disabled = Boolean(info.active) || !shown.length;
  for (const button of $('challenge-formats').querySelectorAll('button')) {
    button.setAttribute('aria-pressed',String(button.dataset.format === challengeFormat));
  }
  $('challenge-list').replaceChildren(...shown.map(question => {
    const start = action('',() => begin('challenge',start,{questionId:question.id}),'card challenge-entry');
    start.setAttribute('aria-label','挑战' + question.title);
    start.disabled = Boolean(info.active);
    const type = question.format === 'long' ? '多问长题' : '短题';
    const header = makeElement('span','challenge-entry-head');
    header.append(makeElement('span','question-topic',question.topic),makeElement('span','challenge-type ' + question.format,type));
    start.append(header,
      makeElement('span','challenge-name',question.title),
      makeElement('span','secondary',question.partCount + ' 小问 · ' + question.marks + ' 分 · 建议 ' + question.minutes + ' 分钟'),
      makeElement('span','challenge-source',question.sourceKind),
    );
    return start;
  }));
  if (!shown.length) $('challenge-list').append(makeElement('p','secondary','这组筛选下没有题目。'));
}

function showChallenge(focus) {
  display('challenge');
  showResume();
  const select = $('challenge-chapter');
  select.replaceChildren(new Option('全部章节',''),
    ...Object.entries(info.challenges.chapters).map(([id,name]) => new Option(name,id)));
  select.value = challengeChapter;
  renderChallengeList();
  if (focus) $('challenge-title').focus();
}

$('challenge-chapter').addEventListener('change',event => {
  challengeChapter = event.target.value;
  renderChallengeList();
});
$('challenge-formats').addEventListener('click',event => {
  const button = event.target.closest('[data-format]');
  if (!button) return;
  challengeFormat = button.dataset.format;
  renderChallengeList();
});
$('draw-challenge').addEventListener('click',event => {
  void begin('challenge',event.currentTarget,{chapter:challengeChapter || undefined,format:challengeFormat || undefined});
});

function draftStatus(message,status = 0) {
  $('draft-message').textContent = message;
  $('retry-save').hidden = !status || status === 409;
  $('reload-draft').hidden = status !== 409;
}

function draftInput() {
  return {answers:{...draft.answers},index:draft.index,revision:draft.revision};
}

function scheduleSave() {
  edits++;
  draftStatus('正在保存进度…');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { void flushDraft(); },400);
}

function flushDraft() {
  clearTimeout(saveTimer);
  if (saving) return saving;
  if (!draft || savedEdits === edits) return Promise.resolve(true);
  saving = (async () => {
    try {
      while (draft && edits !== savedEdits) {
        const target = draft;
        const sent = edits;
        const data = await api(attemptPath(target.id),'PUT',draftInput(),true);
        if (draft !== target) return true;
        if (data.finishedAt !== undefined && data.finishedAt !== null) {
          acceptResult(data);
          return true;
        }
        draft.revision = data.revision;
        savedEdits = sent;
      }
      draftStatus('进度已保存');
      return true;
    } catch (error) {
      draftStatus(error.status === 409 ? error.message : '进度尚未保存，请重试。',error.status || 503);
      return false;
    }
  })().finally(() => { saving = null; });
  return saving;
}

function answerKey(question,index) {
  return question.id + '-' + index;
}

const checkpointKey = (question,index) => answerKey(question,index) + '-step';

function rawAnswer(question,index) {
  const raw = draft.answers[answerKey(question,index)];
  return typeof raw === 'string' ? raw : '';
}

function activeParts(question) {
  return [...question.parts.entries()].filter(([i]) => question.focusPart === undefined || question.focusPart === i);
}

function answered(question) {
  return activeParts(question).every(([i]) => rawAnswer(question,i).trim());
}

function renderProgress() {
  const list = draft.questions;
  const question = list[draft.index];
  if (list.length === 1 && question.chapter) {
    const parts = activeParts(question);
    const filled = parts.filter(([i]) => rawAnswer(question,i).trim()).length;
    $('progress-label').textContent = '已填写 ' + filled + ' / ' + parts.length + ' 个小问'
      + (question.focusPart === undefined ? ' · 建议 ' + question.minutes + ' 分钟' : '');
    const nav = $('part-nav');
    if (nav) {
      parts.forEach(([i],position) => {
        const button = nav.children[position];
        const complete = Boolean(rawAnswer(question,i).trim());
        button.classList.toggle('answered',complete);
        button.setAttribute('aria-label','跳到第 (' + letters[i] + ') 问' + (complete ? '，已填写' : ''));
      });
    }
    return;
  }
  $('progress-label').textContent = '第 ' + (draft.index + 1) + ' / ' + list.length
    + ' 题 · 已完成 ' + list.filter(answered).length + ' 题';
  [...$('question-nav').children].forEach((button,i) => {
    button.classList.toggle('answered',answered(list[i]));
    button.setAttribute('aria-label','第 ' + (i + 1) + ' 题' + (answered(list[i]) ? '，已完成' : ''));
    if (i === draft.index) button.setAttribute('aria-current','step');
    else button.removeAttribute('aria-current');
  });
}

function questionHeader(question,index,heading) {
  const header = makeElement('div','question-header');
  const label = question.chapter ? question.source?.kind ?? '原创挑战' : question.source ? 'IB 真题改编' : levelNames[question.level];
  header.append(makeElement('p','question-topic',question.topic + ' · ' + label));
  const title = makeElement(heading,'', (question.chapter ? '' : (index + 1) + '. ') + question.title);
  if (heading === 'h2') {
    title.id = 'question-title';
    title.tabIndex = -1;
  }
  header.append(title);
  for (const given of question.givens) {
    const paragraph = makeElement('p','question-given');
    paragraph.innerHTML = given;
    header.append(paragraph);
  }
  return header;
}

function textField(name,labelText) {
  const input = makeElement('input','answer-input');
  input.type = 'text';
  input.name = name;
  input.maxLength = 80;
  input.spellcheck = false;
  input.value = draft.answers[name] ?? '';
  input.placeholder = '输入答案';
  input.setAttribute('aria-label',labelText);
  return input;
}

function formatHint(part) {
  if (isProbability(part)) return '概率可填分数、小数或百分数。例如 2/5、0.4 和 40% 表示同一个数。';
  if (part.unit === 'radians') return '默认用弧度，可填 π/6、0.524 rad，或带 ° 的等价值。';
  if (isAngle(part)) return '角度默认用度，近似值可保留两位小数。弧度可填 π/2 或 1.571 rad。';
  if (part.unit === 'minutes') return '时间以分钟计。可以只填数值，也可以带上 min 或“分钟”。';
  if (part.answerSymbol) return '可填小数、分数或根式，也可写成“' + part.answerSymbol + ' = …”。';
  return '可填小数、分数或根式，例如 0.4、2/5、4/(√6)。';
}

function formatFeedback(input,part) {
  const note = makeElement('p','format-feedback');
  note.id = input.name + '-format';
  note.setAttribute('aria-live','polite');
  input.setAttribute('aria-describedby',input.name + '-hint ' + note.id);
  const check = () => {
    const invalid = Boolean(input.value.trim()) && !Number.isFinite(numericAnswer(input.value.trim(),part));
    input.setAttribute('aria-invalid',String(invalid));
    note.textContent = invalid ? '还读不出这个写法。' + formatHint(part) : '';
  };
  input.addEventListener('blur',check);
  input.addEventListener('input',() => { if (input.getAttribute('aria-invalid') === 'true') check(); });
  check();
  return note;
}

function checkpointField(question,part,i) {
  const block = makeElement('div','step-input-block');
  const label = makeElement('label','',part.checkpoint.prompt);
  const input = textField(checkpointKey(question,i),'第 (' + letters[i] + ') 问的步骤答案');
  label.append(input);
  const note = part.checkpoint.focused ? '本次练习会用这一步判断订正结果' : '选填 · 可拿 ' + part.checkpoint.marks + ' 分步骤分';
  const hint = makeElement('p','answer-hint',note);
  hint.id = input.name + '-hint';
  block.append(label,hint,formatFeedback(input,part.checkpoint));
  return block;
}

function answerField(question,part,i) {
  const group = makeElement('fieldset','question-part');
  group.id = 'part-' + i;
  group.tabIndex = -1;
  const name = answerKey(question,i);
  const legend = makeElement('legend','');
  legend.append(makeElement('span','', '(' + letters[i] + ') ' + part.prompt),makeElement('span','part-marks',part.marks + ' 分'));
  group.append(legend);
  if (part.checkpoint) group.append(checkpointField(question,part,i));
  if (part.options) {
    const options = makeElement('div','answer-options');
    for (const [index,value] of part.options.entries()) {
      const label = makeElement('label','answer-option');
      const input = makeElement('input');
      input.type = 'radio';
      input.name = name;
      input.value = index;
      input.checked = input.value === rawAnswer(question,i);
      const content = makeElement('span');
      content.innerHTML = value;
      label.append(input,content);
      options.append(label);
    }
    group.append(options);
  } else {
    const input = textField(name,'第 (' + letters[i] + ') 问答案');
    const hint = makeElement('p','answer-hint',formatHint(part));
    hint.id = name + '-hint';
    group.append(input,hint,formatFeedback(input,part));
  }
  if (part.hint) {
    const details = makeElement('details','part-hint');
    details.append(makeElement('summary','','看 (' + letters[i] + ') 问提示'),makeElement('p','',part.hint));
    group.append(details);
  }
  return group;
}

function questionHints(hints) {
  if (!hints?.length) return [];
  const panel = makeElement('div','question-hints');
  const list = makeElement('ol');
  list.setAttribute('aria-live','polite');
  let shown = 0;
  const more = action('看第一条提示',() => {
    const item = makeElement('li');
    item.innerHTML = hints[shown++];
    list.append(item);
    more.textContent = shown === hints.length ? '提示已看完' : '看下一条提示';
    more.disabled = shown === hints.length;
  });
  panel.append(more,list);
  return [panel];
}

function subquestionNav(parts) {
  const nav = makeElement('nav','question-nav part-nav');
  nav.id = 'part-nav';
  nav.setAttribute('aria-label','跳转小问');
  for (const [i] of parts) {
    nav.append(action('(' + letters[i] + ')',() => {
      const field = $('part-' + i);
      field.focus({preventScroll:true});
      field.scrollIntoView({block:'start'});
    },'question-jump'));
  }
  return nav;
}

function recheckContext(question) {
  if (question.focusPart === undefined) return [];
  const label = makeElement('p','secondary recheck-note','这次复测原题的 (' + letters[question.focusPart] + ') 问。');
  if (question.focusPart === 0) return [label];
  const earlier = makeElement('details','part-hint');
  const list = makeElement('ul','earlier-parts');
  for (const [i,part] of question.parts.slice(0,question.focusPart).entries()) {
    list.append(makeElement('li','', '(' + letters[i] + ') ' + part.prompt));
  }
  earlier.append(makeElement('summary','','查看前面的小问'),list);
  return [label,earlier];
}

function renderQuestion(index,focus = true,changed = true) {
  const list = draft.questions;
  if (index < 0 || index >= list.length) return;
  if (changed && draft.index !== index) {
    draft.index = index;
    scheduleSave();
  }
  const question = list[index];
  const parts = activeParts(question);
  $('question-body').replaceChildren(questionHeader(question,index,'h2'),
    ...recheckContext(question),...questionHints(question.hints),
    ...(question.chapter && parts.length > 1 ? [subquestionNav(parts)] : []),
    ...parts.map(([i,part]) => answerField(question,part,i)));
  if (draft.clock === 'study' && question.chapter) {
    const videos = practiceVideoPanel(question,true);
    if (videos) $('question-body').append(videos);
  }
  $('previous').disabled = index === 0;
  $('previous').hidden = list.length === 1 && Boolean(question.chapter);
  $('next').hidden = index === list.length - 1;
  $('confirm-submit').hidden = true;
  renderProgress();
  if (focus) $('question-title').focus();
}

function showAttempt(focus) {
  display('attempt');
  $('attempt-name').textContent = draft.title + ' · ' + clockNames[draft.clock];
  $('timer-label').textContent = draft.clock === 'exam' ? '连续计时' : '练习用时';
  $('leave').textContent = draft.clock === 'study' ? '保存并暂停' : '保存退出';
  $('question-nav').hidden = draft.questions.length === 1 && Boolean(draft.questions[0].chapter);
  $('question-nav').replaceChildren(...draft.questions.map((_,i) =>
    action(String(i + 1),() => renderQuestion(i),'question-jump')));
  clearInterval(clock);
  paintClock();
  clock = setInterval(paintClock,1000);
  renderQuestion(draft.index,focus,false);
}

function diagramLink(question) {
  if (!question.scene) return null;
  const params = new URLSearchParams({scene:JSON.stringify({...question.scene,title:question.title})});
  const anchor = link('用原题参数看 3D 图','./?' + params);
  anchor.target = '_blank';
  anchor.rel = 'noopener';
  return anchor;
}

function probabilityWalk({weights,start}) {
  const total = weights.reduce((sum,value) => sum + value,0);
  const panel = makeElement('div','probability-walk');
  const controls = makeElement('div','walk-controls');
  controls.setAttribute('role','group');
  controls.setAttribute('aria-label','选择起始分数');
  const bar = makeElement('div','walk-bar');
  bar.setAttribute('aria-hidden','true');
  for (const weight of weights) {
    const segment = makeElement('span');
    segment.style.flexGrow = weight;
    bar.append(segment);
  }
  const subscript = n => String(n).replace(/\d/g,digit => '₀₁₂₃₄₅₆₇₈₉'[Number(digit)]);
  const explanation = makeElement('output','walk-result');
  explanation.setAttribute('aria-live','polite');
  function show(score) {
    const terms = weights.slice(0,score);
    const sum = terms.reduce((a,b) => a+b,0);
    [...controls.children].forEach((btn,i) => btn.setAttribute('aria-pressed',String(i === score)));
    [...bar.children].forEach((segment,i) => segment.classList.toggle('included',i < score));
    const subtotal = terms.length > 1 ? '(' + terms.join(' + ') + ')/' + total + ' = ' : '';
    const fraction = sum + '/' + total;
    const percent = Number((100*sum/total).toFixed(1));
    explanation.textContent = '从 ' + score + ' 分起步，R' + subscript(score) + ' = ' + subtotal + fraction
      + (100*sum % total === 0 ? ' = ' : ' ≈ ') + percent + '%。';
  }
  for (let score=0;score<=weights.length;score++) {
    controls.append(action(score + ' 分',() => show(score),'walk-choice'));
  }
  panel.append(makeElement('h4','','换个起点，胜率怎么变？'),controls,bar,
    makeElement('p','walk-caption','五段宽度表示相邻起点的胜率增量，各占 ' + weights.join('、') + ' 份，合计 ' + total + ' 份。着色的部分相加，就是所选起点的胜率。'),explanation);
  show(start);
  return panel;
}

function solutionNotes(reasoning) {
  if (!reasoning) return [];
  const why = makeElement('section','solution-notes');
  why.append(makeElement('h4','','为什么这样做'),makeElement('p','',reasoning.approach));
  const pitfall = makeElement('p','pitfall');
  pitfall.append(makeElement('strong','','容易算错的地方　'),reasoning.pitfall);
  if (reasoning.increments) why.append(probabilityWalk(reasoning.increments));
  why.append(pitfall);
  return [why];
}

function reviewQuestion(question,index,report,answers) {
  const section = makeElement('article','card review-card');
  section.append(questionHeader(question,index,'h3'));
  for (const [i,part] of activeParts(question)) {
    const status = report.grades[index][i];
    const score = report.partScores?.[index]?.[i] ?? (status === 'correct' ? part.marks : 0);
    const raw = answers[answerKey(question,i)] || '';
    const group = makeElement('div','review-part');
    const header = makeElement('div','review-part-head');
    const statusLabel = status === 'correct' || score === 0 ? statusText[status] : statusText[status] + ' · 步骤得分';
    header.append(makeElement('h4','', '(' + letters[i] + ') ' + part.prompt),
      makeElement('span','mark-tag ' + status,statusLabel + ' · ' + score + '/' + part.marks + ' 分'));
    const yours = makeElement('p','your-answer','你的答案 ');
    const value = makeElement('span');
    if (part.options && raw) value.innerHTML = part.options[Number(raw)] ?? '—';
    else value.textContent = raw.trim() || '—';
    yours.append(value);
    const answer = makeElement('p','model-answer');
    answer.innerHTML = '<strong>参考答案</strong> ' + part.answer;
    const work = makeElement('ul','solution-work');
    work.replaceChildren(...part.work.map(line => {
      const item = makeElement('li');
      item.innerHTML = line;
      return item;
    }));
    group.append(header);
    if (status === 'invalid') group.append(makeElement('p','format-feedback',formatHint(part)));
    if (part.stepName && (status === 'incorrect' || status === 'blank')) {
      group.append(makeElement('p','answer-hint','可复习这一步 · ' + part.stepName));
    }
    if (part.checkpoint) {
      const stepStatus = report.checkpoints?.[index]?.[i];
      const rawStep = answers[checkpointKey(question,i)];
      if (rawStep) {
        const credit = status !== 'correct' && score ? ' · 步骤得 ' + score + ' 分' : '';
        group.append(makeElement('p','step-badge','你的步骤答案 ' + rawStep + ' · ' + statusText[stepStatus] + credit));
      }
    }
    group.append(yours,answer,work);
    section.append(group);
  }
  section.append(...solutionNotes(question.reasoning));
  const videos = practiceVideoPanel(question);
  if (videos) section.append(videos);
  const links = makeElement('div','review-links');
  const diagram = diagramLink(question);
  if (diagram) links.append(diagram);
  if (question.source) {
    const source = makeElement('a','exam-source',(question.chapter ? '题源 ' : '原卷 ') + question.source.label);
    source.href = question.source.url;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    links.append(source);
  }
  if (links.children.length) section.append(links);
  return section;
}


function showResults(data,focus) {
  display('results');
  $('score-set').textContent = data.title + ' · ' + clockNames[data.clock];
  const challenge = Boolean(data.questions[0]?.chapter);
  $('again-link').textContent = challenge ? '再挑一道难题' : '再练一组';
  $('again-link').href = challenge ? '#challenge' : './practice.html';
  const {earned,total,correct,count} = data.report;
  const totals = [
    ['得分',earned + ' / ' + total],['答对小问',correct + ' / ' + count],
    ['总用时',duration(data.elapsedMs)],
  ];
  $('summary-scores').replaceChildren(...totals.map(([label,value]) => {
    const item = makeElement('div');
    item.append(makeElement('dt','',label),makeElement('dd','',value));
    return item;
  }));
  $('reviews').replaceChildren(...data.questions.map((q,i) => reviewQuestion(q,i,data.report,data.answers)));
  if (focus) $('results-title').focus();
}

function showProfile() {
  const strengths = info.profile.filter(skill => skill.status === 'strong').map(skill => skill.name);
  const prompts = [];
  if (info.recommendedSteps.length) prompts.push('建议先练 ' + info.recommendedSteps.join('、') + '。');
  if (strengths.length) prompts.push(strengths.join('、') + '表现较稳。');
  $('profile-summary').textContent = prompts.join('') || '交卷后，这里会显示各知识点的作答表现。';
  $('start-recommended').textContent = info.active ? '继续上次练习' : '开始自适应练习';
  $('skill-list').replaceChildren(...info.profile.map(skill => {
    const card = makeElement('article','skill-card');
    const head = makeElement('div','skill-head');
    head.append(makeElement('h3','',skill.name),makeElement('span','skill-status ' + skill.status,abilityText[skill.status]));
    card.append(head);
    if (!skill.assessed && !skill.steps.length) {
      card.append(makeElement('p','','待作答'));
      return card;
    }
    if (skill.assessed) card.append(makeElement('p','','答对 ' + skill.correct + '/' + skill.assessed + ' 个小问 · ' + skill.accuracy + '%'));
    if (skill.steps.length) {
      const list = makeElement('ul','skill-steps');
      const priority = new Set(skill.weakSteps.map(step => step.id));
      for (const step of skill.steps) {
        const entry = makeElement('li');
        entry.append(makeElement(priority.has(step.id) ? 'strong' : 'span','',step.name),
          makeElement('span','',step.correct + '/' + step.assessed));
        list.append(entry);
      }
      card.append(list);
    }
    if (skill.status === 'priority' && !skill.weakSteps.length) card.append(makeElement('p','',skill.tip));
    return card;
  }));
}

async function loadHistory(reset) {
  const offset = reset ? 0 : historyOffset;
  if (offset === null) return;
  const version = routeVersion;
  const page = await api('/history?offset=' + offset);
  if (version !== routeVersion) return;
  historyOffset = page.nextOffset;
  $('history-summary').textContent = '已交卷 ' + info.rounds + ' 次';
  if (reset) $('history-list').replaceChildren();
  for (const item of page.items) {
    const row = makeElement('article','history-row');
    const head = makeElement('div');
    head.append(makeElement('h3','',item.title),
      makeElement('p','secondary',dateLabel.format(item.finishedAt) + ' · ' + clockNames[item.clock] + ' · 用时 ' + duration(item.elapsedMs)));
    row.append(head,makeElement('strong','',item.score + ' / ' + item.total),link('查看解析','#result-' + item.id));
    $('history-list').append(row);
  }
  if (reset && !page.items.length) $('history-list').append(makeElement('p','secondary','第一份成绩将在你交卷后出现在这里。'));
  $('more-history').hidden = historyOffset === null;
}

function mistakeCard(item) {
  const card = makeElement('article','mistake-item');
  const raw = item.part.options && item.answer ? item.part.options[Number(item.answer)] : null;
  const label = makeElement('p','question-topic',item.topic + ' · ' + (item.stepName ?? statusText[item.grade]));
  const givens = makeElement('details','mistake-givens');
  givens.append(makeElement('summary','','完整题干'));
  for (const line of item.givens) {
    const text = makeElement('p');
    text.innerHTML = line;
    givens.append(text);
  }
  const answer = makeElement('p','your-answer','上次作答 ');
  const value = makeElement('span');
  if (raw) value.innerHTML = raw;
  else value.textContent = item.answer.trim() || '—';
  answer.append(value);
  const solution = makeElement('details');
  const model = makeElement('p','model-answer');
  model.innerHTML = item.part.answer;
  const work = makeElement('ul','solution-work');
  for (const line of item.part.work) {
    const listItem = makeElement('li');
    listItem.innerHTML = line;
    work.append(listItem);
  }
  solution.append(makeElement('summary','','答案与解析'),model,work,...solutionNotes(item.reasoning));
  const videos = practiceVideoPanel(item);
  if (videos) solution.append(videos);
  const actions = makeElement('div','mistake-actions');
  const where = {questionId:item.id,partIndex:item.partIndex};
  if (!item.resolvedAt) {
    const redo = action('重做原题',() => begin('review',redo,where));
    redo.disabled = Boolean(info.active);
    actions.append(redo);
  }
  if (item.due || !item.chapter) {
    const label = item.due ? (item.chapter ? '复测原题' : '开始复测') : '练同考点变式';
    const followUp = action(label,() => begin(item.due ? 'recheck' : 'variant',followUp,where),'practice-button primary');
    followUp.disabled = Boolean(info.active);
    actions.append(followUp);
  }
  const diagram = diagramLink(item);
  if (diagram) actions.append(diagram);
  actions.append(link('查看原练习','#result-' + item.attemptId));
  card.append(label,makeElement('h3','',item.title),givens,
    makeElement('p','mistake-prompt','(' + letters[item.partIndex] + ') ' + item.part.prompt),answer,solution);
  if (item.reviewAt) card.append(makeElement('p','secondary',item.due ? '现在可以复测。' : '可复测时间 · ' + dateLabel.format(item.reviewAt)));
  if (item.recheckedAt) card.append(makeElement('p','secondary','已通过复测'));
  card.append(actions);
  return card;
}

async function loadMistakes(reset) {
  const offset = reset ? 0 : mistakeOffset;
  if (offset === null) return;
  const version = routeVersion, sequence = ++mistakeVersion, state = mistakeState;
  const page = await api('/mistakes?state=' + state + '&offset=' + offset);
  if (version !== routeVersion || sequence !== mistakeVersion) return;
  mistakeOffset = page.nextOffset;
  $('mistake-summary').textContent = info.mistakes + ' 个小问待重做 · ' + info.due + ' 个到期复测'
    + (info.active ? ' · 请先处理进行中的练习' : '');
  const empty = {open:'暂无待重做的错题。',due:'当前没有到期的复测。',resolved:'还没有订正记录。'};
  for (const id of Object.keys(empty)) $('filter-' + id).setAttribute('aria-pressed',String(state === id));
  if (reset) $('mistake-list').replaceChildren();
  $('mistake-list').append(...page.items.map(mistakeCard));
  if (reset && !page.items.length) $('mistake-list').append(makeElement('p','secondary',empty[state]));
  $('more-mistakes').hidden = mistakeOffset === null;
}

async function route(focus = false) {
  const version = ++routeVersion;
  const hash = location.hash.slice(1);
  showMessage();
  if (currentScreen === 'attempt' && hash !== 'attempt') void flushDraft();
  try {
    if (!info) await loadInfo();
    if (routeVersion !== version) return;
    if (hash === 'challenge') {
      showChallenge(focus);
      return;
    }
    if (hash === 'attempt') {
      if (!draft && info.active) {
        const data = await api(attemptPath(info.active.id));
        if (routeVersion !== version) return;
        if (data.finishedAt !== null) {
          acceptResult(data);
          return;
        }
        loadDraft(data);
      }
      if (draft?.pausedAt != null) {
        navigate(practiceList(draft));
        return;
      }
      if (draft) {
        showAttempt(focus);
        return;
      }
    }
    if (/^result-[a-f0-9-]{36}$/i.test(hash)) {
      const id = hash.slice(7);
      const data = result?.id === id ? result : await api(attemptPath(id));
      if (routeVersion !== version) return;
      if (data.finishedAt !== null) {
        result = data;
        showResults(result,focus);
        return;
      }
      navigate('attempt');
      return;
    }
    if (hash === 'learning' || hash === 'history' || hash === 'mistakes') {
      const panel = hash === 'learning' ? 'profile' : hash;
      display('learning');
      for (const id of ['profile','history','mistakes']) {
        const active = id === panel;
        $(id + '-panel').hidden = !active;
        if (active) $(id + '-link').setAttribute('aria-current','page');
        else $(id + '-link').removeAttribute('aria-current');
      }
      if (panel === 'profile') showProfile();
      if (panel === 'history') await loadHistory(true);
      if (panel === 'mistakes') await loadMistakes(true);
      if (focus && routeVersion === version) $(panel + '-panel').querySelector('h2').focus();
      return;
    }
    showSetup(focus);
  } catch (error) {
    if (routeVersion === version) reportError(error);
  }
}

$('practice-link').addEventListener('click',event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate();
});
$('resume-button').addEventListener('click',resumeAttempt);
$('retry').addEventListener('click',() => {
  info = null;
  void route();
});
$('import-record').addEventListener('click',() => {
  void run('start',$('import-record'),async () => {
    const old = recordFromV1();
    if (!old) return;
    const data = await api('/legacy','POST',old);
    info = null;
    if (data.finishedAt !== null) acceptResult(data);
    else {
      loadDraft(data);
      navigate('attempt');
    }
  });
});

$('question-form').addEventListener('input',event => {
  const input = event.target;
  if (input.matches('.answer-input, .answer-option input')) {
    draft.answers[input.name] = input.value;
    $('confirm-submit').hidden = true;
    renderProgress();
    scheduleSave();
  }
});
$('previous').addEventListener('click',() => renderQuestion(draft.index - 1));
$('next').addEventListener('click',() => renderQuestion(draft.index + 1));
$('leave').addEventListener('click',() => {
  void run('pause',$('leave'),async () => {
    $('question-form').inert = true;
    try {
      if (!(await flushDraft()) || !draft) return;
      if (draft.clock === 'study') {
        const data = await api(attemptPath(draft.id) + '/pause','POST',{revision:draft.revision});
        if (data.finishedAt !== null) {
          acceptResult(data);
          return;
        }
        loadDraft(data);
      }
      info = null;
      navigate(practiceList(draft));
    } finally {
      $('question-form').inert = false;
    }
  });
});

const endDialog = $('end-dialog');
for (const id of ['end-from-attempt','end-from-setup']) {
  $(id).addEventListener('click',() => {
    $('end-error').textContent = '';
    endDialog.showModal();
  });
}
$('cancel-end').addEventListener('click',() => endDialog.close());
$('confirm-end').addEventListener('click',() => {
  const confirm = $('confirm-end');
  void run('end',confirm,async () => {
    $('end-error').textContent = '';
    try {
      if (!(await flushDraft())) {
        $('end-error').textContent = '进度已在另一处更新。请关闭对话框并载入最新进度。';
        return;
      }
      const data = draft ?? (info.active ? await api(attemptPath(info.active.id)) : null);
      if (!data) throw new Error('找不到进行中的练习，请刷新。');
      const response = await api(attemptPath(data.id) + '/abandon','POST',{revision:data.revision});
      endDialog.close();
      if (response.finishedAt) {
        acceptResult(response);
        return;
      }
      draft = null;
      info = null;
      navigate(currentScreen === 'challenge' ? 'challenge' : practiceList(data));
      showMessage('已结束本组，可以开始新练习。');
    } catch (error) {
      $('end-error').textContent = error.message;
    }
  });
});
$('retry-save').addEventListener('click',() => { void flushDraft(); });
$('reload-draft').addEventListener('click',() => {
  void run('reload',$('reload-draft'),async () => {
    const data = await api(attemptPath(draft.id));
    if (data.finishedAt !== null) acceptResult(data);
    else {
      loadDraft(data);
      if (data.pausedAt) { info = null; navigate(practiceList(data)); }
      else showAttempt(false);
    }
  });
});
$('question-form').addEventListener('submit',event => {
  event.preventDefault();
  if (event.submitter !== $('submit-attempt') || submitting) return;
  let blank = 0;
  for (const [index,question] of draft.questions.entries()) {
    for (const [i,part] of activeParts(question)) {
      const raw = rawAnswer(question,i).trim();
      if (!raw) blank++;
      const checkpoint = draft.answers[checkpointKey(question,i)]?.trim();
      let field;
      if (!part.options && raw && !Number.isFinite(numericAnswer(raw,part))) field = answerKey(question,i);
      else if (part.checkpoint && checkpoint && !Number.isFinite(numericAnswer(checkpoint,part.checkpoint))) field = checkpointKey(question,i);
      if (field) {
        renderQuestion(index,false);
        const input = $('question-form').elements.namedItem(field);
        const feedback = $(field + '-format');
        feedback.textContent += ' 可修改后交卷，也可清空这一栏。';
        input.focus();
        return;
      }
    }
  }
  $('submit-note').textContent = blank
    ? '还有 ' + blank + ' 个最终答案未填。确认交卷后可查看得分与解析。'
    : '确认交卷后将显示得分、用时和解析。';
  $('confirm-submit').hidden = false;
  $('keep-working').focus();
});
$('keep-working').addEventListener('click',() => {
  $('confirm-submit').hidden = true;
  $('submit-attempt').focus();
});
$('finish').addEventListener('click',async () => {
  if (submitting) return;
  submitting = true;
  $('question-form').inert = true;
  $('leave').disabled = true;
  $('end-from-attempt').disabled = true;
  try {
    if (!(await flushDraft()) || !draft) return;
    acceptResult(await api(attemptPath(draft.id) + '/submit','POST',draftInput()));
  } catch (error) {
    if (error.status === 409) draftStatus(error.message,409);
    else reportError(error);
  } finally {
    $('question-form').inert = false;
    $('leave').disabled = false;
    $('end-from-attempt').disabled = false;
    submitting = false;
  }
});
$('start-recommended').addEventListener('click',() => {
  if (info.active) void resumeAttempt();
  else void begin('adaptive',$('start-recommended'));
});
$('more-history').addEventListener('click',() => { void run('history',$('more-history'),() => loadHistory(false)); });
$('more-mistakes').addEventListener('click',() => { void run('more-mistakes',$('more-mistakes'),() => loadMistakes(false)); });
for (const state of ['open','due','resolved']) {
  $('filter-' + state).addEventListener('click',() => {
    if (state === mistakeState) return;
    mistakeState = state;
    loadMistakes(true).catch(reportError);
  });
}
window.addEventListener('hashchange',() => { void route(true); });
window.addEventListener('pagehide',() => {
  if (draft && !saving && edits !== savedEdits) void flushDraft();
});
void route();
