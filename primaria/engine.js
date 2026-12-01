/* =========================================================
   Primaria — moteur de questions (CM1)
   Quatre ateliers : conjugaison au futur, mots invariables,
   problèmes (× et −) et tables de multiplication.
   ========================================================= */

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.PrimariaEngine = api;
  if (typeof module === 'object' && module.exports && require.main === module) {
    api.selfTest();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const QUESTIONS_TRAIN = 10;
  const QUESTIONS_EVAL = 15;

  const randInt = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const MATIERES = {
    futur: { nom: 'Futur', ico: '🔮', tag: 'Conjugaison' },
    invariables: { nom: 'Mots invariables', ico: '✍️', tag: 'Orthographe' },
    problemes: { nom: 'Problèmes', ico: '🧩', tag: 'Problème' },
    tables: { nom: 'Tables', ico: '✖️', tag: 'Tables' }
  };

  /* =========================================================
     Comparaison des réponses écrites
     ========================================================= */

  function normalise(s) {
    return String(s == null ? '' : s)
      .toLowerCase()
      .replace(/[’´`]/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  function sansAccents(s) {
    return normalise(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function distance(a, b) {
    if (a === b) return 0;
    const m = a.length;
    const n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(
          prev[j] + 1,
          cur[j - 1] + 1,
          prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
      }
      prev = cur;
    }
    return prev[n];
  }

  /** 'good' | 'almost' | 'bad' | null si la saisie est vide. */
  function judgeText(saisie, q) {
    const u = normalise(saisie);
    if (!u) return null;
    const bonnes = [q.answer].concat(q.alternatives || []).map(normalise);
    if (bonnes.indexOf(u) !== -1) return 'good';
    if (bonnes.some((b) => sansAccents(b) === sansAccents(u))) return 'almost';
    if (bonnes.some((b) => distance(b, u) === 1)) return 'almost';
    return 'bad';
  }

  /** Pourquoi la réponse n'est pas tout à fait juste (message pédagogique). */
  function diagnostic(saisie, q) {
    const u = normalise(saisie);
    const bonne = normalise(q.answer);
    if (sansAccents(bonne) === sansAccents(u) && bonne !== u) {
      return 'Il manque juste un accent ! Les accents comptent en orthographe.';
    }
    if (u.length < bonne.length) return 'Il manque une lettre. Regarde bien la fin du mot.';
    if (u.length > bonne.length) return 'Il y a une lettre en trop.';
    return 'Une lettre s\'est trompée de place.';
  }

  /* =========================================================
     ATELIER 1 — Le futur simple
     ========================================================= */

  const PRONOMS = ['je', 'tu', 'il', 'nous', 'vous', 'ils'];
  const PRONOM_AFFICHE = ['je', 'tu', 'il', 'nous', 'vous', 'ils'];
  const TERMINAISONS = ['ai', 'as', 'a', 'ons', 'ez', 'ont'];

  /* rad = radical du futur ; comp = complément pour former une phrase. */
  const VERBES = [
    /* 1er groupe : radical = infinitif */
    { inf: 'chanter', grp: 1, comp: 'une belle chanson' },
    { inf: 'jouer', grp: 1, comp: 'au ballon' },
    { inf: 'manger', grp: 1, comp: 'une pomme' },
    { inf: 'regarder', grp: 1, comp: 'un film' },
    { inf: 'donner', grp: 1, comp: 'un cadeau à Paul' },
    { inf: 'aimer', grp: 1, comp: 'ce dessert' },
    { inf: 'trouver', grp: 1, comp: 'la solution' },
    { inf: 'marcher', grp: 1, comp: "jusqu'à l'école" },
    { inf: 'parler', grp: 1, comp: 'à la maîtresse' },
    { inf: 'travailler', grp: 1, comp: 'dans le jardin' },
    { inf: 'danser', grp: 1, comp: 'toute la soirée' },
    { inf: 'dessiner', grp: 1, comp: 'un dragon' },
    { inf: 'écouter', grp: 1, comp: 'la radio' },
    { inf: 'rentrer', grp: 1, comp: 'à la maison' },
    { inf: 'sauter', grp: 1, comp: 'par-dessus la flaque' },
    { inf: 'laver', grp: 1, comp: 'la voiture' },
    { inf: 'ranger', grp: 1, comp: 'la chambre' },
    { inf: 'arriver', grp: 1, comp: 'en retard' },
    { inf: 'entrer', grp: 1, comp: 'dans la classe' },
    { inf: 'monter', grp: 1, comp: 'sur le toboggan' },
    { inf: 'nager', grp: 1, comp: 'dans la piscine' },
    { inf: 'gagner', grp: 1, comp: 'la partie' },
    { inf: 'chercher', grp: 1, comp: 'le chat' },
    { inf: 'raconter', grp: 1, comp: 'une histoire' },
    { inf: 'tomber', grp: 1, comp: 'dans la boue' },
    { inf: 'rester', grp: 1, comp: 'à la maison' },
    { inf: 'aider', grp: 1, comp: 'le voisin' },
    { inf: 'grimper', grp: 1, comp: 'à la corde' },
    { inf: 'préparer', grp: 1, comp: 'le goûter' },
    { inf: 'attraper', grp: 1, comp: 'le ballon' },

    /* 2e groupe : radical = infinitif */
    { inf: 'finir', grp: 2, comp: 'les devoirs' },
    { inf: 'grandir', grp: 2, comp: 'très vite' },
    { inf: 'choisir', grp: 2, comp: 'un livre' },
    { inf: 'réussir', grp: 2, comp: "l'exercice" },
    { inf: 'remplir', grp: 2, comp: 'la bouteille' },
    { inf: 'obéir', grp: 2, comp: 'à la maîtresse' },
    { inf: 'applaudir', grp: 2, comp: 'les acteurs' },
    { inf: 'ralentir', grp: 2, comp: 'dans la descente' },
    { inf: 'atterrir', grp: 2, comp: 'à Paris' },
    { inf: 'nourrir', grp: 2, comp: 'le hamster' },
    { inf: 'guérir', grp: 2, comp: 'en une semaine' },
    { inf: 'bâtir', grp: 2, comp: 'une cabane' },

    /* 3e groupe : radical particulier */
    { inf: 'être', grp: 3, rad: 'ser', comp: "à l'heure", clef: true },
    { inf: 'avoir', grp: 3, rad: 'aur', comp: 'de la chance', clef: true },
    { inf: 'aller', grp: 3, rad: 'ir', comp: 'à la piscine', clef: true },
    { inf: 'faire', grp: 3, rad: 'fer', comp: 'un gâteau', clef: true },
    { inf: 'dire', grp: 3, rad: 'dir', comp: 'la vérité' },
    { inf: 'voir', grp: 3, rad: 'verr', comp: 'le feu d\'artifice' },
    { inf: 'pouvoir', grp: 3, rad: 'pourr', comp: 'sortir' },
    { inf: 'vouloir', grp: 3, rad: 'voudr', comp: 'un dessert' },
    { inf: 'venir', grp: 3, rad: 'viendr', comp: 'à la fête' },
    { inf: 'prendre', grp: 3, rad: 'prendr', comp: 'le train' },
    { inf: 'partir', grp: 3, rad: 'partir', comp: 'en vacances' },
    { inf: 'sortir', grp: 3, rad: 'sortir', comp: 'dans la cour' },
    { inf: 'dormir', grp: 3, rad: 'dormir', comp: 'très tôt' },
    { inf: 'mettre', grp: 3, rad: 'mettr', comp: 'la table' },
    { inf: 'écrire', grp: 3, rad: 'écrir', comp: 'une lettre' },
    { inf: 'lire', grp: 3, rad: 'lir', comp: 'une BD' },
    { inf: 'boire', grp: 3, rad: 'boir', comp: "de l'eau" },
    { inf: 'attendre', grp: 3, rad: 'attendr', comp: 'le bus' },
    { inf: 'répondre', grp: 3, rad: 'répondr', comp: 'à la question' },
    { inf: 'descendre', grp: 3, rad: 'descendr', comp: "l'escalier" },
    { inf: 'perdre', grp: 3, rad: 'perdr', comp: 'la clé' },
    { inf: 'rendre', grp: 3, rad: 'rendr', comp: 'le livre' },
    { inf: 'apprendre', grp: 3, rad: 'apprendr', comp: 'une poésie' },
    { inf: 'comprendre', grp: 3, rad: 'comprendr', comp: 'la leçon' },
    { inf: 'savoir', grp: 3, rad: 'saur', comp: 'la réponse' },
    { inf: 'devoir', grp: 3, rad: 'devr', comp: 'partir tôt' },
    { inf: 'tenir', grp: 3, rad: 'tiendr', comp: 'la corde' },
    { inf: 'courir', grp: 3, rad: 'courr', comp: 'très vite' },
    { inf: 'envoyer', grp: 3, rad: 'enverr', comp: 'une carte postale' },
    { inf: 'recevoir', grp: 3, rad: 'recevr', comp: 'un colis' },
    { inf: 'offrir', grp: 3, rad: 'offrir', comp: 'des fleurs' },
    { inf: 'ouvrir', grp: 3, rad: 'ouvrir', comp: 'la fenêtre' },
    { inf: 'découvrir', grp: 3, rad: 'découvrir', comp: 'un trésor' },
    { inf: 'servir', grp: 3, rad: 'servir', comp: 'le dessert' },
    { inf: 'suivre', grp: 3, rad: 'suivr', comp: 'le chemin' },
    { inf: 'vivre', grp: 3, rad: 'vivr', comp: 'à la campagne' },
    { inf: 'rire', grp: 3, rad: 'rir', comp: 'de bon cœur' },
    { inf: 'croire', grp: 3, rad: 'croir', comp: 'cette histoire' }
  ];

  const radicalFutur = (v) => v.rad || v.inf;
  const formeFutur = (v, p) => radicalFutur(v) + TERMINAISONS[p];
  const commenceParVoyelle = (mot) => /^[aeiouéèêàîôû]/i.test(mot);
  /* Élisions : « de images » → « d'images », « que Alice » → « qu'Alice ». */
  const deMot = (mot) => (commenceParVoyelle(mot) ? "d'" + mot : 'de ' + mot);
  const queMot = (mot) => (commenceParVoyelle(mot) ? "qu'" + mot : 'que ' + mot);

  /** « je » devient « j' » devant une voyelle. */
  function sujetDevant(p, forme) {
    if (p === 0 && commenceParVoyelle(forme)) return "j'";
    return PRONOM_AFFICHE[p] + ' ';
  }

  const avecSujet = (p, forme) => sujetDevant(p, forme) + forme;

  const SUJETS_NOMS = [
    { nom: 'Léo', p: 2, propre: true }, { nom: 'Jade', p: 2, propre: true }, { nom: 'Ma sœur', p: 2 },
    { nom: 'Le chat', p: 2 }, { nom: 'La maîtresse', p: 2 },
    { nom: 'Les enfants', p: 5 }, { nom: 'Tom et Lila', p: 5, propre: true },
    { nom: 'Mes parents', p: 5 }, { nom: 'Les oiseaux', p: 5 }
  ];

  const MOMENTS = ['Demain', 'Bientôt', 'Dans deux jours', 'La semaine prochaine', 'Cet été', 'Plus tard', 'Samedi prochain', "L'année prochaine"];

  function verbesDuNiveau(level) {
    if (level === 1) return VERBES.filter((v) => v.grp !== 3 || v.clef);
    if (level === 2) return VERBES.filter((v) => v.grp !== 3 || v.rad.length <= 6);
    return VERBES;
  }

  const NOM_GROUPE = (v) => (v.grp === 3 ? '3ᵉ groupe' : v.grp === 2 ? '2ᵉ groupe' : '1ᵉʳ groupe');

  function etapesFutur(v, p) {
    const rad = radicalFutur(v);
    const forme = formeFutur(v, p);
    const base = v.grp === 3
      ? `<b>${v.inf}</b> est un verbe du 3ᵉ groupe : son radical du futur est <b>${rad}-</b> (à retenir par cœur).`
      : `Au futur, pour un verbe du ${NOM_GROUPE(v)}, on garde l'infinitif en entier : <b>${v.inf}</b>.`;
    return [
      base,
      `On ajoute la terminaison de <b>${PRONOM_AFFICHE[p]}</b> : <b>-${TERMINAISONS[p]}</b>.`,
      `${rad} + ${TERMINAISONS[p]} = <span class="final">${avecSujet(p, forme)}</span>`,
      'Les terminaisons du futur sont toujours : -ai, -as, -a, -ons, -ez, -ont.'
    ];
  }

  function qConjug(level) {
    const v = pick(verbesDuNiveau(level));
    const p = randInt(0, 5);
    const forme = formeFutur(v, p);
    return {
      kind: 'text',
      matiere: 'futur',
      tag: 'Conjugaison',
      label: 'Conjugue au futur',
      promptHtml: `<span class="word">${PRONOM_AFFICHE[p]} <span class="blank">…</span></span><span class="word-sub">(${v.inf})</span>`,
      text: `Écris le verbe <b>${v.inf}</b> au futur avec <b>${PRONOM_AFFICHE[p]}</b>.`,
      placeholder: 'le verbe conjugué',
      hint: v.grp === 3
        ? `Le radical du futur de « ${v.inf} » est <b>${radicalFutur(v)}-</b>. Ajoute la terminaison de « ${PRONOM_AFFICHE[p]} ».`
        : `On part de l'infinitif entier : <b>${v.inf}</b> + la terminaison de « ${PRONOM_AFFICHE[p]} » (-${TERMINAISONS[p]}).`,
      steps: etapesFutur(v, p),
      answer: forme,
      alternatives: [avecSujet(p, forme), PRONOM_AFFICHE[p] + ' ' + forme],
      solution: avecSujet(p, forme),
      sig: 'conj|' + v.inf + '|' + p
    };
  }

  function qPhrase(level) {
    const v = pick(verbesDuNiveau(level));
    let p = randInt(0, 5);
    let sujet = PRONOM_AFFICHE[p];
    if (level === 3 && Math.random() < 0.55) {
      const s = pick(SUJETS_NOMS);
      p = s.p;
      /* La phrase commence par le moment : le sujet reste en minuscule, sauf les prénoms. */
      sujet = s.propre ? s.nom : s.nom[0].toLowerCase() + s.nom.slice(1);
    }
    const forme = formeFutur(v, p);
    const moment = pick(MOMENTS);
    const sujetEcrit = (sujet === 'je' && commenceParVoyelle(forme)) ? "j'" : sujet + ' ';
    const phrase = `${moment}, ${sujetEcrit}<span class="blank">…</span> ${v.comp}.`;
    return {
      kind: 'text',
      matiere: 'futur',
      tag: 'Conjugaison',
      label: 'Complète la phrase',
      promptHtml: `<span class="phrase">${phrase}</span><span class="word-sub">(${v.inf})</span>`,
      text: `Écris le verbe <b>${v.inf}</b> au futur. Attention au sujet : <b>${sujet}</b>.`,
      placeholder: 'le verbe conjugué',
      hint: `« ${moment} » annonce le futur. Avec <b>${sujet}</b>, la terminaison est <b>-${TERMINAISONS[p]}</b>.`,
      steps: [`Le mot « ${moment} » montre que l'action se passe plus tard : c'est le futur.`].concat(etapesFutur(v, p)),
      answer: forme,
      alternatives: [avecSujet(p, forme), sujet.toLowerCase() + ' ' + forme],
      solution: `${moment}, ${sujetEcrit}<b>${forme}</b> ${v.comp}.`,
      sig: 'phr|' + v.inf + '|' + p + '|' + moment
    };
  }

  /* Terminaisons que les élèves confondent, avec l'explication. */
  const PIEGES = [
    [{ t: 'ais', why: '« -ais » est la terminaison de l\'imparfait ou du conditionnel, pas du futur.' },
      { t: 'ait', why: '« -ait » n\'existe pas au futur avec « je ». La bonne terminaison est « -ai ».' },
      { t: 'é', why: 'On entend [é], mais au futur avec « je » cela s\'écrit « -ai ».' }],
    [{ t: 'a', why: '« -a », c\'est pour « il » ou « elle ». Avec « tu », il faut toujours un « s ».' },
      { t: 'ais', why: '« -ais » est de l\'imparfait. Au futur, « tu » prend « -as ».' },
      { t: 'at', why: 'Cette terminaison n\'existe pas au futur.' }],
    [{ t: 'as', why: '« -as », c\'est pour « tu ». Avec « il », pas de « s ».' },
      { t: 'ait', why: '« -ait » est la terminaison de l\'imparfait ou du conditionnel.' },
      { t: 'at', why: 'Cette terminaison n\'existe pas au futur.' }],
    [{ t: 'ont', why: '« -ont », c\'est pour « ils » ou « elles ». Avec « nous », c\'est « -ons ».' },
      { t: 'ions', why: '« -ions », c\'est l\'imparfait ou le conditionnel.' },
      { t: 'on', why: 'Il manque le « s » final de « nous ».' }],
    [{ t: 'ai', why: '« -ai », c\'est pour « je ». Avec « vous », c\'est « -ez ».' },
      { t: 'iez', why: '« -iez », c\'est l\'imparfait ou le conditionnel.' },
      { t: 'és', why: 'On entend [é], mais avec « vous » la terminaison du futur s\'écrit « -ez ».' }],
    [{ t: 'ons', why: '« -ons », c\'est pour « nous ». Avec « ils », c\'est « -ont ».' },
      { t: 'aient', why: '« -aient », c\'est l\'imparfait ou le conditionnel.' },
      { t: 'onts', why: 'On n\'ajoute jamais de « s » après « -ont ».' }]
  ];

  function qOrthoVerbe(level) {
    const v = pick(verbesDuNiveau(level));
    const p = randInt(0, 5);
    const rad = radicalFutur(v);
    const bonne = avecSujet(p, formeFutur(v, p));
    const faux = shuffle(PIEGES[p]).slice(0, 3).map((f) => ({
      html: avecSujet(p, rad + f.t),
      ok: false,
      why: f.why
    }));
    const choices = shuffle([{ html: bonne, ok: true, why: '' }].concat(faux));
    return {
      kind: 'qcm',
      matiere: 'futur',
      tag: 'Conjugaison',
      label: 'Trouve la bonne orthographe',
      promptHtml: `<span class="word">${v.inf}</span><span class="word-sub">au futur, avec « ${PRONOM_AFFICHE[p]} »</span>`,
      text: 'Quelle est la forme correctement écrite ?',
      hint: `Avec « ${PRONOM_AFFICHE[p]} », la terminaison du futur est <b>-${TERMINAISONS[p]}</b>.`,
      steps: etapesFutur(v, p),
      choices,
      correctIndex: choices.findIndex((c) => c.ok),
      solution: bonne,
      sig: 'ortho|' + v.inf + '|' + p
    };
  }

  function qTerminaison() {
    const p = randInt(0, 5);
    const bonne = '-' + TERMINAISONS[p];
    const autres = shuffle(TERMINAISONS.filter((t, i) => i !== p)).slice(0, 3);
    const choices = shuffle([{ html: bonne, ok: true, why: '' }].concat(
      autres.map((t) => ({
        html: '-' + t,
        ok: false,
        why: `« -${t} » est la terminaison de « ${PRONOM_AFFICHE[TERMINAISONS.indexOf(t)]} ».`
      }))
    ));
    return {
      kind: 'qcm',
      matiere: 'futur',
      tag: 'Conjugaison',
      label: 'Les terminaisons du futur',
      promptHtml: `<span class="word">${PRONOM_AFFICHE[p]} …<span class="blank">?</span></span>`,
      text: `Au futur, quelle terminaison va avec <b>${PRONOM_AFFICHE[p]}</b> ?`,
      hint: 'Dans l\'ordre : je -ai, tu -as, il -a, nous -ons, vous -ez, ils -ont.',
      steps: [
        'Les terminaisons du futur sont les mêmes pour tous les verbes :',
        'je <b>-ai</b> · tu <b>-as</b> · il/elle <b>-a</b> · nous <b>-ons</b> · vous <b>-ez</b> · ils/elles <b>-ont</b>.',
        `Avec « ${PRONOM_AFFICHE[p]} », c'est donc <span class="final">${bonne}</span>.`
      ],
      choices,
      correctIndex: choices.findIndex((c) => c.ok),
      solution: bonne,
      sig: 'term|' + p
    };
  }

  function qInfinitif(level) {
    const liste = verbesDuNiveau(level);
    const v = pick(liste);
    const p = randInt(0, 5);
    const forme = avecSujet(p, formeFutur(v, p));
    const memeLettre = liste.filter((x) => x.inf !== v.inf && x.inf[0] === v.inf[0]);
    const base = memeLettre.length >= 3 ? memeLettre : liste.filter((x) => x.inf !== v.inf);
    const autres = shuffle(base).slice(0, 3);
    const choices = shuffle([{ html: v.inf, ok: true, why: '' }].concat(
      autres.map((x) => ({
        html: x.inf,
        ok: false,
        why: `Au futur, « ${x.inf} » donnerait « ${avecSujet(p, formeFutur(x, p))} ».`
      }))
    ));
    return {
      kind: 'qcm',
      matiere: 'futur',
      tag: 'Conjugaison',
      label: 'Retrouve l\'infinitif',
      promptHtml: `<span class="word">${forme}</span>`,
      text: 'Quel est l\'infinitif de ce verbe conjugué au futur ?',
      hint: 'Enlève la terminaison du futur, puis cherche le verbe de départ.',
      steps: [
        `« ${forme} » est au futur, avec la terminaison <b>-${TERMINAISONS[p]}</b>.`,
        `Le radical du futur est <b>${radicalFutur(v)}-</b>.`,
        `L'infinitif de ce verbe est <span class="final">${v.inf}</span>.`
      ],
      choices,
      correctIndex: choices.findIndex((c) => c.ok),
      solution: v.inf,
      sig: 'inf|' + v.inf + '|' + p
    };
  }

  /* =========================================================
     ATELIER 2 — Les mots invariables
     ========================================================= */

  const MOTS = [
    /* niveau 1 */
    { mot: 'avec', n: 1, phrase: 'Je pars en vacances ___ mes cousins.' },
    { mot: 'dans', n: 1, phrase: 'Le chat dort ___ le panier.' },
    { mot: 'sous', n: 1, phrase: 'Le ballon a roulé ___ la voiture.' },
    { mot: 'pour', n: 1, phrase: "Ce cadeau est ___ toi." },
    { mot: 'très', n: 1, phrase: 'Ce gâteau est ___ bon.' },
    { mot: 'trop', n: 1, phrase: 'Il y a ___ de bruit dans la classe.' },
    { mot: 'vite', n: 1, phrase: 'Le guépard court ___.' },
    { mot: 'hier', n: 1, phrase: '___, il a plu toute la journée.' },
    { mot: 'ici', n: 1, phrase: 'Viens ___, le spectacle commence.' },
    { mot: 'puis', n: 1, phrase: "On mange, ___ on part à l'école." },
    { mot: 'alors', n: 1, phrase: 'Il pleuvait, ___ nous sommes rentrés.' },
    { mot: 'aussi', n: 1, phrase: 'Mon frère vient ___ à la piscine.' },
    { mot: 'encore', n: 1, phrase: 'Il reste ___ deux exercices.' },
    { mot: 'enfin', n: 1, phrase: '___, le bus est arrivé !' },
    { mot: 'jamais', n: 1, phrase: "Je n'ai ___ vu la mer." },
    { mot: 'loin', n: 1, phrase: "L'école n'est pas ___ de la maison." },
    { mot: 'mais', n: 1, phrase: 'Il est petit ___ très rapide.' },
    { mot: 'moins', n: 1, phrase: 'Il fait ___ froid aujourd\'hui.' },
    { mot: 'près', n: 1, phrase: 'Assieds-toi ___ de la fenêtre.' },
    { mot: 'sans', n: 1, phrase: 'Il est sorti ___ son manteau.' },
    { mot: 'tard', n: 1, phrase: 'Nous sommes rentrés très ___.' },
    { mot: 'tôt', n: 1, phrase: 'Demain, je me lèverai ___.' },
    { mot: 'vers', n: 1, phrase: 'Le train part ___ huit heures.' },
    { mot: 'donc', n: 1, phrase: 'Il pleut, ___ je prends un parapluie.' },
    { mot: 'chez', n: 1, phrase: 'Je dors ___ ma grand-mère.' },
    { mot: 'car', n: 1, phrase: 'Je mets un pull ___ il fait froid.' },
    { mot: 'comme', n: 1, phrase: 'Il nage ___ un poisson.' },
    { mot: 'bien', n: 1, phrase: 'Tu as ___ travaillé aujourd\'hui.' },

    /* niveau 2 */
    { mot: 'après', n: 2, phrase: '___ le repas, on fait la vaisselle.' },
    { mot: 'autour', n: 2, phrase: 'Les enfants courent ___ de l\'arbre.' },
    { mot: 'avant', n: 2, phrase: 'Range ta chambre ___ de jouer.' },
    { mot: 'beaucoup', n: 2, phrase: 'Il y a ___ de monde au marché.' },
    { mot: 'bientôt', n: 2, phrase: 'Les vacances arrivent ___.' },
    { mot: 'combien', n: 2, phrase: '___ de billes as-tu ?' },
    { mot: 'comment', n: 2, phrase: '___ fais-tu pour aller si vite ?' },
    { mot: 'dedans', n: 2, phrase: 'La boîte est fermée, le jouet est ___.' },
    { mot: 'dehors', n: 2, phrase: 'Il fait beau, on joue ___.' },
    { mot: 'déjà', n: 2, phrase: 'Tu as ___ fini ton exercice ?' },
    { mot: 'demain', n: 2, phrase: '___, nous irons au stade.' },
    { mot: 'derrière', n: 2, phrase: 'Le chien se cache ___ le canapé.' },
    { mot: 'dessous', n: 2, phrase: 'Le livre est tombé, regarde ___.' },
    { mot: 'dessus', n: 2, phrase: 'La table est propre, pose-le ___.' },
    { mot: 'devant', n: 2, phrase: 'Il attend ___ la porte.' },
    { mot: 'ensuite', n: 2, phrase: "D'abord on range, ___ on sort." },
    { mot: 'environ', n: 2, phrase: 'Le trajet dure ___ vingt minutes.' },
    { mot: 'maintenant', n: 2, phrase: 'Arrête de jouer, ___ on travaille.' },
    { mot: 'parfois', n: 2, phrase: '___, je vais à l\'école à vélo.' },
    { mot: 'partout', n: 2, phrase: "J'ai cherché mes clés ___." },
    { mot: 'pendant', n: 2, phrase: 'Il a dormi ___ tout le voyage.' },
    { mot: 'plusieurs', n: 2, phrase: "J'ai lu ___ livres cet été." },
    { mot: 'pourquoi', n: 2, phrase: '___ le ciel est-il bleu ?' },
    { mot: 'presque', n: 2, phrase: 'La bouteille est ___ vide.' },
    { mot: 'quand', n: 2, phrase: '___ partons-nous en vacances ?' },
    { mot: 'souvent', n: 2, phrase: 'Il vient ___ jouer à la maison.' },
    { mot: 'surtout', n: 2, phrase: "N'oublie ___ pas ton cahier !" },
    { mot: 'toujours', n: 2, phrase: 'Il arrive ___ en avance.' },
    { mot: 'voici', n: 2, phrase: '___ mon nouveau cartable.' },
    { mot: 'voilà', n: 2, phrase: '___ le résultat de mes efforts.' },
    { mot: 'longtemps', n: 2, phrase: 'Nous avons attendu ___.' },
    { mot: 'ensemble', n: 2, phrase: 'On travaille mieux ___.' },
    { mot: 'mieux', n: 2, phrase: 'Aujourd\'hui, je me sens ___.' },
    { mot: 'soudain', n: 2, phrase: '___, un orage a éclaté.' },

    /* niveau 3 */
    { mot: "aujourd'hui", n: 3, phrase: '___, il n\'y a pas école.', fautes: ['aujourdhui', "aujourd'hui "], speciales: ['aujourdhui', 'ojourd\'hui', "aujourd'huit"] },
    { mot: 'autrefois', n: 3, phrase: '___, les voitures n\'existaient pas.' },
    { mot: 'cependant', n: 3, phrase: 'Il est fatigué, ___ il continue.' },
    { mot: 'davantage', n: 3, phrase: 'Il faut travailler ___.' },
    { mot: 'lorsque', n: 3, phrase: '___ la cloche sonne, on entre.' },
    { mot: 'malgré', n: 3, phrase: 'Il est sorti ___ la pluie.' },
    { mot: 'parmi', n: 3, phrase: 'Choisis un livre ___ ceux-là.' },
    { mot: 'parce que', n: 3, phrase: 'Je ris ___ c\'est drôle.', speciales: ['parceque', 'parsque', 'par ce que'] },
    { mot: 'peut-être', n: 3, phrase: 'Il viendra ___ demain.', speciales: ['peut être', 'peutêtre', 'peu-être'] },
    { mot: 'pourtant', n: 3, phrase: 'Il a perdu, ___ il a bien joué.' },
    { mot: 'quelquefois', n: 3, phrase: '___, je rêve que je vole.' },
    { mot: 'volontiers', n: 3, phrase: 'Je t\'aiderai ___.' },
    { mot: 'autant', n: 3, phrase: "J'ai ___ de billes que toi." },
    { mot: 'd\'abord', n: 3, phrase: '___, on se lave les mains.', speciales: ['dabord', 'd\'abor', 'da bord'] }
  ];

  const motsDuNiveau = (level) => MOTS.filter((m) => m.n <= level && m.n >= Math.max(1, level - 1));

  /** Fabrique des orthographes fausses mais crédibles. */
  function fautesPlausibles(mot) {
    const out = [];
    const ajoute = (x, why) => {
      if (x && x !== mot && !out.some((o) => o.html === x)) out.push({ html: x, why });
    };
    const sansAcc = mot.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    ajoute(sansAcc, 'Il manque un accent : les accents font partie de l\'orthographe du mot.');
    if (/[stxdpz]$/.test(mot) && mot.length > 3) {
      ajoute(mot.slice(0, -1), `On n'entend pas la dernière lettre, mais « ${mot} » s'écrit bien avec un « ${mot.slice(-1)} » à la fin.`);
    }
    if (!/s$/.test(mot)) ajoute(mot + 's', `« ${mot} » ne prend jamais de « s » : c'est un mot invariable.`);
    const simple = mot.replace(/([bcdflmnprst])\1/, '$1');
    if (simple !== mot) ajoute(simple, 'Attention, il y a une consonne double dans ce mot.');
    const double = mot.replace(/([aeiou])([bcdflmnprt])([aeiou])/, '$1$2$2$3');
    ajoute(double, 'Il n\'y a pas de consonne double dans ce mot.');
    if (mot.indexOf('en') !== -1) ajoute(mot.replace('en', 'an'), 'Le son [an] s\'écrit « en » dans ce mot.');
    else if (mot.indexOf('an') !== -1) ajoute(mot.replace('an', 'en'), 'Le son [an] s\'écrit « an » dans ce mot.');
    if (/d$/.test(mot)) ajoute(mot.slice(0, -1) + 't', `« ${mot} » se termine par un « d ».`);
    if (/ou/.test(mot)) ajoute(mot.replace('ou', 'o'), 'Attention au son [ou], qui s\'écrit avec « ou ».');
    if (/è/.test(mot)) ajoute(mot.replace('è', 'é'), 'C\'est un accent grave (è), pas un accent aigu.');
    else if (/é/.test(mot)) ajoute(mot.replace('é', 'è'), 'C\'est un accent aigu (é), pas un accent grave.');
    if (/o/.test(mot)) ajoute(mot.replace('o', 'au'), 'Ici, le son [o] s\'écrit avec un simple « o ».');

    /* Fautes de lettres classiques, pour avoir toujours assez de propositions. */
    const lettres = mot.split('');
    if (lettres.length >= 4) {
      const i = Math.floor(lettres.length / 2);
      ajoute(mot.slice(0, i) + mot.slice(i + 1), 'Il manque une lettre au milieu du mot.');
      ajoute(mot.slice(0, i) + mot[i] + mot[i] + mot.slice(i + 1), 'Cette lettre n\'est pas doublée dans ce mot.');
      ajoute(mot.slice(0, i - 1) + mot[i] + mot[i - 1] + mot.slice(i + 1), 'Deux lettres ont été inversées.');
    } else {
      ajoute(mot + mot.slice(-1), 'La dernière lettre n\'est pas doublée.');
      ajoute(mot[0] + mot, 'La première lettre n\'est pas doublée.');
      ajoute(mot + 'e', 'Ce mot ne prend pas de « e » à la fin.');
    }
    return out;
  }

  function qOrthoMot(level) {
    const m = pick(motsDuNiveau(level));
    const speciales = (m.speciales || []).map((s) => ({ html: s, why: `Attention à la façon d'écrire « ${m.mot} » (espace, trait d'union, apostrophe).` }));
    const faux = [];
    shuffle(speciales.concat(fautesPlausibles(m.mot))).forEach((f) => {
      if (f.html !== m.mot && !faux.some((x) => x.html === f.html)) faux.push(f);
    });
    faux.length = Math.min(faux.length, 3);
    if (faux.length < 3) return null;
    const choices = shuffle([{ html: m.mot, ok: true, why: '' }].concat(
      faux.map((f) => ({ html: f.html, ok: false, why: f.why }))
    ));
    return {
      kind: 'qcm',
      matiere: 'invariables',
      tag: 'Orthographe',
      label: 'La bonne orthographe',
      promptHtml: `<span class="word-sub">Un seul de ces mots est bien écrit</span>`,
      text: 'Clique sur le mot correctement orthographié.',
      hint: 'Ferme les yeux et essaie de « revoir » le mot dans ta tête, comme une photo.',
      steps: [
        `Le mot s'écrit <span class="final">${m.mot}</span>.`,
        'C\'est un <b>mot invariable</b> : il s\'écrit toujours de la même façon, quel que soit le reste de la phrase.',
        m.phrase ? `Exemple : ${m.phrase.replace('___', '<b>' + m.mot + '</b>')}` : ''
      ].filter(Boolean),
      choices,
      correctIndex: choices.findIndex((c) => c.ok),
      solution: m.mot,
      sig: 'omot|' + m.mot
    };
  }

  function qFlash(level) {
    const m = pick(motsDuNiveau(level));
    const duree = level === 1 ? 4000 : level === 2 ? 3000 : 2200;
    return {
      kind: 'text',
      matiere: 'invariables',
      tag: 'Orthographe',
      label: 'Mémorise puis écris',
      promptHtml: `<span class="word">${m.mot}</span>`,
      flash: { mot: m.mot, duree },
      speak: m.mot,
      text: 'Regarde bien le mot, il va disparaître… puis écris-le sans faute.',
      placeholder: 'écris le mot',
      hint: `Le mot commence par « ${m.mot[0]} » et contient ${m.mot.replace(/[^a-zà-ÿ']/gi, '').length} lettres.`,
      steps: [
        `Le mot était <span class="final">${m.mot}</span>.`,
        'Astuce : épelle-le à voix haute, puis écris-le trois fois pour le photographier dans ta tête.',
        m.phrase ? `Exemple : ${m.phrase.replace('___', '<b>' + m.mot + '</b>')}` : ''
      ].filter(Boolean),
      answer: m.mot,
      solution: m.mot,
      sig: 'flash|' + m.mot
    };
  }

  function qAnagramme(level) {
    const liste = motsDuNiveau(level).filter((m) => !/[ '-]/.test(m.mot) && m.mot.length >= 4 && m.mot.length <= 8);
    const m = pick(liste);
    let melange = m.mot;
    for (let i = 0; i < 20 && melange === m.mot; i++) melange = shuffle(m.mot.split('')).join('');
    const chips = melange.split('').map((l) => `<span class="lettre">${l}</span>`).join('');
    return {
      kind: 'text',
      matiere: 'invariables',
      tag: 'Orthographe',
      label: 'Remets les lettres dans l\'ordre',
      promptHtml: `<span class="lettres">${chips}</span>`,
      speak: m.mot,
      text: 'Toutes les lettres d\'un mot invariable sont mélangées. Quel est ce mot ?',
      placeholder: 'le mot remis dans l\'ordre',
      hint: `Le mot commence par « ${m.mot[0]} »${m.phrase ? ' — ' + m.phrase.replace('___', '…') : ''}`,
      steps: [
        `Le mot était <span class="final">${m.mot}</span>.`,
        'C\'est un mot invariable : il ne change jamais d\'orthographe.',
        m.phrase ? `Exemple : ${m.phrase.replace('___', '<b>' + m.mot + '</b>')}` : ''
      ].filter(Boolean),
      answer: m.mot,
      solution: m.mot,
      sig: 'ana|' + m.mot
    };
  }

  function qTrou(level) {
    const liste = motsDuNiveau(level).filter((m) => m.phrase);
    const m = pick(liste);
    const phrase = m.phrase.replace('___', '<span class="blank">…</span>');
    return {
      kind: 'text',
      matiere: 'invariables',
      tag: 'Orthographe',
      label: 'Complète la phrase',
      promptHtml: `<span class="phrase">${phrase}</span>`,
      text: 'Quel mot invariable manque dans cette phrase ?',
      placeholder: 'le mot qui manque',
      hint: `Le mot commence par « ${m.mot[0]} » et contient ${m.mot.replace(/[^a-zà-ÿ']/gi, '').length} lettres.`,
      steps: [
        `La phrase complète : ${m.phrase.replace('___', '<b>' + m.mot + '</b>')}`,
        `<span class="final">${m.mot}</span> est un mot invariable : on l'écrit toujours pareil.`
      ],
      answer: m.mot,
      solution: m.mot,
      sig: 'trou|' + m.mot
    };
  }

  /* =========================================================
     ATELIER 3 — Problèmes (× puis −)
     ========================================================= */

  const PERSONNES = [
    { n: 'Léo', f: false }, { n: 'Tom', f: false }, { n: 'Hugo', f: false }, { n: 'Sacha', f: false },
    { n: 'Jade', f: true }, { n: 'Lina', f: true }, { n: 'Alice', f: true }, { n: 'Nina', f: true }
  ];
  const ilElle = (p) => (p.f ? 'elle' : 'il');
  const tIl = (p) => (p.f ? 't-elle' : 't-il');
  const OBJETS = [
    { s: 'bille', p: 'billes', f: true }, { s: 'image', p: 'images', f: true }, { s: 'gâteau', p: 'gâteaux' },
    { s: 'bonbon', p: 'bonbons' }, { s: 'crayon', p: 'crayons' }, { s: 'livre', p: 'livres' },
    { s: 'carte', p: 'cartes', f: true }, { s: 'autocollant', p: 'autocollants' }, { s: 'cookie', p: 'cookies' }
  ];
  const ARTICLES = [
    { s: 'un ballon', pr: 'ballons' }, { s: 'un livre', pr: 'livres' },
    { s: 'un jeu', pr: 'jeux' }, { s: 'un cahier', pr: 'cahiers' }, { s: 'une BD', pr: 'BD' }
  ];

  function tailles(level) {
    if (level === 1) return { n: [2, 5], k: [2, 10], reste: [2, 9] };
    if (level === 2) return { n: [3, 9], k: [4, 20], reste: [5, 30] };
    return { n: [4, 12], k: [8, 50], reste: [10, 90] };
  }

  const etapeCalcul = (a, b, m, total, reste) => [
    `D'abord la multiplication : <b>${a} × ${b} = ${total}</b>.`,
    `Ensuite la soustraction : <b>${total} − ${m} = ${reste}</b>.`,
    `Réponse : <span class="final">${reste}</span>.`
  ];

  function probPaquets(level) {
    const t = tailles(level);
    const qui = pick(PERSONNES);
    const obj = pick(OBJETS);
    const n = randInt(t.n[0], t.n[1]);
    const k = randInt(t.k[0], t.k[1]);
    const total = n * k;
    const m = randInt(t.reste[0], Math.max(t.reste[0] + 1, Math.min(t.reste[1], total - 1)));
    return {
      enonce: `${qui.n} achète <b>${n} paquets</b> de <b>${k} ${obj.p}</b>. ${ilElle(qui).charAt(0).toUpperCase() + ilElle(qui).slice(1)} en donne <b>${m}</b> à ses copains.`,
      text: `Combien ${qui.n} a-${tIl(qui)} ${deMot(obj.p)} maintenant ?`,
      unite: obj.p,
      answer: total - m,
      hint: `Cherche d'abord combien il y a ${deMot(obj.p)} en tout : ${n} paquets de ${k}, c'est une multiplication.`,
      steps: [`${n} paquets de ${k} ${obj.p} : c'est une multiplication.`].concat(etapeCalcul(n, k, m, total, total - m)),
      sig: `paq|${n}|${k}|${m}`
    };
  }

  function probBoites(level) {
    const t = tailles(level);
    const obj = pick(OBJETS);
    const n = randInt(t.n[0], t.n[1]);
    const k = randInt(t.k[0], t.k[1]);
    const total = n * k;
    const m = randInt(t.reste[0], Math.max(t.reste[0] + 1, Math.min(t.reste[1], total - 1)));
    return {
      enonce: `Dans la réserve, il y a <b>${n} boîtes</b> de <b>${k} ${obj.p}</b>. Malheureusement, <b>${m} ${obj.p}</b> sont abîmé${obj.f ? 'es' : 's'}.`,
      text: `Combien reste-t-il ${deMot(obj.p)} en bon état ?`,
      unite: obj.p,
      answer: total - m,
      hint: `Calcule le total, puis enlève ${obj.f ? 'celles' : 'ceux'} qui sont abîmé${obj.f ? 'es' : 's'}.`,
      steps: [`Le total : ${n} boîtes de ${k}.`].concat(etapeCalcul(n, k, m, total, total - m)),
      sig: `boi|${n}|${k}|${m}`
    };
  }

  function probMonnaie(level) {
    const art = pick(ARTICLES);
    const qui = pick(PERSONNES);
    const n = level === 1 ? randInt(2, 4) : randInt(2, 7);
    const k = level === 1 ? randInt(2, 9) : level === 2 ? randInt(3, 15) : randInt(6, 30);
    const total = n * k;
    const billets = [10, 20, 50, 100, 200].filter((b) => b > total);
    if (!billets.length) return null;
    const B = billets[0];
    return {
      enonce: `${art.s.charAt(0).toUpperCase() + art.s.slice(1)} coûte <b>${k} €</b>. ${qui.n} en achète <b>${n}</b> et paie avec un billet de <b>${B} €</b>.`,
      text: 'Combien le marchand doit-il lui rendre ?',
      unite: '€',
      answer: B - total,
      hint: `Calcule d'abord le prix des ${n} ${art.pr}, puis enlève ce prix au billet de ${B} €.`,
      steps: [
        `Prix des ${n} ${art.pr} : <b>${n} × ${k} = ${total} €</b>.`,
        `La monnaie rendue, c'est ce qui reste sur le billet : <b>${B} − ${total} = ${B - total} €</b>.`,
        `Réponse : <span class="final">${B - total} €</span>.`
      ],
      sig: `mon|${n}|${k}|${B}`
    };
  }

  function probCar(level) {
    const t = tailles(level);
    const n = randInt(t.n[0], Math.min(t.n[1], 12));
    const k = level === 1 ? randInt(2, 6) : randInt(3, 9);
    const total = n * k;
    const m = randInt(2, total - 1);
    return {
      enonce: `Dans le car, il y a <b>${n} rangées</b> de <b>${k} places</b>. <b>${m} élèves</b> sont déjà assis.`,
      text: 'Combien de places restent libres ?',
      unite: 'places',
      answer: total - m,
      hint: 'Le nombre total de places, c\'est le nombre de rangées multiplié par le nombre de places par rangée.',
      steps: [`Nombre total de places : ${n} rangées × ${k} places.`].concat(etapeCalcul(n, k, m, total, total - m)),
      sig: `car|${n}|${k}|${m}`
    };
  }

  function probComparaison(level) {
    const t = tailles(level);
    const a = pick(PERSONNES);
    let b = pick(PERSONNES);
    while (b.n === a.n) b = pick(PERSONNES);
    const obj = pick(OBJETS);
    const n = randInt(t.n[0], t.n[1]);
    const k = randInt(t.k[0], t.k[1]);
    const total = n * k;
    const autre = randInt(Math.max(1, Math.floor(total / 3)), total - 1);
    return {
      enonce: `${a.n} a <b>${n} sachets</b> de <b>${k} ${obj.p}</b>. ${b.n} a <b>${autre} ${obj.p}</b>.`,
      text: `Combien ${a.n} a-${tIl(a)} ${deMot(obj.p)} de plus ${queMot(b.n)} ?`,
      unite: obj.p,
      answer: total - autre,
      hint: `« Combien de plus » veut dire qu'il faut comparer : on soustrait. Mais d'abord, combien ${a.n} en a-${tIl(a)} en tout ?`,
      steps: [`${a.n} a ${n} × ${k} = <b>${total} ${obj.p}</b>.`,
        `Pour comparer, on soustrait : <b>${total} − ${autre} = ${total - autre}</b>.`,
        `Réponse : <span class="final">${total - autre} ${obj.p}</span>.`],
      sig: `cmp|${n}|${k}|${autre}`
    };
  }

  function probDeuxEtapes() {
    const qui = pick(PERSONNES);
    const n = randInt(3, 9);
    const k = randInt(6, 12);
    const total = n * k;
    const m = randInt(3, Math.floor(total / 3));
    const p2 = randInt(3, Math.floor(total / 3));
    return {
      enonce: `${qui.n} prépare <b>${n} plaques</b> de <b>${k} cookies</b>. La famille en mange <b>${m}</b>, et ${qui.n} en offre <b>${p2}</b> aux voisins.`,
      text: 'Combien de cookies reste-t-il ?',
      unite: 'cookies',
      answer: total - m - p2,
      hint: 'Il y a trois étapes : la multiplication, puis deux soustractions (ou une seule, en additionnant d\'abord ce qui part).',
      steps: [
        `Nombre de cookies préparés : <b>${n} × ${k} = ${total}</b>.`,
        `On enlève ceux qui sont mangés : <b>${total} − ${m} = ${total - m}</b>.`,
        `On enlève ceux qui sont offerts : <b>${total - m} − ${p2} = ${total - m - p2}</b>.`,
        `Réponse : <span class="final">${total - m - p2} cookies</span>.`
      ],
      sig: `deux|${n}|${k}|${m}|${p2}`
    };
  }

  function probEconomies() {
    const qui = pick(PERSONNES);
    const k = randInt(3, 12);
    const n = randInt(4, 12);
    const total = n * k;
    const m = randInt(5, total - 2);
    return {
      enonce: `${qui.n} économise <b>${k} €</b> par semaine pendant <b>${n} semaines</b>. Puis ${ilElle(qui)} achète un jeu à <b>${m} €</b>.`,
      text: 'Combien d\'argent lui reste-t-il ?',
      unite: '€',
      answer: total - m,
      hint: `${k} € répétés ${n} fois, c'est une multiplication.`,
      steps: [`Argent économisé : <b>${k} × ${n} = ${total} €</b>.`,
        `Après l'achat : <b>${total} − ${m} = ${total - m} €</b>.`,
        `Réponse : <span class="final">${total - m} €</span>.`],
      sig: `eco|${n}|${k}|${m}`
    };
  }

  const MODELES_PROB = {
    1: [probPaquets, probBoites, probCar, probMonnaie],
    2: [probPaquets, probBoites, probCar, probMonnaie, probComparaison],
    3: [probPaquets, probBoites, probCar, probMonnaie, probComparaison, probDeuxEtapes, probEconomies]
  };

  function qProbleme(level) {
    const modele = pick(MODELES_PROB[level]);
    const p = modele(level);
    if (!p || p.answer < 0) return null;
    return {
      kind: 'num',
      matiere: 'problemes',
      tag: 'Problème',
      label: 'Lis bien l\'énoncé',
      promptHtml: `<span class="enonce">${p.enonce}</span>`,
      text: p.text,
      unit: p.unite,
      hint: p.hint,
      steps: p.steps,
      answer: p.answer,
      solution: `${p.answer} ${p.unite}`,
      sig: p.sig
    };
  }

  function qQuelCalcul(level) {
    const t = tailles(level);
    const qui = pick(PERSONNES);
    const obj = pick(OBJETS);
    const n = randInt(2, 6);
    const k = randInt(3, t.k[1]);
    const m = randInt(2, n * k - 1);
    const bonne = `${n} × ${k} − ${m}`;
    const faux = [
      { html: `${n} + ${k} − ${m}`, why: '« 5 paquets de 8 », cela veut dire 8 répété 5 fois : c\'est une multiplication, pas une addition.' },
      { html: `${n} × ${k} + ${m}`, why: 'Il en donne, donc il en a moins : on soustrait.' },
      { html: `(${n} − ${m}) × ${k}`, why: 'On enlève des objets, pas des paquets : la soustraction se fait après la multiplication.' }
    ];
    const choices = shuffle([{ html: bonne, ok: true, why: '' }].concat(faux.map((f) => ({ html: f.html, ok: false, why: f.why }))));
    return {
      kind: 'qcm',
      matiere: 'problemes',
      tag: 'Problème',
      label: 'Trouve le bon calcul',
      promptHtml: `<span class="enonce">${qui.n} a <b>${n} paquets</b> de <b>${k} ${obj.p}</b>. ${ilElle(qui).charAt(0).toUpperCase() + ilElle(qui).slice(1)} en donne <b>${m}</b>.</span>`,
      text: 'Quel calcul permet de trouver ce qu\'il lui reste ?',
      hint: 'Deux étapes : combien en tout ? puis combien en reste-t-il ?',
      steps: [
        `En tout : ${n} × ${k} = ${n * k} ${obj.p}.`,
        `Il en donne ${m} : ${n * k} − ${m} = ${n * k - m}.`,
        `Le calcul est donc <span class="final">${bonne}</span>.`
      ],
      choices,
      correctIndex: choices.findIndex((c) => c.ok),
      solution: bonne,
      sig: `calc|${n}|${k}|${m}`
    };
  }

  /* =========================================================
     ATELIER 4 — Les tables de multiplication
     ========================================================= */

  function facteurs(level, table) {
    const a = table || (level === 1 ? pick([2, 3, 4, 5, 10]) : level === 2 ? randInt(2, 10) : randInt(2, 12));
    const b = level === 1 ? randInt(1, 10) : level === 2 ? randInt(2, 10) : randInt(2, 12);
    return [a, b];
  }

  function astuceTable(a, b) {
    const p = a * b;
    if (b === 1) return `Multiplier par 1 ne change rien : ${a} × 1 = ${a}.`;
    if (a === 10 || b === 10) return 'Pour multiplier par 10, on ajoute un zéro.';
    if (a === 5 || b === 5) return 'La table de 5 se termine toujours par 0 ou 5.';
    if (a === 9 || b === 9) return `Table de 9 : les chiffres du résultat additionnés donnent 9 (${p}).`;
    if (a === 4 || b === 4) return 'Multiplier par 4, c\'est doubler deux fois.';
    return `${a} × ${b} = ${a} × ${b - 1} + ${a} = ${a * (b - 1)} + ${a} = ${p}.`;
  }

  const listeMultiples = (a, jusqu) => {
    const out = [];
    for (let i = 1; i <= jusqu; i++) out.push(a * i);
    return out.join(', ');
  };

  function qProduit(level, table) {
    const [a, b] = facteurs(level, table);
    return {
      kind: 'num',
      matiere: 'tables',
      tag: 'Tables',
      label: 'Calcul rapide',
      promptHtml: `<span class="calc">${a} × ${b} = <span class="blank">?</span></span>`,
      text: 'Écris le résultat.',
      unit: '',
      table: a,
      hint: `Récite la table de ${a} : ${listeMultiples(a, Math.min(b, 10))}…`,
      steps: [`<b>${a} × ${b} = ${a * b}</b>.`, astuceTable(a, b), `${a} × ${b} donne le même résultat que ${b} × ${a}.`],
      answer: a * b,
      solution: String(a * b),
      sig: `prod|${a}|${b}`
    };
  }

  function qTrouTable(level, table) {
    const [a, b] = facteurs(level, table);
    const p = a * b;
    const cacheGauche = Math.random() < 0.5;
    return {
      kind: 'num',
      matiere: 'tables',
      tag: 'Tables',
      label: 'Complète la multiplication',
      promptHtml: cacheGauche
        ? `<span class="calc"><span class="blank">?</span> × ${b} = ${p}</span>`
        : `<span class="calc">${a} × <span class="blank">?</span> = ${p}</span>`,
      text: 'Quel nombre manque ?',
      unit: '',
      table: a,
      hint: cacheGauche
        ? `Cherche dans quelle table on trouve ${p} avec ${b} : ${b} × ? = ${p}.`
        : `Récite la table de ${a} jusqu'à tomber sur ${p} : ${listeMultiples(a, Math.min(b, 10))}…`,
      steps: [
        `On cherche le nombre qui, multiplié par ${cacheGauche ? b : a}, donne ${p}.`,
        `<b>${a} × ${b} = ${p}</b>, donc le nombre manquant est <span class="final">${cacheGauche ? a : b}</span>.`,
        astuceTable(a, b)
      ],
      answer: cacheGauche ? a : b,
      solution: String(cacheGauche ? a : b),
      sig: `trout|${a}|${b}|${cacheGauche ? 'g' : 'd'}`
    };
  }

  function qQcmTable(level, table) {
    const [a, b] = facteurs(level, table);
    const p = a * b;
    const propositions = [p + a, p - a, p + b, p - b, a * (b + 1), a * (b - 1)]
      .filter((x) => x > 0 && x !== p);
    const faux = [];
    shuffle(propositions).forEach((x) => {
      if (faux.length < 3 && !faux.some((f) => f.html === String(x))) {
        faux.push({
          html: String(x),
          why: x === p + a || x === a * (b + 1)
            ? `C'est ${a} × ${b + 1}. Tu as compté une fois de trop.`
            : x === p - a || x === a * (b - 1)
              ? `C'est ${a} × ${b - 1}. Il manque un ${a}.`
              : `Ce n'est pas dans la table de ${a} à cet endroit : ${a} × ${b} = ${p}.`
        });
      }
    });
    if (faux.length < 3) return null;
    const choices = shuffle([{ html: String(p), ok: true, why: '' }].concat(faux.map((f) => ({ html: f.html, ok: false, why: f.why }))));
    return {
      kind: 'qcm',
      matiere: 'tables',
      tag: 'Tables',
      label: 'Réponse éclair',
      promptHtml: `<span class="calc">${a} × ${b}</span>`,
      text: 'Choisis le bon résultat.',
      table: a,
      hint: `Table de ${a} : ${listeMultiples(a, Math.min(b + 1, 10))}…`,
      steps: [`<b>${a} × ${b} = ${p}</b>.`, astuceTable(a, b)],
      choices,
      correctIndex: choices.findIndex((c) => c.ok),
      solution: String(p),
      sig: `qcmt|${a}|${b}`
    };
  }

  function qPaquetsTable(level, table) {
    const a = table || (level === 1 ? pick([2, 3, 4, 5, 10]) : randInt(2, 10));
    const b = randInt(2, 10);
    const p = a * b;
    const obj = pick(OBJETS);
    return {
      kind: 'num',
      matiere: 'tables',
      tag: 'Tables',
      label: 'Table en situation',
      promptHtml: `<span class="enonce">On range <b>${p} ${obj.p}</b> dans des boîtes de <b>${a}</b>.</span>`,
      text: 'Combien de boîtes faut-il ?',
      unit: 'boîtes',
      table: a,
      hint: `Cherche le nombre de fois que ${a} tient dans ${p} : ${a} × ? = ${p}.`,
      steps: [
        `On cherche combien de fois ${a} tient dans ${p}.`,
        `<b>${a} × ${b} = ${p}</b>, donc il faut <span class="final">${b} boîtes</span>.`,
        `C'est une division : ${p} ÷ ${a} = ${b}.`
      ],
      answer: b,
      solution: `${b} boîtes`,
      sig: `paqt|${a}|${b}`
    };
  }

  /* =========================================================
     Programme d'une partie
     ========================================================= */

  const PLANS = {
    futur: {
      1: ['conjug', 'ortho', 'terminaison', 'conjug', 'ortho', 'conjug', 'terminaison', 'phrase', 'ortho', 'conjug'],
      2: ['conjug', 'phrase', 'ortho', 'conjug', 'infinitif', 'phrase', 'ortho', 'conjug', 'phrase', 'ortho'],
      3: ['phrase', 'conjug', 'ortho', 'phrase', 'infinitif', 'conjug', 'phrase', 'ortho', 'conjug', 'phrase']
    },
    invariables: {
      1: ['flash', 'omot', 'trou', 'flash', 'anagramme', 'omot', 'flash', 'trou', 'omot', 'flash'],
      2: ['flash', 'anagramme', 'omot', 'trou', 'flash', 'omot', 'anagramme', 'flash', 'trou', 'omot'],
      3: ['flash', 'anagramme', 'trou', 'omot', 'flash', 'anagramme', 'trou', 'flash', 'omot', 'anagramme']
    },
    problemes: {
      1: ['prob', 'prob', 'calcul', 'prob', 'prob', 'prob', 'calcul', 'prob', 'prob', 'prob'],
      2: ['prob', 'prob', 'prob', 'calcul', 'prob', 'prob', 'prob', 'prob', 'calcul', 'prob'],
      3: ['prob', 'prob', 'prob', 'prob', 'calcul', 'prob', 'prob', 'prob', 'prob', 'prob']
    },
    tables: {
      1: ['prod', 'prod', 'qcmt', 'prod', 'trout', 'prod', 'qcmt', 'prod', 'trout', 'prod'],
      2: ['prod', 'trout', 'prod', 'qcmt', 'prod', 'trout', 'paqt', 'prod', 'qcmt', 'trout'],
      3: ['prod', 'trout', 'paqt', 'prod', 'trout', 'qcmt', 'prod', 'paqt', 'trout', 'prod']
    }
  };

  function fabrique(type, level, table) {
    switch (type) {
      case 'conjug': return qConjug(level);
      case 'phrase': return qPhrase(level);
      case 'ortho': return qOrthoVerbe(level);
      case 'terminaison': return qTerminaison();
      case 'infinitif': return qInfinitif(level);
      case 'flash': return qFlash(level);
      case 'anagramme': return qAnagramme(level);
      case 'omot': return qOrthoMot(level);
      case 'trou': return qTrou(level);
      case 'prob': return qProbleme(level);
      case 'calcul': return qQuelCalcul(level);
      case 'prod': return qProduit(level, table);
      case 'trout': return qTrouTable(level, table);
      case 'qcmt': return qQcmTable(level, table);
      case 'paqt': return qPaquetsTable(level, table);
      default: return null;
    }
  }

  /** Liste des types de questions pour une partie. */
  function programme(matiere, level, total) {
    if (matiere !== 'mix') {
      const base = PLANS[matiere][level];
      const out = [];
      for (let i = 0; i < total; i++) out.push(base[i % base.length]);
      return out;
    }
    const ordre = ['futur', 'invariables', 'problemes', 'tables'];
    const out = [];
    for (let i = 0; i < total; i++) {
      const m = ordre[i % 4];
      out.push(PLANS[m][level][Math.floor(i / 4) % PLANS[m][level].length]);
    }
    return out;
  }

  /**
   * Construit la liste des questions d'une partie.
   * @param {string} matiere futur | invariables | problemes | tables | mix
   * @param {number} level 1, 2 ou 3
   * @param {object} options { total, table }
   */
  function buildQuestions(matiere, level, options) {
    const opts = options || {};
    const total = opts.total || QUESTIONS_TRAIN;
    const table = opts.table || null;
    const types = programme(matiere, level, total);
    const vus = new Set();
    return types.map((type) => {
      for (let essai = 0; essai < 80; essai++) {
        const q = fabrique(type, level, table);
        if (q && !vus.has(q.sig)) {
          vus.add(q.sig);
          q.type = type;
          return q;
        }
      }
      throw new Error('Génération impossible : ' + type + ' (niveau ' + level + ')');
    });
  }

  /* =========================================================
     Auto-contrôle (node primaria/engine.js)
     ========================================================= */

  function texteBrut(html) {
    return String(html).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  }

  function auditQuestion(q) {
    const blob = JSON.stringify(q);
    if (blob.indexOf('undefined') !== -1 || blob.indexOf('NaN') !== -1) {
      throw new Error('undefined/NaN dans ' + q.sig);
    }
    if (!q.matiere || !MATIERES[q.matiere]) throw new Error('matière inconnue ' + q.sig);
    if (!q.promptHtml || !q.text || !q.hint) throw new Error('énoncé incomplet ' + q.sig);
    if (!q.steps || q.steps.length < 2) throw new Error('correction trop courte ' + q.sig);
    if (!q.solution) throw new Error('solution manquante ' + q.sig);

    if (q.kind === 'qcm') {
      if (q.choices.length !== 4) throw new Error('pas 4 choix ' + q.sig);
      const vus = new Set(q.choices.map((c) => c.html));
      if (vus.size !== 4) throw new Error('choix en double ' + q.sig);
      const bonnes = q.choices.filter((c) => c.ok);
      if (bonnes.length !== 1) throw new Error('il faut exactement une bonne réponse ' + q.sig);
      if (q.choices[q.correctIndex] !== bonnes[0]) throw new Error('mauvais correctIndex ' + q.sig);
      q.choices.forEach((c) => {
        if (!c.ok && !c.why) throw new Error('explication manquante ' + q.sig);
      });
    } else if (q.kind === 'num') {
      if (!Number.isInteger(q.answer) || q.answer < 0) throw new Error('réponse non entière ' + q.sig);
      if (q.answer > 5000) throw new Error('nombre trop grand pour un CM1 ' + q.sig);
    } else if (q.kind === 'text') {
      if (typeof q.answer !== 'string' || !q.answer.trim()) throw new Error('réponse vide ' + q.sig);
      if (judgeText(q.answer, q) !== 'good') throw new Error('la bonne réponse est refusée : ' + q.sig);
      if (judgeText('zzzzzzzz', q) !== 'bad') throw new Error('réponse farfelue acceptée : ' + q.sig);
    } else {
      throw new Error('kind inconnu ' + q.kind);
    }
  }

  function selfTest() {
    const matieres = ['futur', 'invariables', 'problemes', 'tables', 'mix'];
    let n = 0;
    matieres.forEach((matiere) => {
      [1, 2, 3].forEach((level) => {
        [QUESTIONS_TRAIN, QUESTIONS_EVAL].forEach((total) => {
          for (let partie = 0; partie < 200; partie++) {
            const qs = buildQuestions(matiere, level, { total });
            if (qs.length !== total) throw new Error('mauvais nombre de questions');
            qs.forEach((q) => { auditQuestion(q); n++; });
          }
        });
      });
    });

    /* Les tables ciblées ne doivent contenir que la table demandée. */
    for (let t = 2; t <= 10; t++) {
      buildQuestions('tables', 2, { total: 10, table: t }).forEach((q) => {
        if (q.table !== t) throw new Error('table ' + t + ' attendue, reçu ' + q.table);
        n++;
      });
    }

    /* Vérification de la correction des réponses écrites. */
    const faux = [
      ['chanterons', 'chanterons', 'good'],
      ['chanterons', 'Nous chanterons', 'good'],
      ['chanterons', 'chanteront', 'almost'],
      ['chanterons', 'mangerons', 'bad'],
      ['déjà', 'deja', 'almost'],
      ['déjà', 'déjà', 'good'],
      ['toujours', 'toujour', 'almost'],
      ['toujours', 'bonjour', 'bad'],
      ["aujourd'hui", "Aujourd’hui", 'good']
    ];
    faux.forEach(([bonne, saisie, attendu]) => {
      const obtenu = judgeText(saisie, { answer: bonne, alternatives: ['nous ' + bonne] });
      if (obtenu !== attendu) throw new Error(`jugement « ${saisie} » pour « ${bonne} » : ${obtenu} au lieu de ${attendu}`);
      n++;
    });

    const exemples = [];
    ['conjug', 'phrase', 'ortho', 'terminaison', 'infinitif', 'flash', 'anagramme', 'omot', 'trou', 'prob', 'calcul', 'prod', 'trout', 'qcmt', 'paqt']
      .forEach((type) => {
        let q = null;
        for (let i = 0; i < 40 && !q; i++) q = fabrique(type, 2, null) || fabrique(type, 3, null);
        if (!q) throw new Error('aucun exemple pour ' + type);
        auditQuestion(q);
        exemples.push(type.padEnd(12) + ' | ' + texteBrut(q.promptHtml) + '  →  ' + texteBrut(q.solution));
      });

    console.log('OK ' + n + ' contrôles');
    exemples.forEach((e) => console.log(e));
    return n;
  }

  return {
    QUESTIONS_TRAIN,
    QUESTIONS_EVAL,
    MATIERES,
    buildQuestions,
    judgeText,
    diagnostic,
    normalise,
    selfTest,
    /* Pour l'aide-mémoire */
    listeMots: () => MOTS.map((m) => m.mot),
    listeRadicaux: () => VERBES.filter((v) => v.grp === 3 && v.rad).map((v) => ({ inf: v.inf, rad: v.rad }))
  };
});
