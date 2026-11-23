/* =========================================================
   Factoria — développement et factorisation (4e)
   ========================================================= */

(() => {
  'use strict';

  const Engine = window.FactoriaEngine;
  const QUESTIONS_PER_GAME = Engine.QUESTIONS_PER_GAME;

  const $ = (id) => document.getElementById(id);

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function fmtInt(n) {
    return n < 0 ? '−' + Math.abs(n) : String(n);
  }

  function parseAnswer(raw) {
    const cleaned = String(raw)
      .replace(/−/g, '-')
      .replace(/\s|\u00a0|\u202f/g, '')
      .replace(',', '.')
      .replace(/[^0-9.\-]/g, '');
    if (cleaned === '' || cleaned === '-' || cleaned === '.' || cleaned === '-.') return null;
    const v = Number(cleaned);
    return Number.isFinite(v) ? v : null;
  }

  /* ---------------------------------------------------------
     Son
     --------------------------------------------------------- */
  let audioCtx = null;
  let soundOn = localStorage.getItem('factoria:sound') !== 'off';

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
    } catch (e) { /* audio indisponible */ }
  }
  const sndGood = () => beep([660, 880], 0.11);
  const sndBad = () => beep([220, 165], 0.14);
  const sndEnd = () => beep([523, 659, 784, 1046], 0.14);

  /* ---------------------------------------------------------
     Objectifs, rangs, badges
     --------------------------------------------------------- */
  const GOAL_MAX = 110;
  const MEDALS = [
    { id: 'or', score: 110, ico: '🥇', name: "d'or" },
    { id: 'argent', score: 85, ico: '🥈', name: "d'argent" },
    { id: 'bronze', score: 60, ico: '🥉', name: 'de bronze' }
  ];
  const medalFor = (score) => MEDALS.find((m) => score >= m.score) || null;

  const RANKS = [
    { xp: 0, ico: '🌱', name: 'Apprentie' },
    { xp: 200, ico: '✏️', name: 'Distributrice' },
    { xp: 500, ico: '✂️', name: 'Réductrice' },
    { xp: 1000, ico: '🧩', name: 'Factoriseuse' },
    { xp: 1800, ico: '✳️', name: 'Algébriste' },
    { xp: 3000, ico: '👑', name: 'Maîtresse des x' }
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
    { id: 'bronze', ico: '🥉', name: 'Bronze', desc: 'Finir une partie à 60 points' },
    { id: 'argent', ico: '🥈', name: 'Argent', desc: 'Finir une partie à 85 points' },
    { id: 'or', ico: '🥇', name: 'Or', desc: 'Finir une partie à 110 points' },
    { id: 'sansfaute', ico: '💯', name: 'Sans faute', desc: '10 bonnes réponses sur 10' },
    { id: 'serie5', ico: '🔥', name: 'En feu', desc: '5 bonnes réponses d\'affilée' },
    { id: 'autonome', ico: '🧠', name: 'Sans indice', desc: 'Une partie entière sans indice' },
    { id: 'champion', ico: '🏆', name: 'Championne', desc: 'Médaille d\'or au niveau Champion' },
    { id: 'identites', ico: '✳️', name: 'Identités', desc: 'Décrocher une médaille sur les identités' },
    { id: 'complet', ico: '🧮', name: 'Programme', desc: 'Avoir vu développer, réduire, factoriser et les identités' },
    { id: 'mille', ico: '⭐', name: 'Mille points', desc: 'Cumuler 1 000 points' }
  ];

  const FAMILIES = ['develop', 'factor', 'reduce', 'ident'];

  function toast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  /* ---------------------------------------------------------
     Sauvegarde
     --------------------------------------------------------- */
  const STATS_KEY = 'factoria:stats';
  const PREF_KEY = 'factoria:prefs';

  function loadStats() {
    try { return JSON.parse(localStorage.getItem(STATS_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function saveStats(s) {
    try { localStorage.setItem(STATS_KEY, JSON.stringify(s)); }
    catch (e) { /* stockage indisponible */ }
  }
  function loadPrefs() {
    try { return JSON.parse(localStorage.getItem(PREF_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function savePrefs() {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify({ theme: game.theme, level: game.level }));
    } catch (e) { /* ignore */ }
  }

  function recordGame({ score, good, total, bestStreak, medal, level, hintsUsed, families }) {
    const s = loadStats();
    s.games = (s.games || 0) + 1;
    s.bestScore = Math.max(s.bestScore || 0, score);
    s.totalGood = (s.totalGood || 0) + good;
    s.totalQ = (s.totalQ || 0) + total;
    s.bestStreak = Math.max(s.bestStreak || 0, bestStreak);
    s.xp = (s.xp || 0) + score;
    s.badges = s.badges || {};
    s.families = s.families || {};
    families.forEach((k) => { s.families[k] = true; });

    const earned = {
      debut: true,
      bronze: !!medal,
      argent: !!medal && medal.id !== 'bronze',
      or: !!medal && medal.id === 'or',
      sansfaute: good === total,
      serie5: bestStreak >= 5,
      autonome: hintsUsed === 0,
      champion: !!medal && medal.id === 'or' && level === 3,
      identites: game.theme === 'ident' && !!medal,
      complet: FAMILIES.every((k) => s.families[k]),
      mille: s.xp >= 1000
    };

    const fresh = BADGES.filter((b) => earned[b.id] && !s.badges[b.id]);
    fresh.forEach((b) => { s.badges[b.id] = true; });
    saveStats(s);
    return fresh;
  }

  function renderStats() {
    const s = loadStats();
    const box = $('stats-content');
    box.innerHTML = s.games
      ? `<div class="stat"><strong>${s.games}</strong><span>partie${s.games > 1 ? 's' : ''} jouée${s.games > 1 ? 's' : ''}</span></div>
         <div class="stat"><strong>${s.bestScore}</strong><span>meilleur score</span></div>
         <div class="stat"><strong>${Math.round((s.totalGood / s.totalQ) * 100)}%</strong><span>de réussite</span></div>
         <div class="stat"><strong>🔥 ${s.bestStreak}</strong><span>meilleure série</span></div>`
      : '<p class="stats-empty">Aucune partie pour l\'instant. Lance-toi&nbsp;! 🚀</p>';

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
     État
     --------------------------------------------------------- */
  const game = {
    theme: 'mix',
    level: 1,
    questions: [],
    index: 0,
    score: 0,
    good: 0,
    streak: 0,
    bestStreak: 0,
    hintUsed: false,
    hintsUsed: 0,
    answered: false,
    qcmChoice: null,
    mistakes: [],
    medalId: null
  };

  function showScreen(name) {
    ['home', 'game', 'end'].forEach((n) => { $(`screen-${n}`).hidden = n !== name; });
    window.scrollTo(0, 0);
  }

  function startGame() {
    try {
      game.questions = Engine.buildQuestions(game.theme, game.level);
    } catch (err) {
      toast('Impossible de préparer la partie. Réessaie.');
      return;
    }
    game.index = 0;
    game.score = 0;
    game.good = 0;
    game.streak = 0;
    game.bestStreak = 0;
    game.hintsUsed = 0;
    game.medalId = null;
    game.mistakes = [];
    showScreen('game');
    updateGoal();
    renderQuestion();
  }

  function updateGoal() {
    $('goal-fill').style.width = `${Math.min(100, (game.score / GOAL_MAX) * 100)}%`;
    $('goal-label').textContent = `${game.score} / ${GOAL_MAX} pts`;
    const medal = medalFor(game.score);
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

    $('progress-fill').style.width = `${(game.index / QUESTIONS_PER_GAME) * 100}%`;
    $('progress-label').textContent = `${game.index + 1} / ${QUESTIONS_PER_GAME}`;
    $('score-value').textContent = game.score;
    $('streak-badge').hidden = game.streak < 2;
    $('streak-value').textContent = game.streak;

    $('q-tag').textContent = q.tag;
    $('q-tag').className = 'tag tag-' + q.family;
    $('board').innerHTML = `<span class="board-label">${q.label}</span>${q.promptHtml}`;
    $('q-text').textContent = q.text;

    $('hint-box').hidden = true;
    $('hint-box').innerHTML = '';
    $('btn-hint').disabled = false;
    $('feedback').hidden = true;
    $('answer-form').hidden = false;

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
      $('answer-input').value = '';
      setTimeout(() => $('answer-input').focus(), 60);
    }
  }

  function solutionHtml(q) {
    if (q.kind === 'qcm') return q.choices[q.correctIndex].html;
    return `<span class="math">${fmtInt(q.answer)}</span>`;
  }

  function submitAnswer() {
    if (game.answered) return;
    const q = game.questions[game.index];
    let verdict;
    let userHtml;

    if (q.kind === 'qcm') {
      if (game.qcmChoice === null) {
        $('qcm-zone').classList.add('shake');
        setTimeout(() => $('qcm-zone').classList.remove('shake'), 400);
        return;
      }
      verdict = q.choices[game.qcmChoice].ok ? 'good' : 'bad';
      userHtml = q.choices[game.qcmChoice].html;
    } else {
      const value = parseAnswer($('answer-input').value);
      if (value === null || !Number.isInteger(value)) {
        $('fill-zone').classList.add('shake');
        setTimeout(() => $('fill-zone').classList.remove('shake'), 400);
        return;
      }
      verdict = value === q.answer ? 'good' : 'bad';
      userHtml = `<span class="math">${escapeHtml(fmtInt(value))}</span>`;
    }

    game.answered = true;
    $('answer-form').hidden = true;

    let earned = 0;
    if (verdict === 'good') {
      game.good++;
      game.streak++;
      game.bestStreak = Math.max(game.bestStreak, game.streak);
      earned = 10 + (game.streak >= 3 ? 3 : 0) - (game.hintUsed ? 5 : 0);
    } else {
      game.streak = 0;
    }
    earned = Math.max(0, earned);
    game.score += earned;
    $('score-value').textContent = game.score;
    $('streak-badge').hidden = game.streak < 2;
    $('streak-value').textContent = game.streak;
    $('score-value').parentElement.classList.add('pop');
    setTimeout(() => $('score-value').parentElement.classList.remove('pop'), 350);
    updateGoal();

    const solution = solutionHtml(q);
    if (verdict !== 'good') {
      game.mistakes.push({
        prompt: q.promptHtml,
        yours: userHtml,
        solution
      });
    }

    showFeedback(verdict, q, userHtml, solution, earned);
  }

  function showFeedback(verdict, q, userHtml, solution, earned) {
    const fb = $('feedback');
    fb.className = `feedback ${verdict}`;
    fb.hidden = false;

    const titles = {
      good: ['Bravo ! 🎉', 'Parfait ! ✨', 'Bien joué ! 💪', 'Tout juste ! 🌟'],
      bad: ['Pas encore… 💭', 'Raté, mais la méthode est là. 📚']
    };
    const title = titles[verdict][Math.floor(Math.random() * titles[verdict].length)];
    $('fb-icon').textContent = verdict === 'good' ? '✅' : '❌';
    $('fb-title').textContent = title + (earned > 0 ? `  +${earned} pts` : '');

    let intro = '';
    if (verdict === 'bad') {
      const why = q.kind === 'qcm' ? q.choices[game.qcmChoice].why : '';
      intro = (why ? `<p class="why-line">${why}</p>` : '')
        + `<p>Ta réponse : <span class="yours">${userHtml}</span><br>Réponse attendue : <span class="final">${solution}</span></p>`;
    }

    $('fb-detail').innerHTML = intro + `<p>La méthode :</p><ol>${q.steps.map((s) => `<li>${s}</li>`).join('')}</ol>`;

    if (verdict === 'good') sndGood();
    else sndBad();

    $('progress-fill').style.width = `${((game.index + 1) / QUESTIONS_PER_GAME) * 100}%`;
    $('btn-next').textContent = game.index === QUESTIONS_PER_GAME - 1 ? 'Voir mes résultats 🏁' : 'Question suivante →';
    setTimeout(() => {
      $('btn-next').focus();
      fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  }

  function nextQuestion() {
    if (game.index >= QUESTIONS_PER_GAME - 1) return endGame();
    game.index++;
    renderQuestion();
  }

  function endGame() {
    if (game.good === QUESTIONS_PER_GAME) {
      game.score += 15;
      toast('Bonus sans-faute : +15 pts ! 💯');
    }

    const medal = medalFor(game.score);
    const stars = medal ? { or: 3, argent: 2, bronze: 1 }[medal.id] : 0;

    $('end-stars').innerHTML = [0, 1, 2].map((i) => `<span>${i < stars ? '⭐' : '☆'}</span>`).join('');
    $('end-title').textContent =
      stars === 3 ? 'Médaille d\'or ! 🥇'
      : stars === 2 ? 'Médaille d\'argent ! 🥈'
      : stars === 1 ? 'Médaille de bronze ! 🥉'
      : 'On recommence ensemble ? 🌱';
    $('end-sub').textContent =
      stars === 3 ? 'Tu maîtrises vraiment la méthode.'
      : stars === 2 ? 'Encore un petit effort pour l\'or !'
      : stars === 1 ? 'C\'est un bon début, vise l\'argent !'
      : 'Relis l\'aide-mémoire et retente : ça va rentrer !';

    const manque = MEDALS.filter((m) => game.score < m.score).pop();
    $('end-goal-fill').style.width = `${Math.min(100, (game.score / GOAL_MAX) * 100)}%`;
    $('end-goal-text').innerHTML = medal && medal.id === 'or'
      ? '🎯 Objectif maximal atteint : <span class="win">médaille d\'or</span> !'
      : `🎯 Il te manque <span class="win">${manque.score - game.score} pts</span> pour la médaille ${manque.ico} (${manque.score} pts).`;

    $('end-score').textContent = game.score;
    $('end-good').textContent = `${game.good}/${QUESTIONS_PER_GAME}`;
    $('end-best').textContent = `🔥 ${game.bestStreak}`;

    const shown = game.mistakes.slice(0, 6);
    const rest = game.mistakes.length - shown.length;
    $('end-review').innerHTML = game.mistakes.length
      ? `<h3>À revoir (${game.mistakes.length})</h3>`
        + shown.map((m) => `
          <div class="review-item">${m.prompt}<br>
          Ta réponse : ${m.yours}<br>
          Réponse attendue : <span class="sol">${m.solution}</span></div>
        `).join('')
        + (rest > 0 ? `<p class="stats-empty">… et ${rest} autre${rest > 1 ? 's' : ''} question${rest > 1 ? 's' : ''} à revoir.</p>` : '')
      : '<p style="text-align:center">Aucune erreur, sans-faute parfait ! 🥳</p>';

    const fresh = recordGame({
      score: game.score,
      good: game.good,
      total: QUESTIONS_PER_GAME,
      bestStreak: game.bestStreak,
      medal,
      level: game.level,
      hintsUsed: game.hintsUsed,
      families: [...new Set(game.questions.map((q) => q.family))]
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

  function selectChoice(containerId, attr, value) {
    const buttons = $(containerId).querySelectorAll('[data-' + attr + ']');
    buttons.forEach((b) => {
      const on = b.dataset[attr] === String(value);
      b.classList.toggle('is-selected', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  setupChoiceGroup('theme-choice', 'theme', (v) => { game.theme = v; savePrefs(); });
  setupChoiceGroup('level-choice', 'level', (v) => { game.level = Number(v); savePrefs(); });

  const prefs = loadPrefs();
  if (prefs.theme && ['develop', 'factor', 'mix', 'ident'].includes(prefs.theme)) {
    game.theme = prefs.theme;
    selectChoice('theme-choice', 'theme', prefs.theme);
  }
  if (prefs.level && [1, 2, 3].includes(Number(prefs.level))) {
    game.level = Number(prefs.level);
    selectChoice('level-choice', 'level', prefs.level);
  }

  $('btn-play').addEventListener('click', startGame);
  $('btn-replay').addEventListener('click', startGame);
  $('btn-home').addEventListener('click', () => showScreen('home'));
  $('btn-quit').addEventListener('click', () => showScreen('home'));
  $('btn-next').addEventListener('click', nextQuestion);

  $('answer-form').addEventListener('submit', (e) => {
    e.preventDefault();
    submitAnswer();
  });

  $('btn-sign').addEventListener('click', () => {
    const input = $('answer-input');
    const v = input.value.trim().replace(/^−/, '-');
    if (v.startsWith('-')) input.value = v.slice(1);
    else input.value = '-' + v.replace(/^\+/, '');
    input.focus();
  });

  $('btn-hint').addEventListener('click', () => {
    const q = game.questions[game.index];
    game.hintUsed = true;
    game.hintsUsed++;
    $('btn-hint').disabled = true;
    $('hint-box').hidden = false;
    $('hint-box').innerHTML = '💡 ' + q.hint;
  });

  $('btn-sound').addEventListener('click', () => {
    soundOn = !soundOn;
    localStorage.setItem('factoria:sound', soundOn ? 'on' : 'off');
    $('btn-sound').textContent = soundOn ? '🔊' : '🔇';
    if (soundOn) sndGood();
  });

  const memo = $('memo-dialog');
  const openMemo = () => (typeof memo.showModal === 'function' ? memo.showModal() : (memo.open = true));
  $('btn-memo-home').addEventListener('click', openMemo);
  $('btn-memo-game').addEventListener('click', openMemo);
  $('btn-close-memo').addEventListener('click', () => memo.close());

  $('btn-reset-stats').addEventListener('click', () => {
    if (confirm('Effacer toutes tes statistiques ?')) {
      localStorage.removeItem(STATS_KEY);
      renderStats();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && game.answered && !$('screen-game').hidden && !memo.open) {
      e.preventDefault();
      nextQuestion();
    }
  });

  $('btn-sound').textContent = soundOn ? '🔊' : '🔇';
  renderStats();
})();
