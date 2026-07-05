import { CATS, TYPES, COMBO, COMPAT_REASONS, QUADRANT_DESC, QUESTIONS, CITIES, PREF_TILES, DNA_LABELS } from './data.js';

/* ══ 8軸カラー（style.css の --ax-* と同期） ══ */
const AXC = { nature:'#3e9d63', urban:'#3d7eff', roots:'#b9762e', quiet:'#8a74d6', social:'#e85d9b', future:'#15a8a0', stable:'#5f7287', fluid:'#2eb4d8' };
const axIco = (key, style = '') => `<i class="ax-ico ax-${key}"${style ? ` style="${style}"` : ''}></i>`;
const RANK_CHIP = i => `<span class="rank-chip r${i + 1}">${['1st','2nd','3rd','4th'][i] || ''}</span>`;

/* ══ MBTI BIAS ══ */
// Bias deltas applied at final score mixing (20% weight). Scaled larger than before
// since they're blended in once at the end, not added pre-quiz on top of every answer.
const MBTI_BIAS = {
  E: { social: 10, quiet: -10 },
  I: { quiet: 10, social: -10 },
  S: { stable: 5, fluid: -5 },
  N: { fluid: 5, stable: -5 },
  T: { urban: 5, fluid: 5 },
  F: { social: 5, roots: 5 },
  J: { stable: 10, fluid: -10 },
  P: { fluid: 10, stable: -10 },
};
const MBTI_MIX_WEIGHT = 0.2;

const WORKER_URL = 'https://api.sumitype.com';
let diagnosticPayload = null;

/* ══ STATE ══ */
let selectedMBTI = null, userAge = null, qIndex = 0, scores = {}, answerHistory = [], answerTimings = [], questionStartTime = 0;
let questionTimerInterval = null, questionTimerTimeout = null;
let resultType = null, resultTypeRanked = null, resultWeights = null, partnerData = null;
let isViewingShared = false;
let currentCode = '';

/* ══ SCREENS ══ */
let currentScreen = 'top';
function showScreen(id) {
  const current = document.querySelector('.screen.active');
  const next = document.getElementById('screen-' + id);
  if (current) {
    current.style.opacity = '0';
    setTimeout(() => {
      current.classList.remove('active');
      current.style.opacity = '';
      next.classList.add('active');
      void next.offsetWidth;
      next.style.opacity = '1';
      window.scrollTo(0, 0);
    }, 150);
  } else {
    next.classList.add('active');
    void next.offsetWidth;
    next.style.opacity = '1';
    window.scrollTo(0, 0);
  }
  // Push state for browser back handling (quiz/result screens)
  if (id !== currentScreen) {
    if (id === 'quiz' || id === 'result') {
      history.pushState({ screen: id }, '', '');
    }
    currentScreen = id;
  }
}

// Browser back → confirm before leaving quiz, otherwise stay on result
window.addEventListener('popstate', (e) => {
  if (currentScreen === 'quiz') {
    if (quizInProgress && !confirm('診断を中断してトップに戻りますか？')) {
      history.pushState({ screen: 'quiz' }, '', '');
      return;
    }
    clearQuestionTimer();
    quizInProgress = false;
    const current = document.querySelector('.screen.active');
    const top = document.getElementById('screen-top');
    if (current && current !== top) { current.classList.remove('active'); current.style.opacity = ''; top.classList.add('active'); void top.offsetWidth; top.style.opacity = '1'; window.scrollTo(0, 0); currentScreen = 'top'; }
  }
  // result画面では戻らない（共有プロンプト由来のpopstateで結果が消えるのを防ぐ）
});

/* ══ LOGIC ══ */
function resetScores() { scores = {}; CATS.forEach(c => { scores[c.key] = 50; }); }

function getMBTIBiasScores(m) {
  const bias = {}; CATS.forEach(c => { bias[c.key] = 50; });
  if (!m) return bias;
  m.split('').forEach(l => { const b = MBTI_BIAS[l]; if (b) Object.entries(b).forEach(([k, v]) => { bias[k] = (bias[k] || 50) + v; }); });
  return bias;
}

function mixMBTIBias(userScores, mbti) {
  const bias = getMBTIBiasScores(mbti); const out = {};
  CATS.forEach(c => { out[c.key] = userScores[c.key] * (1 - MBTI_MIX_WEIGHT) + bias[c.key] * MBTI_MIX_WEIGHT; });
  return out;
}

function calcWeights(raw) {
  const BL = 50, delta = {}; CATS.forEach(c => { delta[c.key] = raw[c.key] - BL; });
  const mn = Math.min(...Object.values(delta)), shifted = {};
  CATS.forEach(c => { shifted[c.key] = delta[c.key] - mn + 1; });
  const tot = Object.values(shifted).reduce((a, b) => a + b, 0) || 1, pct = {};
  CATS.forEach(c => { pct[c.key] = Math.round(shifted[c.key] / tot * 100); });
  const sum = Object.values(pct).reduce((a, b) => a + b, 0);
  if (sum !== 100) { const mk = Object.keys(pct).reduce((a, b) => pct[a] > pct[b] ? a : b); pct[mk] += (100 - sum); }
  return pct;
}

function cosineSim(a, b) { const ks = CATS.map(c => c.key); let d = 0, ma = 0, mb = 0; ks.forEach(k => { const va = a[k] || 0, vb = b[k] || 0; d += va * vb; ma += va * va; mb += vb * vb; }); return (ma && mb) ? d / (Math.sqrt(ma) * Math.sqrt(mb)) : 0; }

function determineType(w) {
  const vs = CATS.map(c => w[c.key]), m = vs.reduce((a, b) => a + b, 0) / vs.length;
  const sd = Math.sqrt(vs.reduce((s, v) => s + (v - m) ** 2, 0) / vs.length);
  const ranked = TYPES.map(t => { let sim = cosineSim(w, t.weights); if (t.id === 'harmony') { if (sd > 4) sim *= 0.65; else if (sd < 3) sim *= 1.1; } return { ...t, similarity: sim }; }).sort((a, b) => b.similarity - a.similarity);
  resultTypeRanked = ranked; return ranked[0];
}

function calcScatterPos(w) {
  // X axis: left=つながり重視(social+roots), right=マイペース(quiet+fluid)
  const x = ((w.quiet || 0) + (w.fluid || 0)) - ((w.social || 0) + (w.roots || 0));
  // Y axis: top=自然・ゆとり(nature+quiet), bottom=都市・便利(urban+stable)
  const y = ((w.nature || 0) + (w.quiet || 0)) - ((w.urban || 0) + (w.stable || 0));
  return { x: Math.max(0, Math.min(1, 0.5 + x / 120)), y: Math.max(0, Math.min(1, 0.5 + y / 120)) };
}

function getDNALabel(w) {
  const sorted = CATS.map(c => ({ key: c.key, val: w[c.key] || 0 })).sort((a, b) => b.val - a.val);
  const t1 = sorted[0].key, t2 = sorted[1].key;
  return DNA_LABELS[t1 + '_' + t2] || DNA_LABELS[t2 + '_' + t1] || { name: CATS.find(c => c.key === t1).label + '型', emoji: '🗾', desc: '' };
}

function getTop4(w) {
  return CATS.map(c => ({ ...c, val: w[c.key] || 0 })).sort((a, b) => b.val - a.val).slice(0, 4);
}

function getQuadrant(pos) {
  const isNature = pos.y > 0.5, isCommunity = pos.x < 0.5;
  if (isNature && isCommunity) return "nature_community";
  if (isNature && !isCommunity) return "nature_individual";
  if (!isNature && isCommunity) return "urban_community";
  return "urban_individual";
}

function getTemperament(m) { if (!m) return null; const s = m[1], n = m[2], j = m[3]; if (s === 'N' && n === 'T') return 'NT'; if (s === 'N' && n === 'F') return 'NF'; if (s === 'S' && j === 'J') return 'SJ'; if (s === 'S' && j === 'P') return 'SP'; return null; }

/* ══ レア度（重みの偏り＝個性の強さから推定・決定的） ══ */
function calcRarity(w) {
  const vs = CATS.map(c => w[c.key] || 0);
  const m = vs.reduce((a, b) => a + b, 0) / vs.length;
  const sd = Math.sqrt(vs.reduce((s, v) => s + (v - m) ** 2, 0) / vs.length);
  const top = Math.max(...vs);
  // 偏りが強い＝珍しい。3〜38%にクランプ
  const r = Math.round(40 - sd * 3.2 - (top - m) * 0.9);
  return Math.max(3, Math.min(38, r));
}

/* ══ QUALITY ══ */
function calcQuality() {
  if (!answerTimings.length) return "valid";
  const rush = answerTimings.filter(t => t < 1500).length; if (rush >= 5) return "test";
  const ans = answerHistory.map(h => h.answer);
  const allSame = ans.every(a => a === ans[0]) && ans[0] !== 3; if (allSame) return "test";
  let alt = 0; for (let i = 1; i < ans.length; i++) { if (Math.abs(ans[i] - ans[i - 1]) === 4) alt++; } if (alt >= 8) return "test";
  return rush >= 3 ? "low" : "valid";
}

/* ══ SCATTER RENDERER ══ */
function drawScatter(myPos, partnerPos) {
  const canvas = document.getElementById('scatter-canvas');
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width * 2; canvas.height = rect.width * 2;
  canvas.style.width = rect.width + 'px'; canvas.style.height = rect.width + 'px';
  const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height, pad = 44;
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const grid = dark ? '#2a2a36' : '#e8e8f0'; const bg = dark ? '#16161e' : '#fafaf8';

  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  // Quadrant backgrounds
  const qColors = dark ? ['#1a2420', '#1a1e24', '#20181e', '#1e1a24'] : ['#f0f8f4', '#f0f4f8', '#f8f0f4', '#f4f0f8'];
  ctx.fillStyle = qColors[0]; ctx.fillRect(pad, pad, (W - pad * 2) / 2, (H - pad * 2) / 2);
  ctx.fillStyle = qColors[1]; ctx.fillRect(W / 2, pad, (W - pad * 2) / 2, (H - pad * 2) / 2);
  ctx.fillStyle = qColors[2]; ctx.fillRect(pad, H / 2, (W - pad * 2) / 2, (H - pad * 2) / 2);
  ctx.fillStyle = qColors[3]; ctx.fillRect(W / 2, H / 2, (W - pad * 2) / 2, (H - pad * 2) / 2);

  // Grid
  ctx.strokeStyle = grid; ctx.lineWidth = 1; ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(W / 2, pad); ctx.lineTo(W / 2, H - pad); ctx.moveTo(pad, H / 2); ctx.lineTo(W - pad, H / 2); ctx.stroke();
  ctx.setLineDash([]);

  // Quadrant text labels
  ctx.font = "700 20px 'Zen Kaku Gothic New',sans-serif"; ctx.textAlign = 'center'; ctx.globalAlpha = 0.45;
  ctx.fillStyle = dark ? '#8da2b8' : '#5f7287';
  ctx.fillText('自然 × みんな', W * 0.28, pad + 44); ctx.fillText('自然 × ソロ', W * 0.72, pad + 44);
  ctx.fillText('都市 × みんな', W * 0.28, H - pad - 20); ctx.fillText('都市 × ソロ', W * 0.72, H - pad - 20);
  ctx.globalAlpha = 1;

  function plotPoint(pos, color, label, sz) {
    const px = Math.max(pad + sz, Math.min(W - pad - sz, pad + pos.x * (W - pad * 2)));
    const py = Math.max(pad + sz, Math.min(H - pad - sz, (H - pad) - pos.y * (H - pad * 2)));
    const g = ctx.createRadialGradient(px, py, 0, px, py, sz * 4);
    g.addColorStop(0, color + '55'); g.addColorStop(1, 'transparent');
    ctx.fillStyle = g; ctx.fillRect(px - sz * 4, py - sz * 4, sz * 8, sz * 8);
    ctx.beginPath(); ctx.arc(px, py, sz, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = dark ? '#16161e' : '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
    if (label) { ctx.font = "700 24px 'Zen Kaku Gothic New'"; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(label, px, py - sz - 14); }
  }

  if (partnerPos) plotPoint(partnerPos, '#ff6bbd', partnerData ? partnerData.n : '相手', 16);
  plotPoint(myPos, resultType.color, 'あなた', 18);
}

/* ══ CITY HELPERS ══ */
function calcCityScore(city, weights) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
  return Math.round(CATS.reduce((s, c) => s + (city.scores[c.key] || 0) * (weights[c.key] || 0), 0) / total);
}

function pickCities(weights, temperament) {
  const scored = CITIES.map(c => ({ ...c, score: calcCityScore(c, weights) })).sort((a, b) => b.score - a.score);

  // Best: top 1
  const best = scored[0];
  const usedCats = new Set([best.cat]);

  // Surprise: rank 4-10, prefer different cat from best
  const surpriseAll = scored.slice(3, 10).filter(c => c.id !== best.id);
  const surpriseDiff = surpriseAll.filter(c => !usedCats.has(c.cat));
  const surprisePool = surpriseDiff.length ? surpriseDiff : surpriseAll;
  const surprise = surprisePool[Math.floor(Math.random() * surprisePool.length)] || scored[3];
  usedCats.add(surprise.cat);

  // Challenge: bottom 5, prefer different cat from best & surprise
  const challengeAll = scored.slice(-5).filter(c => c.id !== best.id && c.id !== surprise.id);
  const challengeDiff = challengeAll.filter(c => !usedCats.has(c.cat));
  const challengePool = challengeDiff.length ? challengeDiff : challengeAll;
  const challenge = challengePool[Math.floor(Math.random() * challengePool.length)] || scored[scored.length - 1];

  return [
    { city: best, badge: "相性◎", badgeCls: "best", emoji: "🏆" },
    { city: surprise, badge: "意外な相性", badgeCls: "surprise", emoji: "🔮" },
    { city: challenge, badge: "チャレンジ", badgeCls: "challenge", emoji: "⚡" },
  ];
}

function renderJapanMap(picks) {
  const map = document.getElementById('jmap');
  if (!map) return;
  const rankById = {};
  picks.forEach((p, i) => { rankById[p.city.id] = i + 1; });
  map.innerHTML = PREF_TILES.map(t => {
    const rank = t.cityId ? rankById[t.cityId] : 0;
    const cls = ['jtile', t.cityId ? 'has-city' : '', rank ? 'rank' + rank : ''].filter(Boolean).join(' ');
    const label = rank === 1 ? `<span class="jlabel">${t.n}</span>` : '';
    return `<div class="${cls}" style="grid-column:${t.x};grid-row:${t.y}" title="${t.n}">${label}</div>`;
  }).join('');
  const cap = document.getElementById('jmap-caption');
  if (cap) cap.textContent = `あなたの運命の街：${picks[0].city.name}`;
}

function renderCityStories() {
  if (!resultWeights) return;
  const temp = getTemperament(selectedMBTI) || 'NF';
  const picks = pickCities(resultWeights, temp);
  renderJapanMap(picks);
  document.getElementById('city-stories').innerHTML = picks.map(p => `
    <div class="city-card">
      <div class="city-card-top">
        <span class="city-name">${p.city.name}</span>
        <span class="city-badge ${p.badgeCls}">${p.badge}</span>
        <span class="city-match">${p.city.score}</span>
      </div>
      <div class="city-chips">
        <span class="city-chip rent">家賃相場 ${p.city.rent}</span>
        ${p.city.diff !== '基準' ? `<span class="city-chip diff">東京比 ${p.city.diff}</span>` : ''}
        <span class="city-chip">${p.city.fact}</span>
      </div>
      <div class="city-story">${p.city.story}</div>
    </div>
  `).join('');
  return picks;
}

/* ══ QUESTION TIMER ══ */
function startQuestionTimer() {
  clearQuestionTimer();
  const bar = document.getElementById('quiz-timer-bar');
  const num = document.getElementById('quiz-timer-num');
  let remaining = 20000;
  bar.style.width = '100%'; bar.classList.remove('warn');
  num.textContent = '20'; num.classList.remove('warn');
  questionTimerInterval = setInterval(() => {
    remaining -= 100;
    if (remaining < 0) remaining = 0;
    bar.style.width = (remaining / 20000 * 100) + '%';
    const sec = Math.ceil(remaining / 1000);
    num.textContent = sec;
    if (remaining <= 5000) { bar.classList.add('warn'); num.classList.add('warn'); }
  }, 100);
  questionTimerTimeout = setTimeout(() => {
    clearQuestionTimer();
    selectAnswer(3);
  }, 20000);
}
function clearQuestionTimer() {
  if (questionTimerInterval) { clearInterval(questionTimerInterval); questionTimerInterval = null; }
  if (questionTimerTimeout) { clearTimeout(questionTimerTimeout); questionTimerTimeout = null; }
}

/* ══ QUIZ ENGINE ══ */
function startQuiz() {
  showScreen('howto');
  const btn = document.getElementById('btn-howto-next');
  const cd = document.getElementById('howto-countdown');
  btn.disabled = true;
  let sec = 3;
  cd.textContent = sec + '秒後に次へ進めます';
  const iv = setInterval(() => {
    sec--;
    if (sec > 0) { cd.textContent = sec + '秒後に次へ進めます'; }
    else { clearInterval(iv); cd.textContent = ''; btn.disabled = false; btn.textContent = '次へ →'; }
  }, 1000);
}
document.getElementById('btn-howto-next').addEventListener('click', () => { showScreen('mbti'); });

function goToMBTIScreen() { showScreen('mbti'); }

let quizInProgress = false;
window.addEventListener('beforeunload', e => {
  if (!quizInProgress) return;
  e.preventDefault();
});

function startQuestions() {
  qIndex = 0; resetScores(); answerHistory = []; answerTimings = [];
  clearProgress();
  quizInProgress = true;
  showScreen('quiz'); renderQuestion();
}

function renderQuestion() {
  const q = QUESTIONS[qIndex]; const pct = Math.round((qIndex / QUESTIONS.length) * 100);
  document.getElementById('q-label').textContent = `Q${qIndex + 1} / ${QUESTIONS.length}`;
  document.getElementById('q-pct').textContent = pct + '%';
  document.getElementById('progress-bar').style.width = pct + '%';
  document.getElementById('q-num').textContent = String(qIndex + 1).padStart(2, '0');
  document.getElementById('label-left').textContent = q.left;
  document.getElementById('label-right').textContent = q.right;
  const w = document.getElementById('likert-wrap'); w.classList.remove('quiz-anim-enter'); void w.offsetWidth; w.classList.add('quiz-anim-enter');
  document.querySelectorAll('.likert-dot').forEach(d => d.classList.remove('selected'));
  questionStartTime = Date.now();
  startQuestionTimer();
}

const PHASE_BREAKS = [
  {
    after: 13, phase: 'フェーズ 2 / 4 完了', title: '生活リズムの問い、終了',
    msg: '次は「人との距離感」の問いです。あなたにとって理想の関わり方を思い浮かべながら答えてください。'
  },
  {
    after: 21, phase: 'フェーズ 3 / 4 完了', title: '人との関係の問い、終了',
    msg: '次は「未来と安定」の問いです。10年後の自分を思い浮かべて答えてください。'
  },
  {
    after: 28, phase: 'フェーズ 4 / 4 完了', title: '未来と安定の問い、終了',
    msg: '最後のセクションです。残りはあと7問。これまでの回答を確認するような問いが続きます。'
  },
];
let breakTimer = null;

function showBreak(nextIdx) {
  clearQuestionTimer();
  const p = PHASE_BREAKS.find(x => x.after === nextIdx);
  if (!p) { renderQuestion(); return; }
  document.getElementById('break-phase').textContent = p.phase;
  document.getElementById('break-title').textContent = p.title;
  // 中間チラ見せ：ここまでの回答で最も強い軸
  const leading = CATS.map(c => ({ ...c, v: scores[c.key] || 50 })).sort((a, b) => b.v - a.v)[0];
  document.getElementById('break-msg').innerHTML = `${p.msg}<br><span style="color:var(--c6);font-weight:700;">ここまでの傾向：「${leading.label}」が強めに出ています</span>`;
  const overlay = document.getElementById('break-overlay');
  const prog = document.getElementById('break-prog');
  const num = document.getElementById('break-num');
  const circ = 2 * Math.PI * 18; // 113.1
  prog.style.strokeDashoffset = '0';
  num.textContent = '10';
  overlay.classList.add('show');
  let sec = 10;
  breakTimer = setInterval(() => {
    sec--;
    num.textContent = sec;
    prog.style.strokeDashoffset = String(circ * (1 - sec / 10));
    if (sec <= 0) proceedFromBreak();
  }, 1000);
}

function proceedFromBreak() {
  clearInterval(breakTimer); breakTimer = null;
  document.getElementById('break-overlay').classList.remove('show');
  renderQuestion();
}

function selectAnswer(val) {
  if (qIndex >= QUESTIONS.length) return;
  clearQuestionTimer();
  const elapsed = Date.now() - questionStartTime; answerTimings.push(elapsed);
  answerHistory.push({ scores: { ...scores }, qIndex, answer: val });
  const effects = QUESTIONS[qIndex].scoring[val - 1] || {};
  Object.entries(effects).forEach(([k, v]) => { scores[k] = (scores[k] || 50) + v; });
  document.querySelectorAll('.likert-dot').forEach(d => { d.classList.toggle('selected', Number(d.dataset.val) === val); });
  setTimeout(() => {
    qIndex++;
    if (qIndex >= QUESTIONS.length) { clearProgress(); showResult(); }
    else { saveProgress(); if (PHASE_BREAKS.some(x => x.after === qIndex)) showBreak(qIndex); else renderQuestion(); }
  }, 300);
}

document.getElementById('break-skip').addEventListener('click', proceedFromBreak);

/* ══ QUIZ PROGRESS (resume after accidental reload) ══ */
function saveProgress() {
  try { sessionStorage.setItem('sumi-progress', JSON.stringify({ v: 1, mbti: selectedMBTI, age: userAge, qIndex, scores, answerHistory, answerTimings })); } catch (e) {}
}
function clearProgress() { try { sessionStorage.removeItem('sumi-progress'); } catch (e) {} }
function loadProgress() {
  try {
    const d = JSON.parse(sessionStorage.getItem('sumi-progress'));
    if (!d || typeof d.qIndex !== 'number' || d.qIndex < 1 || d.qIndex >= QUESTIONS.length || !d.scores || !Array.isArray(d.answerHistory)) return null;
    return d;
  } catch (e) { return null; }
}
function resumeQuiz(d) {
  selectedMBTI = d.mbti || null; userAge = d.age || null;
  qIndex = d.qIndex; scores = d.scores; answerHistory = d.answerHistory; answerTimings = d.answerTimings || [];
  quizInProgress = true;
  showScreen('quiz');
  if (PHASE_BREAKS.some(x => x.after === qIndex)) showBreak(qIndex); else renderQuestion();
}

/* ══ RESULT CODE: encode/decode ══ */
const B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
function toB62(n) { if (n === 0) return '0'; let s = ''; while (n > 0) { s = B62[n % 62] + s; n = Math.floor(n / 62); } return s; }
function fromB62(s) { let n = 0; for (let i = 0; i < s.length; i++) { n = n * 62 + B62.indexOf(s[i]); } return n; }
function checksumChar(s) { let sum = 0; for (let i = 0; i < s.length; i++) { const idx = B62.indexOf(s[i]); if (idx < 0) return B62[0]; sum = (sum * 31 + idx + 1) % 62; } return B62[sum]; }

function encodeResult(mbti, typeId, weights) {
  const mbtiList = ['INTJ', 'INTP', 'ENTJ', 'ENTP', 'INFJ', 'INFP', 'ENFJ', 'ENFP', 'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ', 'ISTP', 'ISFP', 'ESTP', 'ESFP'];
  const typeList = TYPES.map(t => t.id);
  const mi = Math.max(0, mbtiList.indexOf(mbti));
  const ti = Math.max(0, typeList.indexOf(typeId));
  const wVals = CATS.map(c => Math.min(100, Math.max(0, weights[c.key] || 0)));
  // Pack: mi*8+ti → combo, then 8 weights 0-100 → base62 ~9 chars
  let num = BigInt(mi * 8 + ti);
  wVals.forEach(w => { num = num * 101n + BigInt(w); });
  let code = ''; let n = num;
  while (n > 0n) { code = B62[Number(n % 62n)] + code; n = n / 62n; }
  code = code.padStart(9, '0');
  return '~' + code + checksumChar(code);
}

function decodeResult(code) {
  try {
    if (code && code[0] === '~') {
      const body = code.slice(1, -1); const chk = code.slice(-1);
      if (body.length < 1 || checksumChar(body) !== chk) return null;
      code = body;
    }
    let n = 0n; for (let i = 0; i < code.length; i++) { const idx = B62.indexOf(code[i]); if (idx < 0) return null; n = n * 62n + BigInt(idx); }
    const wVals = [];
    for (let i = 0; i < 8; i++) { wVals.unshift(Number(n % 101n)); n = n / 101n; }
    const combo = Number(n); const ti = combo % 8; const mi = Math.floor(combo / 8);
    const mbtiList = ['INTJ', 'INTP', 'ENTJ', 'ENTP', 'INFJ', 'INFP', 'ENFJ', 'ENFP', 'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ', 'ISTP', 'ISFP', 'ESTP', 'ESFP'];
    const typeList = TYPES.map(t => t.id);
    if (mi >= mbtiList.length || ti >= typeList.length) return null;
    const weights = {}; CATS.forEach((c, i) => { weights[c.key] = wVals[i]; });
    const sum = Object.values(weights).reduce((a, b) => a + b, 0);
    if (sum < 60 || sum > 140) return null;
    return { mbti: mbtiList[mi], typeId: typeList[ti], weights };
  } catch (e) { return null; }
}

// Parse #compare= hash now that decodeResult is available
(function initCompare() {
  const h = location.hash;
  if (h.startsWith('#compare=')) {
    try {
      const code = h.slice(9);
      const d = decodeResult(code);
      if (d) {
        const t = TYPES.find(x => x.id === d.typeId);
        partnerData = { t: d.typeId, e: t ? t.emoji : '🗾', n: t ? t.name : '相手', m: d.mbti, w: d.weights };
      }
    } catch (e) { }
  }
})();

/* ══ PARTNER BANNER ══ */
function updatePartnerBanner() {
  if (partnerData) {
    const b = document.getElementById('partner-banner');
    b.innerHTML = `<strong>${partnerData.e} ${partnerData.n}</strong> さんと比べてみよう！<br>診断して立ち位置を比較`;
    b.style.display = 'block';
  }
}
updatePartnerBanner();

/* ══ LOCAL STORAGE ══ */
function saveToLocal() {
  if (!resultType || !resultWeights) return;
  const data = { mbti: selectedMBTI, typeId: resultType.id, weights: resultWeights, code: currentCode, ts: Date.now() };
  localStorage.setItem('sumi-mbti-result', JSON.stringify(data));
}
function loadFromLocal() {
  try { const d = JSON.parse(localStorage.getItem('sumi-mbti-result')); if (!d || !d.typeId || !d.weights) return null; return d; } catch (e) { return null; }
}

function restoreFromData(data) {
  selectedMBTI = data.mbti || null;
  resultWeights = data.weights;
  resultType = determineType(resultWeights);
  currentCode = data.code || encodeResult(selectedMBTI, resultType.id, resultWeights);
  renderResult();
}

/* ══ DIAGNOSTIC PAYLOAD & PAYMENT ══ */
function buildDiagnosticPayload() {
  const top4 = getTop4(resultWeights);
  const dna = getDNALabel(resultWeights);
  const responses = answerHistory.map((h, i) => ({ q: h.qIndex + 1, score: h.answer, ms: answerTimings[i] || 0 }));
  const sorted = [...responses].sort((a, b) => b.ms - a.ms);
  const hesitation = sorted.slice(0, 5).map(r => ({ q: r.q, ms: r.ms, left: QUESTIONS[r.q - 1]?.left, right: QUESTIONS[r.q - 1]?.right }));
  const instant = sorted.slice(-5).reverse().map(r => ({ q: r.q, ms: r.ms, left: QUESTIONS[r.q - 1]?.left, right: QUESTIONS[r.q - 1]?.right }));
  const topCities = CITIES.map(c => ({ ...c, score: calcCityScore(c, resultWeights) })).sort((a, b) => b.score - a.score).slice(0, 3)
    .map(c => ({ name: c.name, score: c.score, vibe: c.vibe, rent: c.rent, rent_vs_tokyo: c.diff, fact: c.fact }));
  return { mbti: selectedMBTI, age: userAge, date: new Date().toISOString().slice(0, 10), dna_label: dna.name, value_scores: resultWeights, top4: top4.map(c => ({ key: c.key, label: c.label, val: c.val })), top_cities: topCities, responses, hesitation, instant };
}

async function startPayment() {
  const btn = document.getElementById('btn-pay');
  btn.disabled = true; btn.textContent = '準備中...';
  const diag = diagnosticPayload || JSON.parse(localStorage.getItem('sumi-diagnostic') || 'null');
  if (!diag) { showToast('診断データが見つかりません'); btn.disabled = false; btn.textContent = '詳細レポートを見る　¥300'; return; }
  try {
    const resp = await fetch(WORKER_URL + '/create-checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ origin: location.origin + location.pathname, diagnostic: diag }) });
    const data = await resp.json();
    if (data.url) { location.href = data.url; }
    else throw new Error(data.error || 'no url returned');
  } catch (e) {
    console.error('Payment error:', e);
    btn.disabled = false; btn.textContent = '詳細レポートを見る　¥300';
    showToast('決済エラー: ' + (e.message || '不明なエラー'));
  }
}

function showEmailModal(payload) {
  const overlay = document.getElementById('email-overlay');
  overlay.classList.add('show');
  const send = document.getElementById('email-send');
  const skip = document.getElementById('email-skip');
  const input = document.getElementById('email-input');
  const optin = document.getElementById('optin-check');
  send.onclick = async () => {
    const email = input.value.trim();
    if (!email || !email.includes('@')) { input.focus(); return; }
    payload.email = email;
    payload.optin = optin.checked;
    overlay.classList.remove('show');
    const done = document.getElementById('email-done-overlay');
    done.classList.add('show');
    document.getElementById('email-done-close').onclick = () => done.classList.remove('show');
    try {
      const resp = await fetch(WORKER_URL + '/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await resp.json();
      if (data.report_id) { pollEmailStatus(data.report_id, payload); }
      else { handleEmailFailure(payload, 'リクエストが失敗しました'); }
    } catch (e) {
      handleEmailFailure(payload, '通信エラー');
    }
  };
  skip.onclick = () => {
    overlay.classList.remove('show');
    doFetchReport(payload);
  };
  input.onkeydown = e => { if (e.key === 'Enter') send.click(); };
}

async function pollEmailStatus(reportId, payload) {
  const maxAttempts = 36; // 5s × 36 = 3min
  const doneOverlay = document.getElementById('email-done-overlay');
  const titleEl = doneOverlay.querySelector('.restore-title');
  const subEl = doneOverlay.querySelector('.restore-sub');
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise(r => setTimeout(r, 5000));
    try {
      const resp = await fetch(WORKER_URL + '/email-status/' + reportId);
      if (!resp.ok) continue;
      const s = await resp.json();
      if (s.status === 'sent') {
        if (titleEl) titleEl.textContent = 'メール送信完了';
        if (subEl) subEl.innerHTML = '受信トレイをご確認ください。<br>届かない場合は迷惑メールフォルダもご確認を。';
        showToast('メール送信完了');
        return;
      }
      if (s.status === 'failed') {
        doneOverlay.classList.remove('show');
        showToast('メール送信に失敗。レポートをこの画面で表示します');
        if (s.report) {
          renderReport(s.report);
          const fc = document.getElementById('free-campaign'); if (fc) fc.style.display = 'none';
        } else {
          handleEmailFailure(payload, s.error || '生成失敗');
        }
        return;
      }
      // 'pending' / 'sending' / 'unknown' → keep polling
    } catch { }
  }
  // Timeout: fallback
  doneOverlay.classList.remove('show');
  showToast('処理が長引いています。レポートをこの画面で表示します');
  doFetchReport(payload);
}

function handleEmailFailure(payload, errMsg) {
  const doneOverlay = document.getElementById('email-done-overlay');
  doneOverlay.classList.remove('show');
  console.warn('Email path failed:', errMsg);
  showToast('メール送信できませんでした。画面で表示します');
  doFetchReport(payload);
}

function timeoutSignal(ms) {
  if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) return AbortSignal.timeout(ms);
  const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal;
}

async function fetchReport(payload) {
  showEmailModal(payload);
}

async function doFetchReport(payload) {
  document.getElementById('report-loading').style.display = '';
  document.getElementById('gate-card').style.opacity = '0.4';
  document.getElementById('gate-card').style.pointerEvents = 'none';
  try {
    const resp = await fetch(WORKER_URL + '/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: timeoutSignal(30000) });
    const data = await resp.json();
    if (data.error === 'invalid_promo') {
      document.getElementById('promo-error').style.display = 'block';
      document.getElementById('report-loading').style.display = 'none';
      document.getElementById('gate-card').style.opacity = '';
      document.getElementById('gate-card').style.pointerEvents = '';
      return;
    }
    if (data.error) {
      showToast('エラー: ' + (data.error === 'payment_not_confirmed' ? '決済が確認できませんでした' : '処理に失敗しました。もう一度お試しください。'));
      document.getElementById('report-loading').style.display = 'none';
      document.getElementById('gate-card').style.opacity = '';
      document.getElementById('gate-card').style.pointerEvents = '';
      return;
    }
    if (data.report) {
      renderReport(data.report);
      const fc = document.getElementById('free-campaign'); if (fc) fc.style.display = 'none';
    } else {
      showToast('レポートの生成に失敗しました。もう一度お試しください。');
      document.getElementById('report-loading').style.display = 'none';
      document.getElementById('gate-card').style.opacity = '';
      document.getElementById('gate-card').style.pointerEvents = '';
    }
  } catch (e) {
    const timedOut = e && (e.name === 'TimeoutError' || e.name === 'AbortError');
    showToast(timedOut ? 'サーバーの応答がありません。もう一度お試しください。' : '通信エラーが発生しました。もう一度お試しください。');
    document.getElementById('report-loading').style.display = 'none';
    document.getElementById('gate-card').style.opacity = '';
    document.getElementById('gate-card').style.pointerEvents = '';
  }
}

function showReportOnly(report, diag) {
  // Hide cards that need diagnostic data
  ['card-aruaru', 'card-combo', 'card-cities', 'card-axes', 'card-compat', 'code-card-wrap'].forEach(id => {
    const el = document.getElementById(id); if (el) el.style.display = 'none';
  });
  document.querySelectorAll('.result-card.fade-in').forEach(el => {
    const head = el.querySelector('.result-card-head');
    if (!head) return;
    const text = head.textContent;
    if (text.includes('あるある') || text.includes('立ち位置') || text.includes('相性') || text.includes('この街') || text.includes('価値観バランス'))
      el.style.display = 'none';
  });
  // Show minimal hero info from report
  const label = report.dna_label || (diag && diag.dna_label) || '';
  document.getElementById('result-badge-text').textContent = 'あなたのすみタイプは';
  document.getElementById('result-emoji').textContent = '🗾';
  document.getElementById('result-type-name').textContent = label;
  document.getElementById('result-mbti-combo').textContent = diag && diag.mbti ? diag.mbti : '';
  document.getElementById('result-catch').textContent = '';
  // Show report
  document.getElementById('gate-card').style.display = 'none';
  document.getElementById('report-loading').style.display = 'none';
  const zone = document.getElementById('locked-zone');
  zone.classList.add('unlocked');
  zone.innerHTML = buildReportHTML(report);
}

function renderReport(report) {
  document.getElementById('report-loading').style.display = 'none';
  document.getElementById('gate-card').style.display = 'none';
  const zone = document.getElementById('locked-zone');
  zone.classList.add('unlocked');
  zone.innerHTML = buildReportHTML(report);
  setTimeout(() => zone.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
}

function buildReportHTML(r) {
  // 価値観ラベル → 軸キー逆引き（色付け用）
  const labelToKey = {}; CATS.forEach(c => { labelToKey[c.label] = c.key; });
  const vals = (r.top4_reports || []).map((v, i) => {
    const key = labelToKey[v.value] || null;
    const color = key ? AXC[key] : 'var(--c6)';
    return `
    <div class="report-value-card" style="--ax-c:${color}">
      <div class="report-value-rank">${RANK_CHIP(i)}${key ? axIco(key) : ''}${v.value}</div>
      <div class="report-value-headline">「${v.headline}」</div>
      <div class="report-section-label">インサイト</div>
      <div class="report-text">${v.insight}</div>
      <div class="report-section-label">大切な人との関わり</div>
      <div class="report-text">${v.important_person || v.partner_story || ''}</div>
      <div class="report-shadow">${v.shadow}</div>
      <div class="report-question">${v.question_for_you}</div>
    </div>`;
  }).join('');
  return `<div class="report-wrap">
    <div class="report-dna-head">${r.dna_label || ''}</div>
    <div class="report-dna-desc">${r.dna_description || ''}</div>
    ${vals}
    <div class="report-value-card">
      <div class="report-value-rank">10年後のある朝</div>
      <div class="report-text future-scene">${r.future_scene || ''}</div>
    </div>
    <div class="report-value-card">
      <div class="report-value-rank">あなたの「迷い」が語るもの</div>
      <div class="report-text">${r.hesitation_reading || ''}</div>
    </div>
    <div class="report-letter">
      <div class="report-letter-head">10年後のあなたへ</div>
      <div class="report-letter-body">${(r.letter || '').replace(/\\n/g, '<br>').replace(/\n/g, '<br>')}</div>
    </div>
  </div>`;
}

/* ══ RESULT ══ */
function showResult() {
  clearQuestionTimer();
  quizInProgress = false;
  const mixed = mixMBTIBias(scores, selectedMBTI);
  resultWeights = calcWeights(mixed); resultType = determineType(resultWeights);
  currentCode = encodeResult(selectedMBTI, resultType.id, resultWeights);
  isViewingShared = false;
  console.log('Quality:', calcQuality(), 'Timings:', answerTimings);
  saveToLocal();
  diagnosticPayload = buildDiagnosticPayload();
  localStorage.setItem('sumi-diagnostic', JSON.stringify(diagnosticPayload));
  renderResult();
}

let cardRevealObserver = null;
function setupCardReveal() {
  if (cardRevealObserver) { cardRevealObserver.disconnect(); cardRevealObserver = null; }
  const cards = document.querySelectorAll('#screen-result .fade-in');
  cards.forEach(c => c.classList.remove('in-view'));
  if (typeof IntersectionObserver === 'undefined') { cards.forEach(c => c.classList.add('in-view')); return; }
  cardRevealObserver = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in-view'); cardRevealObserver.unobserve(e.target); }
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
  cards.forEach(c => cardRevealObserver.observe(c));

  const hint = document.getElementById('result-scroll-hint');
  if (hint) {
    hint.classList.remove('show', 'hide');
    setTimeout(() => hint.classList.add('show'), 2400);
    const onScroll = () => { if (window.scrollY > 40) { hint.classList.add('hide'); hint.classList.remove('show'); window.removeEventListener('scroll', onScroll); } };
    window.addEventListener('scroll', onScroll, { passive: true });
  }
}

/* ══ SHARE ══ */
function getCompareURL() {
  return location.origin + location.pathname + '#compare=' + currentCode;
}
function getResultURL() {
  return 'https://sumitype.com/#r=' + currentCode;
}
function getBestCity() {
  if (!resultWeights) return null;
  return CITIES.map(c => ({ ...c, score: calcCityScore(c, resultWeights) })).sort((a, b) => b.score - a.score)[0];
}
function getShareText() {
  const best = getBestCity();
  const rarity = calcRarity(resultWeights);
  return [`私は推定上位${rarity}%の「${resultType.name}」${selectedMBTI ? `(${selectedMBTI})` : ''}`,
    `「${resultType.catch}」`,
    best ? `運命の街は ${best.name} だった` : '',
    '', `#すみタイプ診断 #16Personalities`, getResultURL()].filter(Boolean).join('\n');
}

/* ══ シェア画像生成（1200×675 canvas） ══ */
async function generateShareImage() {
  const dna = getDNALabel(resultWeights);
  const best = getBestCity();
  const rarity = calcRarity(resultWeights);
  const top4 = getTop4(resultWeights);
  const W = 1200, H = 675;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  // BG
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#1a1a2e'); bg.addColorStop(1, '#2a2150');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // 等高線
  ctx.strokeStyle = 'rgba(138,116,214,0.18)'; ctx.lineWidth = 1.5;
  [[960, 140], [1060, 480], [180, 560]].forEach(([cx, cy]) => {
    [40, 75, 112, 150].forEach(r => { ctx.beginPath(); ctx.ellipse(cx, cy, r * 1.3, r, -0.25, 0, Math.PI * 2); ctx.stroke(); });
  });
  // アクセントバー
  ctx.fillStyle = resultType.color; ctx.fillRect(0, 0, W, 10);
  // テキスト
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = "700 26px 'Zen Kaku Gothic New',sans-serif"; ctx.textAlign = 'left';
  ctx.fillText('すみタイプ診断 ─ 住む場所の本音', 70, 90);
  ctx.fillStyle = resultType.color; ctx.font = "700 30px 'Zen Kaku Gothic New',sans-serif";
  ctx.fillText(`推定 上位${rarity}%`, 70, 160);
  ctx.fillStyle = '#ffffff'; ctx.font = "700 84px 'Kaisei Decol',serif";
  ctx.fillText(dna.name, 64, 270);
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = "700 34px 'Zen Kaku Gothic New',sans-serif";
  ctx.fillText(`${resultType.name}${selectedMBTI ? `（${selectedMBTI}）` : ''}`, 70, 340);
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = "30px 'Zen Kaku Gothic New',sans-serif";
  ctx.fillText(`「${resultType.catch}」`, 70, 395);
  if (best) {
    ctx.fillStyle = '#e8a93d'; ctx.font = "700 36px 'Zen Kaku Gothic New',sans-serif";
    ctx.fillText(`運命の街 ▶ ${best.name}`, 70, 470);
  }
  // Top4 ミニバー
  top4.forEach((c, i) => {
    const y = 530 + i * 32;
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = "700 20px 'Zen Kaku Gothic New',sans-serif";
    ctx.fillText(c.label, 70, y + 16);
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(220, y, 380, 18);
    ctx.fillStyle = AXC[c.key] || resultType.color; ctx.fillRect(220, y, 380 * (c.val / Math.max(1, top4[0].val)), 18);
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText(`${c.val}%`, 615, y + 16);
  });
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.font = "24px 'Zen Kaku Gothic New',sans-serif"; ctx.textAlign = 'right';
  ctx.fillText('sumitype.com', W - 60, H - 40);
  return new Promise(res => cv.toBlob(res, 'image/png'));
}

async function shareImage() {
  const btn = document.getElementById('btn-share-image');
  if (btn) { btn.disabled = true; btn.textContent = '画像を生成中…'; }
  try {
    await Promise.allSettled([document.fonts.load("700 84px 'Kaisei Decol'"), document.fonts.load("700 26px 'Zen Kaku Gothic New'")]);
    const blob = await generateShareImage();
    const file = new File([blob], 'sumitype.png', { type: 'image/png' });
    const saveImage = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'sumitype.png'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      showToast('画像を保存しました！');
    };
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'すみタイプ診断', text: getShareText() }); }
      catch (err) { if (!err || err.name !== 'AbortError') saveImage(); }
    } else {
      saveImage();
    }
  } catch (e) { showToast('画像の生成に失敗しました'); }
  if (btn) { btn.disabled = false; btn.textContent = '結果画像を保存する'; }
}
function showToast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2400); }
function copyAndToast(text, msg) { if (navigator.clipboard) { navigator.clipboard.writeText(text).then(() => showToast(msg)).catch(() => showToast('コピーに失敗しました')); } else { showToast(msg); } }

function renderResult() {
  const temp = getTemperament(selectedMBTI); const comboKey = resultType.id + '_' + temp;
  const combo = COMBO[comboKey] || { desc: resultType.catch, aruaru: [] };
  const dna = getDNALabel(resultWeights);
  const top4 = getTop4(resultWeights);

  document.documentElement.style.setProperty('--type-color', resultType.color);
  document.getElementById('result-badge-text').textContent = isViewingShared ? '友達のすみタイプ' : 'あなたのすみタイプは';
  document.getElementById('result-emoji').textContent = dna.emoji;
  document.getElementById('result-type-name').textContent = dna.name;
  document.getElementById('result-type-name').style.color = resultType.color;
  document.getElementById('result-mbti-combo').textContent = resultType.name + (selectedMBTI ? ` (${selectedMBTI})` : '');
  document.getElementById('result-catch').textContent = `「${resultType.catch}」`;

  // Rarity badge
  const rarity = calcRarity(resultWeights);
  const rb = document.getElementById('rarity-badge');
  if (rb) {
    rb.style.display = '';
    rb.innerHTML = `このバランスは推定 上位<b>${rarity}%</b>`;
  }

  // DNA desc（8軸カードの導入文に統合）
  document.getElementById('dna-desc').textContent = dna.desc;

  // Combo: 1文目をリード、残りを折りたたみ
  document.getElementById('combo-head').innerHTML = `<span class="card-num">02</span>${selectedMBTI ? `${selectedMBTI} × ${resultType.name}` : 'あなたの住み方タイプ'}`;
  const comboEl = document.getElementById('combo-desc');
  const sentences = (combo.desc || '').split('。');
  const lead = sentences.shift() + '。';
  const rest = sentences.join('。').trim();
  comboEl.innerHTML = `
    <div class="combo-lead">${lead}</div>
    ${rest ? `<div class="combo-rest" id="combo-rest">${rest}</div><button class="combo-more" id="combo-more">続きを読む ▾</button>` : ''}`;
  const moreBtn = document.getElementById('combo-more');
  if (moreBtn) moreBtn.addEventListener('click', () => {
    const r = document.getElementById('combo-rest');
    const open = r.classList.toggle('open');
    moreBtn.textContent = open ? '閉じる ▴' : '続きを読む ▾';
  });

  document.getElementById('aruaru-list').innerHTML = (combo.aruaru || []).map(a => `<div class="aruaru-item"><span class="aruaru-icon" style="color:${resultType.color};font-weight:700;">✓</span><span>${a}</span></div>`).join('');

  const myPos = calcScatterPos(resultWeights);
  let partnerPos = null;
  if (partnerData && partnerData.w) partnerPos = calcScatterPos(partnerData.w);
  setTimeout(() => drawScatter(myPos, partnerPos), 200);
  const quad = getQuadrant(myPos);
  document.getElementById('scatter-desc').textContent = QUADRANT_DESC[quad] || '';

  const compatIds = [...(resultType.compat || []), ...(resultType.spark || [])];
  document.getElementById('compat-section').innerHTML = compatIds.map(tid => {
    const t = TYPES.find(tt => tt.id === tid); if (!t) return '';
    const isSpark = (resultType.spark || []).includes(tid);
    const badge = isSpark ? '<span class="compat-badge spark">刺激的</span>' : '<span class="compat-badge best">相性◎</span>';
    const key1 = resultType.id + '_' + tid, key2 = tid + '_' + resultType.id;
    const reason = COMPAT_REASONS[key1] || COMPAT_REASONS[key2] || '';
    return `<div class="compat-row"><div class="compat-emoji">${t.emoji}</div><div class="compat-info"><div class="compat-name">${t.name}</div><div class="compat-why">${reason}</div></div>${badge}</div>`;
  }).join('');

  // 8軸統合バー（降順・Top4にランクチップ）
  const sortedAxes = CATS.map(c => ({ ...c, val: resultWeights[c.key] || 0 })).sort((a, b) => b.val - a.val);
  document.getElementById('weight-bars').innerHTML = sortedAxes.map((c, i) => `
    <div class="weight-row${i >= 4 ? ' is-low' : ''}" style="--ax-c:${AXC[c.key]}">
      <div class="weight-label-row">
        <span class="weight-label">${i < 4 ? RANK_CHIP(i) : '<span class="rank-chip" style="visibility:hidden">·</span>'}${axIco(c.key)}${c.label}</span>
        <span class="weight-val">${c.val}%</span>
      </div>
      <div class="weight-track"><div class="weight-fill" style="width:${c.val}%;opacity:${i < 4 ? 1 : 0.45}"></div></div>
    </div>`).join('');

  // 比較ブロック（パートナーがいる場合）
  const slot = document.getElementById('compare-block-slot');
  if (slot) {
    if (partnerData && partnerData.w) {
      const matchPct = Math.round(cosineSim(resultWeights, partnerData.w) * 100);
      const avg = {}; CATS.forEach(c => { avg[c.key] = ((resultWeights[c.key] || 0) + (partnerData.w[c.key] || 0)) / 2; });
      const bestTogether = CITIES.map(c => ({ ...c, score: calcCityScore(c, avg) })).sort((a, b) => b.score - a.score)[0];
      slot.innerHTML = `
        <div class="compare-block">
          <div class="compare-label">${partnerData.n} さんとの価値観マッチ度</div>
          <div class="compare-pct">${matchPct}%</div>
          <div class="compare-city">ふたりで住むなら… <b>${bestTogether.name}</b><br><span style="font-size:11px;color:var(--muted)">${bestTogether.vibe}・家賃相場 ${bestTogether.rent}</span></div>
        </div>`;
    } else { slot.innerHTML = ''; }
  }

  // Code display
  document.getElementById('code-display').textContent = currentCode;

  // City stories
  renderCityStories();

  // Show/hide buttons based on viewing mode
  const startOwnBtn = document.getElementById('btn-start-own');
  const shareBtn = document.getElementById('btn-share');
  const shareFallback = document.getElementById('share-fallback');
  const shareHint = document.getElementById('share-hint');

  if (isViewingShared) {
    startOwnBtn.style.display = '';
    shareBtn.style.display = 'none';
    shareFallback.hidden = true;
    if (shareHint) shareHint.style.display = 'none';
    document.getElementById('code-card-wrap').style.display = 'none';
  } else {
    startOwnBtn.style.display = 'none';
    shareBtn.style.display = '';
    shareFallback.hidden = true;
    if (shareHint) shareHint.style.display = '';
    document.getElementById('code-card-wrap').style.display = '';
  }

  showScreen('result');
  requestAnimationFrame(() => setupCardReveal());
}

/* ══ EVENTS ══ */
document.getElementById('btn-start').addEventListener('click', startQuiz);

function readAge() { const v = parseInt(document.getElementById('age-input').value); return (v >= 10 && v <= 99) ? v : null; }

document.getElementById('age-input').addEventListener('input', () => {
  const grid = document.getElementById('mbti-grid');
  if (readAge()) grid.classList.remove('disabled');
  else grid.classList.add('disabled');
});

document.getElementById('mbti-grid').addEventListener('click', e => {
  const b = e.target.closest('.mbti-btn'); if (!b) return;
  userAge = readAge();
  if (!userAge) return;
  document.querySelectorAll('.mbti-btn').forEach(x => x.classList.remove('selected'));
  b.classList.add('selected');
  selectedMBTI = b.dataset.type;
  setTimeout(() => startQuestions(), 400);
});
document.getElementById('likert-scale').addEventListener('click', e => { const d = e.target.closest('.likert-dot'); if (!d) return; selectAnswer(Number(d.dataset.val)); });
document.getElementById('btn-retry').addEventListener('click', startQuiz);
document.getElementById('btn-start-own').addEventListener('click', () => {
  isViewingShared = false;
  history.replaceState(null, '', location.pathname);
  startQuiz();
});
/* ══ Unified Share ══ */
function shareToX() { window.open('https://twitter.com/intent/tweet?text=' + encodeURIComponent(getShareText()), '_blank', 'noopener'); }
function shareToLine() { const url = getResultURL(); window.open('https://social-plugins.line.me/lineit/share?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(`${resultType.emoji} ${resultType.name}\n「${resultType.catch}」\n\n#すみタイプ診断 #16Personalities`), '_blank', 'noopener'); }
function shareCopy() { copyAndToast(getCompareURL(), 'リンクをコピーしました'); }

document.getElementById('btn-share').addEventListener('click', () => {
  const url = getCompareURL();
  const text = `${resultType.emoji} ${resultType.name}\n「${resultType.catch}」\n住む場所の価値観を診断してみた。比べてみよう →`;
  if (navigator.share) {
    navigator.share({ title: 'すみタイプ 16Personalities版', text, url }).catch(err => {
      if (err && err.name === 'AbortError') return;
      document.getElementById('share-fallback').hidden = false;
    });
  } else {
    const fb = document.getElementById('share-fallback');
    fb.hidden = !fb.hidden;
  }
});
document.getElementById('btn-share-image').addEventListener('click', shareImage);
document.getElementById('share-fallback').addEventListener('click', e => {
  const b = e.target.closest('button[data-target]'); if (!b) return;
  const t = b.dataset.target;
  if (t === 'x') shareToX();
  else if (t === 'line') shareToLine();
  else if (t === 'copy') shareCopy();
});

/* ══ CODE UI ══ */
document.getElementById('code-display').addEventListener('click', function () {
  copyAndToast(currentCode, 'コードをコピーしました');
});

// City shuffle (1回限り)
let shuffleUsed = false;
document.getElementById('city-shuffle').addEventListener('click', () => {
  if (shuffleUsed) return;
  const btn = document.getElementById('city-shuffle');
  const stories = document.getElementById('city-stories');
  btn.disabled = true; btn.textContent = '⏳';
  stories.style.transition = 'opacity 0.18s,filter 0.18s';
  stories.style.opacity = '0.3'; stories.style.filter = 'blur(3px)';
  setTimeout(() => {
    renderCityStories();
    stories.style.opacity = '1'; stories.style.filter = '';
    shuffleUsed = true;
    btn.textContent = '🔀';
    btn.title = 'シャッフルは1回のみです';
    showToast('シャッフルしました');
  }, 520);
});

// 8軸モーダル
document.getElementById('btn-axis-info').addEventListener('click', () => {
  document.getElementById('axis-overlay').classList.add('show');
});
document.getElementById('axis-close').addEventListener('click', () => {
  document.getElementById('axis-overlay').classList.remove('show');
});
document.getElementById('axis-overlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) document.getElementById('axis-overlay').classList.remove('show');
});

document.getElementById('btn-restore-open').addEventListener('click', () => {
  document.getElementById('restore-overlay').classList.add('show');
  document.getElementById('restore-input').value = '';
  document.getElementById('restore-error').style.display = 'none';
  setTimeout(() => document.getElementById('restore-input').focus(), 100);
});
document.getElementById('restore-cancel').addEventListener('click', () => {
  document.getElementById('restore-overlay').classList.remove('show');
});
document.getElementById('restore-overlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) document.getElementById('restore-overlay').classList.remove('show');
});
document.getElementById('restore-go').addEventListener('click', () => {
  const code = document.getElementById('restore-input').value.trim();
  const data = decodeResult(code);
  if (!data) { document.getElementById('restore-error').style.display = 'block'; return; }
  document.getElementById('restore-overlay').classList.remove('show');
  currentCode = code;
  restoreFromData({ ...data, code });
  saveToLocal();
  showToast('結果を復元しました');
});
document.getElementById('restore-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('restore-go').click();
});

/* ══ INIT: check payment return / hash #r= / localStorage ══ */
(async function initLoad() {
  // Stripe payment return
  const params = new URLSearchParams(location.search);
  const sessionId = params.get('session_id');
  if (sessionId) {
    const checkoutId = params.get('cid');
    history.replaceState(null, '', location.pathname + location.hash);
    const saved = loadFromLocal();
    let diag = JSON.parse(localStorage.getItem('sumi-diagnostic') || 'null');

    // Fallback: if localStorage lost, fetch diagnostic from KV
    if (!diag && checkoutId) {
      try {
        const resp = await fetch(WORKER_URL + '/checkout-data/' + checkoutId);
        const data = await resp.json();
        if (data.diagnostic) diag = data.diagnostic;
      } catch (e) { }
    }

    if (diag) {
      if (saved) {
        currentCode = saved.code || ''; isViewingShared = false;
        restoreFromData(saved);
      } else {
        // No saved result but have diagnostic — reconstruct from diagnostic
        selectedMBTI = diag.mbti || null;
        resultWeights = diag.value_scores;
        resultType = determineType(resultWeights);
        currentCode = encodeResult(selectedMBTI, resultType.id, resultWeights);
        isViewingShared = false;
        renderResult();
      }
      setTimeout(() => fetchReport({ session_id: sessionId, diagnostic: diag }), 800);
      return;
    } else {
      showToast('診断データの復元に失敗しました。お問い合わせください。');
    }
  }
  // Saved report link
  const hash = location.hash;
  if (hash.startsWith('#report=')) {
    const reportId = hash.slice(8);
    fetch(WORKER_URL + '/report/' + reportId).then(r => r.json()).then(data => {
      if (data.report) {
        const diag = data.diagnostic;
        // If full diagnostic is available, restore the full result view
        if (diag && diag.value_scores) {
          selectedMBTI = diag.mbti || null;
          resultWeights = diag.value_scores;
          resultType = determineType(resultWeights);
          currentCode = encodeResult(selectedMBTI, resultType.id, resultWeights);
          isViewingShared = false;
          renderResult();
          setTimeout(() => renderReport(data.report), 300);
        } else {
          // Legacy report: only AI report available, show report-only view
          showScreen('result');
          showReportOnly(data.report, diag);
        }
      } else { showToast('レポートが見つかりませんでした'); }
    }).catch(() => showToast('レポートの読み込みに失敗しました'));
    return;
  }
  // Existing hash restore
  if (hash.startsWith('#r=')) {
    const code = hash.slice(3); const data = decodeResult(code);
    if (data) { currentCode = code; isViewingShared = true; setTimeout(() => { restoreFromData({ ...data, code }); }, 100); return; }
  }
  // Resume in-progress quiz after accidental reload / tab switch
  const prog = loadProgress();
  if (prog && !partnerData) { resumeQuiz(prog); return; }
  const saved = loadFromLocal();
  if (saved && !partnerData) {
    const note = document.querySelector('.top-note');
    if (note) {
      const restored = document.createElement('button');
      restored.className = 'btn-primary';
      restored.style.cssText = 'margin-top:12px;font-size:14px;padding:12px 32px;background:linear-gradient(135deg,var(--c3),var(--c4));box-shadow:0 4px 16px #6bcb7744;';
      restored.textContent = '前回の結果を見る';
      restored.addEventListener('click', () => { isViewingShared = false; currentCode = saved.code || ''; restoreFromData(saved); });
      note.parentNode.insertBefore(restored, note.nextSibling);
    }
  }
})();

// Free campaign (until 2026-06-30)
const FREE_CAMPAIGN_END = new Date('2026-07-01T00:00:00+09:00');
(function initCampaign() {
  const now = new Date();
  const banner = document.getElementById('free-campaign');
  const gate = document.getElementById('gate-card');
  if (now >= FREE_CAMPAIGN_END) {
    // Campaign over — show paid gate
    if (banner) banner.style.display = 'none';
    if (gate) gate.style.display = '';
  }
})();
document.getElementById('btn-free-report').addEventListener('click', () => {
  const diag = diagnosticPayload || JSON.parse(localStorage.getItem('sumi-diagnostic') || 'null');
  if (!diag) { showToast('診断データが見つかりません'); return; }
  showSurveyModal((survey) => {
    const btn = document.getElementById('btn-free-report');
    btn.disabled = true; btn.textContent = 'レポート生成中...';
    fetchReport({ promo_code: 'PREVIEW', diagnostic: diag, survey });
  });
});

function showSurveyModal(callback) {
  const overlay = document.getElementById('survey-overlay');
  const submit = document.getElementById('survey-submit');
  const answers = {};
  overlay.querySelectorAll('.survey-options').forEach(group => {
    group.querySelectorAll('.survey-opt').forEach(b => b.classList.remove('selected'));
  });
  delete answers.source; delete answers.willingness;
  submit.disabled = true;
  const onClick = (e) => {
    const b = e.target.closest('.survey-opt'); if (!b) return;
    const group = b.closest('.survey-options');
    const key = group.dataset.surveyKey;
    group.querySelectorAll('.survey-opt').forEach(x => x.classList.remove('selected'));
    b.classList.add('selected');
    answers[key] = b.dataset.value;
    submit.disabled = !(answers.source && answers.willingness);
  };
  overlay.querySelectorAll('.survey-options').forEach(g => {
    g.removeEventListener('click', onClick);
    g.addEventListener('click', onClick);
  });
  submit.onclick = () => {
    if (!answers.source || !answers.willingness) return;
    overlay.classList.remove('show');
    callback({ ...answers, ts: Date.now() });
  };
  overlay.classList.add('show');
}

// Monetization events
document.getElementById('btn-pay').addEventListener('click', startPayment);
document.getElementById('promo-toggle').addEventListener('click', () => {
  const wrap = document.getElementById('promo-input-wrap');
  wrap.style.display = wrap.style.display === 'none' ? 'flex' : 'none';
});
document.getElementById('promo-apply').addEventListener('click', () => {
  const code = document.getElementById('promo-input').value.trim();
  if (!code) return;
  document.getElementById('promo-error').style.display = 'none';
  const diag = diagnosticPayload || JSON.parse(localStorage.getItem('sumi-diagnostic') || 'null');
  if (!diag) { showToast('診断データが見つかりません'); return; }
  fetchReport({ promo_code: code, diagnostic: diag });
});
document.getElementById('promo-input').addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('promo-apply').click(); });

// Theme
(function () { const cb = document.getElementById('theme-checkbox'), th = document.getElementById('toggle-thumb'), html = document.documentElement; function apply(d) { d ? html.setAttribute('data-theme', 'dark') : html.removeAttribute('data-theme'); th.textContent = d ? '🌙' : '☀️'; cb.checked = d; } apply(localStorage.getItem('sumi-theme') === 'dark'); cb.addEventListener('change', () => { apply(cb.checked); localStorage.setItem('sumi-theme', cb.checked ? 'dark' : 'light'); }); })();

// Show initial screen (screen-top is active via HTML class, but opacity starts at 0)
const initialScreen = document.querySelector('.screen.active');
if (initialScreen) {
  void initialScreen.offsetWidth;
  initialScreen.style.opacity = '1';
}