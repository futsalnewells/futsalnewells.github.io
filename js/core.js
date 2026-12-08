'use strict';
/* ===== utilidades ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const nf = new Intl.NumberFormat('es-AR', {maximumFractionDigits: 0});
const nf2 = new Intl.NumberFormat('es-AR', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const money = n => (n < 0 ? '−$' : '$') + nf.format(Math.abs(Math.round(n || 0)));
const mill = n => { const a = Math.abs(n || 0), s = n < 0 ? '−$' : '$'; if (a >= 1e6) return s + nf2.format(a / 1e6) + ' M'; if (a >= 1e3) return s + nf.format(Math.round(a / 1e3)) + ' mil'; return s + nf.format(a); };
const pc = x => nf.format(Math.round((x || 0) * 100)) + '%';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const uid = p => (p || 'i') + Math.random().toString(36).slice(2, 7) + Date.now().toString(36).slice(-4);
const num = v => { const n = Number(String(v ?? '').replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '')); return isFinite(n) ? n : 0; };
const initials = s => (String(s || '').trim().split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2) || '?').toUpperCase();
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fdate = ts => { try { const d = new Date(ts); return d.toLocaleDateString('es-AR', {day: 'numeric', month: 'short'}) + ', ' + d.toLocaleTimeString('es-AR', {hour: '2-digit', minute: '2-digit'}); } catch (e) { return ''; } };
const plural = (n, a, b) => nf.format(n) + ' ' + (n === 1 ? a : b);

/* ===== constantes ===== */
const STG = ['A contactar', 'Contactado', 'En negociación', 'Cerrado', 'Perdido'];
const MEC_C = ['#ef2d37', '#ff8c93', '#b5161f', '#ffc3c7', '#d84850'];
const PAT_C = ['#f2f0ea', '#a7a5a0', '#d4d1ca', '#7a7873', '#bdbab3', '#8f8d88', '#e2dfd8', '#6a6863', '#c9c6bf'];
const SEC = {mec: 'Mecenazgo', pat: 'Patrocinio'};
const TABS = ['avance', 'espacios', 'carpeta'];
const GROUPS = ['Camiseta AFA', 'Short', 'Banco y entrenamiento', 'Otras camisetas', 'Carteles', 'Estadio', 'Digital'];
/* valor implícito por mes de cada espacio (pesos). Jerarquía: indumentaria AFA > otras indumentarias > sin indumentaria */
const VALDEF = {pecho: 3500000, espalta: 1000000, espbaja: 800000, mangaiz: 800000, mangade: 800000, claviz: 400000, clavde: 400000, short: 400000, pechera: 350000, entpecho: 300000, entesp: 300000, xfem: 350000, xros: 300000, bred: 250000, clat: 250000, ctan: 280000, carco: 150000, cbanco: 100000, cdiv: 50000, back: 200000, palco: 250000, bfam: 100000, abono: 50000, quin: 200000, video: 150000, franja: 150000, activ: 100000, semana: 50000, match: 150000, gol: 100000, fig: 100000, reels: 150000, hist: 100000};
const DEF_SPACES = [
  ['pecho', 'Pecho', 'Camiseta AFA', 1], ['espalta', 'Espalda alta', 'Camiseta AFA', 1], ['espbaja', 'Espalda baja', 'Camiseta AFA', 1],
  ['mangaiz', 'Manga izq.', 'Camiseta AFA', 1], ['mangade', 'Manga der.', 'Camiseta AFA', 1], ['claviz', 'Clavícula izq.', 'Camiseta AFA', 1], ['clavde', 'Clavícula der.', 'Camiseta AFA', 1],
  ['short', 'Short', 'Short', 4],
  ['pechera', 'Pechera de suplentes', 'Banco y entrenamiento', 2], ['entpecho', 'Camiseta de entrenamiento', 'Banco y entrenamiento', 2],
  ['xfem', 'Pecho Primera femenina AFA', 'Otras camisetas', 1], ['xros', 'Pecho Primera Rosarina', 'Otras camisetas', 1],
  ['bred', 'Bandera en la red del arco', 'Carteles', 2], ['clat', 'Cartel lateral de cámara (4 m)', 'Carteles', 11], ['ctan', 'Cartel junto al tanteador', 'Carteles', 2], ['carco', 'Cartel detrás de los arcos', 'Carteles', 8], ['cbanco', 'Cartel lateral de bancos', 'Carteles', 5], ['cdiv', 'Cartel en segunda bandeja', 'Carteles', null],
  ['palco', 'Naming de palco', 'Estadio', 14], ['bfam', 'Bandera de familia', 'Estadio', null], ['abono', 'Abono', 'Estadio', null],
  ['semana', 'Compartido: uno por semana', 'Digital', null], ['quin', 'Diseño exclusivo: uno por quincena', 'Digital', 2], ['activ', 'Diseño exclusivo: uno por mes', 'Digital', 4], ['video', 'Video exclusivo: uno por mes', 'Digital', 2]
].map(([id, n, g, cap]) => ({id, n, g, cap, val: VALDEF[id] || 0}));
const IMG_IDS = new Set(['pecho', 'espalta', 'espbaja', 'mangaiz', 'mangade', 'claviz', 'clavde', 'short', 'pechera', 'entpecho', 'entesp', 'xfem', 'xros', 'clat', 'ctan', 'carco', 'cbanco', 'cdiv', 'bred', 'back', 'palco', 'bfam', 'abono', 'match', 'gol', 'fig', 'reels', 'semana', 'hist', 'franja', 'activ', 'video']);
const IMG_ALIAS = {quin: 'activ', entesp: 'entpecho'};
const IMG_ALL = IMG_IDS;
const minDef = p => p >= 100000 ? Math.round(p * 0.8 / 10000) * 10000 : Math.round(p * 0.8 / 1000) * 1000;
/* nivel de costo: Alto, Medio o Bajo según el valor mensual */
const TIER = {alto: 'Alto', medio: 'Medio', bajo: 'Bajo'};
const monthlyVal = x => x ? (roleOf(x) === 'abono' ? (x.val || 0) / 6 : (x.val || 0)) : 0;
const tierOf = x => { const v = monthlyVal(x); return v >= 700000 ? 'alto' : v >= 250000 ? 'medio' : 'bajo'; };
const isMecRole = r => r === 'palco' || r === 'bfam' || r === 'abono';
/* ===== niveles del 7/12: qué se vende, valor sugerido, mínimo y lugares =====
   opts: para cada parte del nivel, los espacios posibles en orden (se usa el primero libre) */
const NIV_DEF = [
  {id: 'messi', n: 'Messi', fam: false, obj: 5000000, min: 4000000, cap: 1, per: 'mes', lleva: 'Pecho de la camiseta AFA y un cartel', opts: [['pecho'], ['clat']]},
  {id: 'maradona', n: 'Maradona', fam: false, obj: 2500000, min: 2000000, cap: 2, per: 'mes', lleva: 'Espalda alta o baja y un cartel', opts: [['espalta', 'espbaja'], ['clat']]},
  {id: 'bielsa', n: 'Bielsa', fam: false, obj: 1500000, min: 1200000, cap: 2, per: 'mes', lleva: 'Manga o frente superior y un cartel', opts: [['mangaiz', 'mangade', 'claviz', 'clavde'], ['clat']]},
  {id: 'martino', n: 'Martino', fam: false, obj: 750000, min: 600000, cap: 3, per: 'mes', lleva: 'Short, entrenamiento o pechera y un cartel', opts: [['short', 'entpecho', 'pechera'], ['cbanco', 'carco', 'cdiv']]},
  {id: 'zanabria', n: 'Zanabria', fam: false, obj: 300000, min: 240000, cap: 16, per: 'mes', lleva: 'Un cartel en el estadio', opts: [['carco', 'cbanco', 'cdiv']]},
  {id: 'isaac', n: 'Isaac', fam: true, obj: 200000, min: 160000, cap: 5, per: 'mes', lleva: 'Palco con el nombre de la familia y su bandera', opts: [['palco'], ['bfam']]},
  {id: 'claudio', n: 'Claudio', fam: true, obj: 100000, min: 80000, cap: 5, per: 'mes', lleva: 'Bandera de la familia en la tribuna', opts: [['bfam']]},
  {id: 'abono', n: 'Abono', fam: true, obj: 55000, min: 55000, cap: 200, per: 'semestre', lleva: 'Todos los partidos de local del semestre', opts: [['abono']]}
];
const NIV_IDS = new Set(NIV_DEF.map(x => x.id));
const OLD_LV = {griffa: 'zanabria', abonos: 'abono'};
const PROBS = ['cerrado', 'alta', 'media', 'baja'];
const PROB_N = {cerrado: 'Cerrada', alta: 'Alta', media: 'Media', baja: 'Baja'};
const imgRef = v => typeof v === 'string' && (v.startsWith('/_blob/') || (v.startsWith('data:image/') && v.length < 260000)) ? v : null;
const niv = id => (S && S.niv || []).find(x => x.id === id) || null;
/* lo que aporta por mes: el abono se cobra por semestre y se prorratea */
const mens = d => { const L = niv(d.lvl); return (d.amount || 0) * (d.cant || 1) / (L && L.per === 'semestre' ? 6 : 1); };
const unidades = d => d.lvl === 'abono' ? (d.cant || 1) : 1;
function defMec() {
  return [
    {id: 'isaac', name: 'Mecenazgo Isaac', qty: 13, price: 300000, per: 'm', give: 'Naming de un palco para la familia y 5 entradas por partido', pkg: {palco: 1, abono: 5}},
    {id: 'claudio', name: 'Mecenazgo Claudio', qty: 15, price: 100000, per: 'm', give: 'Bandera de la familia en la divisoria y 2 abonos', pkg: {bfam: 1, abono: 2}},
    {id: 'abonos', name: 'Abonos', qty: 200, price: 50000, per: 's', kind: 'abono', matches: 9, ticket: 8000, give: 'Abono semestral a todos los partidos de local', pkg: {abono: 1}}
  ];
}

/* ===== escenarios de concentración: mismos espacios, mismos valores, distinta cantidad de empresas =====
   Topes por jerarquía en el equilibrio: Messi 1 (pecho), Maradona 5 (espalda alta, espalda baja, clavículas, manga izq., manga der.),
   Bielsa 6 (cuatro lugares del short, femenino y Rosarina), Martino 4 (entrenamiento o pechera). Todos llevan la publicación compartida. */
const CODE = {P: 'pecho', EA: 'espalta', EB: 'espbaja', MI: 'mangaiz', MD: 'mangade', CI: 'claviz', CD: 'clavde', SH: 'short', PE: 'pechera', EN: 'entpecho', FE: 'xfem', RO: 'xros', BR: 'bred', CL: 'clat', TA: 'ctan', CA: 'carco', CB: 'cbanco', CV: 'cdiv', QU: 'quin', ES: 'franja', PM: 'activ', CO: 'semana'};
const CATN = {messi: 'Sponsor Messi', maradona: 'Sponsor Maradona', bielsa: 'Sponsor Bielsa', martino: 'Sponsor Martino', griffa: 'Sponsor Griffa', maxi: 'Sponsor Maxi', ramos: 'Sponsor Ramos', zanabria: 'Sponsor Zanabria', santamaria: 'Sponsor Santamaría'};
const rep = (r, n) => Array.from({length: n}, () => r);
const MAR5 = ['EA+CA+ES+CO', 'EB+CL+ES+CO', 'MI+CL+ES+CO', 'MD+CL+ES+CO', 'CI+CD+CL+ES+CO'], BIE6 = [...rep('SH+CL+PM+CO', 4), 'FE+TA+CA+CO', 'RO+TA+CA+CO'], MAR4 = [...rep('EN+CB+CO', 2), ...rep('PE+CB+CO', 2)];
const SCEN = [
  {k: 1, n: 'Muy concentrado', d: 'Cuatro categorías con combos muy cargados: Messi suma las banderas del arco y los carteles, y cada Maradona lleva dos lugares de la camiseta.', cats: {messi: ['P+BR*2+CL*2+QU*2+CO+CV*4'], maradona: ['EA+EB+CL*2+ES+CO', 'MI+MD+CL*2+ES+CO+CV*2', 'CI+CD+TA*2+CL*2+CA*2+ES+CO'], bielsa: [...rep('SH*2+CL+PM+CO', 2), 'FE+RO+CL+CA+PM+CO', 'PE*2+CA*2+PM+CO'], martino: [...rep('EN+CA+CO', 2), 'ES+CA+CB+CO', 'ES+CB*2+CO+CV', 'CB*2+CV*4+CO']}},
  {k: 2, n: 'Concentrado', d: 'Cuatro Maradona (dos combinan una clavícula con otro lugar), cinco Bielsa y aparece Griffa con carteles chicos.', cats: {messi: ['P+BR*2+CL*2+QU*2+CO+CV*2'], maradona: ['EA+CL*2+ES+CO', 'EB+CI+CL+ES+CO', 'MI+CD+CL+ES+CO', 'MD+CL*2+TA+ES+CO'], bielsa: [...rep('SH+CL+PM+CO', 3), 'SH+TA+PM+CO', 'FE+RO+CA+CO'], martino: [...rep('PE+CA+CO', 2), ...rep('EN+CA+CB+CO', 2), 'ES+CA+CB*2+CO'], griffa: ['CA+CB+CO', 'CA+CV*2+CO', 'CV*5+CO']}},
  {k: 3, n: 'Equilibrado', d: 'Un Messi (main sponsor, con las banderas del arco), cinco Maradona con un lugar de la camiseta cada uno, seis Bielsa (short, femenino o Rosarina), cuatro Martino (entrenamiento o pechera), Griffa con un cartel y Zanabria en la segunda bandeja. Todos tienen la publicación compartida.', cats: {messi: ['P+BR*2+CL*2+QU*2+CO'], maradona: MAR5, bielsa: BIE6, martino: MAR4, griffa: rep('CA+CO', 5), zanabria: rep('CV+CO', 3)}},
  {k: 4, n: 'Desconcentrado', d: 'Las banderas del arco salen del combo Messi y pasan a Griffa; aparece Maxi con los carteles de cabecera.', cats: {messi: ['P+CL*2+QU*2+CO'], maradona: MAR5, bielsa: BIE6, martino: MAR4, griffa: [...rep('BR+CO', 2), 'CL+CO'], maxi: rep('CA+CO', 5), zanabria: rep('CV+CO', 3)}},
  {k: 5, n: 'Muy desconcentrado', d: 'Nueve categorías: Messi y Maradona más livianos, y entradas para pymes con Maxi, Ramos, Zanabria y Santamaría.', cats: {messi: ['P+CL*2+QU+CO'], maradona: ['EA+CA+CO', 'EB+CL+CO', 'MI+CL+CO', 'MD+CL+CO', 'CI+CD+CL+CO'], bielsa: BIE6, martino: MAR4, griffa: [...rep('BR+CO', 2), 'CL+CO'], maxi: rep('ES+CV+CO', 4), ramos: rep('CA+CO', 4), zanabria: rep('CV+CO', 2), santamaria: rep('CO', 2)}}
];
const roundPrice = v => v >= 1000000 ? Math.round(v / 50000) * 50000 : Math.round(v / 10000) * 10000;
const roundVal = v => v >= 1000000 ? Math.round(v / 50000) * 50000 : v >= 200000 ? Math.round(v / 10000) * 10000 : Math.round(v / 5000) * 5000;
/* ===== optimismo: sube o baja el precio de los espacios con cupo y la cantidad de empresas en los que no tienen cupo ===== */
const OPTF = [0.7, 0.85, 1, 1.15, 1.3], OPTL = ['−30%', '−15%', '0%', '+15%', '+30%'], OPTN = ['Pesimista', 'Prudente', 'Precio de lista', 'Optimista', 'Muy optimista'];
const optI = o => clamp(Math.round(+o || 0), -2, 2) + 2;
const optF = o => OPTF[optI(o)];
/* valor con el que se cobra: el de Inventario, ajustado por el optimismo si el espacio tiene cupo (el mecenazgo no cambia) */
function pv(x, o) { if (!x) return 0; const v = x.val || 0; if (x.cap == null || isMecRole(roleOf(x))) return v; const f = optF(o == null ? (S ? S.opt : 0) : o); return f === 1 ? v : roundVal(v * f); }
function recipeIt(r, rid) { const it = {}; r.split('+').forEach(t => { const [c, m] = t.split('*'), sid = rid[CODE[c]]; if (sid) it[sid] = (it[sid] || 0) + (m ? +m : 1); }); return it; }
const slotValOf = (it, spaces, o) => Object.entries(it).reduce((a, [k, n]) => { const x = spaces.find(s => s.id === k); return a + (x ? pv(x, o) * n : 0); }, 0);
function scenLevels(k, spaces, o) {
  const sc = SCEN.find(z => z.k === k) || SCEN[2], rid = {}, f = optF(o);
  spaces.forEach(x => { const r = roleOf(x); if (r && !rid[r]) rid[r] = x.id; });
  const capOf = sid => { const x = spaces.find(s => s.id === sid); return x ? x.cap : null; };
  return Object.entries(sc.cats).map(([lid, recs]) => {
    const grp = []; recs.forEach(r => { const g = grp.find(z => z.r === r); if (g) g.n++; else grp.push({r, n: 1}); });
    const list = [];
    grp.forEach(({r, n}) => { const it = recipeIt(r, rid); if (!Object.keys(it).length) return; const unl = Object.keys(it).every(sid => capOf(sid) == null), m = unl && f !== 1 ? Math.max(1, Math.round(n * f)) : n; for (let i = 0; i < m; i++) list.push(it); });
    const slots = list.map((it, i) => ({id: `${lid}-${k}-${i}`, nm: '', it: {...it}}));
    const avg = slots.length ? slots.reduce((a, s) => a + slotValOf(s.it, spaces, o), 0) / slots.length : 0, price = roundPrice(avg);
    const L = {id: lid, name: CATN[lid] || lid, qty: slots.length, price, min: minDef(price), per: 'm', give: '', slots};
    L.give = giveFor(L, spaces);
    return L;
  }).filter(L => L.slots.length);
}
/* descripción de un combo a partir de sus espacios */
const SHN = {pecho: 'pecho de la camiseta AFA', espalta: 'espalda alta de la camiseta AFA', espbaja: 'espalda baja de la camiseta AFA', mangaiz: 'manga izquierda', mangade: 'manga derecha', claviz: 'clavícula izquierda', clavde: 'clavícula derecha', short: 'short AFA', pechera: 'pechera de suplentes', entpecho: 'camiseta de entrenamiento', entesp: 'espalda del entrenamiento', xfem: 'pecho de la camiseta femenina', xros: 'pecho de la camiseta de la Rosarina', bred: ['bandera en la red del arco', 'banderas en la red de los arcos'], clat: ['cartel lateral de cámara', 'carteles laterales de cámara'], ctan: ['cartel junto al tanteador', 'carteles junto al tanteador'], carco: ['cartel de cabecera', 'carteles de cabecera'], cbanco: ['cartel en el lateral de bancos', 'carteles en el lateral de bancos'], cdiv: ['cartel en la segunda bandeja', 'carteles en la segunda bandeja'], quin: 'dos publicaciones personalizadas por mes', franja: 'una publicación con tu marca por semana', activ: 'una publicación personalizada por mes', semana: 'la publicación semanal de sponsors', palco: 'naming de un palco', bfam: 'bandera de la familia', abono: 'abono', back: 'back de prensa'};
const SHL = {pecho: 'Pecho AFA', espalta: 'Espalda alta AFA', espbaja: 'Espalda baja AFA', mangaiz: 'Manga izq. AFA', mangade: 'Manga der. AFA', claviz: 'Clavícula izq.', clavde: 'Clavícula der.', short: 'Short AFA', pechera: 'Pechera', entpecho: 'Entrenamiento', entesp: 'Entrenamiento espalda', xfem: 'Pecho femenino', xros: 'Pecho Rosarina', bred: 'Bandera en el arco', clat: 'Cartel lateral', ctan: 'Cartel del tanteador', carco: 'Cartel de cabecera', cbanco: 'Cartel de bancos', cdiv: 'Cartel 2ª bandeja', quin: 'Personalizado quincenal', franja: 'Estándar semanal', activ: 'Personalizado mensual', semana: 'Compartido semanal', palco: 'Palco', bfam: 'Bandera de familia', abono: 'Abono', back: 'Back de prensa'};
const andJoin = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1];
function itemPhrase(sid, n, spaces) {
  const x = (spaces || S.spaces).find(s => s.id === sid); if (!x) return '';
  const r = roleOf(x), w = SHN[r];
  if (n > 1 && r === 'quin') return `${nf.format(n * 2)} publicaciones personalizadas por mes`;
  if (n > 1 && r === 'franja') return `${nf.format(n)} publicaciones con tu marca por semana`;
  if (n > 1 && r === 'activ') return `${nf.format(n)} publicaciones personalizadas por mes`;
  if (r === 'semana') return w;
  if (Array.isArray(w)) return n > 1 ? `${n} ${w[1]}` : w[0];
  return (n > 1 ? n + ' × ' : '') + (w || x.n.toLowerCase());
}
function slotText(it, spaces) {
  const sp = spaces || S.spaces, ks = Object.keys(it).sort((a, b) => slotValOf({[b]: 1}, sp) - slotValOf({[a]: 1}, sp));
  const rk = k => roleOf(sp.find(s => s.id === k)), roles = ks.map(rk), PAIR = {mangaiz: ['mangade', 'las dos mangas'], mangade: ['mangaiz', 'las dos mangas'], claviz: ['clavde', 'las dos clavículas'], clavde: ['claviz', 'las dos clavículas']};
  const parts = [], done = new Set();
  ks.forEach((k, i) => { if (done.has(k)) return; const p = PAIR[roles[i]], j = p ? roles.indexOf(p[0]) : -1; if (j >= 0) { done.add(ks[j]); parts.push(p[1]); } else parts.push(itemPhrase(k, it[k], sp)); });
  const t = andJoin(parts.filter(Boolean));
  return t ? t[0].toUpperCase() + t.slice(1) : '';
}
function giveFor(L, spaces) {
  const sp = spaces || S.spaces, seen = new Map();
  (L.slots || []).forEach(s => { const key = JSON.stringify(Object.keys(s.it).sort().map(k => [k, s.it[k]])); if (!seen.has(key)) seen.set(key, s.it); });
  const vs = [...seen.values()]; if (!vs.length) return '';
  if (vs.length === 1) return slotText(vs[0], sp);
  const common = {}; Object.keys(vs[0]).forEach(k => { const m = Math.min(...vs.map(v => v[k] || 0)); if (m > 0) common[k] = m; });
  const rest = vs.map(v => { const o = {}; Object.entries(v).forEach(([k, n]) => { const r = n - (common[k] || 0); if (r > 0) o[k] = r; }); return o; });
  const low = t => t ? t[0].toLowerCase() + t.slice(1) : t;
  const vt = rest.map(o => low(slotText(o, sp))).filter(Boolean), sep = vt.some(t => t.includes(',') || t.includes(' y ')) ? '; ' : ', ';
  const ors = vt.length < 2 ? vt[0] : vt.slice(0, -1).join(sep) + (sep === '; ' ? '; o ' : ' o ') + vt[vt.length - 1];
  const ct = Object.keys(common).length ? slotText(common, sp) : '';
  return (ct ? ct + '. ' : '') + 'A elegir: ' + ors + '.';
}

/* ===== estado ===== */
let S = null;
const UI = {tab: 'avance', av: 'estado', prj: null, drawer: null, carp: null, carpEdit: null, open: null, sel: null, crmF: {q: '', lvl: '', own: ''}, spc: 'estadio', fil: 'all', sim: false, folder: null, deal: null, rz: -8, rx: 57, jersey: 0, phone: 0};
let LV = {}, SP = {};
let ME = null; /* usuario actual: {id del colaborador, nombre} cuando se sabe */
function intOr(v, d) { const n = Math.round(+v); return isFinite(n) ? n : d; }
function nLevel(L, sec, known) {
  const price = Math.max(0, intOr(L.price, 0));
  const o = {id: String(L.id || uid('l')), name: String(L.name || (sec === 'mec' ? 'Mecenazgo' : 'Sponsor')).slice(0, 60), qty: Math.max(0, intOr(L.qty, 0)), price,
    min: L.min == null || L.min === '' ? minDef(price) : Math.max(0, intOr(L.min, 0)), per: L.per === 's' ? 's' : 'm', give: String(L.give || '').slice(0, 400)};
  if (L.col && typeof L.col === 'object') o._col = L.col;
  if (sec === 'mec') {
    o.pkg = {};
    Object.entries(L.pkg && typeof L.pkg === 'object' ? L.pkg : {}).forEach(([k, v]) => { const n = intOr(v, 0); if (known.has(k) && n > 0) o.pkg[k] = n; });
    if (L.kind === 'abono') { o.kind = 'abono'; o.matches = Math.max(1, intOr(L.matches, 9)); o.ticket = Math.max(0, intOr(L.ticket, 8000)); }
  } else {
    o.slots = (Array.isArray(L.slots) ? L.slots : []).map(s => ({id: String((s && s.id) || uid('s')), nm: String((s && s.nm) || '').slice(0, 40), it: Object.fromEntries(Object.keys((s && s.it) || {}).filter(k => known.has(k) && s.it[k]).map(k => [k, clamp(intOr(s.it[k], 1), 1, 50)]))}));
    syncSlots(o);
  }
  return o;
}
function syncSlots(L) {
  if (!L.slots) return;
  while (L.slots.length < L.qty) { const last = L.slots[L.slots.length - 1]; L.slots.push({id: uid('s'), nm: '', it: last ? {...last.it} : {}}); }
  if (L.slots.length > L.qty) L.slots.length = L.qty;
}
const cleanItems = (o, known) => { const r = {}; Object.entries(o && typeof o === 'object' ? o : {}).forEach(([k, v]) => { const n = intOr(v, 0); if (known.has(k) && n > 0) r[k] = Math.min(n, 999); }); return r; };
const cleanPins = (o, known) => { const r = {}; Object.entries(o && typeof o === 'object' ? o : {}).forEach(([k, v]) => { if (known.has(k) && Array.isArray(v)) { const a = v.map(x => intOr(x, -1)).filter(x => x >= 0 && x < 999); if (a.length) r[k] = [...new Set(a)].slice(0, 60); } }); return r; };
/* paso a la versión 4: digital en cuatro niveles, valores implícitos y combos reasignados */
function migrate4(o, d) {
  const byRole = r => o.spaces.find(x => roleOf(x) === r);
  const dig = [['semana', 'Compartido: uno por semana', null], ['activ', 'Individual personalizado: uno por mes', 4], ['franja', 'Individual estándar: uno por semana', 5], ['quin', 'Individual personalizado: uno por quincena', 2]];
  dig.forEach(([r, n, cap]) => { let x = byRole(r); if (!x) { x = {id: o.spaces.some(s => s.id === r) ? uid('sp') : r, n, g: 'Digital', cap, pub: '', val: VALDEF[r]}; o.spaces.push(x); } x.n = n; x.g = 'Digital'; x.cap = cap; x.val = VALDEF[r]; });
  const br = byRole('bred'); if (br && /bandera en red arco/i.test(br.n)) br.n = 'Bandera en la red del arco';
  const dg = o.spaces.filter(x => x.g === 'Digital'), order = r => { const i = dig.findIndex(z => z[0] === r); return i < 0 ? 9 : i; };
  dg.sort((a, b) => order(roleOf(a)) - order(roleOf(b)));
  o.spaces = o.spaces.filter(x => x.g !== 'Digital').concat(dg);
  o.spaces.forEach(x => { if (!(x.val > 0)) x.val = VALDEF[roleOf(x)] || 0; });
  o.conc = 3; o.concEd = false; o.pat = null;
}
/* paso a la versión 5: cartel junto al tanteador, quinto cartel de bancos, valores rebalanceados de la camiseta y optimismo */
function migrate5(o) {
  const byRole = r => o.spaces.find(x => roleOf(x) === r);
  if (!byRole('ctan')) { const x = {id: o.spaces.some(s => s.id === 'ctan') ? uid('sp') : 'ctan', n: 'Cartel junto al tanteador', g: 'Carteles', cap: 2, pub: '', val: VALDEF.ctan}; const i = o.spaces.findIndex(s => roleOf(s) === 'clat'); o.spaces.splice(i >= 0 ? i + 1 : o.spaces.length, 0, x); }
  const cb = byRole('cbanco'); if (cb && cb.cap === 4) cb.cap = 5;
  [['pecho', 3900000], ['espalta', 1500000], ['mangaiz', 700000], ['mangade', 700000]].forEach(([r, old]) => { const x = byRole(r); if (x && x.val === old) x.val = VALDEF[r]; });
  o.conc = 3; o.opt = 0; o.concEd = false;
}
function norm(raw) {
  const d = raw && typeof raw === 'object' ? raw : {};
  const o = {v: 7, savedAt: +d.savedAt || 0, target: +d.target > 0 ? Math.round(+d.target) : 20000000};
  o.crest = typeof d.crest === 'string' && d.crest.startsWith('data:image/') && d.crest.length < 300000 ? d.crest : null;
  const sp = Array.isArray(d.spaces) && d.spaces.length ? d.spaces : DEF_SPACES, seen = new Set();
  o.spaces = sp.filter(x => x && x.id && !seen.has(String(x.id)) && seen.add(String(x.id))).map(x => ({id: String(x.id), n: String(x.n || x.id).slice(0, 60), g: x.g === 'Extras para cerrar' ? 'Otras camisetas' : String(x.g || 'Otros').slice(0, 40), cap: x.cap == null || x.cap === '' ? null : Math.max(0, intOr(x.cap, 0)), pub: String(x.pub || '').slice(0, 90), val: Math.max(0, intOr(x.val, -1))}));
  o.spaces.forEach(x => { if (x.val < 0) x.val = VALDEF[roleOf(x)] || 0; });
  o.conc = clamp(intOr(d.conc, 3), 1, 5); o.opt = clamp(intOr(d.opt, 0), -2, 2); o.concEd = !!d.concEd;
  const fresh = !Array.isArray(d.spaces) || !d.spaces.length;
  let patRaw = d.pat;
  if (!fresh && (+d.v || 0) < 4) { migrate4(o, d); patRaw = null; }
  if (!fresh && (+d.v || 0) < 5) { migrate5(o); patRaw = null; }
  if (!fresh && (+d.v || 0) < 7) migrate7(o, d);
  const known = new Set(o.spaces.map(x => x.id));
  o.mec = (Array.isArray(d.mec) ? d.mec : defMec()).filter(Boolean).map(L => nLevel(L, 'mec', known));
  o.pat = (Array.isArray(patRaw) ? patRaw : scenLevels(o.conc, o.spaces, o.opt)).filter(Boolean).map(L => nLevel(L, 'pat', known));
  o.collabs = (Array.isArray(d.collabs) ? d.collabs : []).filter(x => x && x.id).map(x => ({id: String(x.id), name: String(x.name || 'Colaborador').slice(0, 40), phone: String(x.phone || '').slice(0, 40), email: String(x.email || '').slice(0, 80), com: {}, comx: x.com && typeof x.com === 'object' ? x.com : {}}));
  if (!o.collabs.length) o.collabs.push({id: 'c-facu', name: 'Facu', phone: '', email: '', com: {}, comx: {}});
  const ids = new Set([...o.mec, ...o.pat].map(L => L.id));
  o.collabs.forEach(cb => { Object.entries(cb.comx).forEach(([k, v]) => { const n = intOr(v, 0); if (ids.has(k) && n > 0) cb.com[k] = n; }); delete cb.comx; });
  [...o.mec, ...o.pat].forEach(L => { if (L._col) { Object.entries(L._col).forEach(([cid, v]) => { const cb = o.collabs.find(x => x.id === cid), n = intOr(v, 0); if (cb && n > 0 && !cb.com[L.id]) cb.com[L.id] = n; }); delete L._col; } });
  const cids = new Set(o.collabs.map(x => x.id));
  o.niv = NIV_DEF.map(D => { const q = (Array.isArray(d.niv) ? d.niv : []).find(x => x && x.id === D.id) || {}; const ob = intOr(q.obj, D.obj); return {...D, name: D.n, obj: ob > 0 ? ob : D.obj, min: Math.max(0, intOr(q.min, D.min)), cap: Math.max(0, intOr(q.cap, D.cap))}; });
  const cname = id => ((o.collabs.find(c => c.id === id) || {}).name || '');
  o.deals = (Array.isArray(d.deals) ? d.deals : []).filter(x => x && x.id).map(x => ({id: String(x.id), name: String(x.name || '').slice(0, 80), lvl: NIV_IDS.has(x.lvl) ? x.lvl : (OLD_LV[x.lvl] || (NIV_IDS.has(String(x.lvl || '').replace(/-.*/, '')) ? String(x.lvl).replace(/-.*/, '') : '')),
    prob: PROBS.includes(x.prob) ? x.prob : (+x.stage === 3 ? 'cerrado' : +x.stage === 2 ? 'media' : 'baja'), quien: String(x.quien || cname(x.owner) || '').slice(0, 40), cant: Math.max(1, intOr(x.cant, 1)), logo: imgRef(x.logo), cartel: imgRef(x.cartel), slot: String(x.slot || ''), qty: Math.max(1, intOr(x.qty, 1)), amount: Math.max(0, intOr(x.amount, 0)), auto: x.auto !== false && ids.has(x.lvl),
    contact: String(x.contact || '').slice(0, 80), phone: String(x.phone || '').slice(0, 40), email: String(x.email || '').slice(0, 80), owner: cids.has(x.owner) ? x.owner : '', stage: clamp(intOr(x.stage, 0), 0, 4), next: String(x.next || '').slice(0, 160), date: String(x.date || '').slice(0, 10), notes: String(x.notes || '').slice(0, 1200), ts: +x.ts || Date.now(), pos: x.pos == null || x.pos === '' ? null : Math.max(0, intOr(x.pos, 0)), by: String(x.by || '').slice(0, 40), byName: String(x.byName || '').slice(0, 60),
    items: cleanItems(x.items, known), pins: cleanPins(x.pins, known), fid: String(x.fid || '').slice(0, 40), med: !!x.med}));
  o.deals.forEach(x => { x.stage = x.prob === 'cerrado' ? 3 : 2; });
  o.props = (Array.isArray(d.props) ? d.props : []).filter(q => q && q.id).slice(0, 8).map((q, i) => ({id: String(q.id), name: String(q.name || 'Propuesta ' + (i + 1)).slice(0, 40), items: cleanItems(q.items, known), pins: cleanPins(q.pins, known)}));
  const pe = d.pemp && typeof d.pemp === 'object' ? d.pemp : {};
  o.pemp = {name: String(pe.name || '').slice(0, 80), logo: imgRef(pe.logo), cartel: imgRef(pe.cartel), did: String(pe.did || '')};
  o.carps = (Array.isArray(d.carps) ? d.carps : []).filter(c => c && c.id).slice(0, 200).map(c => ({id: String(c.id), ts: +c.ts || Date.now(), emp: String(c.emp || '').slice(0, 80), logo: imgRef(c.logo), quien: String(c.quien || '').slice(0, 40), did: String(c.did || ''),
    props: (Array.isArray(c.props) ? c.props : []).slice(0, 8).map((q, i) => ({name: String(q.name || 'Propuesta ' + (i + 1)).slice(0, 40), items: cleanItems(q.items, known), precio: Math.max(0, intOr(q.precio, 0)), lvl: NIV_IDS.has(q.lvl) ? q.lvl : ''})),
    opt: {precios: !!(c.opt && c.opt.precios), redes: !!(c.opt && c.opt.redes), familias: !!(c.opt && c.opt.familias), corta: !!(c.opt && c.opt.corta), todos: !!(c.opt && c.opt.todos), niveles: !!(c.opt && c.opt.niveles)},
    src: c.src === 'invitado' ? 'invitado' : '', leido: c.src === 'invitado' ? c.leido === true : true,
    contacto: c.contacto && typeof c.contacto === 'object' ? {nombre: String(c.contacto.nombre || '').slice(0, 60), mail: String(c.contacto.mail || '').slice(0, 120), wa: String(c.contacto.wa || '').slice(0, 40)} : null}));
  const cl = d.clogo && typeof d.clogo === 'object' ? d.clogo : {};
  o.clogo = {nob: imgRef(cl.nob), afa: imgRef(cl.afa)};
  o.photos = {};
  Object.entries(d.photos && typeof d.photos === 'object' ? d.photos : {}).forEach(([k, v]) => { if (typeof v === 'string' && (v.startsWith('/_blob/') || v === 'db' || v === 'ls' || v === 'fb')) o.photos[k] = v; });
  o.log = (Array.isArray(d.log) ? d.log : []).filter(x => x && x.txt).slice(0, 80).map(x => ({ts: +x.ts || 0, who: String(x.who || '').slice(0, 40), txt: String(x.txt || '').slice(0, 160)}));
  o.folders = (Array.isArray(d.folders) ? d.folders : []).filter(f => f && f.id).map(f => ({id: String(f.id), ts: +f.ts || 0, name: String(f.name || 'Carpeta').slice(0, 80), kind: ['pat', 'mec', 'all', 'med'].includes(f.kind) ? f.kind : 'pat', by: String(f.by || '').slice(0, 40), to: String(f.to || '').slice(0, 80)})).slice(0, 60);
  /* oportunidades viejas: guardan sus espacios para no depender de cómo cambien los combos */
  if ((+d.v || 0) < 4) { const tmp = {pat: o.pat, mec: o.mec}; o.deals.forEach(dl => { if (Object.keys(dl.items).length) return; const L = tmp.pat.find(x => x.id === dl.lvl); if (L) { const s = L.slots.find(z => z.id === dl.slot); if (s) dl.items = {...s.it}; } }); }
  return o;
}
function idx() {
  LV = {}; SP = {};
  S.mec.forEach((L, i) => { LV[L.id] = {L, sec: 'mec', i}; });
  S.pat.forEach((L, i) => { LV[L.id] = {L, sec: 'pat', i}; });
  S.spaces.forEach(x => { SP[x.id] = x; });
}

/* ===== deshacer ===== */
const HIST = [];
/* 8/12: redes en tres formatos (compartida semanal, diseño exclusivo quincenal o mensual y video exclusivo mensual) */
function migrate7(o, d) {
  const used = new Set(), take = it => { if (it && typeof it === 'object') Object.keys(it).forEach(k => used.add(k)); };
  (Array.isArray(d.deals) ? d.deals : []).forEach(x => x && take(x.items));
  (Array.isArray(d.props) ? d.props : []).forEach(x => x && take(x.items));
  (Array.isArray(d.carps) ? d.carps : []).forEach(c => c && Array.isArray(c.props) && c.props.forEach(p => p && take(p.items)));
  const fr = o.spaces.findIndex(x => x.id === 'franja');
  if (fr >= 0 && !used.has('franja')) o.spaces.splice(fr, 1);
  if (!o.spaces.some(x => x.id === 'video')) {
    let at = -1; o.spaces.forEach((x, i) => { if (x.g === 'Digital') at = i; });
    o.spaces.splice(at >= 0 ? at + 1 : o.spaces.length, 0, {id: 'video', n: 'Video exclusivo: uno por mes', g: 'Digital', cap: 2, pub: '', val: VALDEF.video || 0});
  }
  const rn = {quin: 'Diseño exclusivo: uno por quincena', activ: 'Diseño exclusivo: uno por mes'};
  o.spaces.forEach(x => { if (rn[x.id] && /individual/i.test(x.n)) x.n = rn[x.id]; });
}
function snap() { HIST.push(JSON.stringify(S)); if (HIST.length > 60) HIST.shift(); const u = $('#undo'); if (u) u.disabled = false; }
function undo() { if (!HIST.length) return; S = norm(JSON.parse(HIST.pop())); idx(); renderAll(); save(); const u = $('#undo'); if (u) u.disabled = !HIST.length; }
function snapOnce(el) { if (!el.dataset.sn) { snap(); el.dataset.sn = '1'; } }

/* ===== cuentas ===== */
const isSem = L => L.per === 's';
const lrev = L => isSem(L) ? 0 : L.qty * L.price;
const lsem = L => isSem(L) ? L.qty * L.price : 0;
const segColor = (sec, i) => (sec === 'mec' ? MEC_C : PAT_C)[i % (sec === 'mec' ? 5 : PAT_C.length)];
const allLines = () => [...S.mec.map((L, i) => ({L, sec: 'mec', i})), ...S.pat.map((L, i) => ({L, sec: 'pat', i}))];
const collab = id => S.collabs.find(c => c.id === id) || null;
const levelOf = d => niv(d.lvl);
const itemsVal = it => Object.entries(it || {}).reduce((a, [k, n]) => a + (SP[k] ? pv(SP[k]) * n : 0), 0);
const slotVal = s => itemsVal(s.it);
function lvlVal(L) { if (L.pkg) return itemsVal(L.pkg); if (!L.slots || !L.slots.length) return 0; return L.slots.reduce((a, s) => a + slotVal(s), 0) / L.slots.length; }
function dealAuto(d) { const L = levelOf(d); if (!L) return d.amount || itemsVal(d.items); return L.price * (LV[d.lvl].sec === 'mec' ? d.qty : 1); }
const amt = d => d.auto ? dealAuto(d) : d.amount;
const dealSem = d => { const L = levelOf(d); return !!(L && isSem(L)); };
const dealUnits = d => LV[d.lvl] && LV[d.lvl].sec === 'mec' ? d.qty : 1;
function committed(L, except) { return S.collabs.reduce((a, c) => a + (c.id === except ? 0 : (c.com[L.id] || 0)), 0); }
function totals() {
  const t = {rec: 0, sem: 0, emp: 0, fam: 0, abo: 0, cRec: 0, cSem: 0, pRec: 0, pSem: 0, nOpen: 0, nClosed: 0, comRec: 0, comSem: 0};
  S.mec.forEach(L => { t.rec += lrev(L); t.sem += lsem(L); if (L.kind === 'abono') t.abo += L.qty; else t.fam += L.qty; });
  S.pat.forEach(L => { t.rec += lrev(L); t.sem += lsem(L); t.emp += L.qty; });
  S.deals.forEach(d => { const a = amt(d), s = dealSem(d); if (d.stage === 3) { t.nClosed++; s ? t.cSem += a : t.cRec += a; } else if (d.stage < 3) { t.nOpen++; s ? t.pSem += a : t.pRec += a; } });
  S.collabs.forEach(c => { const x = cstats(c.id); t.comRec += x.comRec; t.comSem += x.comSem; });
  return t;
}
function cstats(cid) {
  const c = collab(cid), o = {comRec: 0, comSem: 0, units: [], cRec: 0, cSem: 0, closed: [], open: [], lost: 0};
  if (c) Object.entries(c.com).forEach(([lid, n]) => { const x = LV[lid]; if (!x || n <= 0) return; const v = n * x.L.price; isSem(x.L) ? o.comSem += v : o.comRec += v; o.units.push([x, n]); });
  S.deals.forEach(d => { if (d.owner !== cid) return; if (d.stage === 3) { o.closed.push(d); dealSem(d) ? o.cSem += amt(d) : o.cRec += amt(d); } else if (d.stage < 3) o.open.push(d); else o.lost++; });
  return o;
}
function closedUnits(L) { return S.deals.filter(d => d.lvl === L.id && d.stage === 3).reduce((a, d) => a + dealUnits(d), 0); }
function usage() {
  const u = {};
  S.mec.forEach(L => Object.entries(L.pkg).forEach(([k, n]) => { u[k] = (u[k] || 0) + n * L.qty; }));
  S.pat.forEach(L => L.slots.forEach(s => Object.entries(s.it).forEach(([k, n]) => { u[k] = (u[k] || 0) + n; })));
  return u;
}
function free(sid, u) { const x = SP[sid]; if (!x) return 0; if (x.cap == null) return Infinity; return x.cap - ((u || usage())[sid] || 0); }
function maxQty(L, sec) {
  if (sec !== 'mec') return 500;
  const u = usage(); let m = 2000;
  Object.entries(L.pkg).forEach(([k, n]) => { const x = SP[k]; if (x && x.cap != null && n > 0) m = Math.min(m, Math.floor((x.cap - (u[k] || 0) + n * L.qty) / n)); });
  return Math.max(0, m);
}

/* ===== qué se lleva cada oportunidad =====
   Los espacios de una oportunidad quedan guardados en ella (items). Ocupan lugar cuando está En negociación (reservado) o Cerrada.
   Los combos son solo cómo se ofrecen: no deciden si un lugar está libre. */
const primSpace = L => Object.keys(L.pkg || {}).find(s => SP[s] && SP[s].cap != null) || Object.keys(L.pkg || {})[0];
function dealItems(d) {
  if (d.items && Object.keys(d.items).length) return d.items;
  const x = LV[d.lvl]; if (!x) return {};
  if (x.sec === 'pat') { const s = x.L.slots.find(o => o.id === d.slot); return s ? s.it : {}; }
  const o = {}; Object.entries(x.L.pkg).forEach(([k, n]) => { if (SP[k]) o[k] = n * (d.qty || 1); }); return o;
}
function dealPins(d) {
  if (d.pins && Object.keys(d.pins).length) return d.pins;
  const x = LV[d.lvl];
  if (x && x.sec === 'mec' && d.pos != null) { const p = primSpace(x.L); if (p) return {[p]: [d.pos]}; }
  return {};
}
const occupies = d => Object.keys(d.items || {}).length > 0;
const DISPLAY = {cdiv: 12, bfam: 14, abono: 0, semana: 0};
let INT = {};
function spaceUnits() {
  const out = {}; INT = {};
  const U = d => ({st: d.prob === 'cerrado' ? 'cl' : 'rs', who: d.name || 'Sin nombre', by: d.quien, deal: d.id, dn: d.name || '', prob: d.prob, stage: d.stage, lvl: (levelOf(d) || {}).n || '', lid: d.lvl, logo: d.logo, cartel: d.cartel});
  const capd = {}, extra = {};
  S.spaces.forEach(x => { if (x.cap != null) capd[x.id] = Array.from({length: x.cap}, () => null); else extra[x.id] = []; });
  const ds = S.deals.filter(occupies).sort((a, b) => (b.stage === 3) - (a.stage === 3) || a.ts - b.ts);
  ds.forEach(d => {
    const it = dealItems(d), pins = dealPins(d);
    Object.entries(it).forEach(([sid, n]) => {
      if (!SP[sid]) return;
      if (extra[sid]) { for (let i = 0; i < n; i++) extra[sid].push(U(d)); return; }
      const a = capd[sid]; let left = n;
      (pins[sid] || []).forEach(k => { if (left > 0 && k < a.length && !a[k]) { a[k] = U(d); left--; } });
      for (let k = 0; k < a.length && left > 0; k++) if (!a[k]) { a[k] = U(d); left--; }
    });
  });
  S.deals.filter(d => d.stage < 2).forEach(d => Object.keys(dealItems(d)).forEach(sid => { (INT[sid] = INT[sid] || []).push(d); }));
  S.spaces.forEach(x => {
    if (capd[x.id]) out[x.id] = capd[x.id].map((u, k) => ({...(u || {st: 'av', who: '', by: ''}), n: k + 1}));
    else { const a = extra[x.id], show = Math.max(a.length + 2, DISPLAY[roleOf(x)] != null ? DISPLAY[roleOf(x)] : 0); out[x.id] = a.map((u, k) => ({...u, n: k + 1})); while (out[x.id].length < show) out[x.id].push({st: 'av', who: '', by: '', n: out[x.id].length + 1}); }
  });
  if (UI.sim) {
    let h = 7;
    const rnd = () => { h = (h * 9301 + 49297) % 233280; return h / 233280; };
    Object.entries(out).forEach(([sid, a]) => a.forEach((u, k) => { if (u.deal) return; const r = rnd(); const fam = isMecRole(roleOf(SP[sid])); if (r < 0.42) { u.st = 'cl'; u.who = (fam ? 'Familia ' : 'Empresa ') + (k + 1); u.sim = 1; } else if (r < 0.66) { u.st = 'rs'; const c = S.collabs[k % S.collabs.length]; u.who = c ? c.name : 'Colaborador'; u.by = c ? c.id : ''; u.sim = 1; } else { u.st = 'av'; u.who = ''; } }));
  }
  return out;
}
/* lugares libres de un espacio (para el Mercado): los reservados se pueden ofrecer avisando; los cerrados no */
function spaceFree(sid, un) {
  const x = SP[sid]; if (!x) return {cap: 0, av: 0, rs: 0, cl: 0, unl: false};
  const a = (un || spaceUnits())[sid] || [], c = {av: 0, rs: 0, cl: 0};
  a.forEach(u => { c[u.st] = (c[u.st] || 0) + 1; });
  if (x.cap == null) return {cap: Infinity, av: Infinity, rs: c.rs, cl: c.cl, unl: true, units: a};
  return {cap: x.cap, av: c.av, rs: c.rs, cl: c.cl, unl: false, units: a};
}
/* ===== precio de una propuesta a medida: siempre en el marco del combo más parecido =====
   Cada lugar fuerte (indumentaria, o el espacio principal de un combo) arrastra su combo. Si la empresa eligió solo una parte,
   paga entre el mínimo y el precio del combo según cuánto se lleva; si eligió más, se suman los otros combos o los espacios sueltos.
   La publicación compartida es una por empresa y viene con cualquier combo.
   El valor de cada espacio no se muestra a la empresa: solo el total. */
const KIT_R = new Set(['pecho', 'espalta', 'espbaja', 'mangaiz', 'mangade', 'claviz', 'clavde', 'short', 'pechera', 'entpecho', 'entesp', 'xfem', 'xros']);
function comboVariants() {
  const out = [], seen = new Set();
  S.pat.forEach(L => {
    if (!L.qty || !(L.price > 0) || isSem(L)) return;
    L.slots.forEach(s => {
      let ks = Object.keys(s.it).filter(k => SP[k] && s.it[k] > 0 && !isMecRole(roleOf(SP[k]))).sort(); if (!ks.length) return;
      if (ks.some(k => roleOf(SP[k]) !== 'semana')) ks = ks.filter(k => roleOf(SP[k]) !== 'semana');
      const key = L.id + '|' + JSON.stringify(ks.map(k => [k, s.it[k]])); if (seen.has(key)) return; seen.add(key);
      const it = {}; ks.forEach(k => { it[k] = s.it[k]; });
      const top = ks.reduce((a, k) => pv(SP[k]) > pv(SP[a]) ? k : a, ks[0]), anchors = new Set(ks.filter(k => KIT_R.has(roleOf(SP[k])))); anchors.add(top);
      out.push({L, slot: s.id, it, val: itemsVal(it), anchors});
    });
  });
  return out;
}
/* reparto de los espacios elegidos entre combos: primero el lugar más fuerte arrastra su combo más parecido.
   Con full=true, antes se asignan los combos que la empresa eligió completos. Se queda el reparto con menos combos y más completos. */
function quoteAlloc(cart, V, full) {
  const rem = {};
  Object.entries(cart || {}).forEach(([k, n]) => { n = Math.round(+n || 0); if (SP[k] && n > 0 && !isMecRole(roleOf(SP[k]))) rem[k] = n; });
  const parts = [];
  const take = (v, fr) => { const L = v.L, mn = Math.min(L.min || 0, L.price), price = fr >= 0.999 ? L.price : Math.min(L.price, mn + (L.price - mn) * fr); const got = {}, miss = {}; Object.entries(v.it).forEach(([k, n]) => { const t = Math.min(rem[k] || 0, n); if (t) { got[k] = t; rem[k] -= t; if (!rem[k]) delete rem[k]; } if (n - t > 0) miss[k] = n - t; }); parts.push({L, slot: v.slot, it: got, miss, fr, price}); };
  if (full) { let again = true; while (again) { again = false; const f = V.filter(v => Object.entries(v.it).every(([k, n]) => (rem[k] || 0) >= n)).sort((a, b) => b.val - a.val)[0]; if (f) { take(f, 1); again = true; } } }
  for (let g = 0; g < 300; g++) {
    let best = null;
    V.forEach(v => {
      let av = 0; v.anchors.forEach(a => { if (rem[a] > 0) av = Math.max(av, pv(SP[a])); }); if (!av) return;
      let cov = 0; Object.entries(v.it).forEach(([k, n]) => { cov += Math.min(rem[k] || 0, n) * pv(SP[k]); });
      const fr = v.val ? cov / v.val : 0;
      if (!best || av > best.av || (av === best.av && (cov > best.cov + 1 || (Math.abs(cov - best.cov) <= 1 && fr > best.fr)))) best = {v, av, cov, fr};
    });
    if (!best) break;
    take(best.v, Math.min(1, best.fr));
  }
  if (parts.length) Object.keys(rem).forEach(k => { if (roleOf(SP[k]) === 'semana') delete rem[k]; });
  return {parts, rem};
}
function quote(cart) {
  const V = comboVariants(), A = quoteAlloc(cart, V, false), B = quoteAlloc(cart, V, true);
  const sc = r => [-r.parts.length, r.parts.filter(p => p.fr >= 0.999).length, r.parts.reduce((a, p) => a + p.fr, 0)];
  const a = sc(A), b = sc(B), useB = b[0] > a[0] || (b[0] === a[0] && (b[1] > a[1] || (b[1] === a[1] && b[2] > a[2] + 1e-9)));
  const {parts, rem} = useB ? B : A;
  const looseVal = Object.entries(rem).reduce((s2, [k, n]) => s2 + pv(SP[k]) * n, 0);
  const raw = parts.reduce((s2, p) => s2 + p.price, 0) + looseVal;
  return {total: raw > 0 ? roundPrice(raw) : 0, parts, loose: rem, looseVal};
}
/* texto corto de en qué combos se apoya una propuesta */
function quoteBase(q) {
  const ns = [...new Set(q.parts.map(p => p.L.name))];
  const t = ns.length ? andJoin(ns) : '';
  return t + (Object.keys(q.loose).length ? (t ? ' y espacios sueltos' : 'espacios sueltos') : '');
}
function dealPlace(d) {
  const it = dealItems(d), pins = dealPins(d), ks = Object.keys(it).filter(k => SP[k]);
  if (!ks.length) return '';
  return ks.map(k => { const r = roleOf(SP[k]), lab = SHL[r] || SP[k].n, n = it[k], p = pins[k]; return `${n > 1 ? n + ' × ' : ''}${lab}${p && p.length && (SP[k].cap || 0) > 1 ? ' ' + p.map(x => x + 1).join(', ') : ''}`; }).join(' + ');
}
/* rol de cada espacio: dónde va en el estadio y en la indumentaria, aunque lo hayan renombrado o recreado */
const ROLES = ['pecho', 'espalta', 'espbaja', 'mangaiz', 'mangade', 'claviz', 'clavde', 'short', 'pechera', 'entpecho', 'entesp', 'xfem', 'xros', 'clat', 'ctan', 'carco', 'cbanco', 'cdiv', 'bred', 'back', 'palco', 'bfam', 'abono', 'match', 'gol', 'fig', 'reels', 'semana', 'hist', 'franja', 'activ', 'quin', 'video'];
const ROLE_RX = [[/tanteador|marcador/, 'ctan'], [/bandera.*red|red.*arco/, 'bred'], [/segunda bandeja|divisoria/, 'cdiv'], [/entrenamiento.*espalda|espalda.*entrenamiento/, 'entesp'], [/entrenamiento/, 'entpecho'], [/pechera/, 'pechera'], [/palco/, 'palco'], [/bandera.*famil/, 'bfam'], [/abono/, 'abono'], [/camara/, 'clat'], [/cartel.*arco|detras.*arco|cabecera/, 'carco'], [/banco/, 'cbanco'], [/back|prensa/, 'back'], [/femenin/, 'xfem'], [/rosarina/, 'xros'], [/clavicula.*iz/, 'claviz'], [/clavicula.*de/, 'clavde'], [/manga.*iz/, 'mangaiz'], [/manga.*de/, 'mangade'], [/espalda.*alta/, 'espalta'], [/espalda.*baja/, 'espbaja'], [/^short/, 'short'], [/^pecho$/, 'pecho'], [/quincena/, 'quin'], [/personaliz|activaci/, 'activ'], [/estandar|convocados|placa/, 'franja'], [/compartid|semana/, 'semana']];
const deacc = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function roleOf(x) { if (!x) return null; if (ROLES.includes(x.id)) return x.id; const n = deacc(x.n); const r = ROLE_RX.find(([rx]) => rx.test(n)); return r ? r[1] : null; }
/* cómo se llama cada espacio para una empresa (carpeta y Mercado) */
const PUBDEF = {video: 'Un video por mes con tu marca, junto al marcador', pecho: 'Pecho de la camiseta oficial AFA', espalta: 'Espalda alta de la camiseta oficial', espbaja: 'Espalda baja de la camiseta oficial', mangaiz: 'Manga izquierda de la camiseta oficial', mangade: 'Manga derecha de la camiseta oficial', claviz: 'Clavícula izquierda de la camiseta oficial', clavde: 'Clavícula derecha de la camiseta oficial', short: 'Short oficial', pechera: 'Pechera de los suplentes, visible todo el partido', entpecho: 'Camiseta de entrenamiento', entesp: 'Espalda de la camiseta de entrenamiento', xfem: 'Pecho de la camiseta de Primera femenina', xros: 'Pecho de la camiseta de la Rosarina', clat: 'Cartel de 4 m frente a la cámara de transmisión', ctan: 'Cartel cuadrado al lado del tanteador, donde todos miran el reloj', carco: 'Cartel en la cabecera, al costado del arco', cbanco: 'Cartel en el lateral de los bancos', cdiv: 'Cartel en la segunda bandeja', bred: 'Bandera en la red del arco', back: 'Back de prensa de las entrevistas', palco: 'Palco con el nombre de tu familia', bfam: 'Bandera de tu familia en la tribuna', abono: 'Abono a todos los partidos de local', match: 'El partido presentado por tu marca', gol: 'Gol del partido con tu marca', fig: 'Figura del partido con tu marca', reels: 'Reels de goles con tu marca', semana: 'Una publicación por semana, compartida con otros sponsors', hist: 'Serie Esto es historia, con tu marca', franja: 'Una publicación por semana con tu marca (convocados, previa o resultado)', activ: 'Una publicación por mes hecha a medida para tu marca, con el plantel', quin: 'Dos publicaciones por mes hechas a medida para tu marca, con el plantel'};
const PUBRX = [[/video/, PUBDEF.video], [/compartid/, PUBDEF.semana], [/quincena/, PUBDEF.quin], [/personaliz/, PUBDEF.activ], [/estandar|convocados/, PUBDEF.franja]];
const pubName = sid => { const x = SP[sid]; if (!x) return ''; if (x.pub) return x.pub; const n = deacc(x.n), r = PUBRX.find(([rx]) => rx.test(n)); return r ? r[1] : (PUBDEF[x.id] || PUBDEF[roleOf(x)] || x.n); };
const ST_TXT = {av: 'Disponible', rs: 'Reservado', cl: 'Cerrado'};

/* ===== fotos ===== */
const PH = {};
function photoSrc(sid) {
  const p = S.photos[sid];
  if (p && p.startsWith('/_blob/')) return p;
  if (p && PH[sid]) return PH[sid];
  if (IMG_IDS.has(sid)) return 'img/' + sid + '.webp';
  const r = roleOf(SP[sid]), r2 = IMG_ALIAS[r] || r; return r2 && IMG_IDS.has(r2) ? 'img/' + r2 + '.webp' : '';
}
const PHOTO_KEYS = ['c_hero', 'c_plantel', 'c_campeon', 'c_jugador', 'c_hinchada', 'h_lleno', 'h_90a', 'h_90b', 'c_familia', 'c_templo', 'c_huddle', 'c_accion', 'c_lateral', 'c_gol', 'c_banco', 'c_selecciones', 'c_butacas'];
const imgKey = k => k && k.startsWith('sp:') ? photoSrc(k.slice(3)) : (PHOTO_KEYS.includes(k) ? 'img/' + k + '.webp' : '');

/* ===== aviso, sincronización ===== */
let toastT = 0;
function toast(msg, btn, fn) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.innerHTML = `<span>${esc(msg)}</span>${btn ? `<button type="button">${esc(btn)}</button>` : ''}`;
  if (btn && fn) t.querySelector('button').onclick = () => { t.classList.remove('on'); fn(); };
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 4200);
}
function setSync(t, ok) { const s = $('#sync'); if (s) { s.textContent = t; s.style.color = ok ? '#d8d6d0' : ''; } }

/* ===== persistencia ===== */
/* modo invitado (app del equipo): solo Espacios, sin marcas ni precios; guarda aparte */
let GUEST = false;
const KEY3 = 'nob-futsal-plan-v3', KEY2 = 'nob-futsal-plan-v2', KEY1 = 'nob-futsal-simulador-2027', KEYF = 'nob-futsal-carpetas', KEYP = 'nob-futsal-fotos', DOC = 'plan/estado';
let lsOk = true, ref = null, DB = null, ASSETS = null, writing = false, again = false, tmr = 0, ro = false;
const lsGet = k => { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch (e) { lsOk = false; return null; } };
const lsPut = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); return true; } catch (e) { lsOk = false; return false; } };
function save() { S.savedAt = Date.now(); lsPut(GUEST ? 'nob-futsal-invitado' : KEY3, S); if (window.NUBE && NUBE.on) { NUBE.touch(); return; } clearTimeout(tmr); tmr = setTimeout(flush, 900); if (ref && !ro) setSync('Guardando…'); }
async function flush() {
  tmr = 0;
  if (!ref || ro) { setSync(ro ? 'Solo lectura' : lsOk ? 'Guardado en este navegador' : 'Sin guardar'); return; }
  if (writing) { again = true; return; }
  writing = true;
  try { await ref.set(JSON.parse(JSON.stringify(S))); setSync('Guardado', true); }
  catch (e) { const c = e && e.code; if (c === 'invalid_argument' || c === 'permission_denied' || c === 'forbidden') { ro = true; setSync('Solo lectura'); } else setSync('No se pudo guardar'); }
  writing = false;
  if (again) { again = false; flush(); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden && tmr) { clearTimeout(tmr); flush(); } });
const timeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms || 10000))]);
async function connect() {
  const c = window.claude;
  if (!c || typeof c.use !== 'function') return;
  let user = null;
  try { const r = await Promise.all([c.use('db'), c.use('user'), c.use('assets').catch(() => null)]); DB = r[0]; user = r[1]; ASSETS = r[2] || null; } catch (e) { return; }
  if (!DB) return;
  { const b = document.getElementById('toapp'); if (b && !window.FIREBASE_CONFIG) b.hidden = false; }
  try { const me = user && (typeof user.me === 'function' ? await user.me() : user.current || null); const nm = me && (me.name || me.displayName || ''); if (nm) { const c = S.collabs.find(x => deacc(x.name) === deacc(nm.split(' ')[0]) || deacc(x.name) === deacc(nm)); ME = {id: c ? c.id : '', name: c ? c.name : nm.split(' ')[0]}; } } catch (e) {}
  let r;
  try { r = DB.doc(DOC); } catch (e) { return; }
  try {
    const sn = await timeout(r.get());
    const sd = sn.exists ? sn.data() : null;
    ref = r;
    if (sd && (sd.savedAt || 0) > (S.savedAt || 0)) { S = norm(JSON.parse(JSON.stringify(sd))); idx(); lsPut(KEY3, S); renderAll(); setSync('Guardado', true); if (sd.v !== 7) flush(); }
    else if (S.savedAt && (!sd || S.savedAt > (sd.savedAt || 0) || sd.v !== 7)) flush();
    else setSync('Guardado', true);
    r.onSnapshot(x => {
      if (!x.exists || (x.metadata && x.metadata.hasPendingWrites) || writing || tmr) return;
      const v = x.data();
      if (!v || !((v.savedAt || 0) > (S.savedAt || 0))) return;
      S = norm(JSON.parse(JSON.stringify(v))); idx(); lsPut(KEY3, S); closePop(); renderAll();
      toast('Se actualizó con cambios de otro dispositivo');
    }, () => {});
    loadDbPhotos();
    if (UI.tab === 'carpeta') renderTab();
  } catch (e) { setSync('Sin conexión: guardado en este navegador'); }
}
async function loadDbPhotos() {
  const ks = Object.keys(S.photos).filter(k => S.photos[k] === 'db' || S.photos[k] === 'ls');
  const loc = lsGet(KEYP) || {};
  for (const k of ks) {
    if (PH[k]) continue;
    if (S.photos[k] === 'ls') { if (loc[k]) PH[k] = loc[k]; continue; }
    if (!DB) continue;
    try { const sn = await timeout(DB.doc('fotos/' + k).get()); if (sn.exists && sn.data().data) PH[k] = sn.data().data; } catch (e) {}
  }
  if (ks.length) renderTab();
}
function downscale(file, max, type, q) {
  return new Promise((ok, no) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const r = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * r); cv.height = Math.round(im.height * r); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); ok(cv.toDataURL(type || 'image/webp', q || 0.82)); };
    im.onerror = () => { URL.revokeObjectURL(u); no(new Error('img')); };
    im.src = u;
  });
}
async function setPhoto(sid, file) {
  if (!file || !/^image\//.test(file.type)) { toast('Elegí un archivo de imagen'); return; }
  try {
    if (window.NUBE && NUBE.on) { toast('Subiendo la foto…'); const d = await downscale(file, 1100, 'image/webp', 0.8); if (await NUBE.setPhoto(sid, d)) { PH[sid] = d; snap(); S.photos[sid] = 'fb'; save(); renderAll(); toast('Foto actualizada para todo el equipo'); } else toast('No se pudo subir la foto'); return; }
    if (ASSETS && file.size < 15e6) {
      toast('Subiendo la foto…');
      const a = await ASSETS.upload(file);
      snap(); S.photos[sid] = '/_blob/' + a.id; delete PH[sid]; save(); renderAll(); toast('Foto actualizada'); return;
    }
    const data = await downscale(file, 1100, 'image/webp', 0.8);
    if (DB && ref && !ro && data.length < 240000) { await DB.doc('fotos/' + sid).set({data, ts: Date.now()}); PH[sid] = data; snap(); S.photos[sid] = 'db'; save(); renderAll(); toast('Foto actualizada'); return; }
    const loc = lsGet(KEYP) || {}; loc[sid] = data;
    if (lsPut(KEYP, loc)) { PH[sid] = data; snap(); S.photos[sid] = 'ls'; save(); renderAll(); toast('Foto guardada solo en este navegador'); }
    else toast('No se pudo guardar la foto');
  } catch (e) { toast('No se pudo subir la foto'); }
}
function resetPhoto(sid) { if (!S.photos[sid]) return; if (window.NUBE && NUBE.on) NUBE.delPhoto(sid); snap(); delete S.photos[sid]; delete PH[sid]; save(); renderAll(); toast('Volvió la foto original', 'Deshacer', undo); }

/* carpetas: un documento por carpeta */
const FOLD = {};
async function loadFolder(id) {
  if (FOLD[id]) return FOLD[id];
  if (window.NUBE && NUBE.on) { const F = await NUBE.loadFolder(id); if (F) { FOLD[id] = F; return F; } }
  if (DB) { try { const sn = await timeout(DB.doc('carpetas/' + id).get()); if (sn.exists) { FOLD[id] = sn.data(); return FOLD[id]; } } catch (e) {} }
  const loc = lsGet(KEYF) || {};
  if (loc[id]) { FOLD[id] = loc[id]; return FOLD[id]; }
  return null;
}
const ftm = {};
function saveFolder(F, now) {
  FOLD[F.id] = F; F.ts2 = Date.now();
  const loc = lsGet(KEYF) || {}; loc[F.id] = F;
  const keys = Object.keys(loc); if (keys.length > 25) keys.sort((a, b) => (loc[a].ts2 || 0) - (loc[b].ts2 || 0)).slice(0, keys.length - 25).forEach(k => delete loc[k]);
  lsPut(KEYF, loc);
  clearTimeout(ftm[F.id]);
  const run = async () => { delete ftm[F.id]; let ok = true; if (window.NUBE && NUBE.on) ok = await NUBE.saveFolder(F); else if (DB && ref && !ro) { try { await DB.doc('carpetas/' + F.id).set(JSON.parse(JSON.stringify(F))); } catch (e) { ok = false; setSync('No se pudo guardar la carpeta'); } } if (typeof folderSaved === 'function') folderSaved(F, ok); };
  if (now) run(); else ftm[F.id] = setTimeout(run, 700);
}
function flushFolders() { Object.keys(ftm).forEach(id => { clearTimeout(ftm[id]); if (FOLD[id]) saveFolder(FOLD[id], true); }); }
async function deleteFolder(id) {
  const loc = lsGet(KEYF) || {}; delete loc[id]; lsPut(KEYF, loc); delete FOLD[id];
  if (window.NUBE && NUBE.on) { NUBE.delFolder(id); return; }
  if (DB && ref && !ro) { try { await DB.doc('carpetas/' + id).delete(); } catch (e) {} }
}
