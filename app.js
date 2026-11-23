/* =========================================================
   Volumia — le défi des volumes (sphère, cylindre, pyramide, cône)
   Jeu 100% statique : aucune dépendance, aucun build.
   ========================================================= */

(() => {
'use strict';

/* ---------------------------------------------------------
   Outils
   --------------------------------------------------------- */
const PI = Math.PI;
const QUESTIONS_PER_GAME = 10;

const $ = (id) => document.getElementById(id);
const randInt = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/** Formate un nombre à la française : 1 436,8 */
function fmt(x, decimals = 1) {
  return x.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}
/** Formate en supprimant les décimales inutiles : 7,5 ou 7 */
function fmtAuto(x) {
  return x.toLocaleString('fr-FR', { maximumFractionDigits: 3 });
}
/** Arrondi à n décimales */
const round = (x, n = 1) => Math.round(x * 10 ** n) / 10 ** n;

/** Lit la saisie de l'élève : accepte la virgule, les espaces, "cm3"… */
function parseAnswer(raw) {
  const cleaned = String(raw)
    .replace(/\s|\u00a0|\u202f/g, '')
    .replace(',', '.')
    .replace(/[^0-9.\-]/g, '');
  if (cleaned === '' || cleaned === '-' || cleaned === '.') return null;
  const v = Number(cleaned);
  return Number.isFinite(v) ? v : null;
}

/* ---------------------------------------------------------
   Figures SVG
   --------------------------------------------------------- */
const DEFS = `<defs>
  <linearGradient id="gradShape" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="#8e7bff" stop-opacity=".85"/>
    <stop offset="100%" stop-color="#00d2d3" stop-opacity=".5"/>
  </linearGradient>
</defs>`;

const FIG = {
  sphere({ radiusLabel, diameterLabel }) {
    const dim = diameterLabel
      ? `<line x1="38" y1="100" x2="182" y2="100" class="fig-line"/>
         <text x="88" y="92" class="fig-label">${diameterLabel}</text>`
      : `<line x1="110" y1="100" x2="182" y2="100" class="fig-line"/>
         <text x="132" y="92" class="fig-label">${radiusLabel}</text>`;
    return `<svg viewBox="0 0 240 205" role="img" aria-label="Sphère">${DEFS}
      <circle cx="110" cy="100" r="72" class="fig-shape"/>
      <ellipse cx="110" cy="100" rx="72" ry="20" class="fig-dash"/>
      ${dim}
      <circle cx="110" cy="100" r="3.5" fill="#ffd86b"/>
    </svg>`;
  },

  cylinder({ radiusLabel, diameterLabel, heightLabel }) {
    const top = diameterLabel
      ? `<line x1="42" y1="48" x2="158" y2="48" class="fig-line"/>
         <text x="78" y="36" class="fig-label">${diameterLabel}</text>`
      : `<line x1="100" y1="48" x2="158" y2="48" class="fig-line"/>
         <text x="118" y="36" class="fig-label">${radiusLabel}</text>`;
    return `<svg viewBox="0 0 268 215" role="img" aria-label="Cylindre">${DEFS}
      <path d="M42,48 L42,168 A58,18 0 0 0 158,168 L158,48 Z" class="fig-shape"/>
      <ellipse cx="100" cy="48" rx="58" ry="18" class="fig-shape"/>
      <path d="M42,168 A58,18 0 0 1 158,168" class="fig-dash"/>
      ${top}
      <circle cx="100" cy="48" r="3.5" fill="#ffd86b"/>
      <line x1="182" y1="48" x2="182" y2="168" class="fig-line"/>
      <line x1="176" y1="48" x2="188" y2="48" class="fig-line"/>
      <line x1="176" y1="168" x2="188" y2="168" class="fig-line"/>
      <text x="192" y="113" class="fig-label">${heightLabel}</text>
    </svg>`;
  },

  /* Perspective cavalière : traits pleins pour les arêtes visibles,
     pointillés clairs pour les arêtes cachées de la base. */
  pyramid({ baseLabel, base2Label, baseAreaLabel, triHeightLabel, heightLabel, triangular }) {
    if (triangular) {
      return `<svg viewBox="0 0 250 214" role="img" aria-label="Pyramide à base triangulaire">${DEFS}
        <polygon points="48,172 140,172 115,134" class="fig-base"/>
        <polygon points="101,28 48,172 140,172" class="fig-shape"/>
        <path d="M48,172 L115,134 L140,172 M101,28 L115,134" class="fig-hidden"/>
        <line x1="101" y1="28" x2="101" y2="159" class="fig-height"/>
        <path d="M95,153 L107,153 L107,159" class="fig-line" opacity=".85"/>
        <text x="106" y="100" class="fig-label">${heightLabel}</text>
        ${triHeightLabel ? `<line x1="115" y1="134" x2="70" y2="172" class="fig-tri-height"/>
          <path d="M74,164 L80,169 L75,174" class="fig-tri-height" stroke-dasharray="0"/>
          <text x="120" y="126" class="fig-label fig-label-cyan">${triHeightLabel}</text>` : ''}
        <line x1="48" y1="184" x2="140" y2="184" class="fig-line"/>
        <text x="58" y="202" class="fig-label">${baseLabel || ''}</text>
        ${baseAreaLabel ? `<text x="56" y="202" class="fig-label">${baseAreaLabel}</text>` : ''}
      </svg>`;
    }
    return `<svg viewBox="0 0 250 214" role="img" aria-label="Pyramide">${DEFS}
      <polygon points="45,172 150,172 190,138 85,138" class="fig-base"/>
      <polygon points="117,26 45,172 150,172" class="fig-shape"/>
      <polygon points="117,26 150,172 190,138" class="fig-shape" opacity=".72"/>
      <path d="M45,172 L85,138 L190,138 M117,26 L85,138" class="fig-hidden"/>
      <line x1="117" y1="26" x2="117" y2="155" class="fig-height"/>
      <path d="M111,149 L123,149 L123,155" class="fig-line" opacity=".85"/>
      <text x="122" y="98" class="fig-label">${heightLabel}</text>
      <line x1="45" y1="184" x2="150" y2="184" class="fig-line"/>
      <text x="62" y="202" class="fig-label">${baseLabel}</text>
      ${base2Label ? `<text x="168" y="172" class="fig-label">${base2Label}</text>` : ''}
    </svg>`;
  },

  pyramidTri(opts) {
    return FIG.pyramid({ ...opts, triangular: true });
  },

  cone({ radiusLabel, diameterLabel, heightLabel }) {
    const dim = diameterLabel
      ? `<line x1="47" y1="165" x2="163" y2="165" class="fig-line"/>
         <text x="82" y="190" class="fig-label">${diameterLabel}</text>`
      : `<line x1="105" y1="165" x2="163" y2="165" class="fig-line"/>
         <text x="124" y="190" class="fig-label">${radiusLabel}</text>`;
    return `<svg viewBox="0 0 240 205" role="img" aria-label="Cône">${DEFS}
      <path d="M105,30 L47,165 A58,17 0 0 0 163,165 Z" class="fig-shape"/>
      <path d="M47,165 A58,17 0 0 1 163,165" class="fig-hidden"/>
      <line x1="105" y1="30" x2="105" y2="165" class="fig-dash" stroke="#ffd86b"/>
      <path d="M105,153 L117,153 L117,165" class="fig-line" opacity=".8"/>
      <text x="112" y="105" class="fig-label">${heightLabel}</text>
      ${dim}
      <circle cx="105" cy="165" r="3.5" fill="#ffd86b"/>
    </svg>`;
  }
};

/* ---------------------------------------------------------
   Contextes rigolos
   --------------------------------------------------------- */
const CONTEXTS = {
  sphere: ['une boule de pétanque', 'un ballon de handball', 'une bille en verre', 'une balle anti-stress',
           'un globe terrestre miniature', 'une boule de Noël', 'un melon (presque rond !)'],
  cylinder: ['une boîte de conserve', 'un verre cylindrique', 'une bougie', 'un tonneau',
             'une gourde cylindrique', 'un pot de peinture', 'un rouleau de pâte à modeler'],
  pyramid: ['une pyramide en verre', 'une tente pyramidale', 'un presse-papier', 'une maquette de pyramide',
            'le toit pointu d\'une tour', 'une pièce de jeu en bois'],
  cone: ['un cornet de glace', 'un chapeau de fête', 'un entonnoir', 'un cône de chantier',
         'un gobelet conique', 'un sapin en pâte d\'amande'],
  pyramidTri: ['une pièce de jeu en bois', 'un presse-papier en verre', 'une tente à trois faces',
               'un morceau de fromage', 'une maquette en carton', 'un berlingot pyramidal']
};

const SOLID_NAMES = {
  sphere: 'Sphère',
  cylinder: 'Cylindre',
  pyramid: 'Pyramide à base carrée',
  pyramidTri: 'Pyramide à base triangulaire',
  cone: 'Cône'
};

const ALL_SOLIDS = ['sphere', 'cylinder', 'cone', 'pyramid', 'pyramidTri'];

/* ---------------------------------------------------------
   Générateurs de questions
   Chaque générateur renvoie :
   { solid, kind:'num'|'qcm', text, figure, unit, answer, decimals,
     tolGood, tolAlmost, hint, steps[], choices[], correctIndex }
   --------------------------------------------------------- */

function volumeTolerances(v) {
  return { tolGood: Math.max(0.06, Math.abs(v) * 0.0025), tolAlmost: Math.max(1.05, Math.abs(v) * 0.02) };
}
const EXACT_TOL = { tolGood: 0.06, tolAlmost: 0.35 };

/* ---------- SPHÈRE ---------- */
function genSphere(level) {
  const ctx = pick(CONTEXTS.sphere);

  if (level === 1) {
    const r = randInt(2, 10);
    const u = 'cm';
    const V = (4 / 3) * PI * r ** 3;
    return {
      solid: 'sphere', kind: 'num',
      figure: FIG.sphere({ radiusLabel: `r = ${r} ${u}` }),
      text: `On assimile <b>${ctx}</b> à une sphère de rayon <span class="hl">r = ${r} ${u}</span>.<br>Quel est son volume, arrondi au dixième&nbsp;?`,
      unit: 'cm³', answer: V, decimals: 1, ...volumeTolerances(V),
      hint: `Formule : <span class="formula">V = 4/3 × π × r³</span><br>Calcule d'abord r³ = ${r} × ${r} × ${r} = ${r ** 3}.`,
      steps: [
        `Formule : <span class="formula">V = 4/3 × π × r³</span>`,
        `On remplace : V = 4/3 × π × ${r}³ = 4/3 × π × ${r ** 3}`,
        `Résultat : <span class="final">V ≈ ${fmt(V, 1)} cm³</span>`
      ]
    };
  }

  if (level === 2) {
    const d = randInt(5, 30);
    const r = d / 2;
    const V = (4 / 3) * PI * r ** 3;
    return {
      solid: 'sphere', kind: 'num',
      figure: FIG.sphere({ diameterLabel: `d = ${fmtAuto(d)} cm` }),
      text: `<b>${ctx.charAt(0).toUpperCase() + ctx.slice(1)}</b> a la forme d'une sphère de <span class="hl">diamètre d = ${fmtAuto(d)} cm</span>.<br>Calcule son volume, arrondi au dixième.`,
      unit: 'cm³', answer: V, decimals: 1, ...volumeTolerances(V),
      hint: `Attention, c'est le <b>diamètre</b> ! D'abord r = d ÷ 2 = ${fmtAuto(r)} cm, puis <span class="formula">V = 4/3 × π × r³</span>.`,
      steps: [
        `Le diamètre vaut ${fmtAuto(d)} cm, donc le rayon vaut r = ${fmtAuto(d)} ÷ 2 = <b>${fmtAuto(r)} cm</b>`,
        `Formule : <span class="formula">V = 4/3 × π × r³</span>`,
        `V = 4/3 × π × ${fmtAuto(r)}³ = 4/3 × π × ${fmtAuto(round(r ** 3, 3))}`,
        `Résultat : <span class="final">V ≈ ${fmt(V, 1)} cm³</span>`
      ]
    };
  }

  // Niveau 3
  const variant = pick(['half', 'mm', 'inverse']);

  if (variant === 'half') {
    const r = randInt(3, 12);
    const V = 0.5 * (4 / 3) * PI * r ** 3;
    return {
      solid: 'sphere', kind: 'num',
      figure: FIG.sphere({ radiusLabel: `r = ${r} cm` }),
      text: `Un saladier a la forme d'une <b>demi-boule</b> de rayon <span class="hl">r = ${r} cm</span>.<br>Quel volume peut-il contenir, arrondi au dixième de cm³&nbsp;?`,
      unit: 'cm³', answer: V, decimals: 1, ...volumeTolerances(V),
      hint: `Calcule le volume de la boule entière, puis <b>divise par 2</b>.`,
      steps: [
        `Volume de la boule entière : <span class="formula">V = 4/3 × π × ${r}³</span> = 4/3 × π × ${r ** 3} ≈ ${fmt((4 / 3) * PI * r ** 3, 1)} cm³`,
        `Une demi-boule, c'est la moitié : V ÷ 2`,
        `Résultat : <span class="final">V ≈ ${fmt(V, 1)} cm³</span>`
      ]
    };
  }

  if (variant === 'mm') {
    const rmm = randInt(2, 9) * 10 + pick([0, 5]);
    const rcm = rmm / 10;
    const V = (4 / 3) * PI * rcm ** 3;
    return {
      solid: 'sphere', kind: 'num',
      figure: FIG.sphere({ radiusLabel: `r = ${fmtAuto(rmm)} mm` }),
      text: `Une bille est une sphère de rayon <span class="hl">r = ${fmtAuto(rmm)} mm</span>.<br>Donne son volume <b>en cm³</b>, arrondi au dixième.`,
      unit: 'cm³', answer: V, decimals: 1, ...volumeTolerances(V),
      hint: `Convertis d'abord : 10 mm = 1 cm, donc r = ${fmtAuto(rmm)} ÷ 10 = ${fmtAuto(rcm)} cm.`,
      steps: [
        `Conversion : r = ${fmtAuto(rmm)} mm = <b>${fmtAuto(rcm)} cm</b> (on divise par 10)`,
        `Formule : <span class="formula">V = 4/3 × π × r³</span>`,
        `V = 4/3 × π × ${fmtAuto(rcm)}³ = 4/3 × π × ${fmtAuto(round(rcm ** 3, 3))}`,
        `Résultat : <span class="final">V ≈ ${fmt(V, 1)} cm³</span>`
      ]
    };
  }

  const r = randInt(2, 12);
  const V = round((4 / 3) * PI * r ** 3, 1);
  return {
    solid: 'sphere', kind: 'num',
    figure: FIG.sphere({ radiusLabel: 'r = ?' }),
    text: `Une sphère a un volume de <span class="hl">${fmt(V, 1)} cm³</span>.<br>Quel est son <b>rayon</b>, en cm&nbsp;?`,
    unit: 'cm', answer: r, decimals: 0, ...EXACT_TOL,
    hint: `Pars de V = 4/3 × π × r³. Donc r³ = (3 × V) ÷ (4 × π), puis prends la racine cubique (touche ∛ ou x^(1/3) de la calculatrice).`,
    steps: [
      `On part de <span class="formula">V = 4/3 × π × r³</span>`,
      `Donc r³ = (3 × V) ÷ (4 × π) = (3 × ${fmt(V, 1)}) ÷ (4 × π) ≈ ${fmtAuto(round(r ** 3, 1))}`,
      `r = ∛${fmtAuto(round(r ** 3, 1))} → <span class="final">r = ${r} cm</span>`
    ]
  };
}

/* ---------- CYLINDRE ---------- */
function genCylinder(level) {
  const ctx = pick(CONTEXTS.cylinder);

  if (level === 1) {
    const r = randInt(2, 10), h = randInt(3, 20);
    const V = PI * r ** 2 * h;
    return {
      solid: 'cylinder', kind: 'num',
      figure: FIG.cylinder({ radiusLabel: `r = ${r} cm`, heightLabel: `h = ${h} cm` }),
      text: `<b>${ctx.charAt(0).toUpperCase() + ctx.slice(1)}</b> est un cylindre de rayon <span class="hl">r = ${r} cm</span> et de hauteur <span class="hl">h = ${h} cm</span>.<br>Calcule son volume, arrondi au dixième.`,
      unit: 'cm³', answer: V, decimals: 1, ...volumeTolerances(V),
      hint: `Formule : <span class="formula">V = π × r² × h</span>. Commence par l'aire du disque : π × ${r}² .`,
      steps: [
        `Formule : <span class="formula">V = π × r² × h</span>`,
        `Aire du disque de base : π × ${r}² = π × ${r ** 2} ≈ ${fmt(PI * r ** 2, 2)} cm²`,
        `V = ${fmt(PI * r ** 2, 2)} × ${h}`,
        `Résultat : <span class="final">V ≈ ${fmt(V, 1)} cm³</span>`
      ]
    };
  }

  if (level === 2) {
    const d = randInt(5, 24), h = randInt(6, 40);
    const r = d / 2;
    const V = PI * r ** 2 * h;
    return {
      solid: 'cylinder', kind: 'num',
      figure: FIG.cylinder({ diameterLabel: `d = ${fmtAuto(d)} cm`, heightLabel: `h = ${h} cm` }),
      text: `<b>${ctx.charAt(0).toUpperCase() + ctx.slice(1)}</b> est un cylindre de <span class="hl">diamètre ${fmtAuto(d)} cm</span> et de <span class="hl">hauteur ${h} cm</span>.<br>Quel est son volume, arrondi au dixième de cm³&nbsp;?`,
      unit: 'cm³', answer: V, decimals: 1, ...volumeTolerances(V),
      hint: `Le diamètre est donné : r = d ÷ 2 = ${fmtAuto(r)} cm. Ensuite <span class="formula">V = π × r² × h</span>.`,
      steps: [
        `Rayon : r = ${fmtAuto(d)} ÷ 2 = <b>${fmtAuto(r)} cm</b>`,
        `Formule : <span class="formula">V = π × r² × h</span>`,
        `V = π × ${fmtAuto(r)}² × ${h} = π × ${fmtAuto(r ** 2)} × ${h}`,
        `Résultat : <span class="final">V ≈ ${fmt(V, 1)} cm³</span>`
      ]
    };
  }

  // Niveau 3
  const variant = pick(['inverse-h', 'liters']);

  if (variant === 'inverse-h') {
    const r = randInt(2, 10), h = randInt(3, 25);
    const V = round(PI * r ** 2 * h, 1);
    return {
      solid: 'cylinder', kind: 'num',
      figure: FIG.cylinder({ radiusLabel: `r = ${r} cm`, heightLabel: 'h = ?' }),
      text: `Un cylindre de rayon <span class="hl">r = ${r} cm</span> a un volume de <span class="hl">${fmt(V, 1)} cm³</span>.<br>Quelle est sa <b>hauteur</b>, en cm&nbsp;?`,
      unit: 'cm', answer: h, decimals: 0, ...EXACT_TOL,
      hint: `V = π × r² × h, donc h = V ÷ (π × r²). Calcule d'abord π × ${r}² ≈ ${fmt(PI * r ** 2, 2)}.`,
      steps: [
        `On part de <span class="formula">V = π × r² × h</span>, donc h = V ÷ (π × r²)`,
        `Aire de base : π × ${r}² ≈ ${fmt(PI * r ** 2, 2)} cm²`,
        `h = ${fmt(V, 1)} ÷ ${fmt(PI * r ** 2, 2)} → <span class="final">h = ${h} cm</span>`
      ]
    };
  }

  const r = randInt(8, 20), h = randInt(15, 45);
  const Vcm = PI * r ** 2 * h;
  const VL = Vcm / 1000;
  return {
    solid: 'cylinder', kind: 'num',
    figure: FIG.cylinder({ radiusLabel: `r = ${r} cm`, heightLabel: `h = ${h} cm` }),
    text: `Un seau cylindrique a un rayon de <span class="hl">${r} cm</span> et une hauteur de <span class="hl">${h} cm</span>.<br>Combien de <b>litres</b> peut-il contenir&nbsp;? (arrondi au dixième de litre)`,
    unit: 'L', answer: VL, decimals: 1, tolGood: Math.max(0.06, VL * 0.003), tolAlmost: Math.max(0.25, VL * 0.02),
    hint: `Calcule d'abord le volume en cm³, puis souviens-toi que <b>1 L = 1 000 cm³</b>.`,
    steps: [
      `Volume : <span class="formula">V = π × r² × h</span> = π × ${r ** 2} × ${h} ≈ ${fmt(Vcm, 1)} cm³`,
      `Conversion : 1 L = 1 000 cm³, donc on divise par 1 000`,
      `Résultat : <span class="final">V ≈ ${fmt(VL, 1)} L</span>`
    ]
  };
}

/* ---------- PYRAMIDE ---------- */

/* ---------- PYRAMIDE À BASE TRIANGULAIRE ---------- */

/** Base triangulaire dont on donne directement l'aire. */
function pyrTriangleArea(ctx) {
  const B = randInt(3, 30) * 2, h = randInt(3, 18);
  const V = (B * h) / 3;
  return {
    solid: 'pyramidTri', kind: 'num',
    figure: FIG.pyramidTri({ baseAreaLabel: `B = ${B} cm²`, heightLabel: `h = ${h} cm` }),
    text: `<b>${ctx.charAt(0).toUpperCase() + ctx.slice(1)}</b> est une pyramide dont la base est un <b>triangle</b> d'aire <span class="hl">B = ${B} cm²</span>, et sa hauteur vaut <span class="hl">h = ${h} cm</span>.<br>Calcule son volume, arrondi au dixième.`,
    unit: 'cm³', answer: V, decimals: 1, ...volumeTolerances(V),
    hint: `La formule est la même quelle que soit la forme de la base : <span class="formula">V = (B × h) ÷ 3</span>, avec B = ${B} cm².`,
    steps: [
      `Peu importe la forme de la base, la formule reste <span class="formula">V = (B × h) ÷ 3</span>`,
      `V = (${B} × ${h}) ÷ 3 = ${fmtAuto(B * h)} ÷ 3`,
      `Résultat : <span class="final">V ≈ ${fmt(V, 1)} cm³</span>`
    ]
  };
}

/** Base triangulaire dont on donne la base et la hauteur du triangle. */
function pyrTriangleBH(ctx) {
  const b = randInt(4, 16), ht = randInt(3, 12), h = randInt(4, 20);
  const B = (b * ht) / 2;
  const V = (B * h) / 3;
  return {
    solid: 'pyramidTri', kind: 'num',
    figure: FIG.pyramidTri({
      baseLabel: `b = ${b} cm`,
      triHeightLabel: `h' = ${ht} cm`,
      heightLabel: `h = ${h} cm`
    }),
    text: `<b>${ctx.charAt(0).toUpperCase() + ctx.slice(1)}</b> a pour base un <b>triangle</b> de base <span class="hl">b = ${b} cm</span> et de hauteur <span class="hl">h' = ${ht} cm</span>. La hauteur de la pyramide est <span class="hl">h = ${h} cm</span>.<br>Quel est son volume, arrondi au dixième&nbsp;?`,
    unit: 'cm³', answer: V, decimals: 1, ...volumeTolerances(V),
    hint: `D'abord l'aire du triangle : B = (b × h') ÷ 2 = (${b} × ${ht}) ÷ 2. Ensuite <span class="formula">V = (B × h) ÷ 3</span>.`,
    steps: [
      `Aire du triangle de base : B = (b × h') ÷ 2 = (${b} × ${ht}) ÷ 2 = <b>${fmtAuto(B)} cm²</b>`,
      `Formule du volume : <span class="formula">V = (B × h) ÷ 3</span>`,
      `V = (${fmtAuto(B)} × ${h}) ÷ 3 = ${fmtAuto(B * h)} ÷ 3`,
      `Résultat : <span class="final">V ≈ ${fmt(V, 1)} cm³</span>`
    ]
  };
}

/** Base triangulaire : on remonte à la hauteur de la pyramide. */
function pyrTriangleInverse() {
  const b = randInt(4, 16), ht = randInt(3, 12), h = randInt(3, 20);
  const B = (b * ht) / 2;
  const V = round((B * h) / 3, 1);
  return {
    solid: 'pyramidTri', kind: 'num',
    figure: FIG.pyramidTri({
      baseLabel: `b = ${b} cm`,
      triHeightLabel: `h' = ${ht} cm`,
      heightLabel: 'h = ?'
    }),
    text: `Une pyramide a pour base un <b>triangle</b> de base <span class="hl">${b} cm</span> et de hauteur <span class="hl">${ht} cm</span>. Son volume est de <span class="hl">${fmt(V, 1)} cm³</span>.<br>Quelle est la <b>hauteur de la pyramide</b>, en cm&nbsp;?`,
    unit: 'cm', answer: h, decimals: 0, ...EXACT_TOL,
    hint: `Calcule l'aire du triangle B = (${b} × ${ht}) ÷ 2, puis utilise h = (3 × V) ÷ B.`,
    steps: [
      `Aire de la base : B = (${b} × ${ht}) ÷ 2 = <b>${fmtAuto(B)} cm²</b>`,
      `De <span class="formula">V = (B × h) ÷ 3</span> on tire h = (3 × V) ÷ B`,
      `h = (3 × ${fmt(V, 1)}) ÷ ${fmtAuto(B)} → <span class="final">h = ${h} cm</span>`
    ]
  };
}

/** Base triangulaire : on remonte à la base b du triangle. */
function pyrTriangleInverseB() {
  const b = randInt(4, 16), ht = randInt(3, 12), h = randInt(3, 18);
  const B = (b * ht) / 2;
  const V = round((B * h) / 3, 1);
  return {
    solid: 'pyramidTri', kind: 'num',
    figure: FIG.pyramidTri({ baseLabel: 'b = ?', triHeightLabel: `h' = ${ht} cm`, heightLabel: `h = ${h} cm` }),
    text: `Une pyramide de hauteur <span class="hl">${h} cm</span> a un volume de <span class="hl">${fmt(V, 1)} cm³</span>. Sa base est un <b>triangle</b> de hauteur <span class="hl">h' = ${ht} cm</span>.<br>Quelle est la <b>base b de ce triangle</b>, en cm&nbsp;?`,
    unit: 'cm', answer: b, decimals: 0, ...EXACT_TOL,
    hint: `Trouve d'abord l'aire de la base : B = (3 × V) ÷ h. Ensuite, de B = (b × h') ÷ 2 on tire b = (2 × B) ÷ h'.`,
    steps: [
      `Aire de la base : B = (3 × V) ÷ h = (3 × ${fmt(V, 1)}) ÷ ${h} = <b>${fmtAuto(B)} cm²</b>`,
      `Dans un triangle, B = (b × h') ÷ 2, donc b = (2 × B) ÷ h'`,
      `b = (2 × ${fmtAuto(B)}) ÷ ${ht} → <span class="final">b = ${b} cm</span>`
    ]
  };
}

/** Base triangulaire, calcul direct en mètres. */
function pyrTriangleMeters() {
  const b = randInt(2, 9), ht = randInt(2, 9), h = randInt(2, 9);
  const B = (b * ht) / 2;
  const V = (B * h) / 3;
  return {
    solid: 'pyramidTri', kind: 'num',
    figure: FIG.pyramidTri({ baseLabel: `b = ${b} m`, triHeightLabel: `h' = ${ht} m`, heightLabel: `h = ${h} m` }),
    text: `Une tente à base triangulaire mesure <span class="hl">${b} m</span> de base et <span class="hl">${ht} m</span> de hauteur au sol, pour une hauteur totale de <span class="hl">${h} m</span>.<br>Quel volume d'air contient-elle, en <b>m³</b> arrondi au dixième&nbsp;?`,
    unit: 'm³', answer: V, decimals: 1, ...volumeTolerances(V),
    hint: `Aire du triangle au sol : B = (${b} × ${ht}) ÷ 2 m², puis <span class="formula">V = (B × h) ÷ 3</span>.`,
    steps: [
      `Aire de la base : B = (${b} × ${ht}) ÷ 2 = <b>${fmtAuto(B)} m²</b>`,
      `V = (${fmtAuto(B)} × ${h}) ÷ 3 = ${fmtAuto(B * h)} ÷ 3`,
      `Résultat : <span class="final">V ≈ ${fmt(V, 1)} m³</span>`
    ]
  };
}

function genPyramidTri(level) {
  const ctx = pick(CONTEXTS.pyramidTri);
  if (level === 1) return Math.random() < 0.55 ? pyrTriangleArea(ctx) : pyrTriangleBH(ctx);
  if (level === 2) return pyrTriangleBH(ctx);
  return pick([pyrTriangleInverse, pyrTriangleInverseB, pyrTriangleMeters])();
}

function genPyramid(level) {
  const ctx = pick(CONTEXTS.pyramid);

  if (level === 1) {
    const a = randInt(3, 12), h = randInt(3, 18);
    const B = a * a;
    const V = (B * h) / 3;
    return {
      solid: 'pyramid', kind: 'num',
      figure: FIG.pyramid({ baseLabel: `a = ${a} cm`, heightLabel: `h = ${h} cm` }),
      text: `<b>${ctx.charAt(0).toUpperCase() + ctx.slice(1)}</b> est une pyramide à base carrée de côté <span class="hl">a = ${a} cm</span> et de hauteur <span class="hl">h = ${h} cm</span>.<br>Calcule son volume, arrondi au dixième.`,
      unit: 'cm³', answer: V, decimals: 1, ...volumeTolerances(V),
      hint: `Aire de la base carrée : B = ${a} × ${a} = ${B} cm². Puis <span class="formula">V = (B × h) ÷ 3</span>.`,
      steps: [
        `Aire de la base : B = a × a = ${a} × ${a} = <b>${B} cm²</b>`,
        `Formule : <span class="formula">V = (B × h) ÷ 3</span>`,
        `V = (${B} × ${h}) ÷ 3 = ${fmtAuto(B * h)} ÷ 3`,
        `Résultat : <span class="final">V ≈ ${fmt(V, 1)} cm³</span>`
      ]
    };
  }

  if (level === 2) {
    const L = randInt(4, 20), l = randInt(3, 15), h = randInt(4, 25);
    const B = L * l;
    const V = (B * h) / 3;
    return {
      solid: 'pyramid', kind: 'num',
      figure: FIG.pyramid({ baseLabel: `L = ${L} cm`, base2Label: `l = ${l} cm`, heightLabel: `h = ${h} cm` }),
      text: `<b>${ctx.charAt(0).toUpperCase() + ctx.slice(1)}</b> est une pyramide dont la base est un rectangle de <span class="hl">${L} cm × ${l} cm</span>, avec une hauteur de <span class="hl">${h} cm</span>.<br>Quel est son volume, arrondi au dixième&nbsp;?`,
      unit: 'cm³', answer: V, decimals: 1, ...volumeTolerances(V),
      hint: `La base est un rectangle : B = L × l = ${L} × ${l} = ${B} cm². Puis <span class="formula">V = (B × h) ÷ 3</span>.`,
      steps: [
        `Aire de la base rectangulaire : B = ${L} × ${l} = <b>${B} cm²</b>`,
        `Formule : <span class="formula">V = (B × h) ÷ 3</span>`,
        `V = (${B} × ${h}) ÷ 3 = ${fmtAuto(B * h)} ÷ 3`,
        `Résultat : <span class="final">V ≈ ${fmt(V, 1)} cm³</span>`
      ]
    };
  }

  // Niveau 3
  const variant = pick(['inverse-h', 'inverse-B', 'meters']);

  if (variant === 'inverse-h') {
    const a = randInt(3, 12), h = randInt(3, 20);
    const B = a * a;
    const V = round((B * h) / 3, 1);
    return {
      solid: 'pyramid', kind: 'num',
      figure: FIG.pyramid({ baseLabel: `a = ${a} cm`, heightLabel: 'h = ?' }),
      text: `Une pyramide à base carrée de côté <span class="hl">${a} cm</span> a un volume de <span class="hl">${fmt(V, 1)} cm³</span>.<br>Quelle est sa <b>hauteur</b>, en cm&nbsp;?`,
      unit: 'cm', answer: h, decimals: 0, ...EXACT_TOL,
      hint: `V = (B × h) ÷ 3 donne h = (3 × V) ÷ B, avec B = ${B} cm².`,
      steps: [
        `Aire de la base : B = ${a} × ${a} = ${B} cm²`,
        `De <span class="formula">V = (B × h) ÷ 3</span> on tire h = (3 × V) ÷ B`,
        `h = (3 × ${fmt(V, 1)}) ÷ ${B} → <span class="final">h = ${h} cm</span>`
      ]
    };
  }

  if (variant === 'inverse-B') {
    // B multiple de 3 : le volume tombe juste, la réponse attendue est exacte.
    const B = randInt(4, 50) * 3, h = randInt(3, 20);
    const V = round((B * h) / 3, 1);
    return {
      solid: 'pyramid', kind: 'num',
      figure: FIG.pyramid({ baseLabel: 'B = ?', heightLabel: `h = ${h} cm` }),
      text: `Une pyramide de hauteur <span class="hl">${h} cm</span> a un volume de <span class="hl">${fmt(V, 1)} cm³</span>.<br>Quelle est l'<b>aire de sa base</b>, en cm²&nbsp;?`,
      unit: 'cm²', answer: B, decimals: 0, ...EXACT_TOL,
      hint: `V = (B × h) ÷ 3, donc B = (3 × V) ÷ h.`,
      steps: [
        `De <span class="formula">V = (B × h) ÷ 3</span> on tire B = (3 × V) ÷ h`,
        `B = (3 × ${fmt(V, 1)}) ÷ ${h}`,
        `Résultat : <span class="final">B = ${B} cm²</span>`
      ]
    };
  }

  const a = randInt(2, 9), h = randInt(2, 9);
  const B = a * a;
  const V = (B * h) / 3;
  return {
    solid: 'pyramid', kind: 'num',
    figure: FIG.pyramid({ baseLabel: `a = ${a} m`, heightLabel: `h = ${h} m` }),
    text: `Le toit d'une tour est une pyramide à base carrée de côté <span class="hl">${a} m</span> et de hauteur <span class="hl">${h} m</span>.<br>Quel est son volume en <b>m³</b>, arrondi au dixième&nbsp;?`,
    unit: 'm³', answer: V, decimals: 1, ...volumeTolerances(V),
    hint: `Même formule, mais en mètres : B = ${a} × ${a} = ${B} m², puis <span class="formula">V = (B × h) ÷ 3</span>.`,
    steps: [
      `Aire de la base : B = ${a} × ${a} = ${B} m²`,
      `V = (${B} × ${h}) ÷ 3 = ${fmtAuto(B * h)} ÷ 3`,
      `Résultat : <span class="final">V ≈ ${fmt(V, 1)} m³</span>`
    ]
  };
}

/* ---------- CÔNE ---------- */
function genCone(level) {
  const ctx = pick(CONTEXTS.cone);

  if (level === 1) {
    const r = randInt(2, 9), h = randInt(4, 20);
    const V = (PI * r ** 2 * h) / 3;
    return {
      solid: 'cone', kind: 'num',
      figure: FIG.cone({ radiusLabel: `r = ${r} cm`, heightLabel: `h = ${h} cm` }),
      text: `<b>${ctx.charAt(0).toUpperCase() + ctx.slice(1)}</b> est un cône de rayon <span class="hl">r = ${r} cm</span> et de hauteur <span class="hl">h = ${h} cm</span>.<br>Calcule son volume, arrondi au dixième.`,
      unit: 'cm³', answer: V, decimals: 1, ...volumeTolerances(V),
      hint: `Formule : <span class="formula">V = (π × r² × h) ÷ 3</span>. N'oublie pas de diviser par 3 !`,
      steps: [
        `Formule : <span class="formula">V = (π × r² × h) ÷ 3</span>`,
        `Aire du disque de base : π × ${r}² ≈ ${fmt(PI * r ** 2, 2)} cm²`,
        `V = (${fmt(PI * r ** 2, 2)} × ${h}) ÷ 3`,
        `Résultat : <span class="final">V ≈ ${fmt(V, 1)} cm³</span>`
      ]
    };
  }

  if (level === 2) {
    const d = randInt(4, 20), h = randInt(5, 30);
    const r = d / 2;
    const V = (PI * r ** 2 * h) / 3;
    return {
      solid: 'cone', kind: 'num',
      figure: FIG.cone({ diameterLabel: `d = ${fmtAuto(d)} cm`, heightLabel: `h = ${h} cm` }),
      text: `<b>${ctx.charAt(0).toUpperCase() + ctx.slice(1)}</b> est un cône de <span class="hl">diamètre ${fmtAuto(d)} cm</span> et de <span class="hl">hauteur ${h} cm</span>.<br>Quel est son volume, arrondi au dixième de cm³&nbsp;?`,
      unit: 'cm³', answer: V, decimals: 1, ...volumeTolerances(V),
      hint: `r = d ÷ 2 = ${fmtAuto(r)} cm, puis <span class="formula">V = (π × r² × h) ÷ 3</span>.`,
      steps: [
        `Rayon : r = ${fmtAuto(d)} ÷ 2 = <b>${fmtAuto(r)} cm</b>`,
        `Formule : <span class="formula">V = (π × r² × h) ÷ 3</span>`,
        `V = (π × ${fmtAuto(r ** 2)} × ${h}) ÷ 3`,
        `Résultat : <span class="final">V ≈ ${fmt(V, 1)} cm³</span>`
      ]
    };
  }

  // Niveau 3
  if (Math.random() < 0.5) {
    const r = randInt(2, 10), h = randInt(3, 24);
    const V = round((PI * r ** 2 * h) / 3, 1);
    return {
      solid: 'cone', kind: 'num',
      figure: FIG.cone({ radiusLabel: `r = ${r} cm`, heightLabel: 'h = ?' }),
      text: `Un cône de rayon <span class="hl">${r} cm</span> a un volume de <span class="hl">${fmt(V, 1)} cm³</span>.<br>Quelle est sa <b>hauteur</b>, en cm&nbsp;?`,
      unit: 'cm', answer: h, decimals: 0, ...EXACT_TOL,
      hint: `De V = (π × r² × h) ÷ 3 on tire h = (3 × V) ÷ (π × r²).`,
      steps: [
        `De <span class="formula">V = (π × r² × h) ÷ 3</span> on tire h = (3 × V) ÷ (π × r²)`,
        `π × ${r}² ≈ ${fmt(PI * r ** 2, 2)}`,
        `h = (3 × ${fmt(V, 1)}) ÷ ${fmt(PI * r ** 2, 2)} → <span class="final">h = ${h} cm</span>`
      ]
    };
  }

  const r = randInt(3, 12), h = randInt(6, 30);
  const Vcyl = PI * r ** 2 * h;
  const V = Vcyl / 3;
  return {
    solid: 'cone', kind: 'num',
    figure: FIG.cone({ radiusLabel: `r = ${r} cm`, heightLabel: `h = ${h} cm` }),
    text: `Un cylindre et un cône ont le même rayon <span class="hl">r = ${r} cm</span> et la même hauteur <span class="hl">h = ${h} cm</span>.<br>Le cylindre a un volume de <b>${fmt(Vcyl, 1)} cm³</b>. Quel est le volume du <b>cône</b>, au dixième&nbsp;?`,
    unit: 'cm³', answer: V, decimals: 1, ...volumeTolerances(V),
    hint: `Le cône, c'est le <b>tiers</b> du cylindre de même base et même hauteur.`,
    steps: [
      `Le cône a un volume 3 fois plus petit que le cylindre de même base et même hauteur`,
      `V = ${fmt(Vcyl, 1)} ÷ 3`,
      `Résultat : <span class="final">V ≈ ${fmt(V, 1)} cm³</span>`
    ]
  };
}

/* ---------- QCM sur les formules (niveau Découverte) ---------- */
function genFormulaQcm(solid) {
  const all = [
    { txt: 'V = 4/3 × π × r³', owner: 'sphere' },
    { txt: 'V = π × r² × h', owner: 'cylinder' },
    { txt: 'V = (B × h) ÷ 3', owner: 'pyramid' },
    { txt: 'V = (π × r² × h) ÷ 3', owner: 'cone' },
    { txt: 'V = 4 × π × r²', owner: 'piege' },
    { txt: 'V = 2 × π × r × h', owner: 'piege' },
    { txt: 'V = B × h', owner: 'piege' }
  ];
  // La pyramide triangulaire partage la formule de la pyramide.
  const owner = solid === 'pyramidTri' ? 'pyramid' : solid;
  const correct = all.find((f) => f.owner === owner);
  const others = all.filter((f) => f.owner !== owner).sort(() => Math.random() - 0.5).slice(0, 3);
  const choices = [correct, ...others].sort(() => Math.random() - 0.5).map((f) => f.txt);
  const names = {
    sphere: 'une sphère (boule)',
    cylinder: 'un cylindre',
    pyramid: 'une pyramide à base carrée',
    pyramidTri: 'une pyramide à base triangulaire',
    cone: 'un cône'
  };

  return {
    solid, kind: 'qcm',
    figure: FIG[solid]({ radiusLabel: 'r', diameterLabel: null, heightLabel: 'h', baseLabel: 'B' }),
    text: `Quelle est la formule du volume d'<b>${names[solid]}</b>&nbsp;?`,
    choices, correctIndex: choices.indexOf(correct.txt),
    hint: `Souviens-toi : la pyramide et le cône se terminent toujours par une division par 3.`,
    steps: [`La bonne formule est <span class="final">${correct.txt}</span>`]
  };
}

const GENERATORS = {
  sphere: genSphere,
  cylinder: genCylinder,
  pyramid: genPyramid,
  pyramidTri: genPyramidTri,
  cone: genCone
};

function buildQuestions(solidChoice, level) {
  const solids = solidChoice === 'mix' ? ALL_SOLIDS : [solidChoice];
  const list = [];
  for (let i = 0; i < QUESTIONS_PER_GAME; i++) {
    const solid = solidChoice === 'mix' ? solids[i % solids.length] : solids[0];
    // Au niveau Découverte, on glisse deux QCM de formules pour ancrer les bases.
    const isQcm = level === 1 && (i === 0 || i === 4);
    list.push(isQcm ? genFormulaQcm(solid) : GENERATORS[solid](level));
  }
  if (solidChoice === 'mix') list.sort(() => Math.random() - 0.5);
  return list;
}

/* ---------------------------------------------------------
   Sons (WebAudio, sans fichier)
   --------------------------------------------------------- */
let audioCtx = null;
let soundOn = localStorage.getItem('volumia:sound') !== 'off';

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

/* ---------------------------------------------------------
   Objectifs, rangs et badges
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
  { xp: 200, ico: '🧭', name: 'Exploratrice' },
  { xp: 500, ico: '📐', name: 'Géomètre' },
  { xp: 1000, ico: '🏛️', name: 'Architecte' },
  { xp: 1800, ico: '🧙', name: 'Maîtresse des volumes' },
  { xp: 3000, ico: '👑', name: 'Légende des volumes' }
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
  { id: 'autonome', ico: '🧠', name: 'En autonomie', desc: 'Une partie entière sans indice' },
  { id: 'champion', ico: '🏆', name: 'Championne', desc: 'Médaille d\'or au niveau Champion' },
  { id: 'touche', ico: '🧊', name: 'Touche-à-tout', desc: 'S\'entraîner sur les 5 solides' },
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
const STATS_KEY = 'volumia:stats';

function loadStats() {
  try {
    return JSON.parse(localStorage.getItem(STATS_KEY)) || {};
  } catch (e) { return {}; }
}
function saveStats(s) {
  try { localStorage.setItem(STATS_KEY, JSON.stringify(s)); } catch (e) { /* stockage indisponible */ }
}
/** Enregistre la partie et renvoie les badges tout juste débloqués. */
function recordGame({ score, good, total, bestStreak, medal, level, hintsUsed, solids }) {
  const s = loadStats();
  s.games = (s.games || 0) + 1;
  s.bestScore = Math.max(s.bestScore || 0, score);
  s.totalGood = (s.totalGood || 0) + good;
  s.totalQ = (s.totalQ || 0) + total;
  s.bestStreak = Math.max(s.bestStreak || 0, bestStreak);
  s.xp = (s.xp || 0) + score;
  s.badges = s.badges || {};
  s.solids = s.solids || {};
  solids.forEach((k) => { s.solids[k] = true; });

  const earned = {
    debut: true,
    bronze: !!medal,
    argent: !!medal && medal.id !== 'bronze',
    or: !!medal && medal.id === 'or',
    sansfaute: good === total,
    serie5: bestStreak >= 5,
    autonome: hintsUsed === 0,
    champion: !!medal && medal.id === 'or' && level === 3,
    touche: ALL_SOLIDS.every((k) => s.solids[k]),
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
    : `<p class="stats-empty">Aucune partie pour l'instant. Lance-toi&nbsp;! 🚀</p>`;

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
  solid: 'mix',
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

/* ---------------------------------------------------------
   Navigation entre écrans
   --------------------------------------------------------- */
function showScreen(name) {
  ['home', 'game', 'end'].forEach((n) => { $(`screen-${n}`).hidden = n !== name; });
  window.scrollTo(0, 0);
}

/* ---------------------------------------------------------
   Déroulé d'une partie
   --------------------------------------------------------- */
function startGame() {
  game.questions = buildQuestions(game.solid, game.level);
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

/** Met à jour la barre d'objectif et fête chaque médaille franchie. */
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

  $('q-tag').textContent = SOLID_NAMES[q.solid];
  $('figure').innerHTML = q.figure;
  $('q-text').innerHTML = q.text;

  $('hint-box').hidden = true;
  $('hint-box').innerHTML = '';
  $('btn-hint').disabled = false;
  $('feedback').hidden = true;
  $('answer-form').hidden = false;

  if (q.kind === 'qcm') {
    $('input-zone').hidden = true;
    $('qcm-zone').hidden = false;
    $('qcm-zone').innerHTML = q.choices
      .map((c, i) => `<button type="button" class="qcm-option" data-i="${i}">${c}</button>`)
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
    $('input-zone').hidden = false;
    $('answer-input').value = '';
    $('answer-unit').textContent = q.unit;
    setTimeout(() => $('answer-input').focus(), 60);
  }
}

/** Compare la réponse de l'élève à la valeur exacte. */
function judge(q, value) {
  const diff = Math.abs(value - q.answer);
  if (diff <= q.tolGood) return 'good';
  if (diff <= q.tolAlmost) return 'almost';
  return 'bad';
}

function submitAnswer() {
  if (game.answered) return;
  const q = game.questions[game.index];
  let verdict, userText;

  if (q.kind === 'qcm') {
    if (game.qcmChoice === null) {
      $('qcm-zone').classList.add('shake');
      setTimeout(() => $('qcm-zone').classList.remove('shake'), 400);
      return;
    }
    verdict = game.qcmChoice === q.correctIndex ? 'good' : 'bad';
    userText = q.choices[game.qcmChoice];
  } else {
    const value = parseAnswer($('answer-input').value);
    if (value === null) {
      $('input-zone').classList.add('shake');
      setTimeout(() => $('input-zone').classList.remove('shake'), 400);
      return;
    }
    verdict = judge(q, value);
    userText = `${fmtAuto(value)} ${q.unit}`;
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

  const solutionText = q.kind === 'qcm'
    ? q.choices[q.correctIndex]
    : `${fmt(q.answer, q.decimals)} ${q.unit}`;

  if (verdict !== 'good') {
    game.mistakes.push({ text: q.text, solution: solutionText, yours: userText });
  }

  showFeedback(verdict, q, userText, solutionText, earned);
}

function showFeedback(verdict, q, userText, solutionText, earned) {
  const fb = $('feedback');
  fb.className = `feedback ${verdict}`;
  fb.hidden = false;

  const titles = {
    good: ['Bravo ! 🎉', 'Parfait ! ✨', 'Excellent ! 💪', 'Tout juste ! 🌟'],
    almost: ['Presque ! 😮', 'Tout près ! 🤏'],
    bad: ['Pas encore… 💭', 'Raté, mais on apprend ! 📚']
  };
  $('fb-icon').textContent = verdict === 'good' ? '✅' : verdict === 'almost' ? '🟠' : '❌';
  $('fb-title').textContent = pick(titles[verdict]) + (earned > 0 ? `  +${earned} pts` : '');

  let intro = '';
  if (verdict === 'almost') {
    intro = `<p>Ton résultat <span class="yours">${userText}</span> est très proche : c'est sûrement un souci d'<b>arrondi</b> ou de valeur de π. La réponse attendue est <span class="final">${solutionText}</span>.</p>`;
  } else if (verdict === 'bad') {
    intro = `<p>Tu as répondu <span class="yours">${userText}</span>, la bonne réponse est <span class="final">${solutionText}</span>.</p>`;
  }

  $('fb-detail').innerHTML = intro + `<ol>${q.steps.map((s) => `<li>${s}</li>`).join('')}</ol>`;

  if (verdict === 'good') sndGood();
  else if (verdict === 'almost') sndAlmost();
  else sndBad();

  $('progress-fill').style.width = `${((game.index + 1) / QUESTIONS_PER_GAME) * 100}%`;
  $('btn-next').textContent = game.index === QUESTIONS_PER_GAME - 1 ? 'Voir mes résultats 🏁' : 'Question suivante →';
  setTimeout(() => $('btn-next').focus(), 80);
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
    stars === 3 ? 'Tu maîtrises vraiment tes formules.'
    : stars === 2 ? 'Encore un petit effort pour l\'or !'
    : stars === 1 ? 'C\'est un bon début, vise l\'argent !'
    : 'Relis l\'aide-mémoire et retente : ça va rentrer !';

  const manque = MEDALS.filter((m) => game.score < m.score).pop();
  $('end-goal-fill').style.width = `${Math.min(100, (game.score / GOAL_MAX) * 100)}%`;
  $('end-goal-text').innerHTML = medal && medal.id === 'or'
    ? `🎯 Objectif maximal atteint : <span class="win">médaille d'or</span> !`
    : `🎯 Il te manque <span class="win">${manque.score - game.score} pts</span> pour la médaille ${manque.ico} (${manque.score} pts).`;

  $('end-score').textContent = game.score;
  $('end-good').textContent = `${game.good}/${QUESTIONS_PER_GAME}`;
  $('end-best').textContent = `🔥 ${game.bestStreak}`;

  const shown = game.mistakes.slice(0, 5);
  const rest = game.mistakes.length - shown.length;
  $('end-review').innerHTML = game.mistakes.length
    ? `<h3>À revoir (${game.mistakes.length})</h3>`
      + shown.map((m) => `
        <div class="review-item">${m.text}<br>Ta réponse : ${m.yours} — Réponse attendue : <span class="sol">${m.solution}</span></div>
      `).join('')
      + (rest > 0 ? `<p class="stats-empty">… et ${rest} autre${rest > 1 ? 's' : ''} question${rest > 1 ? 's' : ''} à revoir.</p>` : '')
    : `<p style="text-align:center">Aucune erreur, sans-faute parfait ! 🥳</p>`;

  const fresh = recordGame({
    score: game.score,
    good: game.good,
    total: QUESTIONS_PER_GAME,
    bestStreak: game.bestStreak,
    medal,
    level: game.level,
    hintsUsed: game.hintsUsed,
    solids: [...new Set(game.questions.map((q) => q.solid))]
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

setupChoiceGroup('solid-choice', 'solid', (v) => { game.solid = v; });
setupChoiceGroup('level-choice', 'level', (v) => { game.level = Number(v); });

$('btn-play').addEventListener('click', startGame);
$('btn-replay').addEventListener('click', startGame);
$('btn-home').addEventListener('click', () => showScreen('home'));
$('btn-quit').addEventListener('click', () => showScreen('home'));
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
  localStorage.setItem('volumia:sound', soundOn ? 'on' : 'off');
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
