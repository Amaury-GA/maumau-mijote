/* Maumau mijote — application de cuisine 100 % locale (IndexedDB). */
{
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const norm = s => String(s ?? '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, "'").trim();
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SVG = p => `<svg viewBox="0 0 24 24">${p}</svg>`;
const I = {
  back: '<path d="M15 5l-7 7 7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', next: '<path d="M9 5l7 7-7 7"/>',
  heart: '<path d="M12 20s-7-4.6-7-9.6A4 4 0 0 1 12 8a4 4 0 0 1 7 2.4c0 5-7 9.6-7 9.6z"/>',
  cart: '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.2c2.3.2 4 1.9 4.5 4.8"/>',
  leaf: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19l7-7"/>',
  pot: '<path d="M4 11h16v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M2 11h20M9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>'
};

/* ---------- Données de référence ---------- */
const CATS = ['Entrée', 'Plat', 'Soupe', 'Dessert', 'Apéro', 'Boisson', 'Base', 'Autre'];
const MAIN_CATS = ['Plat', 'Soupe', 'Entrée', 'Autre'];
const EQUIP = ['Four', 'Plaques', 'Micro-ondes', 'Robot cuiseur', 'Friteuse à air', 'Mixeur', 'Barbecue', 'Appareil à raclette', 'Gaufrier'];
const TAGS = [['pates', 'Pâtes rapides'], ['gnocchis', 'Gnocchis'], ['plaisir', 'Repas plaisir']];
const DTYPES = [['off', 'Libre'], ['std', 'Repas'], ['pates', 'Pâtes'], ['gnocchis', 'Gnocchis'], ['plaisir', 'Plaisir']];
// Soirs sans viande : '' = pas de contrainte, 'nomeat' = ni viande ni charcuterie (poisson accepté), 'vege' = ni viande ni poisson
const VEG = [['', 'Viande ok'], ['nomeat', 'Sans viande'], ['vege', 'Végétarien']];
const DTYPE_LBL = { pates: 'pâtes rapides', gnocchis: 'gnocchis', plaisir: 'repas plaisir' };
const dayLbl = c => [DTYPE_LBL[c.type], c.veg === 'nomeat' ? 'sans viande' : c.veg === 'vege' ? 'végétarien' : ''].filter(Boolean).join(', ');
const inferTags = t => { t = norm(t); const o = []; if (/gnocchi|knepfle|knoepfle/.test(t)) o.push('gnocchis'); else if (/\b(pates|spaghetti|tagliatelle|fettuccine|macaroni|penne|coquillette)/.test(t) && !/lasagne|gratin|cannelloni/.test(t)) o.push('pates'); if (/croque|burger|pizza|tarte flambee|raclette|mont d.or|hot.dog|galette|gaufre|tartine|chausson|tourte|soleil/.test(t)) o.push('plaisir'); return o; };
const DIETS = [['vege', 'Végétarien'], ['porc', 'Sans porc'], ['gluten', 'Sans gluten'], ['lactose', 'Sans lactose']];
const PORK = ['porc', 'lardon', 'jambon', 'bacon', 'chorizo', 'saucisse', 'saucisson', 'rillette', 'pancetta', 'coppa', 'lard ', 'lard,', 'chipolata', 'andouille', 'boudin'];
const MEAT = [...PORK, 'poulet', 'boeuf', 'veau', 'agneau', 'dinde', 'canard', 'viande', 'steak', 'hache', 'volaille', 'lapin', 'merguez', 'escalope', 'poisson', 'saumon', 'thon', 'cabillaud', 'crevette', 'moule', 'colin', 'sardine', 'anchois', 'truite', 'calamar', 'gambas', 'noix de saint-jacques'];
const RAYONS = [
  ['Fruits et légumes', '#ffd9c7'], ['Boucherie et poisson', '#f9d4dc'], ['Crèmerie', '#ffe7a3'], ['Boulangerie', '#f3dcc0'],
  ['Épicerie', '#bfe6d6'], ['Surgelés', '#d6e6f5'], ['Boissons', '#e5dcf3'], ['Autres', '#e3e8e6']
];
const KW = {
  'Fruits et légumes': ['pomme de terre', 'patate', 'tomate', 'courgette', 'aubergine', 'poivron', 'oignon', 'ail', 'echalote', 'carotte', 'salade', 'laitue', 'roquette', 'citron', 'pomme', 'poire', 'banane', 'champignon', 'haricot vert', 'epinard', 'poireau', 'chou', 'brocoli', 'concombre', 'avocat', 'persil', 'coriandre', 'basilic', 'thym', 'menthe', 'ciboulette', 'romarin', 'laurier', 'aneth', 'estragon', 'fraise', 'framboise', 'orange', 'gingembre', 'courge', 'potiron', 'butternut', 'radis', 'celeri', 'fenouil', 'navet', 'betterave', 'patate douce', 'mangue', 'ananas', 'kiwi', 'raisin', 'cerise', 'abricot', 'peche', 'myrtille', 'citron vert', 'petits pois', 'mais', 'asperge', 'artichaut', 'blette', 'endive', 'cebette', 'oignon nouveau'],
  'Boucherie et poisson': MEAT.filter(k => !['viande', 'poisson'].includes(k)).concat(['viande', 'poisson', 'filet mignon', 'cote', 'roti', 'blanc de poulet', 'cuisse']),
  'Crèmerie': ['lait', 'creme', 'beurre', 'oeuf', 'fromage', 'yaourt', 'emmental', 'parmesan', 'mozzarella', 'feta', 'chevre', 'comte', 'gruyere', 'ricotta', 'mascarpone', 'roquefort', 'reblochon', 'camembert', 'fromage blanc', 'skyr', 'burrata'],
  'Boulangerie': ['pain', 'baguette', 'pate brisee', 'pate feuilletee', 'pate sablee', 'pate a pizza', 'brioche', 'tortilla', 'wrap', 'galette'],
  'Épicerie': ['farine', 'sucre', 'sel', 'poivre', 'huile', 'vinaigre', 'moutarde', 'pates', 'spaghetti', 'penne', 'tagliatelle', 'riz', 'nouille', 'vermicelle', 'lentille', 'pois chiche', 'semoule', 'boulgour', 'quinoa', 'chocolat', 'levure', 'epice', 'muscade', 'cumin', 'curry', 'paprika', 'curcuma', 'cannelle', 'bouillon', 'sauce', 'miel', 'conserve', 'concentre', 'coulis', 'olive', 'noix', 'amande', 'noisette', 'vanille', 'cacao', 'maizena', 'fecule', 'chapelure', 'cornichon', 'capre', 'ketchup', 'mayonnaise', 'lait de coco', 'beurre de cacahuete', 'cacahuete', 'sirop', 'confiture', 'flocons', 'haricots rouges', 'tomates pelees', 'pulpe de tomate', 'bicarbonate', 'gelatine', 'herbes de provence', 'piment', 'soja', 'nuoc'],
  'Surgelés': ['surgele', 'glace'],
  'Boissons': ['vin', 'biere', 'jus', 'eau gazeuse', 'cidre', 'cafe', 'the ']
};
const KWLIST = Object.entries(KW).flatMap(([r, ks]) => ks.map(k => [k, r])).sort((a, b) => b[0].length - a[0].length);
const rayonOf = name => { const n = ' ' + norm(name) + ' '; for (const [k, r] of KWLIST) { if (n.includes(' ' + k)) return r; } return 'Autres'; };

/* ---------- Quantités ---------- */
const QRE = /^\s*(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?|½|¼|¾)(\s*)(.*)$/;
const UNITS = ['cuillères à soupe', 'cuillère à soupe', 'cuilleres a soupe', 'cuillere a soupe', 'cuillères à café', 'cuillère à café', 'cuilleres a cafe', 'cuillere a cafe', 'cuil. à soupe', 'cuil. à café', 'cuillers à soupe', 'cuiller à soupe', 'c à s', 'c à c', 'c. à s.', 'c. à c.', 'grammes', 'gramme', 'gr', 'litres', 'litre', 'c. à soupe', 'c. a soupe', 'c. à café', 'c. a cafe', 'c.à.s.', 'c.à.s', 'c.à.c.', 'c.à.c', 'c.s.', 'c.c.', 'cas', 'cac', 'cs', 'cc', 'kg', 'g', 'mg', 'cl', 'ml', 'dl', 'l', 'pincées', 'pincée', 'gousses', 'gousse', 'tranches', 'tranche', 'boîtes', 'boîte', 'sachets', 'sachet', 'bottes', 'botte', 'brins', 'brin', 'branches', 'branche', 'feuilles', 'feuille', 'verres', 'verre', 'tasses', 'tasse', 'pots', 'pot', 'morceaux', 'morceau', 'filets', 'filet', 'poignées', 'poignée', 'tiges', 'tige'].sort((a, b) => b.length - a.length);
const UNIT_KEY = u => { const n = norm(u).replace(/\./g, '').replace(/\s+/g, ' '); if (/^(cuill?e(re|r)s?|cuil|c) ?a ?(soupe|s)$|^(cas|cs)$/.test(n)) return 'cas'; if (/^(cuill?e(re|r)s?|cuil|c) ?a ?(cafe|c)$|^(cac|cc)$/.test(n)) return 'cac'; if (/^(gr|grammes?)$/.test(n)) return 'g'; if (/^litres?$/.test(n)) return 'l'; return n.replace(/(x|s)$/, ''); };
const toNum = s => { s = s.trim(); if (s === '½') return .5; if (s === '¼') return .25; if (s === '¾') return .75; if (s.includes('/')) { let t = 0; for (const x of s.split(/\s+/)) { if (x.includes('/')) { const [a, b] = x.split('/'); t += (+a) / (+b); } else t += +x; } return t; } return parseFloat(s.replace(',', '.')); };
const FR = { .25: '¼', .5: '½', .75: '¾' };
const fmt = n => { let r; if (n >= 50) r = Math.round(n / 5) * 5; else if (n >= 10) r = Math.round(n); else if (n >= 1) r = Math.round(n * 2) / 2; else { r = Math.max(.25, Math.round(n * 4) / 4); if (FR[r]) return FR[r]; } return String(r).replace('.', ','); };
const RRE = /^\s*(\d+(?:[.,]\d+)?)\s*(?:à|a|-|–)\s*(\d+(?:[.,]\d+)?)(?![\/\d])(\s*)(.*)$/;
function parseLine(line) {
  const rg = String(line).match(RRE);
  const m = rg ? [rg[0], rg[1], rg[3], rg[4]] : String(line).match(QRE);
  const qty = m ? toNum(m[1]) : null, qty2 = rg ? toNum(rg[2]) : null;
  const rest = m ? (m[2] + m[3]).trim() : String(line).trim();
  let unit = '', name = rest;
  const nr = norm(rest);
  for (const u of UNITS) {
    const nu = norm(u);
    if (nr.startsWith(nu) && !/[a-z]/.test(nr.charAt(nu.length))) { unit = rest.slice(0, u.length); name = rest.slice(u.length); break; }
  }
  name = name.replace(/^\s*(de |d'|d’|des |du )/i, '').trim();
  const nameKey = norm(name).replace(/\(.*?\)/g, '').replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean).map(w => w.replace(/(s|x)$/, '')).join(' ');
  return { qty: Number.isFinite(qty) ? qty : null, qty2: Number.isFinite(qty2) ? qty2 : null, unit, unitKey: unit ? UNIT_KEY(unit) : '', name, rest, key: (unit ? UNIT_KEY(unit) : '') + '|' + nameKey };
}
const METRIC = ['g', 'kg', 'mg', 'cl', 'ml', 'dl', 'l'];
const down = (q, uk, rest) => uk === 'kg' && q < 1 ? [q * 1000, rest.replace(/^\s*kg/i, 'g')] : uk === 'l' && q < 1 ? [q * 100, rest.replace(/^\s*(litres?|l)\b/i, 'cl')] : [q, rest];
const scaleText = (line, f) => { const p = parseLine(line); if (p.qty == null) return { q: '', t: p.rest }; const [a, t] = down(p.qty * f, p.unitKey, p.rest), m = a / (p.qty * f); return { q: fmt(a) + (p.qty2 != null ? ' à ' + fmt(p.qty2 * f * m) : ''), t }; };

/* ---------- Illustrations par défaut ---------- */
const ILLU = {
  'Plat': ['#ffd9c7', '<path d="M30 48h40v18a10 10 0 0 1-10 10H40a10 10 0 0 1-10-10z" fill="#1f5c50"/><rect x="23" y="50" width="9" height="5" rx="2.5" fill="#1f5c50"/><rect x="68" y="50" width="9" height="5" rx="2.5" fill="#1f5c50"/><rect x="27" y="42" width="46" height="7" rx="3.5" fill="#e94b2b"/><circle cx="50" cy="39" r="3.5" fill="#e94b2b"/><path d="M41 32c-3-4 3-6 0-10M50 30c-3-4 3-6 0-10M59 32c-3-4 3-6 0-10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>'],
  'Entrée': ['#bfe6d6', '<path d="M22 50h56a28 24 0 0 1-56 0z" fill="#fff"/><ellipse cx="38" cy="46" rx="11" ry="6" fill="#4f8a5c" transform="rotate(-25 38 46)"/><ellipse cx="60" cy="45" rx="12" ry="6" fill="#6aa874" transform="rotate(20 60 45)"/><ellipse cx="50" cy="42" rx="9" ry="5" fill="#86bf7e"/><circle cx="44" cy="48" r="5" fill="#e94b2b"/><circle cx="62" cy="49" r="4" fill="#e94b2b"/><circle cx="53" cy="49" r="3" fill="#ffe7a3"/>'],
  'Soupe': ['#ffe7a3', '<path d="M22 50h56a28 24 0 0 1-56 0z" fill="#fff"/><ellipse cx="50" cy="50" rx="28" ry="5" fill="#e98b2b"/><path d="M62 47 78 30" stroke="#1f5c50" stroke-width="4" stroke-linecap="round"/><path d="M40 38c-3-4 3-6 0-10M50 36c-3-4 3-6 0-10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="44" cy="50" r="2" fill="#4f8a5c"/><circle cx="54" cy="51" r="2" fill="#4f8a5c"/>'],
  'Dessert': ['#f9d4dc', '<path d="M26 66h48V52L26 44z" fill="#ffe7a3"/><path d="M26 66h48v-6H26z" fill="#e8b25a"/><path d="M26 44l48 8v-5L30 39z" fill="#fff"/><path d="M26 55h48" stroke="#fff" stroke-width="3"/><circle cx="58" cy="40" r="6" fill="#e94b2b"/><path d="M58 34c1-3 3-4 5-4" stroke="#4f8a5c" stroke-width="2.5" fill="none" stroke-linecap="round"/>'],
  'Apéro': ['#bfe6d6', '<path d="M36 26h28l-5 28a9 9 0 0 1-18 0z" fill="#fff"/><path d="M38 38h24l-3 16a9 9 0 0 1-18 0z" fill="#e94b2b"/><path d="M50 63v10M41 74h18" stroke="#1f5c50" stroke-width="3.5" stroke-linecap="round"/><path d="M57 22 66 46" stroke="#1f5c50" stroke-width="2.5"/><circle cx="60" cy="30" r="4" fill="#4f8a5c"/><circle cx="63" cy="38" r="4" fill="#4f8a5c"/>'],
  'Boisson': ['#ffd9c7', '<rect x="32" y="34" width="30" height="36" rx="6" fill="#fff"/><path d="M62 42h4a7 7 0 0 1 0 14h-4" stroke="#fff" stroke-width="5" fill="none"/><rect x="32" y="40" width="30" height="8" fill="#e94b2b"/><path d="M41 28c-3-4 3-6 0-10M51 28c-3-4 3-6 0-10" stroke="#1f5c50" stroke-width="3" fill="none" stroke-linecap="round"/>'],
  'Autre': ['#ffe7a3', '<circle cx="50" cy="52" r="22" fill="#fff"/><circle cx="50" cy="52" r="14" fill="none" stroke="#f0e2c0" stroke-width="3"/><path d="M20 34v14a4 4 0 0 0 4 4v18M16 34v10M24 34v10" stroke="#1f5c50" stroke-width="3" stroke-linecap="round"/><path d="M80 34c-5 3-6 10-6 18h6v18" stroke="#1f5c50" stroke-width="3" stroke-linecap="round" fill="none"/>']
};
ILLU['Base'] = ['#d6e6f5', ILLU['Autre'][1]];
const illu = cat => { const [bg, p] = ILLU[cat] || ILLU['Autre']; return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="${bg}"/>${p}</svg>`; };
const MOTIF = {
  poisson: '<path d="M22 50c9-13 28-17 42-8l13-9v34l-13-9c-14 9-33 5-42-8z" fill="#fff"/><circle cx="33" cy="48" r="3.2" fill="#1f5c50"/><path d="M45 41c4 6 4 12 0 18" stroke="#e94b2b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M54 44v12" stroke="#d9e4e0" stroke-width="2.5" stroke-linecap="round"/>',
  poulet: '<ellipse cx="57" cy="42" rx="19" ry="14" transform="rotate(-35 57 42)" fill="#e8b25a"/><path d="M49 36c4-5 11-6 15-3" stroke="#ffe7a3" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M45 54 31 68" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="27" cy="67" r="5" fill="#fff"/><circle cx="32" cy="72" r="5" fill="#fff"/>',
  viande: '<path d="M27 46c2-13 23-17 35-11 13 6 15 21 7 29-9 9-29 10-37 2-5-5-7-13-5-20z" fill="#c8553d"/><path d="M34 47c2-8 15-11 23-7 8 4 9 13 3 19" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="59" cy="51" r="4.5" fill="#fff"/>',
  pates: '<path d="M22 52h56a28 22 0 0 1-56 0z" fill="#fff"/><path d="M29 51c4-9 8 0 12-8s8 0 12-8 8 0 12-6" stroke="#e8b25a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M35 52c4-7 8 0 12-7s8 0 12-6 6 1 9-2" stroke="#f3cf73" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="45" cy="49" r="4" fill="#e94b2b"/><circle cx="58" cy="50" r="2.5" fill="#4f8a5c"/><path d="M70 20v24M66 20v8a4 4 0 0 0 8 0v-8" stroke="#1f5c50" stroke-width="3" fill="none" stroke-linecap="round"/>',
  gratin: '<rect x="13" y="48" width="10" height="6" rx="3" fill="#1f5c50"/><rect x="77" y="48" width="10" height="6" rx="3" fill="#1f5c50"/><rect x="20" y="42" width="60" height="26" rx="13" fill="#1f5c50"/><ellipse cx="50" cy="47" rx="27" ry="9" fill="#ffe7a3"/><circle cx="38" cy="46" r="4" fill="#e8b25a"/><circle cx="51" cy="49" r="5" fill="#e8b25a"/><circle cx="62" cy="45" r="3.5" fill="#e8b25a"/><circle cx="45" cy="44" r="2" fill="#c98f3c"/>',
  riz: '<path d="M22 52h56a28 22 0 0 1-56 0z" fill="#1f5c50"/><path d="M26 52c2-14 46-14 48 0z" fill="#fff"/><circle cx="42" cy="46" r="3" fill="#4f8a5c"/><circle cx="54" cy="44" r="3" fill="#e94b2b"/><circle cx="60" cy="48" r="2.5" fill="#ffd45e"/><path d="M58 22 76 46M64 20 80 44" stroke="#e8b25a" stroke-width="3" stroke-linecap="round"/>',
  coquille: '<path d="M50 72 23 46a27 27 0 0 1 54 0z" fill="#ffd9c7"/><path d="M50 72 23 46a27 27 0 0 1 54 0z" fill="none" stroke="#e98b2b" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 70V22M50 70 33 27M50 70 67 27M50 70 25 38M50 70 75 38" stroke="#e98b2b" stroke-width="2.5"/><rect x="42" y="70" width="16" height="7" rx="3" fill="#e98b2b"/>',
  chocolat: '<rect x="30" y="24" width="40" height="52" rx="4" fill="#7a4a2e"/><path d="M30 41h40M30 58h40M50 24v34" stroke="#5e3721" stroke-width="3"/><path d="M28 56h44v22H28z" fill="#e94b2b"/><path d="M28 56h44" stroke="#fff" stroke-width="3"/>',
  crepe: '<ellipse cx="50" cy="60" rx="31" ry="10" fill="#fff"/><path d="M27 58 50 30l23 28z" fill="#e8b25a"/><path d="M34 54 50 35l16 19z" fill="#ffe7a3"/><circle cx="62" cy="38" r="6" fill="#e94b2b"/><path d="M62 32c1-3 3-4 5-4" stroke="#4f8a5c" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
  cookie: '<circle cx="46" cy="52" r="22" fill="#e8b25a"/><circle cx="46" cy="52" r="22" fill="none" stroke="#c98f3c" stroke-width="3"/><circle cx="38" cy="45" r="3.5" fill="#7a4a2e"/><circle cx="52" cy="42" r="3" fill="#7a4a2e"/><circle cx="48" cy="56" r="3.5" fill="#7a4a2e"/><circle cx="36" cy="59" r="2.5" fill="#7a4a2e"/><circle cx="58" cy="57" r="3" fill="#7a4a2e"/><circle cx="68" cy="32" r="9" fill="#fff"/><circle cx="68" cy="32" r="9" fill="none" stroke="#c98f3c" stroke-width="2.5"/>',
  pain: '<path d="M22 62c0-17 12-28 28-28s28 11 28 28v5H22z" fill="#e8b25a"/><path d="M36 44l6 9M48 40l6 9M60 44l6 9" stroke="#ffe7a3" stroke-width="3.5" stroke-linecap="round"/><rect x="22" y="63" width="56" height="7" rx="3.5" fill="#c98f3c"/>',
  fromage: '<path d="M20 62 72 38v24z" fill="#ffd45e"/><path d="M20 62 72 38l-8-5-44 25z" fill="#ffe7a3"/><path d="M20 62h52v8H20z" fill="#f0bb3a"/><circle cx="52" cy="54" r="4" fill="#f0bb3a"/><circle cx="64" cy="49" r="3" fill="#f0bb3a"/><circle cx="40" cy="59" r="2.5" fill="#f0bb3a"/>',
  legumes: '<path d="M30 70 52 36a6 6 0 0 1 10 6L38 74z" fill="#e98b2b"/><path d="M42 54l5 3M47 46l5 3" stroke="#c96f1c" stroke-width="2.5" stroke-linecap="round"/><path d="M58 36c-2-8 2-14 8-16M60 38c4-6 11-8 16-6M57 37c-6-4-8-10-6-15" stroke="#4f8a5c" stroke-width="4" fill="none" stroke-linecap="round"/>'
};
const MOTIF_RULES = [
  ['coquille', /saint.?jacques|crevette|seiche/], ['viande', /boeuf|bourguignon|veau|ossobucco|kig ha|pot au feu|boulette|filet mignon|porc|andouille|agneau|steak|moussaka|palette|echine|choucroute|potee|saucisse|cordon|escalope|jambon braise/], ['gratin', /gratin|aligot|truffade|parmentier|batonnets de pommes|gateau de pates/],
  ['pates', /pates|spaghetti|fettuccine|tagliatelle|lasagne|gnocchi|macaroni|cannelloni|linguine/], ['riz', /\briz\b|risotto/],
  ['poisson', /poisson|morue|cabillaud|tarama|accras|tremble|saumon|thon|lieu|colin|maquereau|merlu|truite|sardine/], ['poulet', /poulet|chapon|coq|canard|nugget|volaille|dinde|lapin/],
  ['chocolat', /chocolat|brownie|negre|rose des sables/], ['crepe', /crepe|gaufre|beignet|bugne/], ['cookie', /cookie|sablee|gressin|biscuit/],
  ['pain', /pain|pizza|filo|pasta|crozet|croque|tartine|hot.dog|tarte flambee|chausson|tourte|galette/], ['fromage', /reblochon|fromage|raclette|fondue|mont d.or/], ['legumes', /poireau|legume|guacamole|carotte|ratatouille|courgette|tomates farcies|endive|chou|tortilla|oeufs?/]
];
const BGS = ['#ffd9c7', '#ffe7a3', '#bfe6d6', '#f9d4dc', '#d6e6f5'];
function illuFor(r) {
  if (!r) return illu('Plat');
  const t = norm(r.title || ''); let m = null;
  if (!['Boisson', 'Soupe'].includes(r.cat)) for (const [k, re] of MOTIF_RULES) if (re.test(t)) { m = k; break; }
  if (!m) return illu(r.cat);
  let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="${BGS[h % BGS.length]}"/>${MOTIF[m]}</svg>`;
}
const photo = r => r && r.photo ? `<img src="${esc(r.photo)}" alt="">` : illuFor(r);

/* ---------- Stockage (même base que la V1) ---------- */
let db = null;
const openDB = () => new Promise(res => { try { const q = indexedDB.open('ma-cuisine', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => res(q.result); q.onerror = () => res(null); } catch (e) { res(null); } });
const dbGet = k => new Promise(res => { if (!db) return res(undefined); try { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); } catch (e) { res(undefined); } });
const dbPut = (k, v) => { if (!db) return; try { db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch (e) { } };
const DEF_WEEK = () => ({ start: 1, days: { 0: { type: 'off', box: 0 }, 1: { type: 'std', box: 0 }, 2: { type: 'std', box: 0 }, 3: { type: 'std', box: 0 }, 4: { type: 'std', box: 0 }, 5: { type: 'std', box: 0 }, 6: { type: 'off', box: 0 } } });
const DEF_FOYER = { adults: 2, kids: 0, diets: [], dislikes: [], remove: [], shopDays: [6], equip: ['Four', 'Plaques', 'Micro-ondes', 'Mixeur'], perWeek: 5, week: DEF_WEEK() };
const S = { recipes: [], shop: [], plan: {}, foyer: { ...DEF_FOYER } };
const save = k => dbPut(k, S[k]);

const isSub = l => /:\s*$/.test(l) && l.length <= 60 && !/^\s*[\d½¼¾]/.test(l);
// Les gnocchis étaient rangés avec les pâtes : on les déplace vers leur propre type
const migTags = (tags, title) => tags.includes('pates') && !tags.includes('gnocchis') && /gnocchi|knepfle|knoepfle/.test(norm(title)) ? tags.map(t => t === 'pates' ? 'gnocchis' : t) : tags;
function cleanRecipe(r) {
  return {
    id: String(r.id || uid()), title: String(r.title || 'Sans titre'), cat: CATS.includes(r.cat) ? r.cat : 'Autre',
    servings: +r.servings || '', prep: +r.prep || '', cook: +r.cook || '',
    ingredients: (Array.isArray(r.ingredients) ? r.ingredients : []).map(String).filter(Boolean),
    steps: (Array.isArray(r.steps) ? r.steps : []).map(String).filter(Boolean),
    notes: String(r.notes || ''), photo: /^data:image\//.test(r.photo || '') ? r.photo : '', fav: !!r.fav,
    flags: { gluten: !!(r.flags && r.flags.gluten), lactose: !!(r.flags && r.flags.lactose) },
    equip: (Array.isArray(r.equip) ? r.equip : guessEquip(r.steps || [])).filter(e => EQUIP.includes(e)),
    tags: migTags(Array.isArray(r.tags) ? r.tags : inferTags(String(r.title || '')), String(r.title || '')).filter(t => TAGS.some(x => x[0] === t)),
    created: +r.created || Date.now(), updated: +r.updated || Date.now()
  };
}
function cleanItem(i) {
  if (i.key) return { id: String(i.id || uid()), key: String(i.key), qty: Number.isFinite(i.qty) ? i.qty : null, rest: String(i.rest || ''), rayon: RAYONS.some(r => r[0] === i.rayon) ? i.rayon : 'Autres', done: !!i.done, src: Array.isArray(i.src) ? i.src.map(String) : [], auto: !!i.auto };
  const p = parseLine(i.text || '');
  return { id: String(i.id || uid()), key: p.key, qty: p.qty, rest: p.rest, rayon: rayonOf(p.name), done: !!i.done, src: i.from ? [String(i.from)] : [], auto: false };
}
function guessEquip(steps) {
  const t = norm(steps.join(' ')); const e = [];
  if (/\bfour\b|enfourn/.test(t)) e.push('Four');
  if (/poele|casserole|cocotte|feu |faire revenir|faire bouillir|wok|sauteuse|mijoter/.test(t)) e.push('Plaques');
  if (/micro-onde/.test(t)) e.push('Micro-ondes');
  if (/mixe|blender/.test(t)) e.push('Mixeur');
  return e;
}

/* ---------- Règles du foyer ---------- */
const ingText = r => norm(r.ingredients.join(' | ') + ' |');
const isVege = r => { const t = ' ' + ingText(r); return !MEAT.some(k => t.includes(' ' + k)); };
const FISH = ['poisson', 'saumon', 'thon', 'cabillaud', 'crevette', 'moule', 'colin', 'sardine', 'anchois', 'truite', 'calamar', 'gambas', 'noix de saint-jacques'];
const isNoMeat = r => { const t = ' ' + ingText(r); return !MEAT.some(k => !FISH.includes(k) && t.includes(' ' + k)); };
const vegOk = (r, v) => v === 'vege' ? isVege(r) : v === 'nomeat' ? isNoMeat(r) : true;
const hasPork = r => { const t = ' ' + ingText(r); return PORK.some(k => t.includes(' ' + k)); };
function compatible(r) {
  const f = S.foyer;
  if (f.diets.includes('vege') && !isVege(r)) return false;
  if (f.diets.includes('porc') && hasPork(r)) return false;
  if (f.diets.includes('gluten') && !r.flags.gluten) return false;
  if (f.diets.includes('lactose') && !r.flags.lactose) return false;
  const t = ingText(r);
  if (f.dislikes.some(d => d && t.includes(norm(d)))) return false;
  if (r.equip.some(e => !f.equip.includes(e))) return false;
  return true;
}
const people = () => Math.max(1, (+S.foyer.adults || 0) + (+S.foyer.kids || 0));
const reEsc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function isRemoved(line) {
  const ks = S.foyer.remove || []; if (!ks.length || isSub(line)) return false;
  const n = norm(parseLine(line).name).replace(/^(de |d'|des |du )/, '');
  if (n.includes(',')) return false;
  return ks.some(k => { const kk = norm(k); return kk && new RegExp('^' + reEsc(kk) + '(s|x)?(?![a-z0-9])').test(n); });
}
const dayConf = date => (S.foyer.week || DEF_WEEK()).days[date.getDay()];
const partsFor = date => people() + (+dayConf(date).box || 0);
const boxTxt = n => `${n} gamelle${n > 1 ? 's' : ''}`;

/* ---------- Dates ---------- */
const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const monday = off => { const st = (S.foyer.week || DEF_WEEK()).start; const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() - st + 7) % 7) + off * 7); return d; };
const dayName = d => DAYS[(d.getDay() + 6) % 7];
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const fromYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };

/* ---------- Interface commune ---------- */
let toastT = 0, toastFn = null;
function toast(msg, undo, label) { $('#toastTx').textContent = msg; $('#toastBtn').textContent = label || 'Annuler'; $('#toastBtn').hidden = !undo; toastFn = undo || null; $('#toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $('#toast').hidden = true; toastFn = null; }, undo ? 6000 : 2600); }
$('#toastBtn').addEventListener('click', () => { if (toastFn) toastFn(); toastFn = null; $('#toast').hidden = true; });
let modalDone = null;
function openModal(html) { $('#sheet').innerHTML = html; $('#modal').hidden = false; const f = $('#sheet').querySelector('select,input,button'); if (f) f.focus(); }
function closeModal(v) { $('#modal').hidden = true; $('#sheet').innerHTML = ''; if (modalDone) { const d = modalDone; modalDone = null; d(v); } }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(false); });
function ask(msg, ok = 'Confirmer') { return new Promise(res => { modalDone = res; openModal(`<p class="msg">${esc(msg)}</p><div class="acts"><button class="btn tom" data-m="ok">${esc(ok)}</button><button class="btn ghost" data-m="no">Annuler</button></div>`); }); }
$('#sheet').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; if (b.dataset.m === 'ok') closeModal(true); if (b.dataset.m === 'no') closeModal(false); });
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('#modal').hidden) closeModal(false); else if (!$('#layer').hidden) closeLayer(); });

/* ---------- Navigation ---------- */
const VIEWS = ['menu', 'recettes', 'courses', 'foyer'];
let view = 'menu';
function show(v) {
  if (!VIEWS.includes(v)) v = 'menu';
  view = v;
  for (const x of VIEWS) $('#v-' + x).hidden = x !== v;
  document.querySelectorAll('nav.tabs a').forEach(a => { if (a.dataset.v === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $('#menuShop').hidden = true;
  render();
  scrollTo(0, 0);
}
addEventListener('hashchange', () => show(location.hash.slice(1)));
function render() { if (view === 'menu') renderMenu(); if (view === 'recettes') renderRecipes(); if (view === 'courses') renderShop(); if (view === 'foyer') renderFoyer(); }

/* ---------- MENU ---------- */
let wk = 0;
const weekEntries = () => { const m = monday(wk), out = []; for (let i = 0; i < 7; i++) { const dt = addDays(m, i), k = ymd(dt); for (const meal of ['midi', 'soir']) { const e = S.plan[k + '|' + meal]; if (e) { const r = S.recipes.find(x => x.id === e.id); if (r) out.push({ slot: k + '|' + meal, day: i, dname: dayName(dt), date: dt, meal, r, parts: e.parts || partsFor(dt) }); } } } return out; };
const plannedDays = () => { const m = monday(wk), out = []; for (let i = 0; i < 7; i++) { const dt = addDays(m, i), c = dayConf(dt); if (c.type !== 'off') out.push({ dt, c, slot: ymd(dt) + '|soir' }); } return out; };
function renderMenu() {
  const m = monday(wk), end = addDays(m, 6);
  $('#wkLbl').textContent = wk === 0 ? `Cette semaine · ${m.getDate()} au ${end.getDate()} ${MONTHS[end.getMonth()]}` : `Semaine du ${m.getDate()} ${MONTHS[m.getMonth()]} au ${end.getDate()} ${MONTHS[end.getMonth()]}`;
  const f = S.foyer;
  const prefs = [['Foyer', people(), I.people, '#ffd9c7'], ['Régime', f.diets.length, I.leaf, '#ffe7a3'], ['Goûts', f.dislikes.length, I.heart, '#bfe6d6'], ['Équipement', f.equip.length, I.pot, '#f9d4dc']];
  $('#prefs').innerHTML = prefs.map(([l, n, ic, bg]) => `<a href="#foyer"><span class="ic" style="background:${bg}">${SVG(ic)}${n ? `<span class="badge">${n}</span>` : ''}</span>${l}</a>`).join('');
  const E = weekEntries();
  $('#menuCount').textContent = E.length ? `${E.length} repas prévu${E.length > 1 ? 's' : ''}` : 'Aucun repas prévu';
  if (!S.recipes.length) {
    $('#menuList').innerHTML = `<div class="empty"><b>Commencez par vos recettes</b>Le menu se compose à partir de votre carnet.<br><a class="btn teal" href="#recettes">Ajouter des recettes</a></div>`;
  } else if (!E.length) {
    $('#menuList').innerHTML = `<div class="empty"><b>Semaine vide</b>Je peux proposer ${plannedDays().length} repas tirés de vos recettes, selon votre semaine type (Mon foyer).<br><button class="btn tom" data-a="gen">Composer mon menu</button></div>`;
  } else {
    const tags = ['#ffd9c7', '#ffe7a3', '#bfe6d6', '#f9d4dc'];
    $('#menuList').innerHTML = E.map((e, i) => `<div class="meal">
      <button class="ph" data-a="open" data-s="${esc(e.slot)}" aria-label="Ouvrir ${esc(e.r.title)}">${photo(e.r)}</button>
      <div class="tx"><span class="tag" style="background:${tags[i % 4]}">${e.dname} ${e.meal}${e.meal === 'soir' && dayLbl(dayConf(e.date)) ? ' · ' + dayLbl(dayConf(e.date)) : ''}${e.meal === 'soir' && dayConf(e.date).box ? ' · +' + boxTxt(dayConf(e.date).box) : ''}</span>
        <button class="t" data-a="open" data-s="${esc(e.slot)}">${esc(e.r.title)}</button>
        <p class="i">${esc(e.r.ingredients.filter(l => !isSub(l)).slice(0, 4).map(l => parseLine(l).name).filter(Boolean).join(', '))}</p>
        <div class="acts"><button class="pill" data-a="swap" data-s="${esc(e.slot)}">${SVG(I.swap)}Remplacer</button><button class="pill" data-a="parts" data-s="${esc(e.slot)}">${e.parts} parts</button><button class="pill ic" data-a="del" data-s="${esc(e.slot)}" aria-label="Retirer ${esc(e.r.title)} du menu">${SVG(I.trash)}</button></div>
        ${e.slot.split('|')[0] <= ymd(new Date()) ? `<div class="vote"><span>C'était bon ?</span><button data-a="vote" data-v="1" data-s="${esc(e.slot)}" aria-pressed="${S.plan[e.slot].vote === 1}" aria-label="J'ai aimé">👍</button><button data-a="vote" data-v="-1" data-s="${esc(e.slot)}" aria-pressed="${S.plan[e.slot].vote === -1}" aria-label="Je n'ai pas aimé">👎</button></div>` : ''}
      </div></div>`).join('');
  }
  const mix = {}; E.filter(e => e.meal === 'soir').forEach(e => { const p = proteinOf(e.r); mix[p] = (mix[p] || 0) + 1; });
  $('#menuMix').textContent = E.length ? Object.entries(mix).sort((a, b) => b[1] - a[1]).map(([p, n]) => `${n} ${PROT_LBL[p].toLowerCase()}`).join(' · ') : '';
  $('#menuFill').hidden = !(E.length && plannedDays().some(p => !S.plan[p.slot]) && S.recipes.length);
  $('#menuShop').hidden = !E.length || view !== 'menu';
}
function candidates(excludeIds, type, veg) {
  const base = S.recipes.filter(r => MAIN_CATS.includes(r.cat) && compatible(r) && !excludeIds.has(r.id) && vegOk(r, veg));
  if (type === 'pates' || type === 'gnocchis' || type === 'plaisir') return base.filter(r => (r.tags || []).includes(type));
  const plain = base.filter(r => !(r.tags || []).length);
  return plain.length ? plain : base;
}
function pick(list) { if (!list.length) return null; const w = list.map(r => r.fav ? 2 : 1), t = w.reduce((a, b) => a + b, 0); let x = Math.random() * t; for (let i = 0; i < list.length; i++) { x -= w[i]; if (x <= 0) return list[i]; } return list[list.length - 1]; }

/* ---------- Moteur de proposition ----------
   Chaque recette candidate reçoit un score ; on garde un peu de hasard parmi les meilleures.
   Règles souples (jamais bloquantes) : pas de répétition récente (A), variété des protéines (B),
   ingrédients frais partagés pour limiter le gaspillage (C), produits fragiles près des courses (D),
   avis 👍/👎 laissés après les repas (F). */
const PROT = [
  ['poisson', 'Poisson', /\b(poissons?|saumon|cabillaud|colin|lieu|merlu|maquereaux?|thon|crevettes?|truite|sardines?|moules?|dorade|bar|lotte|haddock|fruits de mer)\b/],
  ['volaille', 'Volaille', /\b(poulet|dinde|canard|lapin|pintade|volaille|cordon)/],
  ['rouge', 'Bœuf, veau', /\b(boeuf|veau|steaks?|agneau|bourguignon|bolognaise|moussaka|hachis)\b/],
  ['porc', 'Porc', /\b(porc|echine|filet mignon|palette|travers|cotes? de porc)\b/],
  ['charcut', 'Charcuterie', /\b(saucisses?|morteau|montbeliard|strasbourg|lardons?|jambon|choucroute|chorizo|knacks?|hot.dogs?|raclette|mont d.or)\b/],
  ['oeufs', 'Œufs', /\b(oeufs?|omelette|tortilla|quiche)\b/],
];
const PROT_LBL = Object.fromEntries([...PROT.map(p => [p[0], p[1]]), ['vege', 'Végé']]);
const _prot = new Map();
function proteinOf(r) {
  const k = r.id + r.updated; if (_prot.has(k)) return _prot.get(k);
  const t = norm(r.title), ing = r.ingredients.filter(l => !isSub(l) && !isRemoved(l)).map(l => norm(parseLine(l).name)).join(' | ');
  let p = (PROT.find(x => x[2].test(t)) || PROT.find(x => x[2].test(ing)) || ['vege'])[0];
  _prot.set(k, p); return p;
}
const PERISH = ['creme', 'champignon', 'poireau', 'epinard', 'courgette', 'aubergine', 'poivron', 'brie', 'raclette', 'lardon', 'jambon', 'persil', 'basilic', 'celeri', 'chou', 'fromage blanc', 'pate feuilletee', 'pate brisee', 'concombre', 'salade', 'haricots verts', 'tomates cerises', 'cancoillotte', 'gnocchi'];
function perishOf(r) { const out = new Set(); for (const l of r.ingredients) { if (isSub(l) || isRemoved(l) || /surgel/.test(norm(l))) continue; const n = norm(parseLine(l).name); for (const p of PERISH) if (n.includes(p)) out.add(p); } return out; }
const FRAGILE = r => r.ingredients.some(l => { const n = norm(l); return !/surgel|boite|conserve|fume/.test(n) && /\b(poissons?|saumon|cabillaud|colin|lieu|merlu|maquereaux?|crevettes?|truite|moules?|hache|hachee|steaks? haches?)\b/.test(n); });
function daysSinceShop(dt) { const sd = S.foyer.shopDays || []; if (!sd.length) return null; for (let k = 0; k < 7; k++) if (sd.includes((dt.getDay() - k + 7) % 7)) return k; return null; }
function votes() { const v = {}; for (const e of Object.values(S.plan)) if (e.vote) v[e.id] = (v[e.id] || 0) + e.vote; return v; }
function weekCtx(exceptSlot) {
  // repas de la semaine affichée (hors créneau remplacé), avec leur date
  const m = monday(wk), from = ymd(m), to = ymd(addDays(m, 6)), list = [];
  for (const [k, e] of Object.entries(S.plan)) { const [d] = k.split('|'); if (k === exceptSlot || d < from || d > to) continue; const r = S.recipes.find(x => x.id === e.id); if (r) list.push({ d, r, p: proteinOf(r) }); }
  return list;
}
const STOPW = new Set(['le', 'la', 'les', 'de', 'du', 'des', 'd', 'l', 'au', 'aux', 'a', 'et', 'en', 'un', 'une', 'mon', 'ma', 'maison', 'familial', 'familiale', 'petit', 'petite', 'mini', 'vrai', 'facon', 'pates', 'plat']);
const headWord = r => (norm(r.title).replace(/['’-]/g, ' ').split(/[^a-z0-9]+/).filter(w => w.length > 2 && !STOPW.has(w))[0] || '').replace(/s$/, '');
function score(r, dt, ctx, V) {
  let s = Math.random() * 18, why = [];
  const d = ymd(dt), lo = ymd(addDays(dt, -28)), hi = ymd(addDays(dt, 28));
  // A · déjà servi (ou prévu) à moins de 4 semaines
  for (const [k, e] of Object.entries(S.plan)) { if (e.id !== r.id) continue; const kd = k.split('|')[0]; if (kd !== d && kd >= lo && kd <= hi) { s -= 100; why.push('recent'); break; } }
  // B · variété des protéines
  const p = proteinOf(r), same = ctx.filter(x => x.p === p).length;
  const near = ctx.some(x => x.p === p && Math.abs(fromYmd(x.d) - dt) <= 864e5 * 1.5);
  if (near) s -= 30;
  if (same >= 2) s -= 25 * (same - 1);
  if (p === 'rouge' && same >= 2) s -= 40;
  if (p === 'charcut' && same >= 2) s -= 30;
  if (p === 'poisson' && !ctx.some(x => x.p === 'poisson')) s += 22;
  // B bis · pas deux fois le même plat (ratatouille, gratin, boulettes…) dans la semaine
  const hw = headWord(r); if (hw && ctx.some(x => headWord(x.r) === hw)) s -= 35;
  // C · ingrédients frais déjà achetés pour un autre repas de la semaine
  const mine = perishOf(r); if (mine.size) { const others = new Set(); ctx.forEach(x => perishOf(x.r).forEach(q => others.add(q))); let n = 0; mine.forEach(q => { if (others.has(q)) n++; }); s += Math.min(3, n) * 8; }
  // D · produits fragiles proches des courses
  if (FRAGILE(r)) { const k = daysSinceShop(dt); if (k != null) s += k <= 2 ? 10 : -35; }
  // F · avis et favoris
  const v = V[r.id] || 0; s += Math.max(-60, Math.min(30, v * 12)); if (r.fav) s += 12;
  return s;
}
function best(list, dt, ctx) {
  if (!list.length) return null; const V = votes();
  const sc = list.map(r => [r, score(r, dt, ctx, V)]).sort((a, b) => b[1] - a[1]);
  return sc[0][0];
}
function fillWeek() {
  const used = new Set(weekEntries().map(e => e.r.id)); let added = 0; const miss = [];
  for (const p of plannedDays()) {
    if (S.plan[p.slot]) continue;
    const r = best(candidates(used, p.c.type, p.c.veg), p.dt, weekCtx());
    if (!r) { miss.push(dayName(p.dt) + (dayLbl(p.c) ? ' (' + dayLbl(p.c) + ')' : '')); continue; }
    S.plan[p.slot] = { id: r.id, parts: partsFor(p.dt) }; used.add(r.id); added++;
  }
  save('plan'); renderMenu();
  if (!plannedDays().length) return toast('Aucun soir prévu : réglez votre semaine dans Mon foyer');
  if (miss.length) toast(`${added} repas ajoutés. Pas de recette disponible pour : ${miss.join(', ')}`);
  else toast(added ? `${added} repas ajoutés au menu` : 'Votre semaine est déjà complète');
}
$('#menuList').addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a, slot = b.dataset.s, entry = S.plan[slot];
  if (a === 'gen') return fillWeek();
  if (!entry) return;
  if (a === 'open') return openRecipe(entry.id, entry.parts);
  if (a === 'swap') {
    const used = new Set(weekEntries().map(x => x.r.id));
    const sd = fromYmd(slot.split('|')[0]), r = best(slot.endsWith('soir') ? candidates(used, dayConf(sd).type, dayConf(sd).veg) : candidates(used, 'std'), sd, weekCtx(slot));
    if (!r) return toast('Pas d\'autre recette compatible disponible');
    const old = { ...entry }; S.plan[slot] = { id: r.id, parts: entry.parts }; save('plan'); renderMenu();
    toast('Remplacé par ' + r.title, () => { S.plan[slot] = old; save('plan'); renderMenu(); });
  }
  if (a === 'parts') {
    let n = entry.parts || people();
    modalDone = v => { if (v) { S.plan[slot].parts = n; save('plan'); renderMenu(); } };
    openModal(`<h2>Nombre de parts</h2><div class="stepper"><button data-p="-1" aria-label="Moins">−</button><b id="pN">${n}</b><button class="plus" data-p="1" aria-label="Plus">+</button></div><div class="acts"><button class="btn tom" data-m="ok">Valider</button><button class="btn ghost" data-m="no">Annuler</button></div>`);
    $('#sheet').querySelectorAll('[data-p]').forEach(x => x.addEventListener('click', () => { n = Math.max(1, n + +x.dataset.p); $('#pN').textContent = n; }));
  }
  if (a === 'vote') { const v = +b.dataset.v; entry.vote = entry.vote === v ? 0 : v; save('plan'); renderMenu(); if (entry.vote) toast(v > 0 ? 'Noté : elle reviendra plus souvent' : 'Noté : elle sera moins proposée'); return; }
  if (a === 'del') { const old = { ...entry }; delete S.plan[slot]; save('plan'); renderMenu(); toast('Retiré du menu', () => { S.plan[slot] = old; save('plan'); renderMenu(); }); }
});
$('#menuFill').addEventListener('click', fillWeek);
$('#wkPrev').addEventListener('click', () => { wk--; renderMenu(); });
$('#wkNext').addEventListener('click', () => { wk++; renderMenu(); });
function addToMenuDialog(preId) {
  if (!S.recipes.length) return toast('Ajoutez d\'abord une recette');
  const m = monday(wk);
  const dayOpts = DAYS.map((d, i) => { const x = addDays(m, i); return `<option value="${ymd(x)}">${dayName(x)} ${x.getDate()} ${MONTHS[x.getMonth()]}</option>`; }).join('');
  const recs = [...S.recipes].sort((a, b) => a.title.localeCompare(b.title, 'fr'));
  modalDone = v => {
    if (!v) return;
    const day = $('#adDay').value, meal = $('#adMeal').value, rid = $('#adRec').value;
    let r = S.recipes.find(x => x.id === rid);
    if (!r) { r = pick(candidates(new Set(weekEntries().map(e => e.r.id)))); if (!r) return toast('Aucune recette compatible disponible'); }
    S.plan[day + '|' + meal] = { id: r.id, parts: meal === 'soir' ? partsFor(fromYmd(day)) : people() }; save('plan'); renderMenu(); toast(r.title + ' ajouté au menu');
  };
  openModal(`<h2>Ajouter au menu</h2>
    <label for="adDay">Jour</label><select id="adDay">${dayOpts}</select>
    <label for="adMeal">Repas</label><select id="adMeal"><option value="soir">Soir</option><option value="midi">Midi</option></select>
    <label for="adRec">Recette</label><select id="adRec"><option value="">Au hasard, selon mon foyer</option>${recs.map(r => `<option value="${esc(r.id)}"${r.id === preId ? ' selected' : ''}>${esc(r.title)}</option>`).join('')}</select>
    <p class="hint">${wk === 0 ? 'Semaine en cours' : 'Semaine affichée dans le menu'}</p>
    <div class="acts"><button class="btn tom" data-m="ok">Ajouter</button><button class="btn ghost" data-m="no">Annuler</button></div>`);
  const today = new Date(); if (wk === 0) $('#adDay').value = ymd(today);
}
$('#menuAdd').addEventListener('click', () => addToMenuDialog());
$('#menuShop').addEventListener('click', () => {
  const E = weekEntries(); if (!E.length) return;
  const old = S.shop.map(x => ({ ...x }));
  S.shop = S.shop.filter(x => !(x.auto && !x.done));
  let n = 0;
  for (const e of E) { const f = e.r.servings ? e.parts / e.r.servings : 1; n += addItems(e.r.ingredients, f, e.r.title, true); }
  save('shop'); location.hash = '#courses';
  toast(`Liste prête : ${n} ingrédients`, () => { S.shop = old; save('shop'); render(); });
});

/* ---------- RECETTES ---------- */
let cat = 'Tout', q = '';
function filtered() {
  const k = norm(q);
  return S.recipes.filter(r => {
    if (cat === 'Favoris' && !r.fav) return false;
    if (cat === 'Rapide' && !((+r.prep || 0) + (+r.cook || 0) > 0 && (+r.prep || 0) + (+r.cook || 0) <= 30)) return false;
    if (cat === 'Végé' && !isVege(r)) return false;
    if (CATS.includes(cat) && r.cat !== cat) return false;
    return !k || norm(r.title + ' ' + r.ingredients.join(' ') + ' ' + r.notes).includes(k);
  }).sort((a, b) => (b.fav - a.fav) || a.title.localeCompare(b.title, 'fr'));
}
const totalTime = r => (+r.prep || 0) + (+r.cook || 0);
const dur = m => m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '') : m + ' min';
function renderRecipes() {
  const used = CATS.filter(c => S.recipes.some(r => r.cat === c));
  $('#cats').innerHTML = ['Tout', 'Favoris', 'Rapide', 'Végé', ...used].map(c => `<button class="chip" data-c="${esc(c)}" aria-pressed="${c === cat}">${esc(c)}</button>`).join('');
  const L = filtered();
  if (!S.recipes.length) { $('#list').innerHTML = `<div class="empty"><b>Votre carnet est vide</b>Ajoutez votre première recette, ou collez le texte d'une recette pour l'importer.<br><button class="btn tom" data-new="1">Nouvelle recette</button></div>`; return; }
  if (!L.length) { $('#list').innerHTML = `<div class="empty"><b>Aucune recette trouvée</b>Essayez un autre mot ou un autre filtre.</div>`; return; }
  $('#list').innerHTML = L.map(r => `<button class="rc" data-id="${esc(r.id)}"><div class="ph">${photo(r)}</div><b>${r.fav ? '<span class="fav" aria-label="Favori">♥</span> ' : ''}${esc(r.title)}</b><small>${esc([totalTime(r) ? dur(totalTime(r)) : '', r.cat].filter(Boolean).join(' · '))}</small></button>`).join('');
}
$('#cats').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { cat = b.dataset.c; renderRecipes(); } });
$('#q').addEventListener('input', e => { q = e.target.value; renderRecipes(); });
$('#list').addEventListener('click', e => { if (e.target.closest('[data-new]')) return openEditor(null); const b = e.target.closest('[data-id]'); if (b) openRecipe(b.dataset.id); });
$('#fab').addEventListener('click', () => openEditor(null));

/* ---------- Écrans plein écran ---------- */
const layer = $('#layer');
let layerKind = null, openId = null, parts = 0, tab = 'ing', editing = null, draftPhoto = '', wakeLock = null;
function showLayer(html, kind) { layer.innerHTML = html; layer.hidden = false; layerKind = kind; layer.scrollTop = 0; document.body.style.overflow = 'hidden'; }
function closeLayer() { releaseWake(); layer.hidden = true; layer.innerHTML = ''; layerKind = null; openId = null; editing = null; document.body.style.overflow = ''; render(); }

/* Fiche recette */
function openRecipe(id, p, keep) {
  const r = S.recipes.find(x => x.id === id); if (!r) return;
  openId = id; if (!keep) { parts = p || +r.servings || people(); tab = 'ing'; }
  const f = r.servings ? parts / r.servings : 1;
  const ings = r.ingredients.map((l, i) => { if (isSub(l)) return `<li class="sub">${esc(l.replace(/\s*:\s*$/, ''))}</li>`; const s = scaleText(l, f); if (isRemoved(l)) return `<li class="rm"><span>${s.q ? esc(s.q) + ' ' : ''}${esc(s.t)}</span><em>retiré</em></li>`; return `<li><input type="checkbox" id="ci${i}"><label for="ci${i}">${s.q ? `<b>${esc(s.q)}</b> ` : ''}${esc(s.t)}</label></li>`; }).join('');
  const rmN = r.ingredients.filter(isRemoved).length;
  const tags = [r.cat, isVege(r) ? 'Végé' : '', ...(r.tags || []).map(t => (TAGS.find(x => x[0] === t) || [, ''])[1])].filter(Boolean).join(' · ');
  showLayer(`<div class="inner">
    <div class="band" style="padding-bottom:46px">
      <div class="row between"><button class="glass round" data-a="close" aria-label="Retour">${SVG(I.back)}</button><button class="round" data-a="fav" aria-pressed="${r.fav}" aria-label="${r.fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}" style="border:0;background:${r.fav ? 'var(--tom)' : 'rgba(255,255,255,.16)'};color:#fff">${SVG(I.heart)}</button></div>
      <div class="hero"><div style="flex:1"><span class="tag mint">${esc(tags)}</span><h1>${esc(r.title)}</h1></div><div class="ph">${photo(r)}</div></div>
    </div>
    <div class="pad">
      <div class="card overlap facts">
        <div><p>Prépa</p><b>${r.prep ? dur(+r.prep) : '–'}</b></div>
        <div><p>Cuisson</p><b>${r.cook ? dur(+r.cook) : '–'}</b></div>
        <div class="stepper"><button data-a="minus" aria-label="Moins de parts">−</button><span><b>${parts}</b><p>parts</p></span><button class="plus" data-a="plus" aria-label="Plus de parts">+</button></div>
      </div>
      <div class="seg"><button data-a="tab-ing" aria-pressed="${tab === 'ing'}">Ingrédients</button><button data-a="tab-steps" aria-pressed="${tab === 'steps'}">Étapes</button></div>
      ${tab === 'ing' ? `<ul class="ings">${ings || '<li class="mute">Aucun ingrédient</li>'}</ul>` : `<ol class="steps">${r.steps.map(s => isSub(s) ? `<li class="sub">${esc(s.replace(/\s*:\s*$/, ''))}</li>` : `<li><span>${esc(s)}</span></li>`).join('') || '<li class="mute">Aucune étape</li>'}</ol>`}
      ${rmN ? `<div class="card note" style="margin-top:12px">${rmN} ingrédient${rmN > 1 ? 's' : ''} retiré${rmN > 1 ? 's' : ''} selon votre foyer (${esc(S.foyer.remove.join(', '))}) : ignorez-les aussi dans les étapes.</div>` : ''}
      ${r.notes ? `<div class="card notes"><b>Notes</b><p>${esc(r.notes)}</p></div>` : ''}
      <div class="more"><button class="btn" data-a="plan">Ajouter au menu</button><button class="btn" data-a="edit">Modifier</button><button class="btn ghost danger" data-a="del">Supprimer</button></div>
    </div>
    <div class="bottombar"><button class="btn teal" data-a="cook"${r.steps.length ? '' : ' disabled'}>Cuisiner</button><button class="btn tom" data-a="shop">${SVG(I.cart)}Aux courses</button></div>
  </div>`, 'recipe');
}

/* Mode cuisine */
let stepI = 0;
function stepIngredients(r, i, f) {
  const t = ' ' + norm(r.steps[i]) + ' ';
  return r.ingredients.filter(l => !isSub(l) && !isRemoved(l)).filter(l => { const words = norm(parseLine(l).name).replace(/\(.*?\)/g, '').split(/[^a-z']+/).filter(w => w.length > 3 && !['frais', 'fraiche', 'grosse', 'petite', 'petit', 'gros', 'bien', 'mure', 'mures', 'soupe', 'cafe'].includes(w)); return words.slice(0, 2).some(w => t.includes(w.replace(/(s|x)$/, ''))); }).map(l => scaleText(l, f));
}
function openCook(i) {
  const r0 = S.recipes.find(x => x.id === openId); if (!r0) return;
  const secs = []; let sec = ''; const steps = [];
  for (const l of r0.steps) { if (isSub(l)) sec = l.replace(/\s*:\s*$/, ''); else { steps.push(l); secs.push(sec); } }
  if (!steps.length) return; const r = { ...r0, steps };
  stepI = Math.max(0, Math.min(i, r.steps.length - 1));
  const f = r.servings ? parts / r.servings : 1, n = r.steps.length;
  const need = stepIngredients(r, stepI, f), bgs = ['#ffd9c7', '#ffe7a3', '#bfe6d6', '#f9d4dc'];
  showLayer(`<div class="inner cook"><div class="pad" style="padding-top:calc(20px + var(--safeT))">
    <div class="row center gap8" style="gap:12px"><button class="glass round" data-a="cookclose" aria-label="Quitter le mode cuisine">${SVG(I.close)}</button><div><p class="small" style="color:var(--mint)">${esc(r.title)} · ${parts} parts</p><p style="font-size:18px;font-weight:700">Étape ${stepI + 1} sur ${n}</p></div></div>
    <div class="segs" style="grid-template-columns:repeat(${Math.min(n, 12)},minmax(0,1fr))">${r.steps.slice(0, 12).map((_, j) => `<i class="${j <= stepI ? 'on' : ''}"></i>`).join('')}</div>
    <div class="stepcard">${secs[stepI] ? `<p class="need" style="margin:0 0 8px">${esc(secs[stepI])}</p>` : ''}<p class="big">${esc(r.steps[stepI])}</p>${need.length ? `<p class="need">Pour cette étape</p><div class="chips wrapc">${need.map((s, j) => `<span style="background:${bgs[j % 4]}">${s.q ? `<b>${esc(s.q)}</b> ` : ''}${esc(s.t)}</span>`).join('')}</div>` : ''}</div>
    ${stepI < n - 1 ? `<div class="nextbox"><span>${stepI + 2}</span><p><b>Ensuite :</b> ${esc(r.steps[stepI + 1])}</p></div>` : `<div class="nextbox"><span>✓</span><p><b>Dernière étape.</b> Bon appétit !</p></div>`}
    <p class="awake" id="awake" hidden>${SVG(I.sun)}L'écran reste allumé</p>
  </div>
  <div class="bottombar cookbar"><button class="btn ghost" data-a="prev"${stepI ? '' : ' disabled'}>Précédent</button><button class="btn tom" data-a="${stepI < n - 1 ? 'nextstep' : 'finish'}">${stepI < n - 1 ? 'Suivant' : 'Terminé'}</button></div></div>`, 'cook');
  requestWake();
}
async function requestWake() { try { if (!wakeLock && navigator.wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } if (wakeLock && $('#awake')) $('#awake').hidden = false; } catch (e) { } }
function releaseWake() { try { wakeLock && wakeLock.release(); } catch (e) { } wakeLock = null; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && layerKind === 'cook') requestWake(); });

layer.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'close') return closeLayer();
  if (a === 'cancelEdit') return editing && editing.id ? openRecipe(editing.id) : closeLayer();
  if (a === 'photoDel') { draftPhoto = ''; $('#phPrev').innerHTML = illu($('#fCat').value); return; }
  if (a === 'parse') return parseIntoForm();
  if (a === 'chipEq') { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); return; }
  const r = S.recipes.find(x => x.id === openId); if (!r) return;
  if (a === 'cookclose') { releaseWake(); return openRecipe(r.id, parts, true); }
  if (a === 'prev') return openCook(stepI - 1);
  if (a === 'nextstep') return openCook(stepI + 1);
  if (a === 'finish') { releaseWake(); openRecipe(r.id, parts, true); return r.photo ? toast('Bon appétit !') : toast('Bon appétit ! Une photo du plat ?', () => { photoFor = r.id; $('#quickPhoto').click(); }, 'Photo'); }
  if (a === 'fav') { r.fav = !r.fav; save('recipes'); return openRecipe(r.id, parts, true); }
  if (a === 'minus' && parts > 1) { parts--; return openRecipe(r.id, parts, true); }
  if (a === 'plus') { parts++; return openRecipe(r.id, parts, true); }
  if (a === 'tab-ing' || a === 'tab-steps') { tab = a === 'tab-ing' ? 'ing' : 'steps'; return openRecipe(r.id, parts, true); }
  if (a === 'cook') return openCook(0);
  if (a === 'shop') { const old = S.shop.map(x => ({ ...x })); const n = addItems(r.ingredients, r.servings ? parts / r.servings : 1, r.title, false); save('shop'); return toast(`${n} ingrédients ajoutés aux courses`, () => { S.shop = old; save('shop'); }); }
  if (a === 'plan') return addToMenuDialog(r.id);
  if (a === 'edit') return openEditor(r);
  if (a === 'del') {
    if (!await ask(`Supprimer « ${r.title} » ?`, 'Supprimer')) return;
    const i = S.recipes.indexOf(r), oldPlan = { ...S.plan };
    S.recipes.splice(i, 1); for (const k in S.plan) if (S.plan[k].id === r.id) delete S.plan[k];
    save('recipes'); save('plan'); closeLayer();
    toast('Recette supprimée', () => { S.recipes.splice(i, 0, r); S.plan = oldPlan; save('recipes'); save('plan'); render(); });
  }
});

/* Éditeur, avec import depuis un texte collé */
function openEditor(r, draft) {
  editing = r ? { id: r.id } : { id: null }; openId = r ? r.id : null;
  const d = draft || r || { title: '', cat: 'Plat', servings: people(), prep: '', cook: '', ingredients: [], steps: [], notes: '', photo: '', flags: { gluten: false, lactose: false }, equip: [] };
  draftPhoto = d.photo || '';
  showLayer(`<div class="inner">
    <div class="band"><div class="row between center"><button class="glass round" data-a="cancelEdit" aria-label="Annuler">${SVG(I.close)}</button><button class="btn tom" type="submit" form="edF">Enregistrer</button></div><h1 style="margin-top:14px">${r ? 'Modifier' : 'Nouvelle recette'}</h1></div>
    <form class="pad form" id="edF" novalidate>
      ${r ? '' : `<div class="card" style="margin-top:16px"><b>Importer depuis un texte</b><p class="hint">Collez une recette copiée d'un site, d'un message ou de vos notes : je remplis les champs, vous vérifiez.</p><textarea id="fPaste" placeholder="Titre&#10;Ingrédients&#10;- 200 g de farine&#10;Préparation&#10;1. Mélanger…" aria-label="Texte de la recette à importer"></textarea><button type="button" class="btn teal" data-a="parse">Remplir automatiquement</button></div>`}
      <label class="l" for="fTitle">Nom de la recette</label><input id="fTitle" value="${esc(d.title)}" placeholder="Ex. Gratin dauphinois">
      <label class="l" for="fCat">Catégorie</label><select id="fCat">${CATS.map(c => `<option${c === d.cat ? ' selected' : ''}>${c}</option>`).join('')}</select>
      <div class="row3"><div><label class="l" for="fServ">Parts</label><input id="fServ" type="number" inputmode="numeric" min="1" value="${esc(d.servings)}"></div><div><label class="l" for="fPrep">Prépa (min)</label><input id="fPrep" type="number" inputmode="numeric" min="0" value="${esc(d.prep)}"></div><div><label class="l" for="fCook">Cuisson (min)</label><input id="fCook" type="number" inputmode="numeric" min="0" value="${esc(d.cook)}"></div></div>
      <label class="l" for="fIng">Ingrédients</label><textarea id="fIng" placeholder="200 g de farine&#10;3 œufs&#10;50 cl de lait">${esc(d.ingredients.join('\n'))}</textarea><p class="hint">Un par ligne, la quantité au début : elle s'ajustera au nombre de parts.</p>
      <label class="l" for="fSteps">Étapes</label><textarea id="fSteps" placeholder="Une étape par ligne">${esc(d.steps.join('\n'))}</textarea>
      <label class="l" for="fNotes">Notes</label><textarea id="fNotes" style="min-height:80px" placeholder="Astuces, variantes, accompagnement…">${esc(d.notes)}</textarea>
      <label class="l">Convient pour</label><div class="checks"><label><input type="checkbox" id="fGluten"${d.flags && d.flags.gluten ? ' checked' : ''}>Sans gluten</label><label><input type="checkbox" id="fLactose"${d.flags && d.flags.lactose ? ' checked' : ''}>Sans lactose</label></div>
      <p class="hint">« Végétarien » et « sans porc » sont détectés tout seuls à partir des ingrédients.</p>
      <label class="l">Pour quels soirs</label><div class="chips wrapc">${TAGS.map(([k, l]) => `<button type="button" class="chip" data-a="chipEq" data-tag="${k}" aria-pressed="${(d.tags || []).includes(k)}">${l}</button>`).join('')}</div><p class="hint">Utilisé pour remplir les soirs « pâtes », « gnocchis » et « plaisir » de votre semaine.</p>
      <label class="l">Équipement nécessaire</label><div class="chips wrapc">${EQUIP.map(x => `<button type="button" class="chip" data-a="chipEq" data-eq="${esc(x)}" aria-pressed="${(d.equip || []).includes(x)}">${esc(x)}</button>`).join('')}</div>
      <label class="l" for="fPhoto">Photo</label><div class="photoBox"><div class="ph" id="phPrev">${draftPhoto ? `<img src="${esc(draftPhoto)}" alt="Aperçu">` : illuFor(d)}</div><div><input id="fPhoto" type="file" accept="image/*"><p class="hint">Recadrée en rond et légèrement retouchée.</p>${draftPhoto ? '<button type="button" class="btn ghost" data-a="photoDel" style="margin-top:6px">Retirer la photo</button>' : ''}</div></div>
    </form></div>`, 'edit');
  $('#fCat').addEventListener('change', () => { if (!draftPhoto) $('#phPrev').innerHTML = illu($('#fCat').value); });
  $('#fPhoto').addEventListener('change', async e => { const file = e.target.files[0]; if (!file) return; try { draftPhoto = await compress(file); $('#phPrev').innerHTML = `<img src="${esc(draftPhoto)}" alt="Aperçu">`; } catch (err) { toast('Image illisible'); } });
  $('#edF').addEventListener('submit', e => {
    e.preventDefault();
    const v = readForm();
    if (!v.title) { $('#fTitle').focus(); return toast('Donnez un nom à la recette'); }
    const now = Date.now(); let id = editing.id;
    if (id) { const r0 = S.recipes.find(x => x.id === id); Object.assign(r0, v, { updated: now }); }
    else { id = uid(); S.recipes.push(cleanRecipe({ id, fav: false, created: now, updated: now, ...v })); }
    save('recipes'); editing = null; openRecipe(id); toast('Recette enregistrée');
  });
}
const lines = s => s.split('\n').map(x => x.replace(/^\s*([-•*·–—]|\d+[.)/-]|étape\s*\d+\s*[:.-]?)\s*/i, '').trim()).filter(Boolean);
function readForm() {
  const ingredients = lines($('#fIng').value), steps = lines($('#fSteps').value);
  const eq = [...layer.querySelectorAll('[data-eq][aria-pressed=true]')].map(b => b.dataset.eq);
  return { title: $('#fTitle').value.trim(), cat: $('#fCat').value, servings: +$('#fServ').value || '', prep: +$('#fPrep').value || '', cook: +$('#fCook').value || '', ingredients, steps, notes: $('#fNotes').value.trim(), photo: draftPhoto, flags: { gluten: $('#fGluten').checked, lactose: $('#fLactose').checked }, equip: eq.length ? eq : guessEquip(steps), tags: [...layer.querySelectorAll('[data-tag][aria-pressed=true]')].map(b => b.dataset.tag) };
}
/* Import depuis un texte : règles simples, sans IA ni connexion */
function parseRecipeText(txt) {
  const L = txt.replace(/\r/g, '').split('\n').map(x => x.trim());
  const out = { title: '', ingredients: [], steps: [], notes: [], servings: '', prep: '', cook: '' };
  let mode = 'head';
  const isIngH = l => /^(les\s+)?ingr[ée]dients?\b/i.test(l);
  const isStepH = l => /^(la\s+)?(pr[ée]paration|[ée]tapes?|recette|instructions?|d[ée]roul[ée]|r[ée]alisation|m[ée]thode)\b\s*:?$/i.test(l) || /^(pr[ée]paration|[ée]tapes)\s*:/i.test(l);
  const isNoteH = l => /^(notes?|astuces?|conseils?)\b\s*:?/i.test(l);
  const mins = s => { const h = s.match(/(\d+)\s*h(?:eures?)?\s*(\d+)?/i); if (h) return (+h[1]) * 60 + (+(h[2] || 0)); const m = s.match(/(\d+)\s*min/i); return m ? +m[1] : ''; };
  for (const raw of L) {
    if (!raw) continue;
    const l = raw.replace(/\s+/g, ' ');
    const pers = l.match(/(?:pour\s+)?(\d+)\s*(personnes?|pers\.?|parts?|portions?|couverts?)/i);
    if (/^(temps de )?pr[ée]paration\s*:\s*\d|^temps de pr[ée]paration\b.{0,20}\d/i.test(l)) { out.prep = mins(l); continue; }
    if (/^(temps de )?cuisson\s*:\s*\d|^temps de cuisson\b.{0,20}\d/i.test(l)) { out.cook = mins(l); continue; }
    if (isIngH(l)) { mode = 'ing'; const after = l.replace(/^(les\s+)?ingr[ée]dients?\s*(\(.*?\))?\s*:?/i, '').trim(); if (pers) out.servings = +pers[1]; if (after && !pers) out.ingredients.push(after); continue; }
    if (isStepH(l)) { mode = 'steps'; continue; }
    if (isNoteH(l)) { mode = 'notes'; const after = l.replace(/^(notes?|astuces?|conseils?)\s*:?/i, '').trim(); if (after) out.notes.push(after); continue; }
    if (pers && l.length < 40) { out.servings = +pers[1]; continue; }
    if (mode === 'head') { if (!out.title) { out.title = l.replace(/^#+\s*/, ''); continue; } if (QRE.test(l) || /^[-•*]/.test(l)) { mode = 'ing'; } else { continue; } }
    const clean = l.replace(/^\s*([-•*·–—]|\d+[.)/-]\s|étape\s*\d+\s*[:.-]?)\s*/i, '').trim();
    if (!clean) continue;
    if (mode === 'ing') out.ingredients.push(clean);
    else if (mode === 'steps') out.steps.push(clean);
    else out.notes.push(clean);
  }
  return out;
}
function parseIntoForm() {
  const t = $('#fPaste').value.trim(); if (!t) return toast('Collez d\'abord le texte d\'une recette');
  const p = parseRecipeText(t);
  if (p.title && !$('#fTitle').value) $('#fTitle').value = p.title;
  if (p.servings) $('#fServ').value = p.servings;
  if (p.prep) $('#fPrep').value = p.prep;
  if (p.cook) $('#fCook').value = p.cook;
  if (p.ingredients.length) $('#fIng').value = p.ingredients.join('\n');
  if (p.steps.length) $('#fSteps').value = p.steps.join('\n');
  if (p.notes.length) $('#fNotes').value = p.notes.join('\n');
  const t2 = norm(p.title + ' ' + p.ingredients.join(' '));
  if (/gateau|tarte sucree|cookie|crepe|mousse au chocolat|cake|brownie|clafoutis|tiramisu|fondant|muffin|creme brulee|panna cotta/.test(t2)) $('#fCat').value = 'Dessert';
  else if (/soupe|veloute|potage/.test(t2)) $('#fCat').value = 'Soupe';
  if (!draftPhoto) $('#phPrev').innerHTML = illu($('#fCat').value);
  toast(`${p.ingredients.length} ingrédients et ${p.steps.length} étapes trouvés : vérifiez avant d'enregistrer`);
  $('#fTitle').scrollIntoView({ block: 'center', behavior: 'smooth' });
}
function compress(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height), M = Math.min(900, s), c = document.createElement('canvas');
      c.width = c.height = M; const ctx = c.getContext('2d');
      try { ctx.filter = 'brightness(1.04) contrast(1.05) saturate(1.12)'; } catch (e) { }
      ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, M, M);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', .8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(); };
    img.src = url;
  });
}

/* ---------- COURSES ---------- */
function addItems(list, f, src, auto) {
  let n = 0;
  for (const line of list) {
    if (isSub(line) || isRemoved(line)) continue; const p = parseLine(line); if (!p.rest) continue;
    const qty = p.qty == null ? null : (p.qty2 != null ? p.qty2 : p.qty) * f;
    const ex = S.shop.find(x => !x.done && x.key === p.key && ((x.qty == null) === (qty == null)));
    if (ex) { if (qty != null) ex.qty += qty; if (!ex.src.includes(src)) ex.src.push(src); ex.auto = ex.auto && auto; }
    else S.shop.push({ id: uid(), key: p.key, qty, rest: p.rest, rayon: rayonOf(p.name), done: false, src: src ? [src] : [], auto, whole: !METRIC.includes(p.unitKey) && !['cas', 'cac', 'tasse', 'verre'].includes(p.unitKey) });
    n++;
  }
  return n;
}
const itemText = x => { if (x.qty == null) return x.rest; if (x.whole) return Math.max(1, Math.ceil(x.qty - 0.01)) + ' ' + x.rest; const [q, t] = down(x.qty, x.key.split('|')[0], x.rest); return fmt(q) + ' ' + t; };
function renderShop() {
  const tot = S.shop.length, done = S.shop.filter(x => x.done).length, pct = tot ? Math.round(done / tot * 100) : 0;
  $('#shopSub').textContent = tot ? `${tot} article${tot > 1 ? 's' : ''} · ${done} dans le panier` : 'Liste vide';
  $('#shopPct').textContent = tot ? pct + ' %' : '';
  $('#shopBar').style.width = pct + '%';
  $('#shopActs').hidden = !tot;
  if (!tot) { $('#shop').innerHTML = `<div class="empty"><b>Rien à acheter</b>Composez votre menu puis touchez « Créer la liste de courses », ou ajoutez un article ci-dessus.</div>`; return; }
  $('#shop').innerHTML = RAYONS.map(([name, dot]) => {
    const its = S.shop.filter(x => x.rayon === name).sort((a, b) => a.done - b.done);
    if (!its.length) return '';
    return `<p class="aisle"><i style="background:${dot}"></i>${esc(name)}</p><div class="list">${its.map(x => `<div class="it${x.done ? ' done' : ''}"><input type="checkbox" id="s-${esc(x.id)}" data-id="${esc(x.id)}"${x.done ? ' checked' : ''}><label for="s-${esc(x.id)}"><span>${esc(itemText(x))}</span>${x.src.length ? `<small>${esc(x.src[0])}${x.src.length > 1 ? ' + ' + (x.src.length - 1) : ''}</small>` : ''}</label><button class="x" data-x="${esc(x.id)}" aria-label="Retirer ${esc(itemText(x))}">${SVG(I.close)}</button></div>`).join('')}</div>`;
  }).join('');
}
$('#shopForm').addEventListener('submit', e => { e.preventDefault(); const t = $('#shopIn').value.trim(); if (!t) return; addItems([t], 1, '', false); save('shop'); $('#shopIn').value = ''; renderShop(); });
$('#shop').addEventListener('change', e => { const x = S.shop.find(i => i.id === e.target.dataset.id); if (x) { x.done = e.target.checked; save('shop'); renderShop(); } });
$('#shop').addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; const i = S.shop.findIndex(x => x.id === b.dataset.x), it = S.shop[i]; S.shop.splice(i, 1); save('shop'); renderShop(); toast('Article retiré', () => { S.shop.splice(i, 0, it); save('shop'); renderShop(); }); });
$('#shopClearDone').addEventListener('click', () => { const old = S.shop; S.shop = S.shop.filter(x => !x.done); save('shop'); renderShop(); toast('Articles cochés retirés', () => { S.shop = old; save('shop'); renderShop(); }); });
$('#shopClearAll').addEventListener('click', async () => { if (!S.shop.length || !await ask('Vider toute la liste de courses ?', 'Vider')) return; const old = S.shop; S.shop = []; save('shop'); renderShop(); toast('Liste vidée', () => { S.shop = old; save('shop'); renderShop(); }); });

/* ---------- FOYER ---------- */
function renderFoyer() {
  const f = S.foyer;
  const w = f.week, order = [0, 1, 2, 3, 4, 5, 6].map(i => (w.start + i) % 7), dn = i => DAYS[(i + 6) % 7];
  $('#week').innerHTML = `<div class="row between center wrap gap8"><span class="small mute">La semaine commence le</span><span class="chips">${[[1, 'Lundi'], [0, 'Dimanche'], [6, 'Samedi']].map(([k, l]) => `<button class="chip" data-ws="${k}" aria-pressed="${w.start === k}">${l}</button>`).join('')}</span></div>` +
    order.map(i => { const c = w.days[i]; return `<div class="wday${c.type === 'off' ? ' off' : ''}"><span class="wd"><b>${dn(i)} soir</b>${c.type === 'off' ? '' : `<button class="vchip${c.veg ? ' on' : ''}" data-veg="${i}" aria-label="${dn(i)} : ${(VEG.find(v => v[0] === (c.veg || '')) || VEG[0])[1]}, toucher pour changer">${(VEG.find(v => v[0] === (c.veg || '')) || VEG[0])[1]}</button>`}</span><select data-wd="${i}" aria-label="${dn(i)} soir">${DTYPES.map(([k, l]) => `<option value="${k}"${c.type === k ? ' selected' : ''}>${l}</option>`).join('')}</select><span class="box${c.type === 'off' ? ' dis' : ''}"><button data-box="${i}" data-d="-1" aria-label="Une gamelle de moins le ${dn(i)}"${c.type === 'off' || !c.box ? ' disabled' : ''}>−</button><span><b>${c.box}</b><small>gamelle${c.box > 1 ? 's' : ''}</small></span><button class="plus" data-box="${i}" data-d="1" aria-label="Une gamelle de plus le ${dn(i)}"${c.type === 'off' ? ' disabled' : ''}>+</button></span></div>`; }).join('') +
    `<p class="small mute" style="margin:10px 0 0">${Object.values(w.days).filter(x => x.type !== 'off').length} soirs prévus · ${people()} parts par repas + ${Object.values(w.days).filter(x => x.type !== 'off').reduce((a, x) => a + x.box, 0)} gamelles sur la semaine.<br>Touchez « Viande ok » sous un soir pour le passer en « Sans viande » (poisson accepté) puis « Végétarien » (ni viande ni poisson).</p>`;
  $('#shopDays').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => `<button class="chip" data-sd="${d}" aria-pressed="${f.shopDays.includes(d)}">${DAYS[(d + 6) % 7].slice(0, 3)}.</button>`).join('');
  $('#removeList').innerHTML = (f.remove || []).map((d, i) => `<button class="chip no" data-rm="${i}" aria-label="Ne plus retirer ${esc(d)}">${esc(d)} ×</button>`).join('') || '<p class="small mute">Aucun.</p>';
  $('#people').innerHTML = [['adults', 'Adultes', '#ffd9c7'], ['kids', 'Enfants', '#ffe7a3']].map(([k, l, bg]) => `<div class="person"><span class="l"><i style="background:${bg}">${SVG(k === 'perWeek' ? I.pot : I.person)}</i>${l}</span><span class="stepper"><button data-k="${k}" data-d="-1" aria-label="Moins">−</button><b>${f[k]}</b><button class="plus" data-k="${k}" data-d="1" aria-label="Plus">+</button></span></div>`).join('');
  $('#diets').innerHTML = DIETS.map(([k, l]) => `<button class="chip" data-diet="${k}" aria-pressed="${f.diets.includes(k)}">${l}</button>`).join('');
  $('#dislikes').innerHTML = f.dislikes.map((d, i) => `<button class="chip no" data-dis="${i}" aria-label="Retirer ${esc(d)}">${esc(d)} ×</button>`).join('') || '<p class="small mute">Aucun ingrédient exclu.</p>';
  $('#equip').innerHTML = EQUIP.map(x => `<button class="chip" data-eqf="${esc(x)}" aria-pressed="${f.equip.includes(x)}">${esc(x)}</button>`).join('');
  renderSave();
}
const saveFoyer = () => { save('foyer'); renderFoyer(); };
$('#people').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k, min = k === 'adults' || k === 'perWeek' ? 1 : 0, max = k === 'perWeek' ? 14 : 20; S.foyer[k] = Math.max(min, Math.min(max, S.foyer[k] + +b.dataset.d)); saveFoyer(); });
$('#diets').addEventListener('click', e => { const b = e.target.closest('[data-diet]'); if (!b) return; const k = b.dataset.diet, d = S.foyer.diets; S.foyer.diets = d.includes(k) ? d.filter(x => x !== k) : [...d, k]; saveFoyer(); });
$('#dislikes').addEventListener('click', e => { const b = e.target.closest('[data-dis]'); if (!b) return; S.foyer.dislikes.splice(+b.dataset.dis, 1); saveFoyer(); });
$('#dislikeForm').addEventListener('submit', e => { e.preventDefault(); const t = $('#dislikeIn').value.trim(); if (!t) return; if (!S.foyer.dislikes.some(d => norm(d) === norm(t))) S.foyer.dislikes.push(t); $('#dislikeIn').value = ''; saveFoyer(); });
$('#week').addEventListener('click', e => {
  const b = e.target.closest('[data-ws],[data-box]'); if (!b || b.disabled) return;
  if (b.dataset.ws != null) S.foyer.week.start = +b.dataset.ws;
  else {
    const wd = +b.dataset.box, d = S.foyer.week.days[wd], old = people() + d.box;
    d.box = Math.max(0, Math.min(6, d.box + +b.dataset.d));
    // met à jour les soirs déjà planifiés (cette semaine et après) restés au nombre de parts par défaut
    const from = ymd(monday(0));
    for (const [k, v] of Object.entries(S.plan)) { const [day, meal] = k.split('|'); if (meal === 'soir' && day >= from && fromYmd(day).getDay() === wd && v.parts === old) v.parts = people() + d.box; }
    save('plan');
  }
  saveFoyer();
});
$('#week').addEventListener('click', e => { const b = e.target.closest('[data-veg]'); if (!b) return; const d = S.foyer.week.days[+b.dataset.veg], k = VEG.findIndex(v => v[0] === (d.veg || '')); d.veg = VEG[(k + 1) % VEG.length][0]; saveFoyer(); });
$('#week').addEventListener('change', e => { const s2 = e.target.closest('[data-wd]'); if (!s2) return; const d = S.foyer.week.days[+s2.dataset.wd]; d.type = s2.value; if (d.type === 'off') d.box = 0; saveFoyer(); });
$('#shopDays').addEventListener('click', e => { const b = e.target.closest('[data-sd]'); if (!b) return; const d = +b.dataset.sd, a = S.foyer.shopDays; S.foyer.shopDays = a.includes(d) ? a.filter(x => x !== d) : [...a, d]; saveFoyer(); });
$('#removeList').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; S.foyer.remove.splice(+b.dataset.rm, 1); saveFoyer(); });
$('#removeForm').addEventListener('submit', e => { e.preventDefault(); const t = $('#removeIn').value.trim(); if (!t) return; S.foyer.remove = S.foyer.remove || []; if (!S.foyer.remove.some(d => norm(d) === norm(t))) S.foyer.remove.push(t); $('#removeIn').value = ''; saveFoyer(); });
$('#equip').addEventListener('click', e => { const b = e.target.closest('[data-eqf]'); if (!b) return; const k = b.dataset.eqf, q2 = S.foyer.equip; S.foyer.equip = q2.includes(k) ? q2.filter(x => x !== k) : [...q2, k]; saveFoyer(); });

/* Sauvegarde */
const dump = () => JSON.stringify({ app: 'maumau-mijote', version: 2, date: new Date().toISOString(), recipes: S.recipes, shop: S.shop, plan: S.plan, foyer: S.foyer });
async function renderSave() {
  const sz = new Blob([dump()]).size, mb = sz > 1e6 ? (sz / 1e6).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(sz / 1e3)) + ' Ko';
  $('#stats').innerHTML = `<div><b>${S.recipes.length}</b><span>recettes</span></div><div><b>${S.recipes.filter(r => r.photo).length}</b><span>photos</span></div><div><b>${mb}</b><span>au total</span></div>`;
  let p = false; try { p = await navigator.storage?.persisted?.(); } catch (e) { }
  $('#persistTxt').textContent = !db ? 'Le stockage n\'est pas disponible dans ce navigateur : vos données ne seront pas gardées.' : p ? 'Stockage permanent activé : le téléphone ne supprimera pas vos données de lui-même.' : 'Stockage normal : le téléphone peut effacer les données s\'il manque de place.';
  $('#persistBtn').hidden = !!p || !db;
}
$('#persistBtn').addEventListener('click', async () => { let ok = false; try { ok = await navigator.storage.persist(); } catch (e) { } toast(ok ? 'Stockage permanent activé' : 'Refusé : ouvrez l\'appli depuis son icône puis réessayez'); renderSave(); });
$('#expDl').addEventListener('click', () => { try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([dump()], { type: 'application/json' })); a.download = 'maumau-mijote-' + ymd(new Date()) + '.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Sauvegarde téléchargée'); } catch (e) { toast('Téléchargement impossible : utilisez « Copier le texte »'); } });
$('#expCp').addEventListener('click', async () => { try { await navigator.clipboard.writeText(dump()); toast('Sauvegarde copiée'); } catch (e) { $('#impTxt').value = dump(); $('#impTxt').select(); toast('Texte affiché ci-dessous : copiez-le'); } });
$('#impFile').addEventListener('change', async e => { const f = e.target.files[0]; if (f) $('#impTxt').value = await f.text(); });
async function doImport(replace) {
  let d; try { d = JSON.parse($('#impTxt').value); } catch (e) { return toast('Ce texte n\'est pas une sauvegarde valide'); }
  if (!d || !Array.isArray(d.recipes)) return toast('Ce fichier ne contient pas de recettes');
  const recs = d.recipes.map(cleanRecipe), shop = (Array.isArray(d.shop) ? d.shop : []).map(cleanItem), plan = migratePlan(d.plan);
  if (replace) {
    if (!await ask(`Remplacer tout votre carnet par cette sauvegarde (${recs.length} recettes) ?`, 'Remplacer')) return;
    S.recipes = recs; S.shop = shop; S.plan = plan; if (d.foyer) S.foyer = cleanFoyer(d.foyer); toast('Carnet restauré');
  } else {
    let n = 0; for (const r of recs) { const i = S.recipes.findIndex(x => x.id === r.id); if (i < 0) { S.recipes.push(r); n++; } else if (r.updated > (S.recipes[i].updated || 0)) S.recipes[i] = r; }
    for (const i of shop) if (!S.shop.some(x => x.id === i.id)) S.shop.push(i);
    S.plan = { ...plan, ...S.plan };
    if (d.foyer && await ask('Ce fichier contient aussi des réglages du foyer (semaine type, ingrédients à retirer, équipement). Les appliquer à votre foyer ?', 'Appliquer')) S.foyer = cleanFoyer(d.foyer);
    toast(n + ' nouvelles recettes ajoutées');
  }
  ['recipes', 'shop', 'plan', 'foyer'].forEach(save); $('#impTxt').value = ''; $('#impFile').value = ''; render();
}
$('#impMerge').addEventListener('click', () => doImport(false));
$('#impReplace').addEventListener('click', () => doImport(true));
function migratePlan(p) { const out = {}; if (p && typeof p === 'object') for (const [k, v] of Object.entries(p)) { if (!/^\d{4}-\d\d-\d\d\|(midi|soir)$/.test(k)) continue; if (typeof v === 'string') out[k] = { id: v, parts: null }; else if (v && v.id) out[k] = { id: String(v.id), parts: +v.parts || null }; } return out; }
function cleanWeek(w) { const d = DEF_WEEK(); if (!w || typeof w !== 'object') return d; const start = [0, 1, 6].includes(+w.start) ? +w.start : 1; const days = {}; for (let i = 0; i < 7; i++) { const x = (w.days || {})[i] || d.days[i]; days[i] = { type: DTYPES.some(t => t[0] === x.type) ? x.type : 'std', veg: VEG.some(v => v[0] && v[0] === x.veg) ? x.veg : '', box: x.box === true ? 1 : Math.max(0, Math.min(6, Math.round(+x.box) || 0)) }; } return { start, days }; }
function cleanFoyer(f) { return { adults: Math.max(1, +f.adults || 2), kids: Math.max(0, +f.kids || 0), diets: (f.diets || []).filter(k => DIETS.some(d => d[0] === k)), dislikes: (f.dislikes || []).map(String).filter(Boolean), remove: (f.remove || []).map(String).filter(Boolean), shopDays: (Array.isArray(f.shopDays) ? f.shopDays : [6]).map(Number).filter(d => d >= 0 && d <= 6), equip: (f.equip || []).filter(e => EQUIP.includes(e)), perWeek: Math.min(14, Math.max(1, +f.perWeek || 5)), week: cleanWeek(f.week) }; }

/* ---------- Exemples (premier lancement seulement) ---------- */
const SEED = [
  { title: 'Ratatouille', cat: 'Plat', servings: 4, prep: 25, cook: 50, ingredients: ['2 aubergines', '2 courgettes', '2 poivrons', '4 tomates', '1 oignon', "2 gousses d'ail", "4 c. à soupe d'huile d'olive", '1 branche de thym'], steps: ['Couper tous les légumes en cubes.', "Faire revenir l'oignon et l'ail dans l'huile, puis ajouter les poivrons.", 'Ajouter les aubergines puis les courgettes, 5 minutes chacune.', 'Ajouter les tomates et le thym, saler, poivrer.', 'Couvrir et laisser mijoter 40 minutes à feu doux.'], notes: 'Recette d\'exemple : modifiez-la ou supprimez-la.', flags: { gluten: true, lactose: true } },
  { title: 'Poulet moutarde et pommes de terre', cat: 'Plat', servings: 4, prep: 15, cook: 40, ingredients: ['4 blancs de poulet', '800 g de pommes de terre', '20 cl de crème fraîche', '3 c. à soupe de moutarde', '1 oignon', 'Sel, poivre'], steps: ['Préchauffer le four à 200 °C.', 'Couper les pommes de terre en quartiers et les mettre dans un plat.', "Mélanger la crème, la moutarde et l'oignon émincé.", 'Ajouter le poulet, napper de sauce et enfourner 40 minutes.'], notes: 'Recette d\'exemple.' },
  { title: 'Crêpes', cat: 'Dessert', servings: 4, prep: 10, cook: 20, ingredients: ['250 g de farine', '4 œufs', '50 cl de lait', '1 pincée de sel', '2 c. à soupe de sucre', '50 g de beurre fondu'], steps: ['Mélanger farine, sucre et sel.', 'Ajouter les œufs puis le lait petit à petit en fouettant.', 'Incorporer le beurre fondu et laisser reposer 1 heure.', 'Cuire dans une poêle chaude, 1 minute par face.'], notes: 'Recette d\'exemple.' }
];

/* ---------- Démarrage ---------- */
addEventListener('claude:export', e => e.detail.setRows('#list', S.recipes.map(r => ({ Recette: r.title, Catégorie: r.cat, Parts: String(r.servings || ''), Ingrédients: r.ingredients.join(' ; '), Étapes: r.steps.join(' / '), Notes: r.notes }))));
async function start(data) {
  db = await openDB();
  const [r, s, p, f, seeded] = await Promise.all([dbGet('recipes'), dbGet('shop'), dbGet('plan'), dbGet('foyer'), dbGet('seeded')]);
  S.recipes = (Array.isArray(r) ? r : []).map(cleanRecipe);
  S.shop = (Array.isArray(s) ? s : []).map(cleanItem);
  S.plan = migratePlan(p);
  S.foyer = cleanFoyer(f || DEF_FOYER);
  if (!seeded && !S.recipes.length) { const now = Date.now(); S.recipes = SEED.map((x, i) => cleanRecipe({ id: 'ex' + i, created: now, updated: now, ...x })); dbPut('seeded', true); }
  ['recipes', 'shop', 'plan', 'foyer'].forEach(save);
  show(location.hash.slice(1) || 'menu');
  if (data && data.ed) openEditor(data.ed.id ? S.recipes.find(x => x.id === data.ed.id) || null : null, data.ed.v);
  window.claude?.hot?.snapshot?.(() => ({ ed: layerKind === 'edit' && $('#fTitle') ? { id: editing && editing.id, v: readForm() } : null }));
  try { if ('serviceWorker' in navigator && isSecureContext) { const hadSW = !!navigator.serviceWorker.controller; let reloaded = false;
    // Une nouvelle version vient de prendre la main : on recharge une fois pour que la page et sa mise en forme soient de la même version.
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadSW && !reloaded) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => { }); } } catch (e) { }
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
/* ---------- Photo rapide après la cuisine ---------- */
let photoFor = null;
$('#quickPhoto').addEventListener('change', async e => {
  const file = e.target.files[0], r = S.recipes.find(x => x.id === photoFor); e.target.value = ''; if (!file || !r) return;
  try { r.photo = await compress(file); r.updated = Date.now(); save('recipes'); render(); if (openId === r.id) openRecipe(r.id, parts, true); toast('Photo ajoutée'); } catch (err) { toast('Image illisible'); }
});
}
