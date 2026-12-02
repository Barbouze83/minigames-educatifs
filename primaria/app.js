/* =========================================================
   Primaria — interface et progression
   Les questions viennent de engine.js (PrimariaEngine).
   ========================================================= */

'use strict';

const E = window.PrimariaEngine;
const $ = (id) => document.getElementById(id);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/* ---------------------------------------------------------
   Sons (WebAudio, sans fichier)
   --------------------------------------------------------- */
let audioCtx = null;
let soundOn = localStorage.getItem('primaria:sound') !== 'off';

function beep(freqs, duration = 0.12) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    freqs.forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      const t0 = audioCtx.currentTime + i * duration;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    });
  } catch (e) { /* audio non disponible : on ignore */ }
}
const sndGood = () => beep([660, 880], 0.11);
const sndAlmost = () => beep([520, 520], 0.1);
const sndBad = () => beep([220, 165], 0.14);
const sndEnd = () => beep([523, 659, 784, 1046], 0.14);

/** Lecture d'un mot à voix haute (dictée). */
const peutParler = () => typeof window.speechSynthesis !== 'undefined';
function parler(mot) {
  if (!peutParler()) return;
  try {
    const u = new SpeechSynthesisUtterance(mot);
    u.lang = 'fr-FR';
    u.rate = 0.75;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch (e) { /* synthèse vocale indisponible */ }
}

/* ---------------------------------------------------------
   Objectifs, rangs et badges
   --------------------------------------------------------- */
const PTS_PAR_QUESTION = 11;
const paliers = (total) => {
  const max = PTS_PAR_QUESTION * total;
  const arrondi = (x) => Math.round(x / 5) * 5;
  return [
    { id: 'or', score: max, ico: '🥇', name: "d'or" },
    { id: 'argent', score: arrondi(max * 0.773), ico: '🥈', name: "d'argent" },
    { id: 'bronze', score: arrondi(max * 0.545), ico: '🥉', name: 'de bronze' }
  ];
};
const medalFor = (score, total) => paliers(total).find((m) => score >= m.score) || null;

const RANKS = [
  { xp: 0, ico: '🌱', name: 'Débutant' },
  { xp: 200, ico: '🛰️', name: 'Apprenti' },
  { xp: 500, ico: '🚀', name: 'Explorateur' },
  { xp: 1000, ico: '🪐', name: 'Capitaine' },
  { xp: 1800, ico: '🌟', name: 'Commandant' },
  { xp: 3000, ico: '👑', name: 'Légende du CM1' }
];

function rankFor(xp) {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1].xp) i++;
  const current = RANKS[i];
  const next = RANKS[i + 1] || null;
  const pct = next ? ((xp - current.xp) / (next.xp - current.xp)) * 100 : 100;
  return { current, next, pct: Math.min(100, pct) };
}

const BADGES = [
  { id: 'debut', ico: '🎬', name: 'C\'est parti', desc: 'Jouer une première partie' },
  { id: 'bronze', ico: '🥉', name: 'Bronze', desc: 'Décrocher une médaille de bronze' },
  { id: 'argent', ico: '🥈', name: 'Argent', desc: 'Décrocher une médaille d\'argent' },
  { id: 'or', ico: '🥇', name: 'Or', desc: 'Décrocher la médaille d\'or' },
  { id: 'sansfaute', ico: '💯', name: 'Sans faute', desc: 'Réussir toutes les questions d\'une partie' },
  { id: 'serie5', ico: '🔥', name: 'En feu', desc: '5 bonnes réponses d\'affilée' },
  { id: 'autonome', ico: '🧠', name: 'En autonomie', desc: 'Une partie entière sans indice' },
  { id: 'futur', ico: '🔮', name: 'Maître du futur', desc: 'Un sans-faute à l\'atelier Futur' },
  { id: 'invariables', ico: '✍️', name: 'Orthographe en or', desc: 'Un sans-faute aux mots invariables' },
  { id: 'problemes', ico: '🧩', name: 'Fin limier', desc: 'Un sans-faute aux problèmes' },
  { id: 'tables', ico: '✖️', name: 'Roi des tables', desc: 'Un sans-faute aux tables' },
  { id: 'bulletin', ico: '🎓', name: 'Super bulletin', desc: 'Au moins 16/20 à une évaluation' },
  { id: 'mille', ico: '⭐', name: 'Mille points', desc: 'Cumuler 1 000 points' }
];

function toast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

/* ---------------------------------------------------------
   Statistiques sauvegardées
   --------------------------------------------------------- */
const STATS_KEY = 'primaria:stats';
const SESSIONS_KEY = 'primaria:sessions';
const SESSIONS_MAX = 200;

function loadStats() {
  try {
    return JSON.parse(localStorage.getItem(STATS_KEY)) || {};
  } catch (e) { return {}; }
}
function saveStats(s) {
  try { localStorage.setItem(STATS_KEY, JSON.stringify(s)); } catch (e) { /* stockage indisponible */ }
}

/** Journal des sessions : une ligne par partie terminée, la plus récente en tête. */
function loadSessions() {
  try {
    const list = JSON.parse(localStorage.getItem(SESSIONS_KEY));
    return Array.isArray(list) ? list : [];
  } catch (e) { return []; }
}

function saveSession(entry) {
  const list = loadSessions();
  list.unshift(entry);
  list.length = Math.min(list.length, SESSIONS_MAX);
  try { localStorage.setItem(SESSIONS_KEY, JSON.stringify(list)); } catch (e) { /* stockage indisponible */ }
}

/** Enregistre la partie et renvoie les badges tout juste débloqués. */
function recordGame(res) {
  const s = loadStats();
  s.games = (s.games || 0) + 1;
  s.bestScore = Math.max(s.bestScore || 0, res.score);
  s.totalGood = (s.totalGood || 0) + res.good;
  s.totalQ = (s.totalQ || 0) + res.total;
  s.bestStreak = Math.max(s.bestStreak || 0, res.bestStreak);
  s.xp = (s.xp || 0) + res.score;
  s.badges = s.badges || {};
  s.tables = s.tables || {};

  Object.keys(res.tables).forEach((t) => {
    const cible = s.tables[t] || { ok: 0, total: 0 };
    cible.ok += res.tables[t].ok;
    cible.total += res.tables[t].total;
    s.tables[t] = cible;
  });

  if (res.mode === 'eval') {
    s.lastEval = { note: res.note, atelier: res.atelier, date: Date.now() };
    s.bestNote = Math.max(s.bestNote || 0, res.note);
  }

  const parfait = res.good === res.total;
  const earned = {
    debut: true,
    bronze: !!res.medal,
    argent: !!res.medal && res.medal.id !== 'bronze',
    or: !!res.medal && res.medal.id === 'or',
    sansfaute: parfait,
    serie5: res.bestStreak >= 5,
    autonome: res.hintsUsed === 0,
    futur: parfait && res.atelier === 'futur',
    invariables: parfait && res.atelier === 'invariables',
    problemes: parfait && res.atelier === 'problemes',
    tables: parfait && res.atelier === 'tables',
    bulletin: res.mode === 'eval' && res.note >= 16,
    mille: s.xp >= 1000
  };

  const fresh = BADGES.filter((b) => earned[b.id] && !s.badges[b.id]);
  fresh.forEach((b) => { s.badges[b.id] = true; });
  saveStats(s);
  return fresh;
}

function renderStats() {
  const s = loadStats();
  $('stats-content').innerHTML = s.games
    ? `<div class="stat"><strong>${s.games}</strong><span>partie${s.games > 1 ? 's' : ''} jouée${s.games > 1 ? 's' : ''}</span></div>
       <div class="stat"><strong>${s.bestScore}</strong><span>meilleur score</span></div>
       <div class="stat"><strong>${Math.round((s.totalGood / s.totalQ) * 100)}%</strong><span>de réussite</span></div>
       <div class="stat"><strong>🔥 ${s.bestStreak}</strong><span>meilleure série</span></div>`
    : '<p class="stats-empty">Aucune partie pour l\'instant. À toi de jouer ! 🚀</p>';

  $('last-eval').innerHTML = s.lastEval
    ? `🎓 Dernière évaluation (${E.MATIERES[s.lastEval.atelier] ? E.MATIERES[s.lastEval.atelier].nom : 'Mélange'}) :
       <strong>${s.lastEval.note}/20</strong> · meilleure note : <strong>${s.bestNote}/20</strong>`
    : '🎓 Aucune évaluation passée pour le moment.';

  const tables = s.tables || {};
  $('tables-map').innerHTML = [2, 3, 4, 5, 6, 7, 8, 9, 10].map((t) => {
    const st = tables[t];
    if (!st || st.total < 3) return `<div class="tmap"><b>${t}</b><small>à tester</small></div>`;
    const pct = Math.round((st.ok / st.total) * 100);
    const cls = pct >= 85 ? 'ok' : pct >= 60 ? 'moyen' : 'faible';
    return `<div class="tmap ${cls}"><b>${t}</b><small>${pct}%</small></div>`;
  }).join('');

  const xp = s.xp || 0;
  const { current, next, pct } = rankFor(xp);
  $('rank-ico').textContent = current.ico;
  $('rank-name').textContent = `${current.name} · ${xp} pts`;
  $('rank-next').textContent = next
    ? `Encore ${next.xp - xp} pts pour devenir ${next.name} ${next.ico}`
    : 'Rang maximum atteint, bravo ! 👑';
  $('xp-fill').style.width = `${pct}%`;

  const owned = s.badges || {};
  $('badges').innerHTML = BADGES.map((b) => `
    <div class="badge ${owned[b.id] ? '' : 'locked'}" title="${b.name} — ${b.desc}">
      ${b.ico}<small>${b.name}</small>
    </div>`).join('');
}

/* ---------------------------------------------------------
   État du jeu
   --------------------------------------------------------- */
const game = {
  atelier: 'mix',
  level: 1,
  mode: 'train',
  table: 0,
  total: E.QUESTIONS_TRAIN,
  questions: [],
  index: 0,
  score: 0,
  good: 0,
  streak: 0,
  bestStreak: 0,
  almost: 0,
  hintUsed: false,
  hintsUsed: 0,
  startedAt: 0,
  answered: false,
  qcmChoice: null,
  mistakes: [],
  medalId: null,
  parMatiere: {},
  tables: {},
  flashTimer: null
};

function showScreen(name) {
  ['home', 'game', 'end'].forEach((n) => { $(`screen-${n}`).hidden = n !== name; });
  window.scrollTo(0, 0);
}

/* ---------------------------------------------------------
   Déroulé d'une partie
   --------------------------------------------------------- */
function startGame() {
  game.total = game.mode === 'eval' ? E.QUESTIONS_EVAL : E.QUESTIONS_TRAIN;
  game.questions = E.buildQuestions(game.atelier, game.level, {
    total: game.total,
    table: game.atelier === 'tables' ? game.table : 0
  });
  game.index = 0;
  game.score = 0;
  game.good = 0;
  game.almost = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.hintsUsed = 0;
  game.startedAt = Date.now();
  game.medalId = null;
  game.mistakes = [];
  game.parMatiere = {};
  game.tables = {};

  $('btn-hint').hidden = game.mode === 'eval';
  $('btn-memo-game').hidden = game.mode === 'eval';
  $('goal-medal').textContent = '🎯';

  showScreen('game');
  updateGoal();
  renderQuestion();
}

/** Met à jour la barre d'objectif et fête chaque médaille franchie. */
function updateGoal() {
  const max = PTS_PAR_QUESTION * game.total;
  $('goal-fill').style.width = `${Math.min(100, (game.score / max) * 100)}%`;
  $('goal-label').textContent = `${game.score} / ${max} pts`;

  const medal = medalFor(game.score, game.total);
  const id = medal ? medal.id : null;
  if (id === game.medalId) return;

  game.medalId = id;
  const el = $('goal-medal');
  el.textContent = medal ? medal.ico : '🎯';
  if (medal) {
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
    toast(`Médaille ${medal.name} décrochée ! ${medal.ico}`);
    beep([784, 988, 1175], 0.12);
  }
}

function renderQuestion() {
  const q = game.questions[game.index];
  game.hintUsed = false;
  game.answered = false;
  game.qcmChoice = null;
  clearTimeout(game.flashTimer);

  $('progress-fill').style.width = `${(game.index / game.total) * 100}%`;
  $('progress-label').textContent = `${game.index + 1} / ${game.total}`;
  $('score-value').textContent = game.score;
  $('streak-badge').hidden = game.streak < 2;
  $('streak-value').textContent = game.streak;

  $('q-tag').textContent = q.tag;
  $('q-label').textContent = q.label;
  $('board').innerHTML = q.promptHtml;
  $('q-text').innerHTML = q.text;

  $('hint-box').hidden = true;
  $('hint-box').innerHTML = '';
  $('btn-hint').disabled = false;
  $('feedback').hidden = true;
  $('answer-form').hidden = false;

  const parlable = !!q.speak && peutParler();
  $('btn-speak').hidden = !parlable;
  $('btn-speak').onclick = parlable ? () => parler(q.speak) : null;

  if (q.kind === 'qcm') {
    $('fill-zone').hidden = true;
    $('qcm-zone').hidden = false;
    $('qcm-zone').innerHTML = q.choices
      .map((c, i) => `<button type="button" class="qcm-option" data-i="${i}">${c.html}</button>`)
      .join('');
    $('qcm-zone').querySelectorAll('.qcm-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        game.qcmChoice = Number(btn.dataset.i);
        $('qcm-zone').querySelectorAll('.qcm-option').forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
      });
    });
  } else {
    $('qcm-zone').hidden = true;
    $('fill-zone').hidden = false;
    const input = $('answer-input');
    input.value = '';
    input.placeholder = q.placeholder || 'ta réponse';
    input.inputMode = q.kind === 'num' ? 'numeric' : 'text';
    $('answer-unit').textContent = q.unit || '';
    if (!q.flash) setTimeout(() => input.focus(), 60);
  }

  if (q.flash) lancerFlash(q);
}

/** Le mot s'affiche quelques secondes, puis se cache : il faut l'écrire de mémoire. */
function lancerFlash(q) {
  const board = $('board');
  const input = $('answer-input');
  input.disabled = true;
  $('btn-validate').disabled = true;

  let reste = Math.ceil(q.flash.duree / 1000);
  board.innerHTML = `<span class="word">${q.flash.mot}</span><span class="flash-timer">Mémorise… ${reste}</span>`;
  if (q.speak && peutParler()) parler(q.flash.mot);

  const tic = setInterval(() => {
    reste--;
    const t = board.querySelector('.flash-timer');
    if (t) t.textContent = `Mémorise… ${Math.max(0, reste)}`;
  }, 1000);

  game.flashTimer = setTimeout(() => {
    clearInterval(tic);
    const tirets = q.flash.mot.replace(/\s/g, '').split('').map(() => '<i></i>').join('');
    board.innerHTML = `<span class="flash-hidden">${tirets}</span><span class="flash-timer">À toi d'écrire le mot !</span>`;
    input.disabled = false;
    $('btn-validate').disabled = false;
    input.focus();
  }, q.flash.duree);
}

/** Lit un nombre entier écrit par l'élève (« 1 250 », « 250 » …). */
function lireNombre(txt) {
  const net = String(txt).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
  if (!/^\d+(\.0+)?$/.test(net)) return null;
  return Math.round(parseFloat(net));
}

function submitAnswer() {
  if (game.answered) return;
  const q = game.questions[game.index];
  let verdict;
  let userText;

  if (q.kind === 'qcm') {
    if (game.qcmChoice === null) return secouer('qcm-zone');
    verdict = game.qcmChoice === q.correctIndex ? 'good' : 'bad';
    userText = q.choices[game.qcmChoice].html;
  } else if (q.kind === 'num') {
    const val = lireNombre($('answer-input').value);
    if (val === null) return secouer('fill-zone');
    verdict = val === q.answer ? 'good' : 'bad';
    userText = `${val} ${q.unit || ''}`.trim();
  } else {
    const brut = $('answer-input').value;
    verdict = E.judgeText(brut, q);
    if (verdict === null) return secouer('fill-zone');
    userText = brut.trim();
  }

  game.answered = true;
  $('answer-form').hidden = true;

  let earned = 0;
  if (verdict === 'good') {
    game.good++;
    game.streak++;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    earned = 10 + (game.streak >= 3 ? 3 : 0) - (game.hintUsed ? 5 : 0);
  } else if (verdict === 'almost') {
    game.almost++;
    game.streak = 0;
    earned = 4;
  } else {
    game.streak = 0;
  }
  game.score = Math.max(0, game.score + earned);
  $('score-value').textContent = game.score;
  $('score-value').parentElement.classList.add('pop');
  setTimeout(() => $('score-value').parentElement.classList.remove('pop'), 350);
  updateGoal();

  const stat = game.parMatiere[q.matiere] || { ok: 0, total: 0 };
  stat.total++;
  if (verdict === 'good') stat.ok++;
  game.parMatiere[q.matiere] = stat;

  if (q.table) {
    const ts = game.tables[q.table] || { ok: 0, total: 0 };
    ts.total++;
    if (verdict === 'good') ts.ok++;
    game.tables[q.table] = ts;
  }

  if (verdict !== 'good') {
    game.mistakes.push({
      text: `${q.label} — ${stripTags(q.promptHtml)}`,
      solution: q.solution,
      yours: userText || '(vide)'
    });
  }

  showFeedback(verdict, q, userText, earned);
}

function secouer(id) {
  $(id).classList.add('shake');
  setTimeout(() => $(id).classList.remove('shake'), 400);
}

const stripTags = (html) => String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

function showFeedback(verdict, q, userText, earned) {
  const fb = $('feedback');
  fb.className = `feedback ${verdict}`;
  fb.hidden = false;

  const titres = {
    good: ['Bravo ! 🎉', 'Parfait ! ✨', 'Excellent ! 💪', 'Tout juste ! 🌟'],
    almost: ['Presque ! 😮', 'Tout près ! 🤏'],
    bad: ['Pas encore… 💭', 'Raté, mais on apprend ! 📚']
  };
  $('fb-icon').textContent = verdict === 'good' ? '✅' : verdict === 'almost' ? '🟠' : '❌';
  $('fb-title').textContent = pick(titres[verdict]) + (earned > 0 ? `  +${earned} pts` : '');

  let intro = '';
  if (verdict === 'almost') {
    intro = `<p>Tu as écrit <span class="yours">${userText}</span>. ${E.diagnostic(userText, q)}
             La bonne réponse est <span class="final">${q.solution}</span>.</p>`;
  } else if (verdict === 'bad') {
    const pourquoi = q.kind === 'qcm' && game.qcmChoice !== null && q.choices[game.qcmChoice].why
      ? `<p class="why-line">${q.choices[game.qcmChoice].why}</p>` : '';
    intro = `<p>Tu as répondu <span class="yours">${userText}</span>, la bonne réponse est <span class="final">${q.solution}</span>.</p>${pourquoi}`;
  }

  $('fb-detail').innerHTML = intro + `<ol>${q.steps.map((s) => `<li>${s}</li>`).join('')}</ol>`;

  if (verdict === 'good') sndGood();
  else if (verdict === 'almost') sndAlmost();
  else sndBad();

  $('progress-fill').style.width = `${((game.index + 1) / game.total) * 100}%`;
  $('btn-next').textContent = game.index === game.total - 1 ? 'Voir mes résultats 🏁' : 'Question suivante →';
  setTimeout(() => $('btn-next').focus(), 80);
}

function nextQuestion() {
  if (game.index >= game.total - 1) return endGame();
  game.index++;
  renderQuestion();
}

function endGame() {
  clearTimeout(game.flashTimer);
  const duree = Date.now() - game.startedAt;
  if (game.good === game.total) {
    game.score += 15;
    toast('Bonus sans-faute : +15 pts ! 💯');
  }

  const medal = medalFor(game.score, game.total);
  const stars = medal ? { or: 3, argent: 2, bronze: 1 }[medal.id] : 0;
  const note = Math.round((game.good / game.total) * 20);

  $('end-stars').innerHTML = [0, 1, 2].map((i) => `<span>${i < stars ? '⭐' : '☆'}</span>`).join('');
  $('end-title').textContent =
    stars === 3 ? 'Médaille d\'or ! 🥇'
      : stars === 2 ? 'Médaille d\'argent ! 🥈'
        : stars === 1 ? 'Médaille de bronze ! 🥉'
          : 'On recommence ensemble ? 🌱';
  $('end-sub').textContent =
    stars === 3 ? 'Tu maîtrises vraiment bien tout ça.'
      : stars === 2 ? 'Encore un petit effort pour l\'or !'
        : stars === 1 ? 'Bon début : vise l\'argent la prochaine fois.'
          : 'Relis l\'aide-mémoire, puis retente : ça va rentrer !';

  if (game.mode === 'eval') {
    const appreciation = note >= 18 ? 'Excellent, c\'est acquis ! 🏆'
      : note >= 14 ? 'Bien ! Encore quelques révisions ciblées.'
        : note >= 10 ? 'C\'est en cours : reprends les points en rouge.'
          : 'À retravailler ensemble, avec l\'aide-mémoire.';
    $('end-note').hidden = false;
    $('end-note').innerHTML = `<span class="note">${note}<small>/20</small></span>
      <p class="note-txt">Évaluation · ${game.good} bonnes réponses sur ${game.total} — ${appreciation}</p>`;
  } else {
    $('end-note').hidden = true;
  }

  const paliersPartie = paliers(game.total);
  const manque = paliersPartie.filter((m) => game.score < m.score).pop();
  $('end-goal-fill').style.width = `${Math.min(100, (game.score / (PTS_PAR_QUESTION * game.total)) * 100)}%`;
  $('end-goal-text').innerHTML = medal && medal.id === 'or'
    ? '🎯 Objectif maximal atteint : <span class="win">médaille d\'or</span> !'
    : `🎯 Il te manque <span class="win">${manque.score - game.score} pts</span> pour la médaille ${manque.ico} (${manque.score} pts).`;

  $('end-score').textContent = game.score;
  $('end-good').textContent = `${game.good}/${game.total}`;
  $('end-best').textContent = `🔥 ${game.bestStreak}`;

  const matieres = Object.keys(game.parMatiere);
  $('end-matieres').innerHTML = matieres.length > 1
    ? matieres.map((m) => {
      const st = game.parMatiere[m];
      const pct = Math.round((st.ok / st.total) * 100);
      return `<div class="mat-line">
          <span>${E.MATIERES[m].ico}</span>
          <span class="mat-bar"><i style="width:${pct}%"></i></span>
          <b>${st.ok}/${st.total}</b>
        </div>`;
    }).join('')
    : '';

  const shown = game.mistakes.slice(0, 5);
  const rest = game.mistakes.length - shown.length;
  $('end-review').innerHTML = game.mistakes.length
    ? `<h3>À revoir (${game.mistakes.length})</h3>`
      + shown.map((m) => `
        <div class="review-item">${m.text}<br>Ta réponse : ${m.yours} — Réponse attendue : <span class="sol">${m.solution}</span></div>
      `).join('')
      + (rest > 0 ? `<p class="stats-empty">… et ${rest} autre${rest > 1 ? 's' : ''} question${rest > 1 ? 's' : ''} à revoir.</p>` : '')
    : '<p style="text-align:center">Aucune erreur, sans-faute parfait ! 🥳</p>';

  const fresh = recordGame({
    score: game.score,
    good: game.good,
    total: game.total,
    bestStreak: game.bestStreak,
    medal,
    note,
    mode: game.mode,
    atelier: game.atelier,
    hintsUsed: game.hintsUsed,
    tables: game.tables
  });

  saveSession({
    t: Date.now(),
    duree,
    mode: game.mode,
    atelier: game.atelier,
    table: game.atelier === 'tables' ? game.table : 0,
    level: game.level,
    total: game.total,
    good: game.good,
    almost: game.almost,
    score: game.score,
    note,
    bestStreak: game.bestStreak,
    hintsUsed: game.hintsUsed,
    medal: medal ? medal.id : null,
    mat: game.parMatiere
  });

  const xp = loadStats().xp || 0;
  const { current, next, pct } = rankFor(xp);
  $('end-xp').innerHTML = `+<strong>${game.score} pts</strong> d'expérience · total : <strong>${xp} pts</strong>`;
  $('end-xp-fill').style.width = `${pct}%`;
  $('end-rank-text').textContent = next
    ? `${current.ico} ${current.name} → encore ${next.xp - xp} pts pour ${next.name} ${next.ico}`
    : `${current.ico} ${current.name} — rang maximum !`;

  $('end-badges').innerHTML = fresh.map((b) => `
    <div class="badge-unlocked">
      <span>${b.ico}</span>
      <span><b>Badge débloqué : ${b.name}</b><small>${b.desc}</small></span>
    </div>`).join('');

  renderStats();
  sndEnd();
  showScreen('end');
}

/* ---------------------------------------------------------
   Aide-mémoire généré
   --------------------------------------------------------- */
function buildMemo() {
  $('memo-radicaux').innerHTML = E.listeRadicaux()
    .slice(0, 18)
    .map((v) => `<span>${v.inf} → <b>${v.rad}-</b></span>`)
    .join('');

  $('memo-mots').innerHTML = E.listeMots().map((m) => `<span>${m}</span>`).join('');

  let html = '<table class="pytha"><tr><th>×</th>';
  for (let c = 1; c <= 10; c++) html += `<th>${c}</th>`;
  html += '</tr>';
  for (let l = 1; l <= 10; l++) {
    html += `<tr><th>${l}</th>`;
    for (let c = 1; c <= 10; c++) {
      html += `<td class="${l === c ? 'diag' : ''}">${l * c}</td>`;
    }
    html += '</tr>';
  }
  $('memo-pythagore').innerHTML = html + '</table>';
}

/* ---------------------------------------------------------
   Branchement de l'interface
   --------------------------------------------------------- */
function setupChoiceGroup(containerId, attr, onPick) {
  $(containerId).addEventListener('click', (e) => {
    const btn = e.target.closest('[data-' + attr + ']');
    if (!btn) return;
    $(containerId).querySelectorAll('[data-' + attr + ']').forEach((b) => {
      b.classList.remove('is-selected');
      b.setAttribute('aria-checked', 'false');
    });
    btn.classList.add('is-selected');
    btn.setAttribute('aria-checked', 'true');
    onPick(btn.dataset[attr]);
  });
}

function majBoutonJouer() {
  const total = game.mode === 'eval' ? E.QUESTIONS_EVAL : E.QUESTIONS_TRAIN;
  $('btn-play').textContent = game.mode === 'eval'
    ? `🎓 Passer l'évaluation (${total} questions)`
    : `▶ Jouer (${total} questions)`;
  const p = paliers(total);
  $('goal-bronze').textContent = `${p[2].score} pts`;
  $('goal-argent').textContent = `${p[1].score} pts`;
  $('goal-or').textContent = `${p[0].score} pts`;
}

setupChoiceGroup('atelier-choice', 'atelier', (v) => {
  game.atelier = v;
  $('table-card').hidden = v !== 'tables';
});
setupChoiceGroup('level-choice', 'level', (v) => { game.level = Number(v); });
setupChoiceGroup('mode-choice', 'mode', (v) => { game.mode = v; majBoutonJouer(); });
setupChoiceGroup('table-choice', 'table', (v) => { game.table = Number(v); });

$('btn-play').addEventListener('click', startGame);
$('btn-replay').addEventListener('click', startGame);
$('btn-home').addEventListener('click', () => showScreen('home'));
$('btn-quit').addEventListener('click', () => { clearTimeout(game.flashTimer); showScreen('home'); });
$('btn-next').addEventListener('click', nextQuestion);

$('answer-form').addEventListener('submit', (e) => {
  e.preventDefault();
  submitAnswer();
});

$('btn-hint').addEventListener('click', () => {
  const q = game.questions[game.index];
  game.hintUsed = true;
  game.hintsUsed++;
  $('btn-hint').disabled = true;
  $('hint-box').hidden = false;
  $('hint-box').innerHTML = `💡 ${q.hint}`;
});

$('btn-sound').addEventListener('click', () => {
  soundOn = !soundOn;
  localStorage.setItem('primaria:sound', soundOn ? 'on' : 'off');
  $('btn-sound').textContent = soundOn ? '🔊' : '🔇';
  if (soundOn) sndGood();
});

const memo = $('memo-dialog');
const openMemo = () => (typeof memo.showModal === 'function' ? memo.showModal() : (memo.open = true));
const closeMemo = () => (typeof memo.close === 'function' ? memo.close() : (memo.open = false));
$('btn-memo-home').addEventListener('click', openMemo);
$('btn-memo-game').addEventListener('click', openMemo);
$('btn-close-memo').addEventListener('click', closeMemo);

$('btn-reset-stats').addEventListener('click', () => {
  if (!confirm('Effacer les points, les badges et les statistiques ?')) return;
  localStorage.removeItem(STATS_KEY);
  renderStats();
  toast('Progression effacée');
});

$('btn-sound').textContent = soundOn ? '🔊' : '🔇';
buildMemo();
majBoutonJouer();
renderStats();
