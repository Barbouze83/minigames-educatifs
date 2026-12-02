/* =========================================================
   Primaria — journal des sessions
   Lecture seule du jeu : on n'écrit que dans primaria:sessions.
   ========================================================= */

'use strict';

const E = window.PrimariaEngine;
const $ = (id) => document.getElementById(id);

const SESSIONS_KEY = 'primaria:sessions';

const ATELIERS = {
  futur: { nom: 'Le futur', ico: '🔮' },
  invariables: { nom: 'Mots invariables', ico: '✍️' },
  problemes: { nom: 'Problèmes', ico: '🧩' },
  tables: { nom: 'Tables', ico: '✖️' },
  mix: { nom: 'Mélange', ico: '🎲' }
};

const NIVEAUX = { 1: 'Découverte', 2: 'Entraînement', 3: 'Champion' };

const filtre = { mode: 'tout', atelier: 'tout', niveau: 'tout' };

function loadSessions() {
  try {
    const list = JSON.parse(localStorage.getItem(SESSIONS_KEY));
    return Array.isArray(list) ? list : [];
  } catch (e) { return []; }
}

/* ---------------------------------------------------------
   Mise en forme
   --------------------------------------------------------- */
function duree(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const min = Math.floor(s / 60);
  const sec = s % 60;
  if (min === 0) return `${sec} s`;
  return `${min} min ${String(sec).padStart(2, '0')} s`;
}

function dureeLongue(ms) {
  const min = Math.round(ms / 60000);
  if (min < 1) return duree(ms);
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`;
}

const jourDe = (t) => new Date(t).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

const heureDe = (t) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

const atelierDe = (s) => ATELIERS[s.atelier] || ATELIERS.mix;
const titreAtelier = (s) => atelierDe(s).nom + (s.atelier === 'tables' && s.table ? ` (table de ${s.table})` : '');
const rates = (s) => s.total - s.good;

/* ---------------------------------------------------------
   Rendu
   --------------------------------------------------------- */
function sessionsFiltrees() {
  return loadSessions().filter((s) =>
    (filtre.mode === 'tout' || s.mode === filtre.mode)
    && (filtre.atelier === 'tout' || s.atelier === filtre.atelier)
    && (filtre.niveau === 'tout' || String(s.level) === filtre.niveau));
}

function renderResume(list) {
  const toutes = loadSessions();
  if (!toutes.length) {
    $('resume').innerHTML = '<p class="stats-empty">Aucune session enregistrée pour l\'instant. Le journal se remplit à la fin de chaque partie terminée.</p>';
    $('resume-note').textContent = '';
    return;
  }

  const tempsTotal = list.reduce((a, s) => a + (s.duree || 0), 0);
  const questions = list.reduce((a, s) => a + s.total, 0);
  const bonnes = list.reduce((a, s) => a + s.good, 0);
  const evals = list.filter((s) => s.mode === 'eval');
  const meilleure = evals.length ? Math.max.apply(null, evals.map((s) => s.note)) : null;

  $('resume').innerHTML = `
    <div class="stat"><strong>${list.length}</strong><span>session${list.length > 1 ? 's' : ''}${filtre.mode === 'eval' ? ' d\'évaluation' : filtre.mode === 'train' ? ' d\'entraînement' : ''}</span></div>
    <div class="stat"><strong>${dureeLongue(tempsTotal)}</strong><span>de travail</span></div>
    <div class="stat"><strong>${questions ? Math.round((bonnes / questions) * 100) : 0}%</strong><span>de réussite (${bonnes}/${questions})</span></div>
    <div class="stat"><strong>${meilleure === null ? '—' : meilleure + '/20'}</strong><span>meilleure note</span></div>`;

  const premiere = toutes[toutes.length - 1];
  $('resume-note').textContent = `Journal tenu depuis le ${new Date(premiere.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.`;
}

function ligneMatieres(s) {
  const mat = s.mat || {};
  const cles = Object.keys(mat);
  if (cles.length < 2) return '';
  return `<div class="journal-mat">${cles.map((m) => {
    const st = mat[m];
    const ico = E.MATIERES[m] ? E.MATIERES[m].ico : '•';
    const nom = E.MATIERES[m] ? E.MATIERES[m].nom : m;
    return `<span title="${nom}">${ico} ${st.ok}/${st.total}</span>`;
  }).join('')}</div>`;
}

function renderListe(list) {
  if (!list.length) {
    $('liste').innerHTML = '<p class="stats-empty">Aucune session ne correspond à ce filtre.</p>';
    return;
  }

  /* Un intertitre par journée, pour repérer le rythme de travail. */
  const jours = [];
  list.forEach((s) => {
    const nom = jourDe(s.t);
    const dernier = jours[jours.length - 1];
    if (dernier && dernier.nom === nom) dernier.sessions.push(s);
    else jours.push({ nom, sessions: [s] });
  });

  $('liste').innerHTML = jours.map((j) => {
    const temps = j.sessions.reduce((a, s) => a + (s.duree || 0), 0);
    return `<h3 class="jday">${j.nom}
        <small>${j.sessions.length} session${j.sessions.length > 1 ? 's' : ''} · ${dureeLongue(temps)}</small>
      </h3>` + j.sessions.map(carteSession).join('');
  }).join('');
}

function carteSession(s) {
  const rate = rates(s);
  const pct = Math.round((s.good / s.total) * 100);
  const presque = s.almost ? ` <span class="jtag jtag-almost" title="réponses presque justes (faute d'orthographe légère)">${s.almost} presque</span>` : '';
  const indices = s.hintsUsed ? ` <span class="jtag" title="indices utilisés">💡 ${s.hintsUsed}</span>` : '';
  const note = s.mode === 'eval'
    ? `<span class="jnote">${s.note}<small>/20</small></span>`
    : `<span class="jnote jnote-pts">${s.score}<small> pts</small></span>`;

  return `<article class="jrow ${s.mode === 'eval' ? 'is-eval' : ''}">
    <div class="jhead">
      <span class="jmode">${s.mode === 'eval' ? '🎓 Évaluation' : '🎯 Entraînement'}</span>
      <span class="jdate">${heureDe(s.t)}</span>
    </div>
    <div class="jbody">
      <div class="jmain">
        <strong>${atelierDe(s).ico} ${titreAtelier(s)}</strong>
        <span class="jsub">Niveau ${NIVEAUX[s.level] || s.level}${presque}${indices}</span>
      </div>
      ${note}
    </div>
    <div class="jstats">
      <span><b>${s.total}</b> questions</span>
      <span class="ok"><b>${s.good}</b> réussies</span>
      <span class="ko"><b>${rate}</b> échouée${rate > 1 ? 's' : ''}</span>
      <span title="temps passé sur la session">⏱ <b>${duree(s.duree)}</b></span>
    </div>
    <div class="jbar"><i style="width:${pct}%"></i></div>
    ${ligneMatieres(s)}
  </article>`;
}

function render() {
  const list = sessionsFiltrees();
  renderResume(list);
  renderListe(list);
}

/* ---------------------------------------------------------
   Export CSV (pour garder une trace ou l'imprimer)
   --------------------------------------------------------- */
function exportCsv() {
  const list = sessionsFiltrees();
  if (!list.length) return;

  const entete = ['Date', 'Mode', 'Atelier', 'Table', 'Niveau', 'Questions', 'Reussies', 'Echouees', 'Presque', 'Indices', 'Duree (s)', 'Points', 'Note sur 20'];
  const lignes = list.map((s) => [
    new Date(s.t).toLocaleString('fr-FR'),
    s.mode === 'eval' ? 'Évaluation' : 'Entraînement',
    atelierDe(s).nom,
    s.table || '',
    NIVEAUX[s.level] || s.level,
    s.total,
    s.good,
    rates(s),
    s.almost || 0,
    s.hintsUsed || 0,
    Math.round((s.duree || 0) / 1000),
    s.score,
    s.mode === 'eval' ? s.note : ''
  ]);

  const csv = [entete].concat(lignes)
    .map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))
    .join('\r\n');

  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `primaria-journal-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------------------------------------------------------
   Branchement
   --------------------------------------------------------- */
$('filtre-mode').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mode]');
  if (!btn) return;
  $('filtre-mode').querySelectorAll('[data-mode]').forEach((b) => {
    b.classList.remove('is-selected');
    b.setAttribute('aria-checked', 'false');
  });
  btn.classList.add('is-selected');
  btn.setAttribute('aria-checked', 'true');
  filtre.mode = btn.dataset.mode;
  render();
});

$('filtre-atelier').addEventListener('change', (e) => { filtre.atelier = e.target.value; render(); });
$('filtre-niveau').addEventListener('change', (e) => { filtre.niveau = e.target.value; render(); });
$('btn-export').addEventListener('click', exportCsv);

$('btn-vider').addEventListener('click', () => {
  if (!loadSessions().length) return;
  if (!confirm('Effacer l\'historique des sessions ? Les points, les badges et les records du jeu sont conservés.')) return;
  localStorage.removeItem(SESSIONS_KEY);
  render();
});

render();
