'use strict';
/* ===== Espacios: estadio 3D, indumentaria, celular, mercado e inventario ===== */
const DIGI_IMG = {match: 'c_hero', gol: 'c_gol', fig: 'c_banco', reels: 'c_accion', semana: 'c_hinchada', hist: 'c_campeon', franja: 'c_lateral', activ: 'c_jugador', quin: 'c_accion'};
const DIGI_ROLES = ['match', 'gol', 'fig', 'reels', 'semana', 'hist', 'franja', 'activ', 'quin', 'video'];
const IN3D = new Set(['clat', 'ctan', 'carco', 'cbanco', 'cdiv', 'bred', 'back', 'palco', 'bfam', 'abono']);
const ON_KIT = new Set(['pecho', 'espalta', 'espbaja', 'mangaiz', 'mangade', 'claviz', 'clavde', 'short', 'pechera', 'entpecho', 'entesp', 'xfem', 'xros']);
/* vista inicial: un fotógrafo en la zona naranja, a la altura del piso, con zoom sobre el juego */
const CAMDEF = {yaw: 0, tilt: 77, z: 1.6, px: 0, py: 130, per: 820};
const PRESETS = {camara: ['Cámara', {...CAMDEF}], general: ['General', {yaw: 0, tilt: 56, z: 1.08, px: 0, py: 18, per: 1300}], palcos: ['Palcos', {yaw: 0, tilt: 74, z: 2.5, px: 0, py: 330, per: 900}], tanteador: ['Tanteador', {yaw: -90, tilt: 74, z: 2.2, px: 0, py: 300, per: 900}], bancos: ['Bancos', {yaw: 180, tilt: 66, z: 1.35, px: 0, py: 120, per: 1000}], aerea: ['Aérea', {yaw: 0, tilt: 10, z: 0.92, px: 0, py: 0, per: 1300}]};
if (!UI.mode) UI.mode = 'mer';
/* en pantallas angostas la vista de fotógrafo se acerca más, para que la tribuna llene el cuadro */
function camDefault() {
  const c = {...CAMDEF}, v = $('#vp');
  if (v && v.clientWidth && v.clientWidth < 700) { const fz = fitZ(), mul = (v.clientHeight / 631) / (fz / 0.79); c.z = +(CAMDEF.z * mul).toFixed(2); c.py = Math.round(CAMDEF.py * (fz * c.z) / (0.79 * CAMDEF.z)); }
  return c;
}
/* modo Mercado: la empresa elige espacios y no ve valores */
const MKT = () => UI.tab === 'espacios' && UI.spc !== 'inventario' && UI.mode !== 'eq';
let UN = {}, ROLE = {}, phoneT = 0;
if (!UI.cam) UI.cam = {...CAMDEF};
if (UI.crowd == null) UI.crowd = true;
if (!UI.garm) UI.garm = 'primera';
const stCls = u => 'st-' + (u ? u.st : 'av') + (u && u.nw ? ' nw' : '');
function unitTip(sid, u, k) {
  const x = SP[sid]; if (!x) return '';
  const t = `${esc(x.n)}${(x.cap || 0) > 1 || x.cap == null ? ' ' + (k + 1) : ''}`;
  let sub = MKT() ? (isMecRole(roleOf(x)) ? 'Mecenazgo para familias' : 'Libre · tocá para ver cómo queda') : `Libre · ${money(x.val || 0)}${roleOf(x) === 'abono' ? ' por semestre' : ' por mes'}`;
  if (u && u.st === 'cl') sub = MKT() ? `Ya tiene sponsor: ${esc(u.who)}` : `Cerrado con ${esc(u.who)}`;
  else if (u && u.st === 'me') sub = 'En tu propuesta · tocá para verlo';
  else if (u && u.st === 'rs') sub = MKT() ? `Reservado · consultá con ${esc(u.who)}` : `Reservado: ${esc(u.dn || 'sin nombre')} · lo lleva ${esc(u.who)}`;
  if (GUEST && u && (u.st === 'cl' || u.st === 'rs')) sub = 'Reservado';
  return `${t}<small>${sub}</small>`;
}
function unitLabel(u, short) {
  if (!u) return 'Libre';
  if (u.st === 'cl' || u.st === 'me') return esc(u.who);
  if (u.st === 'rs') return MKT() ? 'Reservado' : short ? esc(initials(u.dn || u.who)) : esc(u.dn || 'Reservado');
  return 'Libre';
}
const dimC = u => UI.fil !== 'all' && (!u || u.st !== UI.fil) ? ' dim' : '';
function cnt() { const c = {av: 0, rs: 0, cl: 0}; S.spaces.forEach(x => { if (x.cap == null) return; (UN[x.id] || []).forEach(u => { c[u.st]++; }); }); return c; }
function byRole() {
  const m = {};
  S.spaces.forEach(x => { const r = roleOf(x); if (!r) return; (m[r] = m[r] || []).push(...(UN[x.id] || []).map((u, k) => ({sid: x.id, k, u}))); });
  return m;
}
const R = r => ROLE[r] || [];

/* --- piezas 3D --- */
function board(it, cx, cy, w, h, rz, cls, extra) {
  const {sid, k, u} = it;
  return `<div class="bd ${cls || ''} ${stCls(u)}${dimC(u)}" style="left:${(cx - w / 2).toFixed(1)}px;top:${(cy - h).toFixed(1)}px;width:${w.toFixed(1)}px;height:${h}px;transform:${rz ? `rotateZ(${rz}deg) ` : ''}rotateX(-90deg)" data-act="spview" data-sid="${esc(sid)}" data-k="${k}" data-tip="${unitTip(sid, u, k)}"><div class="fr"><span>${extra || unitLabel(u, w < 56)}</span></div><div class="bb"></div></div>`;
}
/* panel parado sobre el piso (arcos, redes): mismo sistema que los carteles */
const standP = (cx, cy, w, h, rz, cls, inner) => `<div class="${cls}" style="left:${(cx - w / 2).toFixed(1)}px;top:${(cy - h).toFixed(1)}px;width:${w}px;height:${h}px;transform:${rz ? `rotateZ(${rz}deg) ` : ''}rotateX(-90deg)">${inner || ''}</div>`;
/* objeto plano sobre una pared (palco, bandera, cartel), con el texto derecho según el lado */
function onWall(it, x, y, w, h, rot, cls, html) {
  const {sid, k, u} = it;
  return `<div class="ow ${cls} ${stCls(u)}${dimC(u)}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform:translateZ(1.5px)${rot ? ` rotateZ(${rot}deg)` : ''}" data-act="spview" data-sid="${esc(sid)}" data-k="${k}" data-tip="${unitTip(sid, u, k)}">${html}</div>`;
}
function courtSVG() {
  const L = 'fill="none" stroke="#f4f6f8" stroke-width="2.6"';
  return `<svg class="court" viewBox="0 0 ${W3} ${H3}" aria-hidden="true"><rect width="${W3}" height="${H3}" fill="#cf561d"/><rect x="60" y="40" width="800" height="400" fill="#1c58cb"/><rect x="60" y="40" width="800" height="400" fill="url(#gl)"/><circle cx="460" cy="240" r="60" fill="#3a8fdc"/>
<defs><radialGradient id="gl" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient></defs>
<rect x="60" y="40" width="800" height="400" ${L}/><line x1="460" y1="40" x2="460" y2="440" ${L}/><circle cx="460" cy="240" r="60" ${L}/><circle cx="460" cy="240" r="3" fill="#f4f6f8"/>
<path d="M60 90 A120 120 0 0 1 180 210 L180 270 A120 120 0 0 1 60 390" ${L}/><path d="M860 90 A120 120 0 0 0 740 210 L740 270 A120 120 0 0 0 860 390" ${L}/>
<circle cx="180" cy="240" r="2.6" fill="#f4f6f8"/><circle cx="260" cy="240" r="2.6" fill="#f4f6f8"/><circle cx="740" cy="240" r="2.6" fill="#f4f6f8"/><circle cx="660" cy="240" r="2.6" fill="#f4f6f8"/>
<path d="M60 45 A5 5 0 0 0 65 40 M855 40 A5 5 0 0 0 860 45 M60 435 A5 5 0 0 1 65 440 M855 440 A5 5 0 0 1 860 435" ${L}/>
<path d="M260 440 v12 M360 440 v12 M560 440 v12 M660 440 v12" ${L}/><rect x="0" y="188" width="16" height="104" fill="#101014" opacity=".85"/></svg>`;
}
/* arco con red; la bandera va en la red del fondo, dentro del arco */
function goal3(it, left) {
  const gx = left ? 60 : 860, bx = left ? 42 : 878, rz = left ? -90 : 90, mid = (gx + bx) / 2;
  const flag = it ? `<div class="flag3 ${stCls(it.u)}${dimC(it.u)}" data-act="spview" data-sid="${esc(it.sid)}" data-k="${it.k}" data-tip="${unitTip(it.sid, it.u, it.k)}"><span>${it.u && it.u.st !== 'av' ? unitLabel(it.u) : 'Tu marca'}</span></div>` : '';
  return standP(bx, 240, 60, 40, rz, 'gnet gb', flag) + standP(mid, 210, 18, 40, 0, 'gnet gs') + standP(mid, 270, 18, 40, 0, 'gnet gs') + `<div class="gnet gt" style="left:${Math.min(gx, bx)}px;top:210px;width:18px;height:60px;transform:translateZ(40px)"></div>` + standP(gx, 240, 60, 40, rz, 'gframe');
}
const W3 = 920, H3 = 480, LO = 150, RIS = 86, UP = 196, LOc = Math.round(LO * Math.cos(Math.PI / 6)), UPc = Math.round(UP * Math.cos(36 * Math.PI / 180)), WL = W3 + 2 * LOc, HL = H3 + 2 * LOc;
/* banderas de la hinchada de Newell's que se cuelgan arriba de los palcos (decoración, no se venden) */
/* en el centro, el lema de la campaña */
const FAN = [['CANOB FUTSAL', 'fz-canob', 1], ['LOS PIBES DE FUTSAL', 'fz-pibes', 1], ['MÁS JUNTOS QUE NUNCA', 'fz-lema', 0], ['ZONA OESTE', 'fz-oeste', 1, 'Peña'], ["NEWELL'S", 'fz-rayas', 0], ['LA FIESTA ES NUESTRA', 'fz-fiesta', 0]];
function fanFlags(width) {
  const wt = f => f[0].length + (f[1] === 'fz-lema' ? 14 : 6), tot = FAN.reduce((a, f) => a + wt(f), 0), gap = 10, avail = width - 24 - gap * (FAN.length - 1);
  let x = 12;
  return FAN.map(([t, c, cr, sub], j) => { const w = Math.round(wt([t, c]) / tot * avail), y = [4, 7, 3, 6, 4, 8][j]; const o = `<div class="fz ${c}" style="left:${x}px;top:${y}px;width:${w}px;height:${34 - (j % 2) * 3}px">${cr && S.crest ? `<img src="${esc(S.crest)}" alt="">` : ''}<span>${sub ? `<small>${sub}</small>` : ''}${esc(t)}</span></div>`; x += w + gap; return o; }).join('');
}
function scoreboard(x, y) { return `<div class="tant" style="left:${x - 52}px;top:${y}px;width:104px;height:64px" data-tip="Tanteador: la gente lo mira todo el partido para ver el reloj"></div>`; }
/* butacas con codos: un bloque central y filas escalonadas en las esquinas (sin clip-path, que en 3D falla en pantallas angostas).
   court: lado que toca la cancha o la baranda ('b' abajo, 't' arriba, 'r' derecha, 'l' izquierda); E: cuánto se abre la tribuna hasta su fondo */
function bowl(W, H, E, court, cls, crowd) {
  const horiz = court === 'b' || court === 't', D = horiz ? H : W, L = horiz ? W : H, n = Math.max(5, Math.round(D / 14)), rh = D / n;
  const part = (x, y, w, h, wedge) => `<div class="surf ${cls}${wedge ? ' wedge' : ''}" style="inset:auto;left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${(w + 0.6).toFixed(1)}px;height:${(h + 0.6).toFixed(1)}px;background-position:${(-x).toFixed(1)}px ${(-y).toFixed(1)}px"></div>${crowd ? `<div class="crowdL ${crowd}" style="inset:auto;left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;background-position:${(-x).toFixed(1)}px ${(-y).toFixed(1)}px"></div>` : ''}`;
  /* el bloque central va en tramos chicos: Chrome recorta mal capas 3D muy grandes cuando se hace zoom */
  let out = ''; const cl = L - 2 * E, nc = Math.max(1, Math.ceil(cl / 150)), cw = cl / nc;
  for (let j = 0; j < nc; j++) out += horiz ? part(E + j * cw, 0, cw, D) : part(0, E + j * cw, D, cw);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * rh, a = E * (1 - t / D), ww = E - a, d = (court === 'b' || court === 'r') ? D - (i + 1) * rh : i * rh;
    if (ww < 1) continue;
    out += horiz ? part(a, d, ww, rh, 1) + part(L - E, d, ww, rh, 1) : part(d, a, rh, ww, 1) + part(d, L - E, rh, ww, 1);
  }
  return out;
}
function worldHTML() {
  let h = '';
  /* carteles: lateral de cámara (lado de enfrente), dos y dos a cada lado de los arcos, lateral de bancos (uno en mitad de cancha) */
  const clat = R('clat'); if (clat.length) { const n = clat.length, gap = 4, w = Math.min(80, (880 - gap * (n - 1)) / n), x0 = (W3 - (w * n + gap * (n - 1))) / 2; clat.forEach((it, j) => { h += board(it, x0 + w / 2 + j * (w + gap), 13, w, 24, 0, 'big so-far'); }); }
  const carco = R('carco'), half = Math.ceil(carco.length / 2);
  const endY = m => { const a = Math.ceil(m / 2), b = m - a, w = 66, g = 8, ys = []; for (let j = 0; j < a; j++) ys.push(188 - w / 2 - j * (w + g)); for (let j = 0; j < b; j++) ys.push(292 + w / 2 + j * (w + g)); return ys.sort((p, q) => p - q); };
  [[carco.slice(0, half), 15, -90, 'so-lft'], [carco.slice(half), W3 - 15, 90, 'so-rgt']].forEach(([list, x, rz, so]) => { const ys = endY(list.length); list.forEach((it, j) => { h += board(it, x, ys[j], 66, 22, rz, 'end ' + so); }); });
  const cb = R('cbanco'); if (cb.length) { const xs = cb.length === 5 ? [150, 236, 460, 684, 770] : cb.length === 4 ? [150, 236, 684, 770] : cb.map((_, j) => 110 + j * (700 / Math.max(1, cb.length - 1))); cb.forEach((it, j) => { h += board(it, xs[j] || 460, H3 - 13, j === 2 && cb.length === 5 ? 64 : 80, 22, 180, 'low so-near'); }); }
  const bk = R('back')[0]; if (bk) h += board(bk, 862, H3 + 6, 70, 52, 180, 'back3', bk.u.st === 'cl' ? esc(bk.u.who) : 'Back de prensa');
  /* bancos y mesa de control */
  h += `<div class="bench so-near" style="left:300px;top:${H3 - 26}px;transform:rotateZ(180deg) rotateX(-90deg)"></div><div class="bench so-near" style="left:478px;top:${H3 - 26}px;transform:rotateZ(180deg) rotateX(-90deg)"></div><div class="mesa so-near" style="left:436px;top:${H3 - 14}px;transform:rotateZ(180deg) rotateX(-90deg)"></div>`;
  /* arcos: la bandera va en la red */
  const bred = R('bred'); h += goal3(bred[0], true) + goal3(bred[1], false);
  /* palcos: siete de cada lado. Arriba de los de la tribuna principal, banderas de la hinchada; arriba de los de enfrente, carteles de la segunda bandeja */
  const pal = R('palco'), bf = R('bfam'), cd = R('cdiv'), ct = R('ctan');
  const pTxt = it => it.u.st !== 'av' ? esc(it.u.who) : 'Libre';
  const pHalf = Math.ceil(pal.length / 2), pw = W3 / Math.max(pHalf, 1);
  const palRow = list => list.map((it, j) => onWall(it, LOc + j * pw + 4, RIS - 43, pw - 8, 40, 0, 'palco3', `<i>Palco ${it.k + 1}</i><b>${pTxt(it)}</b>`)).join('');
  const famTxt = it => it.u.st !== 'av' ? esc(it.u.who) : 'Libre';
  const famRow = (list, x0, x1) => { if (!list.length) return ''; const fw = Math.min(74, (x1 - x0) / list.length); const s0 = x0 + ((x1 - x0) - fw * list.length) / 2; return list.map((it, j) => onWall(it, s0 + j * fw + 3, 6, fw - 6, 44, 0, 'fam3', `<span>${famTxt(it)}</span>`)).join(''); };
  const cN = cd.slice(0, 12), cwN = (WL - 40) / Math.max(cN.length, 8);
  const divN = cN.map((it, j) => onWall(it, 20 + j * cwN + 3, 8, cwN - 6, 30, 0, 'div3', `<span>${it.u.st !== 'av' ? unitLabel(it.u, true) : 'Libre'}</span>`)).join('');
  const fL = bf.slice(0, 8), fR = bf.slice(8, 14), rH = Math.ceil(fR.length / 2);
  const wallL = famRow(fL, 24, HL - 24);
  const sx = HL / 2, tanS = ct.map((it, j) => onWall(it, j === 0 ? sx - 52 - 12 - 54 : sx + 52 + 12, 19, 54, 54, 0, 'tan3', `<span>${it.u.st !== 'av' ? unitLabel(it.u, true) : 'Libre'}</span>`)).join('');
  const wallR = famRow(fR.slice(0, rH), 24, sx - 52 - 12 - 54 - 10) + scoreboard(sx, 14) + tanS + famRow(fR.slice(rH), sx + 52 + 12 + 54 + 10, HL - 24);
  const endW = (html, rz) => html ? `<div class="rotw" style="left:${RIS / 2 - HL / 2}px;top:${HL / 2 - RIS / 2}px;width:${HL}px;height:${RIS}px;transform:rotateZ(${rz}deg)">${html}</div>` : '';
  /* tribunas con codos: cada una cubre media esquina, así quedan cerradas */
  h += `<div class="std far" style="left:${-LOc}px;top:${-LO}px;width:${WL}px;height:${LO}px;transform:rotateX(-30deg)">${bowl(WL, LO, LOc, 'b', 'seats h lo', 'h lo')}<div class="rise" style="left:0;top:${-RIS}px;width:${WL}px;height:${RIS}px;transform:rotateX(-60deg)"><div class="surf wall"></div><div class="surf glass" style="top:${RIS - 46}px"></div>${palRow(pal.slice(0, pHalf))}${fanFlags(WL)}<div class="up" style="left:${-UPc}px;top:${-UP}px;width:${WL + 2 * UPc}px;height:${UP}px;transform:rotateX(54deg)">${bowl(WL + 2 * UPc, UP, UPc, 'b', 'seats h hi', 'h hi')}</div></div></div>`;
  h += `<div class="std near" style="left:${-LOc}px;top:${H3}px;width:${WL}px;height:${LO}px;transform:rotateX(30deg)">${bowl(WL, LO, LOc, 't', 'seats h lo flipv', 'h lo flipv')}<div class="rise" style="left:0;top:${LO}px;width:${WL}px;height:${RIS}px;transform:rotateX(60deg)"><div class="surf wall"></div><div class="rotw" style="left:0;top:0;width:${WL}px;height:${RIS}px;transform:rotateZ(180deg)"><div class="surf glass" style="top:${RIS - 46}px"></div>${palRow(pal.slice(pHalf))}${divN}</div><div class="up" style="left:${-UPc}px;top:${RIS}px;width:${WL + 2 * UPc}px;height:${UP}px;transform:rotateX(-54deg)">${bowl(WL + 2 * UPc, UP, UPc, 't', 'seats h hi flipv', 'h hi flipv')}</div></div></div>`;
  h += `<div class="std lft" style="left:${-LO}px;top:${-LOc}px;width:${LO}px;height:${HL}px;transform:rotateY(30deg)">${bowl(LO, HL, LOc, 'r', 'seats v lo', 'v lo')}<div class="tunnel" style="left:${LO - 66}px;top:${LOc + 184}px;width:66px;height:112px" data-tip="Túnel de vestuarios"><span>Vestuarios</span></div><div class="rise" style="left:${-RIS}px;top:0;width:${RIS}px;height:${HL}px;transform:rotateY(60deg)"><div class="surf wall"></div>${endW(wallL, -90)}<div class="up" style="left:${-UP}px;top:${-UPc}px;width:${UP}px;height:${HL + 2 * UPc}px;transform:rotateY(-54deg)">${bowl(UP, HL + 2 * UPc, UPc, 'r', 'seats v hi', 'v hi')}</div></div></div>`;
  h += `<div class="std rgt" style="left:${W3}px;top:${-LOc}px;width:${LO}px;height:${HL}px;transform:rotateY(-30deg)">${bowl(LO, HL, LOc, 'l', 'seats v lo flipv', 'v lo flipv')}<div class="rise" style="left:${LO}px;top:0;width:${RIS}px;height:${HL}px;transform:rotateY(-60deg)"><div class="surf wall"></div>${endW(wallR, 90)}<div class="up" style="left:${RIS}px;top:${-UPc}px;width:${UP}px;height:${HL + 2 * UPc}px;transform:rotateY(54deg)">${bowl(UP, HL + 2 * UPc, UPc, 'l', 'seats v hi flipv', 'v hi flipv')}</div></div></div>`;
  return `<div class="floor3">${courtSVG()}${S.crest ? `<img class="fcrest" src="${esc(S.crest)}" alt="">` : ''}</div>${h}`;
}

/* --- cámara: girar, inclinar, acercar y mover --- */
function fitZ() { const v = $('#vp'); return v ? clamp(v.clientWidth / 1220, 0.4, 1.25) : 0.6; }
function camApply(anim) {
  const w = $('#world3'), zm = $('#zoomer'); if (!w || !zm) return;
  const c = UI.cam, z = fitZ() * c.z;
  w.style.transition = zm.style.transition = anim ? '' : 'none';
  w.style.transform = `rotateX(${c.tilt.toFixed(2)}deg) rotateZ(${c.yaw.toFixed(2)}deg)`;
  const pp = w.parentElement; if (pp) { pp.style.transition = anim ? '' : 'none'; pp.style.perspective = (c.per || 1300) + 'px'; }
  zm.style.transform = `translate(${c.px.toFixed(1)}px,${c.py.toFixed(1)}px) scale(${z.toFixed(4)})`;
  const cut = c.tilt > 26, low = c.tilt > 50, cuts = [];
  [['far', 270], ['near', 90], ['lft', 180], ['rgt', 0]].forEach(([k, a]) => { const el = $('.std.' + k); if (!el) return; const ang = (((a + c.yaw) % 360) + 360) % 360, d = Math.abs((((ang - 90) % 360) + 540) % 360 - 180), on = cut && d < 56; el.classList.toggle('cut', on); if (on) cuts.push(k); });
  const vp = $('#vp'); if (vp) { vp.classList.toggle('low', low); vp.dataset.cut = low ? cuts.join(' ') : ''; }
  const zl = $('#zlab'); if (zl) zl.textContent = Math.round(c.z * 100) + '%';
  $$('.pv').forEach(b => b.setAttribute('aria-pressed', 'false'));
}
function camSet(o, anim) { UI.cam = {...UI.cam, ...o}; UI.cam.tilt = clamp(UI.cam.tilt, 6, 87); UI.cam.z = clamp(UI.cam.z, 0.55, 4); camApply(anim); }
ACT.cpre = el => { const p = PRESETS[el.dataset.v]; if (!p) return; camSet(el.dataset.v === 'camara' ? camDefault() : {...p[1]}, true); el.setAttribute('aria-pressed', 'true'); };
ACT.czoom = el => camSet({z: UI.cam.z * (el.dataset.v === '1' ? 1.25 : 0.8)}, true);
ACT.crst = () => camSet(camDefault(), true);
CHG.crowd = el => { UI.crowd = el.checked; const a = $('#arena'); if (a) a.classList.toggle('nocrowd', !UI.crowd); };
let DR = null; const PTR = new Map();
document.addEventListener('pointerdown', e => {
  const vp = e.target.closest('#vp'), fw = e.target.closest('#flipw');
  if (fw) { DR = {k: 'j', x: e.clientX, a: UI.jersey, moved: false}; return; }
  if (!vp || e.target.closest('.ctl')) return;
  PTR.set(e.pointerId, {x: e.clientX, y: e.clientY});
  const c = UI.cam;
  if (PTR.size === 2) { const [a, b] = [...PTR.values()]; DR = {k: 'p', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, z: c.z, px: c.px, py: c.py, moved: true}; return; }
  DR = {k: e.shiftKey || e.button === 1 || e.button === 2 ? 'm' : 'w', x: e.clientX, y: e.clientY, yaw: c.yaw, tilt: c.tilt, px: c.px, py: c.py, moved: false, vp};
});
document.addEventListener('pointermove', e => {
  if (!DR) return;
  if (PTR.has(e.pointerId)) PTR.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (DR.k === 'j') { const dx = e.clientX - DR.x; if (Math.abs(dx) > 4) DR.moved = true; if (!DR.moved) return; UI.jersey = DR.a + dx * 0.9; const f = $('#flip'); if (f) { f.style.transition = 'none'; f.style.transform = `rotateY(${UI.jersey}deg)`; } return; }
  if (DR.k === 'p' && PTR.size >= 2) { const [a, b] = [...PTR.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; camSet({z: DR.z * d / DR.d, px: DR.px + mx - DR.mx, py: DR.py + my - DR.my}, false); return; }
  const dx = e.clientX - DR.x, dy = e.clientY - DR.y;
  /* recién cuando hay arrastre se captura el puntero: así un toque sobre un cartel sigue siendo un clic sobre el cartel */
  if (!DR.moved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) { DR.moved = true; try { if (DR.vp) DR.vp.setPointerCapture(e.pointerId); } catch (er) {} }
  if (!DR.moved) return;
  if (DR.k === 'm') camSet({px: DR.px + dx, py: DR.py + dy}, false);
  else camSet({yaw: DR.yaw + dx * 0.32, tilt: DR.tilt - dy * 0.22}, false);
});
function endDrag(e) {
  if (e && PTR.has(e.pointerId)) PTR.delete(e.pointerId);
  if (!DR) return;
  if (DR.k === 'p' && PTR.size) return;
  if (DR.moved) { const stop = ev => { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener('click', stop, {capture: true, once: true}); setTimeout(() => document.removeEventListener('click', stop, {capture: true}), 60); }
  if (DR.k === 'j') { UI.jersey = Math.round(UI.jersey / 180) * 180; const f = $('#flip'); if (f) { f.style.transition = ''; f.style.transform = `rotateY(${UI.jersey}deg)`; } syncSide(); }
  DR = null; PTR.clear();
}
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
document.addEventListener('wheel', e => {
  const vp = e.target.closest && e.target.closest('#vp'); if (!vp) return;
  e.preventDefault();
  const r = vp.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height * 0.5;
  const c = UI.cam, f = Math.exp(-e.deltaY * 0.0016), nz = clamp(c.z * f, 0.55, 4), k = nz / c.z;
  const cx = e.clientX - ox, cy = e.clientY - oy;
  camSet({z: nz, px: cx - (cx - c.px) * k, py: cy - (cy - c.py) * k}, false);
}, {passive: false});
document.addEventListener('dblclick', e => { if (!e.target.closest('#vp') || e.target.closest('[data-act]')) return; camSet(camDefault(), true); });
document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('#vp')) e.preventDefault(); });
document.addEventListener('keydown', e => {
  if (!document.activeElement || document.activeElement.id !== 'vp') return;
  const c = UI.cam, m = {ArrowLeft: {yaw: c.yaw - 10}, ArrowRight: {yaw: c.yaw + 10}, ArrowUp: {tilt: c.tilt - 5}, ArrowDown: {tilt: c.tilt + 5}, '+': {z: c.z * 1.2}, '=': {z: c.z * 1.2}, '-': {z: c.z / 1.2}, '0': camDefault()}[e.key];
  if (m) { e.preventDefault(); camSet(m, true); }
});

/* --- indumentaria: Primera, entrenamiento, pechera, femenino y Rosarina --- */
const JPATH = 'M112 18 Q150 46 188 18 L246 40 L292 96 L262 128 L234 104 L234 300 Q150 312 66 300 L66 104 L38 128 L8 96 L54 40 Z';
const WPATH = 'M114 18 Q150 44 186 18 L242 38 L286 92 L258 122 L230 102 Q222 200 236 300 Q150 312 64 300 Q78 200 70 102 L42 122 L14 92 L58 38 Z';
const BPATH = 'M106 16 Q150 50 194 16 L218 20 Q220 80 252 106 L246 300 Q150 314 54 300 L48 106 Q80 80 82 20 Z';
function zone(it, x, y, w, h, rot, label) {
  if (!it) return '';
  const {sid, k, u} = it;
  const t = rot ? ` transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"` : '';
  const st = u ? u.st : 'av';
  const fill = st === 'cl' ? '#e3202b' : st === 'rs' ? 'url(#hatch)' : st === 'me' ? '#f7f6f2' : 'rgba(0,0,0,.38)';
  const stroke = st === 'av' ? '#efede7' : st === 'rs' ? '#ff4b55' : st === 'me' ? '#e3202b' : '#fff';
  const txt = st === 'cl' || st === 'me' ? u.who : st === 'rs' ? initials(u.dn || u.who) : (label || 'Libre');
  const fs = Math.min(17, h * 0.56, w / Math.max(4, txt.length) * 1.75);
  return `<g class="jz${st === 'me' ? ' me' : ''}${dimC(u)}" data-act="spview" data-sid="${esc(sid)}" data-k="${k}" data-tip="${unitTip(sid, u, k)}"${t}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="1.7" ${st === 'av' ? 'stroke-dasharray="4 3"' : ''}/><text x="${x + w / 2}" y="${y + h / 2 + fs * 0.36}" text-anchor="middle" font-size="${fs.toFixed(1)}">${esc(txt.length > 15 ? txt.slice(0, 14) + '…' : txt)}</text></g>`;
}
const one = (r, i) => R(r)[i || 0] || null;
function kitDefs(c, path) { return `<defs><clipPath id="kc${c}"><path d="${path || (c.startsWith('b') ? BPATH : JPATH)}"/></clipPath><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="rgba(255,75,85,.16)"/><rect width="4" height="8" fill="rgba(255,75,85,.6)"/></pattern><pattern id="mesh${c}" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.1" fill="rgba(0,0,0,.28)"/></pattern><linearGradient id="sh${c}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient></defs>`; }
function halves(c, back, path, extra) { const L = back ? '#121214' : '#c4141d', Rr = back ? '#c4141d' : '#121214'; return `<g clip-path="url(#kc${c})"><rect width="150" height="320" fill="${L}"/><rect x="150" width="150" height="320" fill="${Rr}"/>${extra || ''}<rect width="300" height="320" fill="url(#sh${c})"/></g><path d="${path}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="2"/><path d="M112 18 Q150 ${back ? 30 : 46} 188 18" fill="none" stroke="#fff" stroke-width="4" opacity=".85"/>`; }
const crestImg = (x, y, w) => S.crest ? `<image href="${esc(S.crest)}" x="${x}" y="${y}" width="${w}" height="${w}" preserveAspectRatio="xMidYMid meet"/>` : '';
function jerseySVG(back) {
  const c = back ? 'pb' : 'pf', body = halves(c, back, JPATH);
  if (!back) return `<svg viewBox="0 0 300 320" class="jsv" role="img" aria-label="Camiseta de Primera AFA, frente">${kitDefs(c)}${body}${crestImg(180, 62, 34)}${zone(one('clavde'), 86, 52, 44, 16, 14, 'Clav.')}${zone(one('claviz'), 170, 52, 44, 16, -14, 'Clav.')}${zone(one('pecho'), 92, 112, 116, 42, 0, 'Pecho')}${zone(one('mangade'), 20, 76, 46, 22, -40, 'Manga')}${zone(one('mangaiz'), 234, 76, 46, 22, 40, 'Manga')}</svg>`;
  return `<svg viewBox="0 0 300 320" class="jsv" role="img" aria-label="Camiseta de Primera AFA, espalda">${kitDefs(c)}${body}<text x="150" y="104" text-anchor="middle" class="jname">NOB</text><text x="150" y="200" text-anchor="middle" class="jnum">10</text>${zone(one('espalta'), 92, 46, 116, 28, 0, 'Espalda alta')}${zone(one('espbaja'), 88, 226, 124, 36, 0, 'Espalda baja')}${zone(one('mangaiz'), 20, 76, 46, 22, -40, 'Manga')}${zone(one('mangade'), 234, 76, 46, 22, 40, 'Manga')}</svg>`;
}
function trainSVG(back) {
  const c = back ? 'tb' : 'tf';
  const body = `<g clip-path="url(#kc${c})"><rect width="300" height="320" fill="#141417"/><path d="M0 0 H300 V96 Q150 70 0 96 Z" fill="#c4141d"/><path d="M0 96 Q150 70 300 96 V106 Q150 80 0 106 Z" fill="#f2f0ea" opacity=".9"/><rect x="66" y="120" width="10" height="190" fill="#c4141d"/><rect x="224" y="120" width="10" height="190" fill="#c4141d"/><rect width="300" height="320" fill="url(#sh${c})"/></g><path d="${JPATH}" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="2"/><path d="M112 18 Q150 ${back ? 30 : 44} 188 18" fill="none" stroke="#141417" stroke-width="5"/>`;
  if (!back) return `<svg viewBox="0 0 300 320" class="jsv" role="img" aria-label="Camiseta de entrenamiento, frente">${kitDefs(c)}${body}${crestImg(184, 118, 30)}${zone(one('entpecho'), 90, 150, 120, 44, 0, 'Pecho')}</svg>`;
  const e = one('entpecho', 1) || one('entesp');
  return `<svg viewBox="0 0 300 320" class="jsv" role="img" aria-label="Camiseta de entrenamiento, espalda">${kitDefs(c)}${body}<text x="150" y="214" text-anchor="middle" class="jname">ENTRENAMIENTO</text>${e ? zone(e, 92, 120, 116, 40, 0, 'Espalda') : '<text x="150" y="150" text-anchor="middle" class="jfree">Sin espacio a la venta</text>'}</svg>`;
}
function bibSVG(back) {
  const c = back ? 'bb' : 'bf';
  const body = `<g clip-path="url(#kc${c})"><rect width="300" height="320" fill="#d3121b"/><rect width="300" height="320" fill="url(#mesh${c})"/><rect width="300" height="320" fill="url(#sh${c})"/></g><path d="${BPATH}" fill="none" stroke="#121214" stroke-width="5"/>`;
  if (!back) return `<svg viewBox="0 0 300 320" class="jsv" role="img" aria-label="Pechera de suplentes, frente">${kitDefs(c)}${body}${zone(one('pechera'), 92, 122, 116, 46, 0, 'Pechera')}</svg>`;
  const e = one('pechera', 1);
  return `<svg viewBox="0 0 300 320" class="jsv" role="img" aria-label="Pechera de suplentes, espalda">${kitDefs(c)}${body}<text x="150" y="240" text-anchor="middle" class="jnum sm">S</text>${e ? zone(e, 92, 70, 116, 40, 0, 'Espalda') : ''}<text x="150" y="282" text-anchor="middle" class="jname dk">SUPLENTE</text></svg>`;
}
function femSVG(back) {
  const c = back ? 'wb' : 'wf', body = halves(c, back, WPATH, `<rect x="0" y="292" width="300" height="12" fill="#f2f0ea" opacity=".85"/>`);
  if (!back) return `<svg viewBox="0 0 300 320" class="jsv" role="img" aria-label="Camiseta de Primera femenina AFA, frente">${kitDefs(c, WPATH)}${body}${crestImg(178, 62, 32)}${zone(one('xfem'), 94, 114, 112, 40, 0, 'Pecho')}</svg>`;
  return `<svg viewBox="0 0 300 320" class="jsv" role="img" aria-label="Camiseta de Primera femenina AFA, espalda">${kitDefs(c, WPATH)}${body}<text x="150" y="104" text-anchor="middle" class="jname">FEMENINO</text><text x="150" y="214" text-anchor="middle" class="jnum">7</text></svg>`;
}
function rosSVG(back) {
  const c = back ? 'rb' : 'rf', body = halves(c, back, JPATH, `<rect x="0" y="0" width="300" height="12" fill="#121214"/><rect x="0" y="286" width="300" height="10" fill="#f2f0ea" opacity=".8"/>`);
  if (!back) return `<svg viewBox="0 0 300 320" class="jsv" role="img" aria-label="Camiseta de la Primera Rosarina, frente">${kitDefs(c)}${body}${crestImg(180, 62, 34)}${zone(one('xros'), 92, 112, 116, 42, 0, 'Pecho')}</svg>`;
  return `<svg viewBox="0 0 300 320" class="jsv" role="img" aria-label="Camiseta de la Primera Rosarina, espalda">${kitDefs(c)}${body}<text x="150" y="104" text-anchor="middle" class="jname">ROSARINA</text><text x="150" y="214" text-anchor="middle" class="jnum">5</text></svg>`;
}
function shortSVG(back) {
  const s = R('short'), a = back ? 2 : 0;
  return `<svg viewBox="0 0 200 120" class="ssv" role="img" aria-label="Short, ${back ? 'espalda' : 'frente'}"><path d="M30 8 H170 L184 112 H112 L100 52 L88 112 H16 Z" fill="#ecebe6"/><path d="M30 8 H170" stroke="#c4141d" stroke-width="6"/><path d="M16 112 H88 M112 112 H184" stroke="#121214" stroke-width="5"/>${zone(s[a] || null, 30, 40, 50, 24, 0, 'Short')}${zone(s[a + 1] || null, 120, 40, 50, 24, 0, 'Short')}</svg>`;
}
const GARM = {primera: ['Primera AFA', b => jerseySVG(b) + shortSVG(b)], entreno: ['Entrenamiento', b => trainSVG(b)], pechera: ['Pechera', b => bibSVG(b)], femenino: ['Femenino', b => femSVG(b)], rosarina: ['Rosarina', b => rosSVG(b)]};
function syncSide() { $$('.kside button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === ((UI.jersey % 360) + 360) % 360))); }
function digiIds() { return S.spaces.filter(x => x.g === 'Digital' || DIGI_ROLES.includes(roleOf(x))).map(x => x.id); }
function stOf(id) { const a = UN[id] || []; return SP[id].cap == null ? (a.some(x => x.st === 'cl') ? 'cl' : a.some(x => x.st === 'rs') ? 'rs' : 'av') : (a.every(x => x.st === 'cl') && a.length ? 'cl' : a.some(x => x.st === 'av') ? 'av' : 'rs'); }
function sideHTML() {
  const g = GARM[UI.garm] || GARM.primera;
  const used = new Set();
  S.spaces.forEach(x => { const r = roleOf(x); if (IN3D.has(r) || ON_KIT.has(r) || DIGI_ROLES.includes(r) || x.g === 'Digital') used.add(x.id); });
  const others = S.spaces.filter(x => !used.has(x.id));
  const ot = others.map(x => { const u = (UN[x.id] || [])[0]; return `<button class="ot ${stCls(u)}${dimC(u)}" data-act="spview" data-sid="${esc(x.id)}" data-k="0" data-tip="${unitTip(x.id, u, 0)}"><i></i><span>${esc(x.n)}</span></button>`; }).join('');
  const ids = digiIds();
  const k = ((UI.phone % Math.max(ids.length, 1)) + ids.length) % Math.max(ids.length, 1);
  const slides = ids.map(id => {
    const a = UN[id] || [], cl = a.filter(x => x.st === 'cl'), rs = a.filter(x => x.st === 'rs'), x = SP[id];
    const line = x.cap == null ? (MKT() ? 'Sin límite' : `${nf.format(cl.length)} cerrados · ${nf.format(rs.length)} reservados · sin límite`) : `${nf.format(a.filter(u => u.st === 'av').length)} de ${nf.format(x.cap)} libres`;
    return `<div class="sl" data-act="spview" data-sid="${esc(id)}"><img src="img/${DIGI_IMG[roleOf(x)] || 'c_hero'}.webp" alt="" loading="lazy"><div class="slt"><span class="ig">@futsalnewells</span><b>${esc(SHL[roleOf(x)] || x.n)}</b><span class="pl st-${stOf(id)}">${line}</span></div></div>`;
  }).join('');
  const list = ids.map((id, j) => `<button class="pli${j === k ? ' on' : ''} st-${stOf(id)}${dimC({st: stOf(id)})}" data-act="phgo" data-k="${j}" data-sid="${esc(id)}" data-tip="${esc(SP[id].n)}<small>${esc(pubName(id))}${MKT() ? '' : ' · ' + money(SP[id].val || 0) + ' por mes'}</small>"><i></i>${esc(SHL[roleOf(SP[id])] || SP[id].n)}</button>`).join('');
  return `<div class="kith"><h3 class="ph">Indumentaria</h3></div><div class="kgarm" role="group" aria-label="Prenda">${Object.entries(GARM).map(([id, [n]]) => `<button data-act="garm" data-v="${id}" aria-pressed="${UI.garm === id}">${n}</button>`).join('')}</div>
<div class="flipw" id="flipw" title="Arrastrá para girarla"><div class="flip" id="flip" style="transform:rotateY(${UI.jersey}deg)"><div class="face">${g[1](false)}</div><div class="face bk">${g[1](true)}</div></div></div>
<div class="kfoot"><div class="seg sm kside" role="group" aria-label="Lado"><button data-act="jside" data-v="0" aria-pressed="${UI.jersey % 360 === 0}">Frente</button><button data-act="jside" data-v="180" aria-pressed="${UI.jersey % 360 !== 0}">Espalda</button></div><span class="hint">${MKT() ? 'Tocá un lugar para ver cómo queda tu marca' : 'Tocá un espacio para reservarlo o cerrarlo'}</span></div>
<div class="kdig"><div class="phone"><div class="scr"><div class="slides" id="slides" style="transform:translateX(${-k * 100}%)">${slides || '<div class="sl"><div class="slt"><b>Sin espacios digitales</b></div></div>'}</div></div><span class="notch"></span></div>
<div class="plist"><span class="tl">Redes</span>${list || '<p class="hint">No hay espacios digitales.</p>'}${ot ? `<span class="tl" style="margin-top:8px">Otros espacios</span>${ot}` : ''}</div></div>`;
}
function aboHTML() {
  const ab = R('abono').map(x => x.u), cl = ab.filter(u => u.st === 'cl').length, rs = ab.filter(u => u.st === 'rs').length;
  const meta = (S.mec.find(L => L.kind === 'abono') || {}).qty || 0;
  const sid = (S.spaces.find(x => roleOf(x) === 'abono') || {}).id;
  return sid ? `<div class="abo ctl" data-act="spview" data-sid="${esc(sid)}" role="button" tabindex="0" data-tip="Abonos vendidos sobre la meta del combo de abonos · ${nf.format(rs)} reservados"><span class="tl">Abonados 2027</span><b id="abn" data-to="${cl}">${nf.format(cl)}</b><span class="abof">de ${nf.format(meta)}</span><div class="abar"><i style="width:${meta ? Math.min(100, cl / meta * 100).toFixed(1) : 0}%"></i><i class="r" style="width:${meta ? Math.min(100, rs / meta * 100).toFixed(1) : 0}%"></i></div></div>` : '';
}
/* la selección de la empresa sobre el estadio: primero los lugares que tocó, después los primeros libres */
function markMine(un) {
  if (typeof MER === 'undefined') return;
  const who = MER.brand || 'Tu marca';
  Object.entries(MER.cart).forEach(([sid, n]) => {
    const a = un[sid] || []; let left = n;
    (MER.pins[sid] || []).forEach(k => { if (left > 0 && a[k] && (a[k].st === 'av' || a[k].st === 'rs')) { a[k] = {...a[k], st: 'me', who}; left--; } });
    for (let k = 0; k < a.length && left > 0; k++) if (a[k].st === 'av') { a[k] = {...a[k], st: 'me', who}; left--; }
  });
}
function renderSpc() {
  if (UI.spc === 'mercado') UI.spc = 'estadio';
  const mk = MKT();
  UN = spaceUnits(); if (mk) markMine(UN); ROLE = byRole();
  const c = cnt();
  const views = [['estadio', 'Estadio'], ['inventario', 'Inventario']];
  const vseg = `<div class="seg" role="group" aria-label="Vista">${views.map(([k, n]) => `<button data-act="spcv" data-v="${k}" aria-pressed="${UI.spc === k}">${n}</button>`).join('')}</div>`;
  const mseg = `<div class="seg emode" role="group" aria-label="Para qué"><button data-act="smode" data-v="mer" aria-pressed="${mk}">Armar propuesta</button><button data-act="smode" data-v="eq" aria-pressed="${!mk}">Registrar avances</button></div>`;
  let bar;
  if (UI.spc === 'inventario') bar = `<section class="ebar">${vseg}<p class="hint ebh">Valor, nivel y cantidad de cada espacio. Solo lo ve el equipo: la empresa ve el precio de los combos y el total de su propuesta.</p></section>`;
  else if (mk) bar = `<section class="ebar">${vseg}${mseg}<label class="mbr inl"><span>Tu marca</span><input data-in="mbrand" placeholder="Nombre de tu empresa" value="${esc(MER.brand)}" maxlength="60" autocomplete="organization"></label></section>`;
  else bar = `<section class="ebar">${vseg}${mseg}<div class="efil" role="group" aria-label="Filtrar">${[['all', 'Todos', ''], ['av', 'Libres', c.av], ['rs', 'Reservados', c.rs], ['cl', 'Cerrados', c.cl]].map(([k, n, v]) => `<button class="fch${UI.fil === k ? ' on' : ''} f-${k}" data-act="fil" data-v="${k}"><i></i>${n}${v !== '' ? ` <b>${nf.format(v)}</b>` : ''}</button>`).join('')}</div>
<button class="btn sm ghost" data-act="howto">¿Cómo registro un avance?</button><label class="sim" data-tip="Muestra un ejemplo de cómo se vería con ventas. No guarda nada."><input type="checkbox" data-ch="sim" ${UI.sim ? 'checked' : ''}> Ejemplo con ventas</label></section>`;
  if (UI.spc === 'inventario') { $('#v-espacios').innerHTML = bar + invHTML(); return; }
  if (mk && MER.view === 'prop' && cartIds().length) { $('#v-espacios').innerHTML = bar + mPropHTML(); fitMp(); return; }
  if (MER.view === 'prop') MER.view = 'grid';
  const pv = Object.entries(PRESETS).map(([k, [n]]) => `<button class="pv" data-act="cpre" data-v="${k}" aria-pressed="false">${n}</button>`).join('');
  $('#v-espacios').innerHTML = `${bar}${UI.sim && !mk ? '<p class="simn">Ejemplo: así se vería con ventas en curso. No se guarda ni cambia el plan.</p>' : ''}
<section class="ewrap${mk ? ' mk' : ''}"><div class="arena3 panel${UI.crowd ? '' : ' nocrowd'}" id="arena">
<div class="vp" id="vp" tabindex="0" aria-label="Estadio en 3D. Arrastrá para girar, rueda o pellizco para acercar."><div class="zoomer" id="zoomer"><div class="persp"><div class="world3" id="world3">${worldHTML()}</div></div></div></div>
<div class="ctl cpres" role="group" aria-label="Vistas">${pv}</div>
<div class="ctl czm" role="group" aria-label="Zoom"><button class="ib" data-act="czoom" data-v="0" aria-label="Alejar">−</button><span id="zlab">100%</span><button class="ib" data-act="czoom" data-v="1" aria-label="Acercar">+</button><button class="ib" data-act="crst" aria-label="Volver a la vista inicial" title="Volver a la vista inicial"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 108-8 8.4 8.4 0 00-6 2.6L4 9M4 4v5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
${mk ? '' : aboHTML()}
<div class="ctl clg"><span><i class="lg l-av"></i>Libre</span>${mk ? '<span><i class="lg l-me"></i>Tu propuesta</span>' : ''}<span><i class="lg l-rs"></i>Reservado</span><span><i class="lg l-cl"></i>${mk ? 'Con sponsor' : 'Cerrado'}</span><label><input type="checkbox" data-ch="crowd" ${UI.crowd ? 'checked' : ''}> Público</label></div>
<p class="dragh">${mk ? 'Tocá un cartel, una bandera o la camiseta para sumarlo · arrastrá para girar · rueda o pellizco para acercar' : 'Arrastrá para girar · rueda o pellizco para acercar · Shift + arrastrar para mover · doble clic vuelve'}</p></div>
<aside class="side panel">${sideHTML()}</aside></section>${mk ? merBelowHTML() : ''}`;
  if (!UI.camInit) { UI.cam = camDefault(); UI.camInit = true; }
  camApply(false); armPhone(); countUp(); if (mk) afterMercado();
}
RENDER.espacios = renderSpc;
const roA = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => camApply(false)) : null;
new MutationObserver(() => { const a = $('#vp'); if (a && roA && !a.dataset.ro) { a.dataset.ro = '1'; roA.observe(a); } }).observe(document.documentElement, {childList: true, subtree: true});
function armPhone() {
  clearInterval(phoneT);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  phoneT = setInterval(() => { if (UI.tab !== 'espacios' || UI.spc !== 'estadio' || document.hidden || (typeof MER !== 'undefined' && MER.view === 'prop')) return; const ph = $('.phone'); if (ph && ph.matches(':hover')) return; UI.phone++; movePhone(); }, 3600);
}
function movePhone() {
  const n = Math.max(digiIds().length, 1), k = ((UI.phone % n) + n) % n;
  const sl = $('#slides'); if (sl) sl.style.transform = `translateX(${-k * 100}%)`;
  $$('.pli').forEach((b, j) => b.classList.toggle('on', j === k));
}
function countUp() {
  const el = $('#abn'); if (!el) return; const to = +el.dataset.to; if (!to || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const t0 = performance.now(); const f = t => { const p = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - p, 3); el.textContent = nf.format(Math.round(to * e)); if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
ACT.spcv = el => { UI.spc = el.dataset.v; renderSpc(); };
ACT.smode = el => { UI.mode = el.dataset.v === 'eq' ? 'eq' : 'mer'; if (UI.mode === 'eq') MER.view = 'grid'; renderSpc(); };
ACT.fil = el => { UI.fil = el.dataset.v; renderSpc(); };
CHG.sim = el => { UI.sim = el.checked; renderSpc(); renderHead(); };
ACT.phgo = el => { UI.phone = +el.dataset.k; movePhone(); };
ACT.garm = el => { UI.garm = el.dataset.v; UI.jersey = 0; const s = $('aside.side'); if (s) s.innerHTML = sideHTML(); armPhone(); };
ACT.jside = el => { UI.jersey = +el.dataset.v; const f = $('#flip'); if (f) f.style.transform = `rotateY(${UI.jersey}deg)`; syncSide(); };

/* --- ficha de un espacio: foto, lugares, nombre para la carpeta y foto --- */
ACT.spview = el => {
  const sid = el.dataset.sid; if (!SP[sid]) return;
  if (el.closest('.ewrap.mk') && typeof openMv === 'function') { openMv(sid, el.dataset.k !== undefined ? +el.dataset.k : null); return; }
  if (el.dataset.k !== undefined && typeof openUnit === 'function') { openUnit(sid, +el.dataset.k); return; }
  openSpace(sid);
};
function contactOf(cid) { const c = collab(cid); if (!c) return ''; return [c.phone, c.email].filter(Boolean).map(esc).join(' · ') || 'sin teléfono cargado'; }
function openSpace(sid) {
  const x = SP[sid]; if (!x) return;
  const un = spaceUnits()[sid] || [];
  const src = photoSrc(sid), custom = !!S.photos[sid];
  const c = {av: 0, rs: 0, cl: 0}; un.forEach(u => c[u.st]++);
  const lines = un.slice(0, 60).map((u, k) => `<li class="st-${u.st}"><button data-act="unit" data-sid="${esc(sid)}" data-k="${k}"><i></i><span>${esc(x.n)} ${un.length > 1 ? k + 1 : ''}${u.lvl ? ` <small>${esc(u.lvl)}</small>` : ''}</span><em>${u.st === 'cl' ? esc(u.who) : u.st === 'rs' ? esc((u.dn || 'Reservado') + ' · ' + u.who) : 'Libre'}</em></button></li>`).join('');
  const ints = (INT[sid] || []).map(d => `${esc(d.name || 'Sin nombre')} (${STG[d.stage].toLowerCase()}, ${esc((collab(d.owner) || {}).name || 'sin colaborador')})`);
  const inCombos = S.pat.filter(L => L.slots.some(s2 => s2.it[sid])).map(L => esc(L.name));
  openModal(`<div class="mh"><h3>${esc(x.n)}</h3><button class="x" data-act="closeModal" aria-label="Cerrar">×</button></div>
<div class="shw"><figure class="shf">${src ? `<img src="${esc(src)}" alt="${esc(x.n)}">` : `<div class="nophoto">${esc(x.n)}</div>`}<figcaption>${custom ? 'Foto cargada por el equipo' : (src ? 'Foto real, editada para mostrar el espacio' : 'Este espacio todavía no tiene foto')}</figcaption><div class="dbt"><button class="btn sm" data-act="phchg" data-sid="${esc(sid)}">Cambiar foto</button>${custom ? `<button class="btn sm ghost" data-act="phrst" data-sid="${esc(sid)}">Volver a la original</button>` : ''}</div></figure>
<div class="shd"><div class="svh"><span class="tier t-${tierOf(x)}">Valor ${TIER[tierOf(x)].toLowerCase()}</span><b>${money(x.val || 0)}</b><span>${roleOf(x) === 'abono' ? 'por semestre' : 'por mes'} · ${x.cap == null ? 'sin límite de cantidad' : plural(x.cap, 'lugar', 'lugares')}</span></div><div class="shc"><span class="st cl">${nf.format(c.cl)} cerrados</span><span class="st rs">${nf.format(c.rs)} reservados</span><span class="st av0">${x.cap == null ? 'sin límite' : nf.format(c.av) + ' libres'}</span></div>
${ints.length ? `<p class="hint warn">Interesados (todavía sin reservar): ${ints.join(' · ')}</p>` : ''}
<ul class="shl">${lines}</ul>
<p class="hint">${inCombos.length ? 'Se ofrece en: ' + inCombos.join(', ') + '. ' : 'No está en ningún combo: se vende suelto en el Mercado. '}Tocá un lugar para reservarlo, cerrarlo o ver quién lo lleva.</p>
<label class="fl">Cómo se llama en la carpeta y el Mercado<input value="${esc(x.pub || '')}" placeholder="${esc(pubName(sid))}" data-in="sppub" data-sid="${esc(sid)}"></label></div></div>`, 'wide');
}
ACT.unit = el => openUnit(el.dataset.sid, +el.dataset.k);
INP.sppub = el => { const x = SP[el.dataset.sid]; if (!x) return; snapOnce(el); x.pub = el.value.slice(0, 90); save(); };
ACT.phchg = el => pickPhoto(el.dataset.sid);
ACT.phrst = el => { resetPhoto(el.dataset.sid); closeModal(); };

/* --- inventario: cada espacio con su valor implícito y su nivel --- */
function invHTML() {
  const u = usage(), byG = {};
  S.spaces.forEach(x => { (byG[x.g] = byG[x.g] || []).push(x); });
  const gs = [...GROUPS.filter(g => byG[g]), ...Object.keys(byG).filter(g => !GROUPS.includes(g))];
  const META = {cdiv: 8, semana: 10, bfam: 0, abono: 0};
  const where = sid => allLines().map(({L}) => { const n = L.pkg ? (L.pkg[sid] ? L.pkg[sid] * L.qty : 0) : L.slots.reduce((a, s2) => a + (s2.it[sid] || 0), 0); return n ? `${esc(L.name)} (${nf.format(n)})` : ''; }).filter(Boolean).join(', ');
  const tot = x => x.cap == null ? 0 : x.cap * (roleOf(x) === 'abono' ? (x.val || 0) / 6 : (x.val || 0));
  const row = x => { const used = u[x.id] || 0, src = photoSrc(x.id), over = x.cap != null && used > x.cap, t = tierOf(x); return `<div class="sp" data-sp="${esc(x.id)}">${src ? `<img src="${esc(src)}" alt="" data-act="spview" data-sid="${esc(x.id)}" loading="lazy">` : `<button class="noimg" data-act="spview" data-sid="${esc(x.id)}" aria-label="Ver ${esc(x.n)}">+</button>`}<span class="spn"><input value="${esc(x.n)}" data-in="spf" data-f="n" aria-label="Nombre del espacio"><small>${where(x.id) || 'Fuera de los combos: se vende suelto'}${S.opt && x.cap != null && !isMecRole(roleOf(x)) ? ` · con optimismo ${OPTL[optI(S.opt)]}: ${money(pv(x))}` : ''}</small></span><span class="spv"><span class="tier t-${t}">${TIER[t]}</span><span class="money"><span>$</span><input inputmode="numeric" value="${nf.format(x.val || 0)}" data-in="spval" aria-label="Valor de ${esc(x.n)} ${roleOf(x) === 'abono' ? 'por semestre' : 'por mes'}"></span></span><span class="spc">${x.cap == null ? `<button class="btn sm" data-act="spcap" data-v="1">Sin límite</button>` : `<input type="number" min="0" value="${x.cap}" data-ch="spcap" aria-label="Capacidad de ${esc(x.n)}"><button class="x" data-act="spcap" data-v="0" title="Sin límite" aria-label="Sin límite">∞</button>`}</span><span class="spu${over ? ' over' : ''}" title="Lugares usados por los combos">${nf.format(used)}${x.cap != null ? ' de ' + nf.format(x.cap) : ''}</span><button class="x" data-act="spdel" aria-label="Eliminar ${esc(x.n)}">×</button></div>`; };
  const patSp = S.spaces.filter(x => !isMecRole(roleOf(x))), all = patSp.reduce((a, x) => a + tot(x), 0), unl = patSp.filter(x => x.cap == null);
  const grp = g => { const t = byG[g].reduce((a, x) => a + tot(x), 0); return `<div class="sg panel"><div class="sgh"><input class="gn" value="${esc(g)}" data-ch="gname" data-g="${esc(g)}" aria-label="Nombre del grupo"><span class="hint">${t ? mill(t) + ' por mes si se vende todo' : plural(byG[g].length, 'espacio', 'espacios')}</span><button class="btn sm" data-act="spadd" data-g="${esc(g)}">+ Espacio</button></div><div class="invhd"><span></span><span>Espacio</span><span>Valor por mes</span><span>Lugares</span><span>En combos</span><span></span></div>${byG[g].map(row).join('')}</div>`; };
  void META;
  return `<section class="invh panel"><div><h3>Valor implícito de cada espacio</h3><p>Es el precio por mes de cada lugar. Los combos cuestan la suma de sus espacios. En el Mercado, una propuesta a medida se cobra en el marco del combo más parecido: un lugar fuerte elegido solo cuesta entre el mínimo y el precio de su combo.</p><p class="hint">Criterio: la indumentaria AFA vale más que las otras indumentarias, y cualquier indumentaria vale más que un espacio sin indumentaria. Nivel alto desde $700.000, medio desde $250.000, bajo por debajo.</p>${S.opt ? `<p class="hint warn">Optimismo ${OPTL[optI(S.opt)]} en Combos: los combos y las propuestas cobran los espacios con cupo un ${OPTL[optI(S.opt)].slice(1)} ${S.opt > 0 ? 'más caros' : 'más baratos'} que estos valores. Los sin límite no cambian.</p>` : ''}<p class="hint">Estos valores los ve solo el equipo: la empresa ve el precio de los combos y el total de su propuesta.</p></div><div class="invt"><b>${mill(all)}</b><span>por mes si se venden todos los lugares con límite (patrocinio)</span>${unl.length ? `<small>Sin límite y aparte: ${unl.map(x => esc(x.n)).join(', ')}</small>` : ''}</div></section><section class="inv">${gs.map(grp).join('')}<div class="sg panel addg"><button class="btn" data-act="gadd">+ Grupo de espacios</button><p class="hint">Tocá una foto para verla, cambiarla o ponerle el nombre que va en la carpeta y en el Mercado. Si cambiás un valor, tocá Usar en cada combo para llevarlo al precio, o mové la manija de Combos.</p></div></section>`;
}
INP.spval = el => { const x = spOf(el); if (!x) return; snapOnce(el); x.val = Math.max(0, Math.round(num(el.value))); const pos = el.value.length - el.selectionStart; el.value = x.val ? nf.format(x.val) : ''; try { el.setSelectionRange(el.value.length - pos, el.value.length - pos); } catch (e) {} const t = el.closest('.spv').querySelector('.tier'), tt = tierOf(x); if (t) { t.className = 'tier t-' + tt; t.textContent = TIER[tt]; } save(); };
const spOf = el => SP[el.closest('[data-sp]').dataset.sp];
INP.spf = el => { const x = spOf(el); if (!x) return; snapOnce(el); x.n = el.value.slice(0, 60); save(); };
CHG.spcap = el => { const x = spOf(el); if (!x) return; const used = usage()[x.id] || 0; let v = Math.max(0, Math.round(num(el.value))); if (v < used) toast(`Ojo: los combos usan ${used} y quedan ${v}. Revisá Combos.`); snap(); x.cap = v; renderSpc(); save(); };
ACT.spcap = el => { const x = spOf(el); if (!x) return; snap(); x.cap = el.dataset.v === '1' ? Math.max(usage()[x.id] || 0, 1) : null; renderSpc(); save(); };
ACT.spdel = el => {
  const x = spOf(el); if (!x) return; snap();
  S.spaces = S.spaces.filter(s => s.id !== x.id); S.mec.forEach(L => delete L.pkg[x.id]); S.pat.forEach(L => L.slots.forEach(s => delete s.it[x.id])); delete S.photos[x.id];
  idx(); renderSpc(); save(); toast(`Eliminaste ${x.n}`, 'Deshacer', undo);
};
ACT.spadd = el => { snap(); const x = {id: uid('sp'), n: 'Nuevo espacio', g: el.dataset.g, cap: 1, pub: '', val: 0}; S.spaces.push(x); idx(); renderSpc(); save(); const i = $(`[data-sp="${CSS.escape(x.id)}"] .spn input`); if (i) { i.focus(); i.select(); } };
ACT.gadd = () => { snap(); let n = 'Nuevo grupo', k = 2; while (S.spaces.some(s => s.g === n)) n = 'Nuevo grupo ' + k++; S.spaces.push({id: uid('sp'), n: 'Nuevo espacio', g: n, cap: 1, pub: '', val: 0}); idx(); renderSpc(); save(); };
CHG.gname = el => { const old = el.dataset.g, v = el.value.trim().slice(0, 40); if (!v || v === old) { el.value = old; return; } snap(); S.spaces.forEach(s => { if (s.g === old) s.g = v; }); renderSpc(); save(); };
