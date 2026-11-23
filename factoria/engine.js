/* =========================================================
   Factoria — moteur de questions (calcul littéral, 4e)
   Développement, réduction, factorisation.
   Identités remarquables et double distributivité en bonus.
   ========================================================= */

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FactoriaEngine = api;
  if (typeof module === 'object' && module.exports && require.main === module) {
    api.selfTest();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const QUESTIONS_PER_GAME = 10;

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

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
      const t = b;
      b = a % b;
      a = t;
    }
    return a || 0;
  }

  function clean(p) {
    const o = {};
    Object.keys(p || {}).forEach((k) => {
      const c = p[k];
      if (typeof c === 'number' && Number.isFinite(c) && c !== 0) o[String(Number(k))] = c;
    });
    return o;
  }

  function powers(p) {
    return Object.keys(p).map(Number);
  }

  function add(a, b) {
    const o = { ...a };
    Object.keys(b).forEach((k) => { o[k] = (o[k] || 0) + b[k]; });
    return clean(o);
  }

  function scale(k, a) {
    const o = {};
    Object.keys(a).forEach((i) => { o[i] = a[i] * k; });
    return clean(o);
  }

  function mul(a, b) {
    const o = {};
    Object.keys(a).forEach((i) => {
      Object.keys(b).forEach((j) => {
        const pow = Number(i) + Number(j);
        o[pow] = (o[pow] || 0) + a[i] * b[j];
      });
    });
    return clean(o);
  }

  function key(p) {
    const ps = powers(p).sort((a, b) => b - a);
    if (!ps.length) return '0';
    return ps.map((k) => k + ':' + p[k]).join('|');
  }

  function xPowHtml(p) {
    if (p === 0) return '';
    if (p === 1) return '<i>x</i>';
    if (p === 2) return '<i>x</i><sup>2</sup>';
    return '<i>x</i><sup>' + p + '</sup>';
  }

  function termHtml(coef, pow, isFirst) {
    const neg = coef < 0;
    const abs = Math.abs(coef);
    const core = pow === 0 ? String(abs) : (abs === 1 ? '' : String(abs)) + xPowHtml(pow);
    if (isFirst) return (neg ? '−' : '') + core;
    return (neg ? ' − ' : ' + ') + core;
  }

  function renderPolyHtml(p) {
    const ps = powers(clean(p)).sort((a, b) => b - a);
    if (!ps.length) return '0';
    return ps.map((pow, i) => termHtml(p[pow], pow, i === 0)).join('');
  }

  const M = (h) => '<span class="math">' + h + '</span>';

  function coefText(n) {
    return n < 0 ? '−' + Math.abs(n) : String(n);
  }

  function parenCoef(n) {
    const t = coefText(n);
    return n < 0 ? '(' + t + ')' : t;
  }

  function outsideHtml(k, p) {
    if (k === -1 && p === 0) return '−';
    if (k === 1 && p === 0) return '';
    const sign = k < 0 ? '−' : '';
    const abs = Math.abs(k);
    const num = abs === 1 ? '' : String(abs);
    return sign + num + xPowHtml(p);
  }

  function factoredHtml(k, p, inside) {
    const out = outsideHtml(k, p);
    const inn = '(' + renderPolyHtml(inside) + ')';
    if (out === '−') return '−' + inn;
    if (out === '') return inn;
    return out + inn;
  }

  function expandOutside(k, p, inside) {
    const mono = {};
    mono[p] = k;
    return mul(clean(mono), inside);
  }

  function linHtml(n) {
    if (n >= 0) return '(<i>x</i> + ' + n + ')';
    return '(<i>x</i> − ' + Math.abs(n) + ')';
  }

  function axHtml(a) {
    return a === 1 ? '<i>x</i>' : a + '<i>x</i>';
  }

  function squareHtml(a, n, sign) {
    return '(' + axHtml(a) + ' ' + sign + ' ' + n + ')<sup>2</sup>';
  }

  function diffProdHtml(a, n) {
    const ax = axHtml(a);
    return '(' + ax + ' − ' + n + ')(' + ax + ' + ' + n + ')';
  }

  function sumSpoken(coefs) {
    let s = coefText(coefs[0]);
    for (let i = 1; i < coefs.length; i++) {
      const c = coefs[i];
      s += c < 0 ? ' − ' + Math.abs(c) : ' + ' + c;
    }
    return s;
  }

  function reduceSteps(terms, resultHtml) {
    const steps = ['On regroupe les termes semblables : les x² ensemble, les x ensemble, et les nombres ensemble.'];
    const by = { 2: [], 1: [], 0: [] };
    terms.forEach((t) => { if (by[t.pow]) by[t.pow].push(t.coef); });
    const names = { 2: 'en x²', 1: 'en x', 0: 'constants' };
    [2, 1, 0].forEach((pow) => {
      const cs = by[pow];
      if (!cs || cs.length < 2) return;
      const total = cs.reduce((a, c) => a + c, 0);
      const spoken = sumSpoken(cs);
      if (total === 0) {
        steps.push('Termes ' + names[pow] + ' : ' + spoken + ' = 0, ils s\'annulent.');
      } else if (pow === 0) {
        steps.push('Termes constants : ' + spoken + ' = ' + coefText(total) + '.');
      } else {
        steps.push('Termes ' + names[pow] + ' : ' + spoken + ' = ' + coefText(total) + ', donc ' + renderPolyHtml(clean({ [pow]: total })) + '.');
      }
    });
    steps.push('Forme réduite : ' + resultHtml + '.');
    return steps;
  }

  function devSteps(k, inside, result) {
    const ps = powers(inside).sort((a, b) => b - a);
    const steps = ['On multiplie chaque terme de la parenthèse par ' + M(coefText(k)) + '.'];
    ps.forEach((pow) => {
      const coef = inside[pow];
      const prod = k * coef;
      let note = '';
      if (k < 0 && coef < 0) note = ' Le produit de deux nombres négatifs est positif.';
      else if ((k < 0) !== (coef < 0) && coef !== 0) note = ' Un seul des deux facteurs est négatif, donc le résultat est négatif.';
      const leftName = pow === 0 ? parenCoef(coef) : (coef === 1 ? xPowHtml(pow) : (coef === -1 ? '(−' + xPowHtml(pow) + ')' : parenCoef(coef) + (pow ? xPowHtml(pow) : '')));
      steps.push(M(coefText(k)) + ' × ' + M(leftName) + ' = ' + M(pow === 0 ? coefText(prod) : renderPolyHtml(clean({ [pow]: prod }))) + '.' + note);
    });
    steps.push('On obtient ' + M(renderPolyHtml(result)) + '.');
    return steps;
  }

  function polyToTerms(p) {
    return powers(p).sort((a, b) => b - a).map((pow) => ({ pow, coef: p[pow] }));
  }

  function termsToPoly(terms) {
    const o = {};
    terms.forEach((t) => { o[t.pow] = (o[t.pow] || 0) + t.coef; });
    return clean(o);
  }

  function takeDistractors(pool, n) {
    const out = [];
    const htmls = new Set();
    const whys = new Set();
    shuffle(pool).forEach((c) => {
      if (out.length >= n) return;
      if (htmls.has(c.html) || whys.has(c.why)) return;
      htmls.add(c.html);
      whys.add(c.why);
      out.push(c);
    });
    if (out.length < n) {
      shuffle(pool).forEach((c) => {
        if (out.length >= n) return;
        if (htmls.has(c.html)) return;
        htmls.add(c.html);
        out.push(c);
      });
    }
    return out.length === n ? out : null;
  }

  function assemble(spec) {
    if (!spec.promptHtml || spec.promptHtml.includes('undefined') || spec.promptHtml.includes('NaN')) return null;
    if (!spec.steps || !spec.steps.length || spec.steps.some((s) => !s || String(s).includes('undefined') || String(s).includes('NaN'))) return null;
    if (!spec.hint || String(spec.hint).includes('undefined')) return null;

    const correct = {
      html: spec.correct.html,
      key: spec.correct.key,
      ok: true,
      why: '',
      allowEquivalent: false
    };
    if (!correct.html || correct.html.includes('NaN') || correct.html.includes('undefined')) return null;

    const pool = [];
    const seen = new Set([correct.html]);
    (spec.distractors || []).forEach((d) => {
      if (!d || !d.html || seen.has(d.html)) return;
      if (d.html.includes('undefined') || d.html.includes('NaN')) return;
      if (d.allowEquivalent && d.key !== correct.key) return;
      if (!d.allowEquivalent && d.key === correct.key) return;
      seen.add(d.html);
      pool.push({
        html: d.html,
        key: d.key,
        ok: false,
        why: d.why,
        allowEquivalent: !!d.allowEquivalent
      });
    });

    const chosen = takeDistractors(pool, 3);
    if (!chosen) return null;
    const choices = shuffle([correct, ...chosen]);
    return {
      kind: 'qcm',
      tag: spec.tag,
      family: spec.family,
      label: spec.label,
      promptHtml: M(spec.promptHtml),
      text: spec.text,
      hint: spec.hint,
      steps: spec.steps,
      sig: spec.sig,
      choices,
      correctIndex: choices.findIndex((c) => c.ok),
      answerKey: correct.key
    };
  }

  function finishNum(spec) {
    if (!Number.isInteger(spec.answer)) return null;
    if (typeof spec.proof !== 'function') return null;
    if (spec.proof(spec.answer) !== true || spec.proof(spec.answer + 1) !== false || spec.proof(spec.answer - 1) !== false) {
      return null;
    }
    if (!spec.promptHtml || !spec.promptHtml.includes('blank')) return null;
    if (!spec.steps || spec.steps.some((s) => !s || String(s).includes('undefined') || String(s).includes('NaN'))) return null;
    return {
      kind: 'num',
      tag: spec.tag,
      family: spec.family,
      label: spec.label,
      promptHtml: M(spec.promptHtml),
      text: spec.text,
      hint: spec.hint,
      steps: spec.steps,
      sig: spec.sig,
      answer: spec.answer,
      proof: spec.proof
    };
  }

  function pushPoly(list, poly, why) {
    const c = clean(poly);
    list.push({
      html: M(renderPolyHtml(c)),
      key: key(c),
      allowEquivalent: false,
      why
    });
  }

  /* ---------- Développer k(ax + b) ---------- */
  function qDev(level, signMode) {
    const mag = randInt(2, level === 1 ? 6 : 8);
    const k = signMode === 'neg' ? -mag : mag;
    const a = level === 1 ? pick([1, 1, 1, 2]) : pick([1, 1, 2, 3]);
    let b = randInt(1, level === 1 ? 8 : 10);
    if (level === 1 && signMode === 'pos') b = Math.abs(b);
    else if (Math.random() < (signMode === 'neg' ? 0.55 : 0.35)) b = -b;

    const inside = clean({ 1: a, 0: b });
    const result = scale(k, inside);
    const cands = [];
    pushPoly(cands, { 1: k * a, 0: b }, 'Tu n\'as multiplié que le terme en x. Le nombre dans la parenthèse se multiplie aussi par le facteur.');
    pushPoly(cands, { 1: a, 0: k * b }, 'Tu as oublié de multiplier le terme en x par le facteur.');
    const signWhy = (k < 0 && b < 0)
      ? 'Moins × moins = plus. Ici le terme constant doit être positif.'
      : ((k < 0) !== (b < 0))
        ? 'Moins × plus = moins. Revérifie le signe du terme constant.'
        : 'Les deux facteurs sont positifs : le terme constant reste positif.';
    pushPoly(cands, { 1: k * a, 0: -(k * b) }, signWhy);
    pushPoly(cands, { 1: -(k * a), 0: k * b }, 'Le signe du terme en x a été inversé.');
    pushPoly(cands, { 1: k + a, 0: (k < 0 ? k - b : k + b) }, 'On distribue en multipliant. On n\'additionne pas le facteur avec les termes.');
    if (a !== 1) {
      pushPoly(cands, { 1: k, 0: k * b }, 'Le coefficient de x dans la parenthèse doit lui aussi être multiplié.');
    }
    pushPoly(cands, { 2: k * a, 0: k * b }, 'k × x donne un terme en x, pas un x².');

    const signNote = k < 0 ? ' Un facteur négatif change le signe de chaque terme.' : '';
    return assemble({
      tag: 'Développer',
      family: 'develop',
      label: 'Développe',
      promptHtml: factoredHtml(k, 0, inside),
      text: 'Quelle est la forme développée ?',
      hint: 'Multiplie <strong>chaque</strong> terme de la parenthèse par ' + M(coefText(k)) + '.' + signNote,
      steps: devSteps(k, inside, result),
      correct: { html: M(renderPolyHtml(result)), key: key(result) },
      distractors: cands,
      sig: 'dev|' + k + '|' + a + '|' + b
    });
  }

  /* ---------- Développer et réduire une somme ---------- */
  function qSum(level, op) {
    const k = randInt(2, level >= 3 ? 6 : 5);
    const m = randInt(2, level >= 3 ? 6 : 5);
    if (k === m && op === '−' && Math.random() < 0.5) {
      /* garder, c'est un bon piège de réduction */
    }
    const a = pick([1, 1, 2]);
    const c = pick([1, 1, 2]);
    const b = randInt(1, 6) * (Math.random() < 0.5 ? -1 : 1);
    const d = randInt(1, 6) * (level >= 2 && Math.random() < 0.6 ? -1 : 1);
    const in1 = clean({ 1: a, 0: b });
    const in2 = clean({ 1: c, 0: d });
    const signed = op === '−' ? -m : m;
    const left = scale(k, in1);
    const right = scale(signed, in2);
    const result = add(left, right);
    if (!powers(result).length) return null;

    const cands = [];
    if (op === '−') {
      pushPoly(cands, add(left, scale(m, in2)), 'Le signe − devant la deuxième parenthèse compte : on distribue −' + m + ', pas +' + m + '.');
      pushPoly(cands, add(left, clean({ 1: -m * c, 0: m * d })), 'Le − devant la parenthèse s\'applique à <strong>tous</strong> les termes, pas seulement au premier.');
    }
    pushPoly(cands, clean({ 1: k * a - signed * c, 0: k * b + signed * d }), 'Relis les signes avant d\'ajouter les coefficients de x.');
    pushPoly(cands, clean({ 1: k * a + signed * c, 0: k * b }), 'Le terme constant du second produit a été oublié.');
    pushPoly(cands, left, 'Il y a deux produits. On développe les deux, puis on réduit.');
    pushPoly(cands, clean({ 1: k * a + signed * c, 0: -(k * b + signed * d) }), 'Le signe du terme constant final n\'est pas le bon.');

    const raw = polyToTerms(left).concat(polyToTerms(right));
    const joined = renderPolyHtml(left);
    const rightHtml = renderPolyHtml(right);
    const written = rightHtml.startsWith('−')
      ? joined + ' − ' + rightHtml.slice(1)
      : joined + ' + ' + rightHtml;

    const steps = []
      .concat(devSteps(k, in1, left).slice(0, -1))
      .concat(devSteps(signed, in2, right).slice(0, -1))
      .concat(['En écrivant les deux résultats à la suite : ' + M(written) + '.'])
      .concat(reduceSteps(raw, M(renderPolyHtml(result))));

    return assemble({
      tag: 'Développer',
      family: 'develop',
      label: 'Développe et réduis',
      promptHtml: factoredHtml(k, 0, in1) + ' ' + op + ' ' + factoredHtml(m, 0, in2),
      text: 'Développe chaque produit, puis réduis.',
      hint: 'Développe le premier produit, puis le second en gardant le signe qui est devant. Ensuite, regroupe les x et les nombres.',
      steps,
      correct: { html: M(renderPolyHtml(result)), key: key(result) },
      distractors: cands,
      sig: 'sum|' + op + '|' + k + '|' + a + '|' + b + '|' + m + '|' + c + '|' + d
    });
  }

  /* ---------- Réduire ---------- */
  function qRed(level, withSquare) {
    const x1 = randInt(2, 8);
    const x2 = level === 1 && Math.random() < 0.45
      ? randInt(1, 6)
      : randInt(1, 7) * -1;
    let x3 = null;
    if (level >= 2 && Math.random() < 0.35) x3 = pick([2, 3, 4, 5]) * pick([1, -1]);
    const c1 = randInt(1, 8) * (Math.random() < 0.5 ? -1 : 1);
    const c2 = randInt(1, 8) * pick([1, -1]);
    let s1 = null;
    let s2 = null;
    if (withSquare) {
      s1 = randInt(1, 4);
      s2 = randInt(1, 4) * pick([1, -1]);
    }

    const terms = [];
    if (s1 !== null) terms.push({ pow: 2, coef: s1 });
    terms.push({ pow: 1, coef: x1 }, { pow: 0, coef: c1 });
    if (s2 !== null) terms.push({ pow: 2, coef: s2 });
    terms.push({ pow: 1, coef: x2 });
    if (x3 !== null) terms.push({ pow: 1, coef: x3 });
    terms.push({ pow: 0, coef: c2 });

    const result = termsToPoly(terms);
    const cands = [];
    const xCoefs = terms.filter((t) => t.pow === 1).map((t) => t.coef);
    const absX = xCoefs.reduce((s, c) => s + Math.abs(c), 0);
    const algX = xCoefs.reduce((s, c) => s + c, 0);
    if (absX !== algX) {
      pushPoly(cands, add(clean({ 1: absX - algX }), result), 'Tu as additionné les coefficients de x sans tenir compte du signe −.');
    }
    const cCoefs = terms.filter((t) => t.pow === 0).map((t) => t.coef);
    const absC = cCoefs.reduce((s, c) => s + Math.abs(c), 0);
    const algC = cCoefs.reduce((s, c) => s + c, 0);
    if (absC !== algC) {
      pushPoly(cands, add(clean({ 0: absC - algC }), result), 'Les nombres se combinent avec leur signe. Un − devant un nombre, ça se soustrait.');
    }
    pushPoly(cands, clean({ ...result, 1: x1 - x2 }), 'On additionne les coefficients de x, on ne les soustrait que si le terme est négatif.');
    pushPoly(cands, clean({ ...result, 0: result[0] ? -result[0] : 1 }), 'Le signe du terme constant final est à revoir.');
    if (result[1]) pushPoly(cands, clean({ 0: result[0] || 0 }), 'Les termes en x n\'ont pas disparu : on les regroupe, on ne les efface pas.');
    if (withSquare && result[2]) {
      pushPoly(cands, clean({ 1: result[1] || 0, 0: result[0] || 0 }), 'Les termes en x² se regroupent entre eux. On ne les supprime pas.');
    }

    return assemble({
      tag: 'Réduire',
      family: 'reduce',
      label: 'Réduis',
      promptHtml: terms.map((t, i) => termHtml(t.coef, t.pow, i === 0)).join(''),
      text: 'Quelle est la forme réduite ?',
      hint: 'Surligne les termes en x' + (withSquare ? '², les termes en x' : '') + ' et les nombres. Additionne chaque famille à part, avec les signes.',
      steps: reduceSteps(terms, M(renderPolyHtml(result))),
      correct: { html: M(renderPolyHtml(result)), key: key(result) },
      distractors: cands,
      sig: 'red|' + terms.map((t) => t.pow + ':' + t.coef).join(',')
    });
  }

  /* ---------- Factoriser ---------- */
  function properDivisors(k) {
    const out = [];
    for (let d = 2; d < k; d++) if (k % d === 0) out.push(d);
    return out;
  }

  function qFac(level, mode) {
    const p = mode === 'x' ? 1 : 0;
    const kPool = level === 1 ? [4, 6, 6, 8, 9, 4, 6, 8, 6, 9, 4] : [4, 6, 8, 9, 6, 8, 10, 12, 6, 8, 15, 12];
    const k = pick(kPool);
    let a = 1;
    let b = 1;
    let found = false;
    for (let i = 0; i < 40; i++) {
      a = level >= 3 ? pick([1, 1, 2, 3]) : pick([1, 1, 1, 2, 3]);
      const bAbs = randInt(1, level === 1 ? 6 : 9);
      if (mode === 'neg') b = -bAbs;
      else if (level === 1 || mode === 'plain') b = bAbs;
      else b = Math.random() < 0.5 ? -bAbs : bAbs;
      if (gcd(a, bAbs) === 1) { found = true; break; }
    }
    if (!found) return null;

    const inside = clean({ 1: a, 0: b });
    const expanded = expandOutside(k, p, inside);
    const maxAbs = Math.max.apply(null, powers(expanded).map((pow) => Math.abs(expanded[pow])));
    if (maxAbs > (level === 1 ? 54 : 96)) return null;

    const answerKey = key(expanded);
    const correctHtml = M(factoredHtml(k, p, inside));
    const cands = [];

    properDivisors(k).forEach((d) => {
      const f = k / d;
      const inn = clean({ 1: a * f, 0: b * f });
      cands.push({
        html: M(factoredHtml(d, p, inn)),
        key: key(expandOutside(d, p, inn)),
        allowEquivalent: true,
        why: 'Ce n\'est pas faux : en développant, on retrouve l\'expression. Mais le facteur commun n\'est pas le plus grand possible.'
      });
    });

    if (p >= 1) {
      const inn2 = clean({ [p + 1]: a, [p]: b });
      cands.push({
        html: M(factoredHtml(k, 0, inn2)),
        key: key(expandOutside(k, 0, inn2)),
        allowEquivalent: true,
        why: 'Le nombre est bon, mais chaque terme contient aussi <i>x</i>. On peut encore le mettre en facteur.'
      });
    }

    const innSign = clean({ 1: a, 0: -b });
    cands.push({
      html: M(factoredHtml(k, p, innSign)),
      key: key(expandOutside(k, p, innSign)),
      allowEquivalent: false,
      why: 'Presque : le signe dans la parenthèse ne correspond pas. Développe ta réponse pour vérifier.'
    });

    cands.push({
      html: M(factoredHtml(k, p, clean({ 1: a, 0: b * k }))),
      key: key(expandOutside(k, p, clean({ 1: a, 0: b * k }))),
      allowEquivalent: false,
      why: 'Tu as sorti le facteur, mais tu n\'as pas divisé chaque terme par ce facteur.'
    });

    if (a !== 1) {
      cands.push({
        html: M(factoredHtml(k * a, p, clean({ 1: 1, 0: b }))),
        key: key(expandOutside(k * a, p, clean({ 1: 1, 0: b }))),
        allowEquivalent: false,
        why: 'Le facteur commun doit diviser tous les termes, pas seulement le premier.'
      });
    }

    if (Math.abs(b) !== a) {
      const innSwap = clean({ 1: Math.abs(b), 0: a * Math.sign(b) });
      cands.push({
        html: M(factoredHtml(k, p, innSwap)),
        key: key(expandOutside(k, p, innSwap)),
        allowEquivalent: false,
        why: 'Les deux termes ont été échangés. Divise chaque terme de départ par le facteur commun.'
      });
    }

    const coefs = powers(expanded).sort((x, y) => y - x).map((pow) => Math.abs(expanded[pow]));
    let hint = 'Cherche le plus grand nombre qui divise à la fois ' + coefs.join(' et ') + ', puis divise chaque terme par ce nombre.';
    if (p > 0) hint += ' Chaque terme contient aussi x : mets-le en facteur.';

    const divLines = powers(inside).sort((x, y) => y - x).map((pow) => {
      const fullPow = pow + p;
      return M(renderPolyHtml(clean({ [fullPow]: expanded[fullPow] })))
        + ' ÷ ' + M(outsideHtml(k, p) || '1')
        + ' = ' + M(renderPolyHtml(clean({ [pow]: inside[pow] })));
    });

    const steps = [
      'Les coefficients sont ' + coefs.join(' et ') + '. Leur plus grand diviseur commun est ' + k + '.',
      p > 0 ? 'Tous les termes contiennent x. On le met en facteur avec le ' + k + '.' : 'On factorise par ' + k + '.',
      divLines.join('<br>'),
      'D\'où ' + correctHtml + '.',
      'Vérifie en développant : tu dois retrouver ' + M(renderPolyHtml(expanded)) + '.'
    ];

    return assemble({
      tag: 'Factoriser',
      family: 'factor',
      label: 'Factorise au maximum',
      promptHtml: renderPolyHtml(expanded),
      text: 'Quelle est la factorisation maximale ?',
      hint,
      steps,
      correct: { html: correctHtml, key: answerKey },
      distractors: cands,
      sig: 'fac|' + k + '|' + p + '|' + a + '|' + b
    });
  }

  /* ---------- Identités ---------- */
  function squarePoly(a, n, sign) {
    return clean({ 2: a * a, 1: sign * 2 * a * n, 0: n * n });
  }

  function qSquareDev(level, kind) {
    const nMax = level === 1 ? 6 : (level === 2 ? 9 : 5);
    const n = randInt(1, nMax);
    const a = kind === 'coef' ? pick([2, 3]) : 1;
    if (gcd(a, n) !== 1) return null;
    const sign = (kind === 'diff' || (kind === 'coef' && Math.random() < 0.5)) ? -1 : 1;
    const signChar = sign === 1 ? '+' : '−';
    const result = squarePoly(a, n, sign);
    const cands = [];
    pushPoly(cands, { 2: a * a, 0: n * n }, 'Dans un carré, il y a trois termes. Il manque le double produit 2ab.');
    pushPoly(cands, { 2: a * a, 1: sign * a * n, 0: n * n }, 'Le terme du milieu est le double produit 2ab, pas seulement ab.');
    pushPoly(cands, { 2: a * a, 1: -sign * 2 * a * n, 0: n * n }, sign === 1
      ? 'C\'est un carré d\'une somme : le terme du milieu est positif, a² + 2ab + b².'
      : 'C\'est un carré d\'une différence : le terme du milieu est négatif, a² − 2ab + b².');
    pushPoly(cands, { 2: a * a, 1: sign * 2 * a * n, 0: n }, 'b² veut dire b × b. On ne recopie pas b tel quel.');
    if (a !== 1) {
      pushPoly(cands, { 2: a, 1: sign * 2 * a * n, 0: n * n }, 'a² : le coefficient de x est élevé au carré. ' + a + '² = ' + (a * a) + ', pas ' + a + '.');
    }
    pushPoly(cands, { 2: a * a, 1: sign * 2 * a * n, 0: n * n * a }, 'Seul b est élevé au carré pour le dernier terme, pas le produit entier.');

    const A = a === 1 ? 'x' : a + 'x';
    const id = sign === 1 ? '(a + b)² = a² + 2ab + b²' : '(a − b)² = a² − 2ab + b²';
    const mid = sign === 1
      ? '2ab = 2 × ' + a + ' × ' + n + ' = ' + (2 * a * n) + ', donc + ' + M(renderPolyHtml({ 1: 2 * a * n })) + '.'
      : '−2ab = −(2 × ' + a + ' × ' + n + ') = −' + (2 * a * n) + ', donc ' + M(renderPolyHtml({ 1: -2 * a * n })) + '.';

    return assemble({
      tag: 'Identité',
      family: 'ident',
      label: 'Développe avec l\'identité',
      promptHtml: squareHtml(a, n, signChar),
      text: 'Quelle est la forme développée et réduite ?',
      hint: 'Identité : ' + M(id) + '. Ici a = ' + M(A) + ' et b = ' + n + '. N\'oublie pas le double produit.',
      steps: [
        'Identité : ' + M(id) + '.',
        'On pose a = ' + M(A) + ' et b = ' + n + '.',
        'a² = ' + M(renderPolyHtml({ 2: a * a })) + '.',
        mid,
        'b² = ' + n + '² = ' + (n * n) + '.',
        'On obtient ' + M(renderPolyHtml(result)) + '.'
      ],
      correct: { html: M(renderPolyHtml(result)), key: key(result) },
      distractors: cands,
      sig: 'sqdev|' + a + '|' + n + '|' + sign
    });
  }

  function qDiffDev(level, coef) {
    const nMax = level === 1 ? 8 : (coef ? 6 : 12);
    const n = randInt(1, nMax);
    const a = coef ? pick([2, 3]) : 1;
    if (gcd(a, n) !== 1) return null;
    const result = clean({ 2: a * a, 0: -(n * n) });
    const cands = [];
    pushPoly(cands, { 2: a * a, 0: n * n }, 'Une différence de carrés donne a² − b², avec un moins, pas a² + b².');
    pushPoly(cands, { 2: a * a, 1: -2 * a * n, 0: n * n }, 'Ce n\'est pas un carré (a − b)². Dans (a − b)(a + b), le terme du milieu disparaît.');
    pushPoly(cands, { 2: a * a, 1: 2 * a * n, 0: n * n }, 'Il n\'y a pas de terme en x : les deux produits du milieu s\'annulent.');
    pushPoly(cands, { 2: a * a, 0: -n }, 'b² = ' + n + ' × ' + n + ' = ' + (n * n) + '.');
    if (a !== 1) pushPoly(cands, { 2: a, 0: -(n * n) }, a + '² = ' + (a * a) + ', donc le terme en x² est ' + (a * a) + 'x².');

    const A = a === 1 ? 'x' : a + 'x';
    return assemble({
      tag: 'Identité',
      family: 'ident',
      label: 'Développe avec l\'identité',
      promptHtml: diffProdHtml(a, n),
      text: 'Quelle est la forme développée et réduite ?',
      hint: 'Identité : ' + M('(a − b)(a + b) = a² − b²') + '. Ici a = ' + M(A) + ' et b = ' + n + '.',
      steps: [
        'Identité : ' + M('(a − b)(a + b) = a² − b²') + '.',
        'On pose a = ' + M(A) + ' et b = ' + n + '.',
        'a² = ' + M(renderPolyHtml({ 2: a * a })) + ' et b² = ' + (n * n) + '.',
        'Les termes du milieu, +ab et −ab, s\'annulent.',
        'On obtient ' + M(renderPolyHtml(result)) + '.'
      ],
      correct: { html: M(renderPolyHtml(result)), key: key(result) },
      distractors: cands,
      sig: 'diffdev|' + a + '|' + n
    });
  }

  function qSquareFac(level, kind) {
    const n = randInt(1, level === 1 ? 6 : (kind === 'coef' ? 5 : 9));
    const a = kind === 'coef' ? pick([2, 3]) : 1;
    if (gcd(a, n) !== 1) return null;
    const sign = kind === 'diff' ? -1 : 1;
    const signChar = sign === 1 ? '+' : '−';
    const expanded = squarePoly(a, n, sign);
    const correctInner = squareHtml(a, n, signChar);
    const cands = [];

    const other = squareHtml(a, n, sign === 1 ? '−' : '+');
    cands.push({
      html: M(other),
      key: key(squarePoly(a, n, -sign)),
      allowEquivalent: false,
      why: 'Regarde le signe du terme du milieu pour choisir (a + b)² ou (a − b)².'
    });
    cands.push({
      html: M(diffProdHtml(a, n)),
      key: key(clean({ 2: a * a, 0: -(n * n) })),
      allowEquivalent: false,
      why: 'Une différence de carrés n\'a que deux termes. Ici il y en a trois : c\'est un carré.'
    });
    cands.push({
      html: M(squareHtml(a, n * n, signChar)),
      key: key(squarePoly(a, n * n, sign)),
      allowEquivalent: false,
      why: 'b est la racine du dernier terme, pas le dernier terme lui-même. ' + (n * n) + ' = ' + n + '², donc b = ' + n + '.'
    });
    cands.push({
      html: M('(' + axHtml(a * a) + ' ' + signChar + ' ' + n + ')<sup>2</sup>'),
      key: key(squarePoly(a * a, n, sign)),
      allowEquivalent: false,
      why: 'a est la racine du terme en x². La racine de ' + (a * a) + 'x² est ' + (a === 1 ? 'x' : a + 'x') + '.'
    });
    if (sign === 1) {
      cands.push({
        html: M(linHtml(n) + linHtml(n + 1 > 12 ? 1 : n + 2)),
        key: 'other',
        allowEquivalent: false,
        why: 'Pour un carré parfait, les deux parenthèses sont identiques.'
      });
    }

    const A = a === 1 ? 'x' : a + 'x';
    const midWord = sign === 1 ? 'positif' : 'négatif';
    const steps = [
      'Trois termes, le premier et le dernier sont des carrés : on pense à (a ± b)².',
      'a² = ' + M(renderPolyHtml({ 2: a * a })) + ', donc a = ' + M(A) + '.',
      'b² = ' + (n * n) + ', donc b = ' + n + ' (on prend b positif).',
      'Le terme du milieu est ' + midWord + ' et vaut bien 2ab = ' + (2 * a * n) + '. C\'est (a ' + signChar + ' b)².',
      'D\'où ' + M(correctInner) + '.'
    ];

    return assemble({
      tag: 'Identité',
      family: 'ident',
      label: 'Factorise avec l\'identité',
      promptHtml: renderPolyHtml(expanded),
      text: 'Quelle est la forme factorisée ?',
      hint: 'Trois termes ? Vérifie si le premier et le dernier sont des carrés, et si le milieu est le double produit 2ab.',
      steps,
      correct: { html: M(correctInner), key: key(expanded) },
      distractors: cands,
      sig: 'sqfac|' + a + '|' + n + '|' + sign
    });
  }

  function qDiffFac(level, coef) {
    const n = randInt(1, level === 1 ? 8 : (coef ? 6 : 12));
    const a = coef ? pick([2, 3, 4]) : 1;
    if (a === 4) {
      /* 16x² − n², garder n impair pour gcd */
    }
    if (gcd(a, n) !== 1) return null;
    const expanded = clean({ 2: a * a, 0: -(n * n) });
    const correct = diffProdHtml(a, n);
    const cands = [];
    cands.push({
      html: M(squareHtml(a, n, '−')),
      key: key(squarePoly(a, n, -1)),
      allowEquivalent: false,
      why: '(a − b)² = a² − 2ab + b² a trois termes. Ici il n\'y a pas de terme en x.'
    });
    cands.push({
      html: M(squareHtml(a, n, '+')),
      key: key(squarePoly(a, n, 1)),
      allowEquivalent: false,
      why: 'Un carré d\'une somme donne trois termes positifs, pas une différence de carrés.'
    });
    cands.push({
      html: M('(' + axHtml(a) + ' − ' + (n * n) + ')(' + axHtml(a) + ' + 1)'),
      key: 'diff-wrong-' + a + '-' + n,
      allowEquivalent: false,
      why: 'On prend la racine de chaque carré. La racine de ' + (n * n) + ' est ' + n + ', pas ' + (n * n) + '.'
    });
    cands.push({
      html: M('(' + axHtml(a) + ' − ' + n + ')<sup>2</sup>'),
      key: key(squarePoly(a, n, -1)),
      allowEquivalent: false,
      why: 'Ne mets pas le carré sur une seule parenthèse. a² − b² = (a − b)(a + b).'
    });

    const A = a === 1 ? 'x' : a + 'x';
    return assemble({
      tag: 'Identité',
      family: 'ident',
      label: 'Factorise avec l\'identité',
      promptHtml: renderPolyHtml(expanded),
      text: 'Quelle est la forme factorisée ?',
      hint: 'Deux termes, un moins, et les deux sont des carrés : c\'est a² − b² = (a − b)(a + b).',
      steps: [
        'Il n\'y a que deux termes, séparés par un moins, et chacun est un carré.',
        'Identité : ' + M('a² − b² = (a − b)(a + b)') + '.',
        'a² = ' + M(renderPolyHtml({ 2: a * a })) + ', donc a = ' + M(A) + '.',
        'b² = ' + (n * n) + ', donc b = ' + n + '.',
        'D\'où ' + M(correct) + '.'
      ],
      correct: { html: M(correct), key: key(expanded) },
      distractors: cands,
      sig: 'difffac|' + a + '|' + n
    });
  }

  /* ---------- Double distributivité ---------- */
  function qDouble(level) {
    let p = 0;
    let q = 0;
    let ok = false;
    const span = level >= 3 ? 8 : 6;
    for (let i = 0; i < 40; i++) {
      p = randInt(-span, span);
      q = randInt(-span, span);
      if (p === 0 || q === 0 || p === q || p === -q) continue;
      if (p > q) { const t = p; p = q; q = t; }
      ok = true;
      break;
    }
    if (!ok) return null;
    const result = clean({ 2: 1, 1: p + q, 0: p * q });
    const cands = [];
    pushPoly(cands, { 2: 1, 0: p * q }, 'Il manque le terme du milieu. Chaque terme de la première parenthèse multiplie chaque terme de la seconde.');
    pushPoly(cands, { 2: 1, 1: p + q, 0: p + q }, 'Le dernier terme est le produit des deux nombres, pas leur somme.');
    pushPoly(cands, { 2: 1, 1: p * q, 0: p + q }, 'Somme et produit ont été échangés : le milieu est (a + b)x, le dernier est a × b.');
    pushPoly(cands, { 2: 1, 1: p + q, 0: -(p * q) }, 'Revérifie le signe du produit des deux nombres.');
    pushPoly(cands, { 2: 1, 1: -(p + q), 0: p * q }, 'Revérifie le signe de la somme des deux nombres, c\'est le coefficient de x.');

    const terms = [
      { pow: 2, coef: 1 },
      { pow: 1, coef: q },
      { pow: 1, coef: p },
      { pow: 0, coef: p * q }
    ];
    const steps = [
      'Double distributivité : chaque terme de la première parenthèse multiplie chaque terme de la seconde.',
      M('x × x') + ' = ' + M('x<sup>2</sup>') + ', '
        + M('x × ' + parenCoef(q)) + ' = ' + M(renderPolyHtml(clean({ 1: q }))) + ', '
        + M(parenCoef(p) + ' × x') + ' = ' + M(renderPolyHtml(clean({ 1: p }))) + ', '
        + M(parenCoef(p) + ' × ' + parenCoef(q)) + ' = ' + M(coefText(p * q)) + '.'
    ].concat(reduceSteps(terms, M(renderPolyHtml(result))));

    return assemble({
      tag: 'Double distributivité',
      family: 'ident',
      label: 'Développe et réduis',
      promptHtml: linHtml(p) + linHtml(q),
      text: 'Développe, puis réduis les termes en x.',
      hint: 'x multiplie les deux termes de la deuxième parenthèse, puis le nombre aussi. Ensuite on regroupe les x.',
      steps,
      correct: { html: M(renderPolyHtml(result)), key: key(result) },
      distractors: cands,
      sig: 'dbl|' + p + '|' + q
    });
  }

  /* ---------- Compléter ---------- */
  const BLANK = '<span class="blank">□</span>';

  function qFillDev(level, mode) {
    const kMag = randInt(2, level === 1 ? 5 : 7);
    const k = mode === 'sign' ? -kMag : kMag;
    const a = mode === 'sign' || level >= 2 ? pick([1, 2, 3]) : pick([1, 1, 2]);
    const bAbs = randInt(1, level === 1 ? 6 : 8);
    const b = mode === 'sign' ? -bAbs : bAbs;
    const inside = clean({ 1: a, 0: b });
    const left = factoredHtml(k, 0, inside);
    let answer;
    let prompt;
    let proof;
    let steps;
    if (mode === 'xcoef' || mode === 'sign') {
      answer = k * a;
      const cst = k * b;
      const cstHtml = cst < 0 ? ' − ' + Math.abs(cst) : ' + ' + cst;
      prompt = left + ' = ' + BLANK + '<i>x</i>' + cstHtml;
      proof = (n) => n === k * a;
      steps = devSteps(k, inside, scale(k, inside)).concat([
        'Le coefficient de x est ' + coefText(answer) + '.'
      ]);
    } else {
      answer = k * b;
      const xh = renderPolyHtml(clean({ 1: k * a }));
      prompt = left + ' = ' + xh + ' + ' + BLANK;
      proof = (n) => n === k * b;
      steps = devSteps(k, inside, scale(k, inside)).concat([
        'Le nombre qui manque est ' + answer + '.'
      ]);
    }
    if (answer === 0) return null;
    return finishNum({
      tag: mode === 'sign' ? 'Développer' : 'Développer',
      family: 'develop',
      label: 'Complète',
      promptHtml: prompt,
      text: mode === 'sign'
        ? 'Quel nombre entier remplace □ ? Le signe compte : −6 n\'est pas 6.'
        : 'Quel nombre entier remplace le carré □ ?',
      hint: mode === 'sign'
        ? 'Calcule ' + M(coefText(k) + ' × ' + parenCoef(a)) + ' pour le coefficient de x. Attention au signe.'
        : 'Le carré est le produit du facteur par le terme qu\'il multiplie.',
      steps,
      answer,
      proof,
      sig: 'filldev|' + mode + '|' + k + '|' + a + '|' + b
    });
  }

  function qFillRed() {
    const x1 = randInt(2, 8);
    const x2 = randInt(1, 6) * pick([1, -1]);
    const c1 = randInt(1, 7);
    const c2 = randInt(1, 7) * pick([1, -1]);
    const x = x1 + x2;
    const c = c1 + c2;
    if (x === 0 || c === 0) return null;
    const variant = pick(['x', 'c']);
    const raw = termHtml(x1, 1, true) + termHtml(c1, 0, false) + termHtml(x2, 1, false) + termHtml(c2, 0, false);
    let prompt;
    let answer;
    let proof;
    if (variant === 'x') {
      answer = x;
      const cst = c < 0 ? ' − ' + Math.abs(c) : ' + ' + c;
      prompt = raw + ' = ' + BLANK + '<i>x</i>' + cst;
      proof = (n) => n === x1 + x2;
    } else {
      answer = c;
      if (c < 0) {
        prompt = raw + ' = ' + renderPolyHtml(clean({ 1: x })) + ' − ' + BLANK;
        answer = Math.abs(c);
        proof = (n) => n === Math.abs(c1 + c2);
      } else {
        prompt = raw + ' = ' + renderPolyHtml(clean({ 1: x })) + ' + ' + BLANK;
        proof = (n) => n === c1 + c2;
      }
    }
    const terms = [
      { pow: 1, coef: x1 },
      { pow: 0, coef: c1 },
      { pow: 1, coef: x2 },
      { pow: 0, coef: c2 }
    ];
    return finishNum({
      tag: 'Réduire',
      family: 'reduce',
      label: 'Complète',
      promptHtml: prompt,
      text: 'Quel nombre entier remplace le carré □ ?',
      hint: 'Regroupe d\'abord les termes en x, puis les nombres, en suivant les signes.',
      steps: reduceSteps(terms, M(renderPolyHtml(termsToPoly(terms)))),
      answer,
      proof,
      sig: 'fillred|' + variant + '|' + x1 + '|' + x2 + '|' + c1 + '|' + c2
    });
  }

  function qFillFac(level, withX) {
    const p = withX ? 1 : 0;
    const k = pick(level === 1 ? [4, 6, 6, 8, 9] : [4, 6, 8, 6, 9, 12]);
    let a = 1;
    let b = 1;
    for (let i = 0; i < 30; i++) {
      a = withX ? pick([1, 1, 2]) : pick([1, 1, 2, 3]);
      b = randInt(1, 6);
      if (gcd(a, b) === 1) break;
    }
    if (gcd(a, b) !== 1) return null;
    const inside = clean({ 1: a, 0: b });
    const expanded = expandOutside(k, p, inside);
    if (Math.max.apply(null, Object.values(expanded).map(Math.abs)) > 80) return null;
    const variant = pick(['k', 'b']);
    const left = renderPolyHtml(expanded);
    let prompt;
    let answer;
    let proof;
    if (variant === 'k') {
      answer = k;
      const xp = p === 1 ? '<i>x</i>' : '';
      prompt = left + ' = ' + BLANK + xp + '(' + renderPolyHtml(inside) + ')';
      proof = (n) => n === k;
    } else {
      answer = b;
      const out = outsideHtml(k, p);
      const xin = a === 1 ? '<i>x</i>' : a + '<i>x</i>';
      prompt = left + ' = ' + out + '(' + xin + ' + ' + BLANK + ')';
      proof = (n) => n === b;
    }
    return finishNum({
      tag: 'Factoriser',
      family: 'factor',
      label: 'Complète la factorisation',
      promptHtml: prompt,
      text: 'Quel nombre entier remplace le carré □ ?',
      hint: variant === 'k'
        ? 'Le carré est le plus grand nombre qui divise tous les coefficients' + (p ? ', et le x est déjà sorti.' : '.')
        : 'Divise le terme constant de l\'expression de départ par le facteur déjà écrit devant.',
      steps: [
        'Forme factorisée attendue : ' + M(factoredHtml(k, p, inside)) + '.',
        'Le nombre manquant est ' + answer + '.',
        'Vérifie en développant : on retrouve ' + M(left) + '.'
      ],
      answer,
      proof,
      sig: 'fillfac|' + variant + '|' + k + '|' + p + '|' + a + '|' + b
    });
  }

  function qFillId(level, coef) {
    const n = randInt(2, coef ? 5 : (level === 1 ? 6 : 9));
    const a = coef ? pick([2, 3]) : 1;
    if (gcd(a, n) !== 1) return null;
    const kind = pick(['sum', 'diff', 'gaps']);
    let prompt;
    let answer;
    let proof;
    let hint;
    let steps;
    if (kind === 'gaps') {
      answer = n * n;
      prompt = diffProdHtml(a, n) + ' = ' + renderPolyHtml({ 2: a * a }) + ' − ' + BLANK;
      proof = (nAns) => nAns === n * n;
      hint = 'Identité (a − b)(a + b) = a² − b². Le carré est b².';
      steps = [
        'Identité : (a − b)(a + b) = a² − b².',
        'b = ' + n + ', donc b² = ' + n + ' × ' + n + ' = ' + answer + '.',
        'On obtient ' + M(renderPolyHtml(clean({ 2: a * a, 0: -answer }))) + '.'
      ];
    } else if (kind === 'diff') {
      answer = 2 * a * n;
      prompt = squareHtml(a, n, '−') + ' = ' + renderPolyHtml({ 2: a * a }) + ' − ' + BLANK + '<i>x</i> + ' + (n * n);
      proof = (nAns) => nAns === 2 * a * n;
      hint = 'Dans (a − b)², le terme du milieu est 2ab. Le carré demande la valeur de 2ab, sans le signe (il est déjà écrit).';
      steps = [
        'Identité : (a − b)² = a² − 2ab + b².',
        '2ab = 2 × ' + a + ' × ' + n + ' = ' + answer + '.',
        'On obtient ' + M(renderPolyHtml(squarePoly(a, n, -1))) + '.'
      ];
    } else {
      answer = 2 * a * n;
      prompt = squareHtml(a, n, '+') + ' = ' + renderPolyHtml({ 2: a * a }) + ' + ' + BLANK + '<i>x</i> + ' + (n * n);
      proof = (nAns) => nAns === 2 * a * n;
      hint = 'Dans (a + b)², le terme du milieu est le double produit 2ab.';
      steps = [
        'Identité : (a + b)² = a² + 2ab + b².',
        '2ab = 2 × ' + a + ' × ' + n + ' = ' + answer + '.',
        'On obtient ' + M(renderPolyHtml(squarePoly(a, n, 1))) + '.'
      ];
    }
    return finishNum({
      tag: 'Identité',
      family: 'ident',
      label: 'Complète',
      promptHtml: prompt,
      text: 'Quel nombre entier remplace le carré □ ?',
      hint,
      steps,
      answer,
      proof,
      sig: 'fillid|' + kind + '|' + a + '|' + n
    });
  }

  function plan(theme, level) {
    if (theme === 'develop') {
      if (level === 1) return ['dev+', 'dev+', 'dev-', 'dev+', 'red', 'red', 'fillDev', 'fillDev', 'fillRed', 'dev-'];
      if (level === 2) return ['dev-', 'sum+', 'sum-', 'sum+', 'red', 'fillDev', 'fillSign', 'dev+', 'sum-', 'fillRed'];
      return ['sum-', 'sum-', 'dev-', 'sum+', 'red2', 'fillSign', 'fillDev', 'sum-', 'red2', 'dev-'];
    }
    if (theme === 'factor') {
      if (level === 1) return ['fac', 'fac', 'fac', 'facTrap', 'fac', 'fillFac', 'fillFac', 'fac', 'facTrap', 'fillFac'];
      if (level === 2) return ['fac', 'facX', 'facX', 'facNeg', 'facTrap', 'fillFac', 'fillFacX', 'facX', 'facNeg', 'fillFac'];
      return ['facX', 'facX', 'facNeg', 'facTrap', 'facX', 'fillFacX', 'fac', 'facNeg', 'fillFacX', 'facX'];
    }
    if (theme === 'ident') {
      if (level === 1) return ['sqSum', 'sqDiff', 'diffSq', 'facSq', 'facDiff', 'facSq', 'fillId', 'sqSum', 'diffSq', 'fillId'];
      if (level === 2) return ['sqSum', 'sqDiff', 'diffSq', 'facSq', 'facDiff', 'fillId', 'sqDiff', 'diffSq', 'facDiff', 'fillId'];
      return ['sqA', 'diffA', 'dbl', 'facSqA', 'facDiffA', 'fillIdA', 'dbl', 'facSqA', 'sqA', 'fillId'];
    }
    if (level === 1) return ['dev+', 'fac', 'dev-', 'fac', 'red', 'fillDev', 'facTrap', 'fillFac', 'dev+', 'fac'];
    if (level === 2) return ['sum-', 'facX', 'dev-', 'fac', 'red', 'fillDev', 'facNeg', 'sum+', 'fillFac', 'facX'];
    return ['sum-', 'facX', 'sqSum', 'facSq', 'red2', 'fillDev', 'diffSq', 'sum-', 'facNeg', 'fillFac'];
  }

  function make(type, level) {
    switch (type) {
      case 'dev+': return qDev(level, 'pos');
      case 'dev-': return qDev(level, 'neg');
      case 'sum+': return qSum(level, '+');
      case 'sum-': return qSum(level, '−');
      case 'red': return qRed(level, false);
      case 'red2': return qRed(level, true);
      case 'fillDev': return qFillDev(level, pick(['const', 'xcoef']));
      case 'fillSign': return qFillDev(level, 'sign');
      case 'fillRed': return qFillRed();
      case 'fac':
      case 'facTrap': return qFac(level, 'plain');
      case 'facX': return qFac(level, 'x');
      case 'facNeg': return qFac(level, 'neg');
      case 'fillFac': return qFillFac(level, false);
      case 'fillFacX': return qFillFac(level, true);
      case 'sqSum': return qSquareDev(level, 'sum');
      case 'sqDiff': return qSquareDev(level, 'diff');
      case 'sqA': return qSquareDev(level, 'coef');
      case 'diffSq': return qDiffDev(level, false);
      case 'diffA': return qDiffDev(level, true);
      case 'facSq': return qSquareFac(level, 'sum');
      case 'facSqDiff': return qSquareFac(level, 'diff');
      case 'facSqA': return qSquareFac(level, Math.random() < 0.5 ? 'coef' : 'diff');
      case 'facDiff': return qDiffFac(level, false);
      case 'facDiffA': return qDiffFac(level, true);
      case 'dbl': return qDouble(level);
      case 'fillId': return qFillId(level, false);
      case 'fillIdA': return qFillId(level, true);
      default: return null;
    }
  }

  function buildQuestions(theme, level) {
    const types = plan(theme, level);
    const sigs = new Set();
    return types.map((type) => {
      for (let i = 0; i < 60; i++) {
        const q = make(type, level);
        if (q && !sigs.has(q.sig)) {
          sigs.add(q.sig);
          q.type = type;
          return q;
        }
      }
      throw new Error('Génération impossible : ' + type + ' (niveau ' + level + ', thème ' + theme + ')');
    });
  }

  function plain(h) {
    return String(h)
      .replace(/<sup>(\d+)<\/sup>/g, '^$1')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function auditQuestion(q) {
    const blob = JSON.stringify(q);
    if (blob.includes('undefined') || blob.includes('NaN')) {
      throw new Error('NaN/undefined dans ' + q.sig);
    }
    if (!q.hint || !q.steps || q.steps.length < 2) throw new Error('méthode incomplète ' + q.sig);
    if (q.kind === 'qcm') {
      if (q.choices.length !== 4) throw new Error('pas 4 choix ' + q.sig);
      const htmls = q.choices.map((c) => c.html);
      if (new Set(htmls).size !== 4) throw new Error('choix dupliqués ' + q.sig);
      const oks = q.choices.filter((c) => c.ok);
      if (oks.length !== 1) throw new Error('pas une seule bonne réponse ' + q.sig);
      if (q.choices[q.correctIndex] !== oks[0]) throw new Error('index ' + q.sig);
      q.choices.forEach((c) => {
        if (!c.ok && !c.why) throw new Error('pas de pourquoi ' + q.sig);
        if (c.ok && c.key !== q.answerKey) throw new Error('clé correcte ' + q.sig);
        if (!c.ok && c.allowEquivalent && c.key !== q.answerKey) throw new Error('équivalent faux ' + q.sig);
        if (!c.ok && !c.allowEquivalent && c.key === q.answerKey) throw new Error('mauvaise réponse équivalente ' + q.sig);
      });
    } else if (q.kind === 'num') {
      if (!q.proof(q.answer) || q.proof(q.answer + 1) || q.proof(q.answer - 1)) {
        throw new Error('preuve ' + q.sig);
      }
      if (!q.promptHtml.includes('blank')) throw new Error('pas de trou ' + q.sig);
    } else {
      throw new Error('kind ' + q.kind);
    }
  }

  function selfTest() {
    const themes = ['develop', 'factor', 'mix', 'ident'];
    let n = 0;
    themes.forEach((theme) => {
      [1, 2, 3].forEach((level) => {
        for (let g = 0; g < 25; g++) {
          const qs = buildQuestions(theme, level);
          if (qs.length !== QUESTIONS_PER_GAME) throw new Error('longueur');
          const sigs = new Set();
          qs.forEach((q) => {
            if (sigs.has(q.sig)) throw new Error('doublon ' + q.sig);
            sigs.add(q.sig);
            auditQuestion(q);
            n++;
          });
        }
      });
    });
    const samples = [];
    ['dev+', 'dev-', 'sum-', 'red', 'red2', 'fac', 'facX', 'facNeg', 'sqSum', 'sqDiff', 'diffSq', 'facSq', 'facDiff', 'dbl', 'fillDev', 'fillSign', 'fillFac', 'fillId'].forEach((type) => {
      const q = make(type, type === 'sqA' ? 3 : 2) || make(type, 3);
      if (!q) throw new Error('échantillon vide ' + type);
      auditQuestion(q);
      const good = q.kind === 'qcm' ? plain(q.choices[q.correctIndex].html) : String(q.answer);
      samples.push(type + ' | ' + plain(q.promptHtml) + '  →  ' + good);
    });
    console.log('OK ' + n + ' questions');
    samples.forEach((s) => console.log(s));
    return n;
  }

  return {
    QUESTIONS_PER_GAME,
    buildQuestions,
    selfTest,
    plain
  };
});
