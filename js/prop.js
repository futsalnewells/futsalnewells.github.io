'use strict';
/* ===== ESPACIOS: el estadio, las camisetas y las redes, sin precios =====
   Sirve para dos cosas: ver cómo quedan los espacios con los diseños de quienes cerraron o están negociando,
   y armar propuestas con la empresa: lo que toca se suma al panel de la derecha (una o varias propuestas),
   con su logo y su cartel puestos en el 3D. "Avanzar" arma la carpeta. */

const MNAME = {pecho: 'Pecho de la camiseta AFA', espalta: 'Espalda alta', espbaja: 'Espalda baja', mangaiz: 'Manga izquierda', mangade: 'Manga derecha', claviz: 'Frente superior izquierdo', clavde: 'Frente superior derecho', short: 'Short AFA', pechera: 'Pechera de suplentes', entpecho: 'Camiseta de entrenamiento', entesp: 'Espalda del entrenamiento', xfem: 'Pecho camiseta femenina', xros: 'Pecho camiseta Rosarina', bred: 'Bandera en la red del arco', clat: 'Cartel lateral de cámara', ctan: 'Cartel junto al tanteador', carco: 'Cartel de cabecera', cbanco: 'Cartel lateral de bancos', cdiv: 'Cartel en la segunda bandeja', semana: 'Publicación compartida, una por semana', activ: 'Diseño exclusivo, uno por mes', video: 'Video exclusivo, uno por mes', franja: 'Publicación con tu marca, una por semana', quin: 'Diseño exclusivo, uno por quincena', back: 'Back de prensa', palco: 'Palco con nombre', bfam: 'Bandera de la familia', abono: 'Abono'};
const MDET = {pecho: 'El lugar más visto: en cada foto, video y transmisión. Uno solo.', espalta: 'Arriba del número: se ve en cada festejo y en cada foto de espaldas.', espbaja: 'Debajo del número, en cada foto de espaldas.', mangaiz: 'Se ve de perfil, en los festejos y en las fotos de acción.', mangade: 'Se ve de perfil, en los festejos y en las fotos de acción.', claviz: 'Logo chico en cada primer plano del jugador.', clavde: 'Logo chico en cada primer plano del jugador.', short: 'Cuatro lugares: dos adelante y dos atrás.', pechera: 'La usan los suplentes todo el partido, en el banco y en la entrada en calor.', entpecho: 'En cada entrenamiento y en el contenido de la semana.', xfem: 'Pecho de la Primera femenina AFA.', xros: 'Pecho de la Primera de la Liga Rosarina.', bred: 'Dentro del arco: aparece en cada gol, en cada foto y en cada repetición.', clat: 'Cartel de 4 m frente a la cámara: está en cuadro todo el partido.', ctan: 'Cuadrado, al lado del tanteador: todo el estadio mira el reloj.', carco: 'En las cabeceras, a los lados de cada arco. Se ve en las jugadas de gol.', cbanco: 'En el lateral de los bancos, a la vista del público.', cdiv: 'En el frente de la segunda bandeja, a la vista de todo el estadio.', semana: 'Tu logo junto al de los demás sponsors, en las placas de la previa y del resultado.', activ: 'Una pieza por mes solo para tu marca: los convocados, la figura o una presentación.', video: 'Tu marca en el video del partido, junto al marcador, una vez por mes.', franja: 'Una publicación por semana con tu logo: convocados, previa o resultado.', quin: 'Una pieza cada quince días solo para tu marca: los convocados, la figura o una presentación.', palco: 'El nombre de la familia o la empresa en un palco del Claudio Newell.', bfam: 'La bandera de la familia en la tribuna, detrás de los arcos.', abono: 'Todos los partidos de local de la Primera AFA durante el semestre.'};
const mName = sid => { const x = SP[sid]; return x ? (MNAME[roleOf(x)] || x.n) : ''; };
const mDet = sid => { const x = SP[sid]; return x ? (MDET[roleOf(x)] || '') : ''; };
const WIDE = new Set(['clat', 'carco', 'cbanco', 'cdiv', 'back']);

/* --- propuestas --- */
function ensureProp() { if (!S.props.length) S.props.push({id: uid('p'), name: 'Propuesta 1', items: {}, pins: {}}); }
const inProps = (sid, k) => S.props.map((P, i) => (P.pins[sid] || []).includes(k) ? i : -1).filter(i => i >= 0);
const propCount = P => Object.values(P.pins).reduce((a, v) => a + v.length, 0);
function addUnit(sid, k, targets) {
  UI.lastAdd = {sid, k, t: Date.now()};
  targets.forEach(i => { const P = S.props[i]; if (!P) return; const a = P.pins[sid] = P.pins[sid] || []; if (!a.includes(k)) a.push(k); P.items[sid] = a.length; });
}
function removeUnit(sid, k, only) {
  S.props.forEach((P, i) => { if (only != null && only !== i) return; const a = P.pins[sid]; if (!a) return; P.pins[sid] = a.filter(x => x !== k); if (!P.pins[sid].length) { delete P.pins[sid]; delete P.items[sid]; } else P.items[sid] = P.pins[sid].length; });
}
/* el 3D marca lo que está en alguna propuesta, con el nombre, el logo y el cartel de la empresa */
function markMine(un) {
  const de = UI.dealEdit, ce = !de && UI.carpEdit && carOf(UI.carpEdit), fid = de ? de.id : ce && ce.did;
  /* al cambiar los espacios de una empresa (o de su carpeta), los suyos cuentan como libres */
  if (fid) Object.values(un).forEach(a => a.forEach((u, k) => { if (u.deal === fid) a[k] = {st: 'av', who: '', by: '', n: u.n}; }));
  const who = S.pemp.name || 'Tu marca';
  S.props.forEach((P, i) => Object.entries(P.pins).forEach(([sid, ks]) => {
    const a = un[sid]; if (!a) return;
    ks.forEach(k => {
      while (SP[sid] && SP[sid].cap == null && a.length <= k) a.push({st: 'av', who: '', by: '', n: a.length + 1});
      const u = a[k]; if (!u) return;
      if (u.st === 'av') a[k] = {...u, st: 'me', who, logo: S.pemp.logo, cartel: S.pemp.cartel, pis: [i], nw: UI.lastAdd && UI.lastAdd.sid === sid && UI.lastAdd.k === k && Date.now() - UI.lastAdd.t < 1500 ? 1 : 0};
      else if (u.st === 'me') u.pis.push(i);
    });
  }));
}

/* --- etiquetas y ayudas del 3D, sin precios --- */
function unitTip(sid, u, k) {
  const x = SP[sid]; if (!x) return '';
  const t = `${esc(mName(sid))}${(x.cap || 0) > 1 || x.cap == null ? ' ' + (k + 1) : ''}`;
  let sub = 'Libre · tocá para sumarlo a la propuesta';
  if (u && u.st === 'cl') sub = `Cerrado: ${esc(u.who)}`;
  else if (u && u.st === 'rs') sub = `En negociación: ${esc(u.who)}${u.by ? ' · la busca ' + esc(u.by) : ''}`;
  else if (u && u.st === 'me') sub = `En ${u.pis.length > 1 ? 'varias propuestas' : esc((S.props[u.pis[0]] || {}).name || 'la propuesta')} · tocá para sacarlo`;
  return `${t}<small>${sub}</small>`;
}
function unitLabel(u, short) {
  if (!u || u.st === 'av') return 'Libre';
  if (GUEST && u.st !== 'me') return 'Reservado';
  return esc(short ? initials(u.who) : u.who);
}
/* imagen de la empresa sobre un cartel, bandera o palco */
function unitImg(u, sid) {
  if (!u || u.st === 'av') return '';
  const r = roleOf(SP[sid]);
  const src = WIDE.has(r) ? (u.cartel || u.logo) : (u.logo || u.cartel);
  return src || '';
}
/* --- clic en un espacio --- */
ACT.spview = (el, e) => {
  const sid = el.dataset.sid; if (!SP[sid]) return;
  let k = el.dataset.k !== undefined && el.dataset.k !== '' ? +el.dataset.k : null;
  const a = UN[sid] || [];
  if (k == null) { k = a.findIndex(u => u.st === 'av' || u.st === 'me'); if (k < 0) k = a.length; }
  const u = a[k];
  if (u && (u.st === 'cl' || u.st === 'rs')) { openSpot(sid, k); return; }
  if (u && u.st === 'me') { snap(); removeUnit(sid, k); save(); refreshSpc(); toast(`Sacaste ${mName(sid)}`, 'Deshacer', undo); return; }
  pickTarget(el, ids => { snap(); ensureProp(); addUnit(sid, k, ids.length ? ids : [0]); save(); refreshSpc(); pulse(); });
};
/* si hay más de una propuesta, pregunta en cuál va */
function pickTarget(anchor, cb) {
  if (S.props.length <= 1 || UI.dealEdit) { cb([0]); return; }
  openPop(anchor, `<div class="pkt"><b>¿En qué propuesta?</b>${S.props.map((P, i) => `<button class="btn sm" data-act="pkt" data-v="${i}">${esc(P.name)}</button>`).join('')}<button class="btn sm red" data-act="pkt" data-v="all">En todas</button></div>`);
  PKT = cb;
}
let PKT = null;
ACT.pkt = el => { const cb = PKT; PKT = null; closePop(); if (cb) cb(el.dataset.v === 'all' ? S.props.map((_, i) => i) : [+el.dataset.v]); };
function pulse() { if (!UI.drawer) { UI.drawer = true; renderSpc(); } const d = $('#pdraw'); if (d) { d.classList.remove('pulse'); void d.offsetWidth; d.classList.add('pulse'); } }

/* ficha de un espacio ocupado: quién lo tiene y cómo se ve */
function openSpot(sid, k) {
  const u = (UN[sid] || [])[k], src = photoSrc(sid), d = u && S.deals.find(x => x.id === u.deal);
  if (GUEST) { openModal(`<div class="mh"><h3>${esc(mName(sid))}</h3><button class="x" data-act="closeModal" aria-label="Cerrar">×</button></div><div class="mb">${src ? `<img class="gspot" src="${esc(src)}" alt="">` : ''}<p><b>Reservado.</b> Este lugar ya está tomado: elegí otro libre.</p><p class="hint">${esc(mDet(sid))}</p></div>`); return; }
  const img = unitImg(u, sid);
  openModal(`<div class="mh"><h3>${esc(mName(sid))}${(SP[sid].cap || 0) > 1 ? ' ' + (k + 1) : ''}</h3><button class="x" data-act="closeModal" aria-label="Cerrar">×</button></div>
<div class="spot"><figure>${src ? `<img src="${esc(src)}" alt="">` : ''}<figcaption>Foto real, editada para mostrar el espacio</figcaption></figure>
<div><p class="spst" style="--c:${u.st === 'cl' ? PCOL.cerrado : PCOL[u.prob] || PCOL.media}">${u.st === 'cl' ? 'Cerrado' : 'En negociación · probabilidad ' + PROB_N[u.prob || 'media'].toLowerCase()}</p>
<h4>${esc(u.who)}</h4>${u.by ? `<p class="hint">${u.st === 'cl' ? 'Lo acercó' : 'La busca'} ${esc(u.by)}</p>` : ''}
${img ? `<div class="spimg${img === u.logo && lightLogo(img) ? ' dk' : ''}"><img src="${esc(img)}" alt="Diseño de ${esc(u.who)}"></div>` : '<p class="hint">Todavía no cargó su diseño.</p>'}
<p class="hint">${esc(mDet(sid))}</p>${d ? `<button class="btn" data-act="empedit" data-id="${esc(d.id)}">Ver la empresa</button>` : ''}</div></div>`, 'wide');
}

/* --- panel de propuestas --- */
function chipHTML(sid, k, i) {
  const src = photoSrc(sid), u = (UN[sid] || [])[k], taken = u && (u.st === 'cl' || u.st === 'rs');
  const many = (SP[sid].cap || 0) > 1 || SP[sid].cap == null;
  return `<li class="pch${taken ? ' taken' : ''}" draggable="true" data-pi="${i}" data-sid="${esc(sid)}" data-k="${k}">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : '<i></i>'}<span>${esc(mName(sid))}${many ? ` <small>${k + 1}</small>` : ''}${taken ? `<em>${GUEST ? 'Reservado' : 'Ya lo tiene ' + esc(u.who)}</em>` : ''}</span>${S.props.length > 1 ? `<button class="ib mv" data-act="pmv" aria-label="Mover a otra propuesta" title="Mover a otra propuesta">⇄</button>` : ''}<button class="ib" data-act="prm" aria-label="Sacar ${esc(mName(sid))}">×</button></li>`;
}
function drawerHTML() {
  const de = UI.dealEdit;
  const blocks = S.props.map((P, i) => {
    const ch = Object.entries(P.pins).flatMap(([sid, ks]) => SP[sid] ? ks.map(k => chipHTML(sid, k, i)) : []);
    return `<div class="pblk" data-pi="${i}"><div class="pbh">${de ? `<b>${esc(P.name)}</b>` : `<input class="pbn" value="${esc(P.name)}" data-in="pname" maxlength="40" aria-label="Nombre de la propuesta">`}<span class="pbc">${nf.format(ch.length)}</span>${!de && S.props.length > 1 ? `<button class="ib" data-act="pdel" aria-label="Borrar ${esc(P.name)}" title="Borrar la propuesta">×</button>` : ''}</div>
<ul class="pits">${ch.join('') || '<li class="pempty">Tocá un cartel, una bandera o la camiseta para sumarlo.</li>'}</ul></div>`;
  }).join('');
  const emp = S.pemp, logo = emp.logo, cart = emp.cartel;
  const tot = S.props.reduce((a, P) => a + propCount(P), 0);
  return `<div class="pdmini"><button class="pdm" data-act="pdopen" aria-label="Ver las propuestas"><b>${de ? 'Espacios de ' + esc(emp.name) : 'Propuestas'}</b><span>${nf.format(tot)} ${tot === 1 ? 'espacio' : 'espacios'}${emp.name && !de ? ' · ' + esc(emp.name) : ''}</span><i aria-hidden="true">▲</i></button>${de ? `<button class="btn red" data-act="desave">Guardar</button>` : `<button class="btn red" data-act="pgo" ${tot ? '' : 'disabled'}>Avanzar →</button>`}</div>
<div class="pdh"><h3>${de ? 'Espacios de ' + esc(emp.name) : 'Propuestas'}</h3><button class="ib pdx" data-act="pdclose" aria-label="Achicar el panel" title="Achicar">▼</button><button class="ib pdt" data-act="pdtog" aria-label="Ocultar el panel" title="Ocultar el panel">→</button></div>
${de ? '' : `<label class="fl pfor">Para<input data-in="pempname" value="${esc(emp.name)}" maxlength="80" placeholder="Nombre de la empresa o la familia" autocomplete="off"></label>`}
<div class="dzs"><button class="dz${logo ? ' on' : ''}" data-act="pempimg" data-k="logo">${logo ? `<img${lightLogo(logo) ? ' class="dk"' : ''} src="${esc(logo)}" alt="Logo">` : '<b>+</b>'}<span>Logo</span></button><button class="dz wide${cart ? ' on' : ''}" data-act="pempimg" data-k="cartel">${cart ? `<img src="${esc(cart)}" alt="Cartel">` : '<b>+</b>'}<span>Cartel 4×1</span></button></div>
<p class="hint pdhint">Se ven puestos en lo que vas eligiendo.</p>
<div class="pblks">${blocks || '<div class="pblk" data-pi="0"><ul class="pits"><li class="pempty">Tocá un cartel, una bandera o la camiseta para empezar una propuesta.</li></ul></div>'}</div>
${de ? `<div class="pdf"><button class="btn" data-act="decancel">Cancelar</button><button class="btn red" data-act="desave">Guardar en ${esc(emp.name)}</button></div>`
  : `<button class="btn ghost padd" data-act="padd">+ Nueva propuesta</button>
<div class="pdf"><button class="btn ghost" data-act="pclear" ${S.props.some(P => propCount(P)) || emp.name ? '' : 'disabled'}>Vaciar</button><button class="btn red" data-act="pgo" ${S.props.some(P => propCount(P)) ? '' : 'disabled'}>Avanzar <span aria-hidden="true">→</span></button></div>`}`;
}
function renderDrawerOnly() { const d = $('#pdraw'); if (d) { d.innerHTML = drawerHTML(); armDnD(); } }
INP.pempname = el => { S.pemp.name = el.value.slice(0, 80); save(); clearTimeout(INP.pempname.t); INP.pempname.t = setTimeout(() => refreshSpc(true), 400); };
INP.pname = el => { const i = +el.closest('[data-pi]').dataset.pi; if (S.props[i]) { S.props[i].name = el.value.slice(0, 40) || 'Propuesta ' + (i + 1); save(); } };
ACT.pempimg = el => { const k = el.dataset.k; pickImage(k === 'cartel' ? {max: 1200, type: 'image/jpeg', q: 0.86} : {max: 640, type: 'image/png', logo: true}, ref => { snap(); S.pemp[k] = ref; save(); refreshSpc(); }); };
ACT.padd = () => { snap(); ensureProp(); S.props.push({id: uid('p'), name: 'Propuesta ' + (S.props.length + 1), items: {}, pins: {}}); save(); renderDrawerOnly(); };
ACT.pdel = el => { const i = +el.closest('[data-pi]').dataset.pi, P = S.props[i]; if (!P) return; snap(); S.props.splice(i, 1); save(); refreshSpc(); toast(`Borraste ${P.name}`, 'Deshacer', undo); };
ACT.prm = el => { const li = el.closest('.pch'); snap(); removeUnit(li.dataset.sid, +li.dataset.k, +li.dataset.pi); save(); refreshSpc(); };
ACT.pmv = el => {
  const li = el.closest('.pch'), from = +li.dataset.pi;
  openPop(el, `<div class="pkt"><b>Mover a</b>${S.props.map((P, i) => i === from ? '' : `<button class="btn sm" data-act="pmvgo" data-v="${i}" data-from="${from}" data-sid="${esc(li.dataset.sid)}" data-k="${li.dataset.k}">${esc(P.name)}</button>`).join('')}</div>`);
};
ACT.pmvgo = el => { closePop(); moveUnit(el.dataset.sid, +el.dataset.k, +el.dataset.from, +el.dataset.v); };
function moveUnit(sid, k, from, to) { if (from === to || !S.props[to]) return; snap(); removeUnit(sid, k, from); addUnit(sid, k, [to]); save(); refreshSpc(); }
ACT.pclear = () => { snap(); S.props = []; S.pemp = {name: '', logo: null, cartel: null, did: ''}; save(); refreshSpc(); toast('Panel vacío', 'Deshacer', undo); };
ACT.pdtog = () => { UI.drawer = !UI.drawer; renderSpc(); };
/* en el celular el panel es una barra abajo que se abre y se cierra */
const narrow = () => matchMedia('(max-width:1060px)').matches;
ACT.pdopen = () => { UI.sheet = true; if (!UI.drawer) { UI.drawer = true; renderSpc(); } const d = $('#pdraw'); if (d) d.classList.add('open'); };
ACT.pdclose = () => { UI.sheet = false; const d = $('#pdraw'); if (d) d.classList.remove('open'); };
/* arrastrar de una propuesta a otra */
function armDnD() {
  $$('#pdraw .pch').forEach(li => li.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', JSON.stringify({sid: li.dataset.sid, k: +li.dataset.k, from: +li.dataset.pi})); e.dataTransfer.effectAllowed = 'move'; li.classList.add('drag'); }));
  $$('#pdraw .pch').forEach(li => li.addEventListener('dragend', () => li.classList.remove('drag')));
  $$('#pdraw .pblk').forEach(b => {
    b.addEventListener('dragover', e => { e.preventDefault(); b.classList.add('over'); });
    b.addEventListener('dragleave', () => b.classList.remove('over'));
    b.addEventListener('drop', e => { e.preventDefault(); b.classList.remove('over'); try { const o = JSON.parse(e.dataTransfer.getData('text/plain')); moveUnit(o.sid, o.k, o.from, +b.dataset.pi); } catch (err) {} });
  });
}

/* --- editar los espacios de una empresa desde Avance --- */
function editDealSpaces(d, isNew) {
  UI.propBackup = {props: S.props, pemp: S.pemp};
  UI.dealEdit = {id: d.id, d, isNew};
  S.props = [{id: uid('p'), name: 'Espacios de ' + d.name, items: {...d.items}, pins: JSON.parse(JSON.stringify(d.pins || {}))}];
  /* los lugares sin número fijo se ubican donde están hoy */
  const un = spaceUnits();
  Object.entries(d.items || {}).forEach(([sid, n]) => { const a = (un[sid] || []).map((u, k) => u.deal === d.id ? k : -1).filter(k => k >= 0); S.props[0].pins[sid] = a.length ? a.slice(0, n) : (S.props[0].pins[sid] || []); if (!S.props[0].pins[sid].length) delete S.props[0].pins[sid]; });
  S.pemp = {name: d.name, logo: d.logo, cartel: d.cartel, did: d.id};
  UI.drawer = true; UI.spc = 'estadio'; setTab('espacios', true);
}
function endDealEdit() { const b = UI.propBackup; if (b) { S.props = b.props; S.pemp = b.pemp; } UI.propBackup = null; UI.dealEdit = null; }
ACT.decancel = () => { endDealEdit(); setTab('avance', true); };
ACT.desave = () => {
  const de = UI.dealEdit; if (!de) return; const P = S.props[0]; snap();
  const d = de.d; d.items = {...P.items}; d.pins = JSON.parse(JSON.stringify(P.pins)); d.auto = false; d.logo = S.pemp.logo; d.cartel = S.pemp.cartel; d.stage = d.prob === 'cerrado' ? 3 : 2;
  const old = S.deals.find(x => x.id === d.id); if (old) Object.assign(old, d); else S.deals.push(d);
  endDealEdit(); save(); setTab('avance', true); toast(`Guardaste los espacios de ${d.name}`, 'Deshacer', undo);
};

/* --- avanzar: la carpeta con las propuestas --- */
ACT.pgo = () => {
  if (UI.sheet) ACT.pdclose();
  if (GUEST) { if (window.NUBE && NUBE.guestAsk) NUBE.guestAsk(); return; }
  const ps = S.props.filter(P => propCount(P));
  if (!ps.length) return;
  const ce = UI.carpEdit && carOf(UI.carpEdit), prv = P => { const q = ce && ce.props.find(x => x.name === P.name); return q && q.precio ? nf.format(q.precio) : ''; };
  openModal(`<div class="mh"><h3>${ce ? 'Actualizar la carpeta' : 'Armar la carpeta'}</h3><button class="x" data-act="closeModal" aria-label="Cerrar">×</button></div>
<form class="mb pgof" onsubmit="return false">
<label class="fl">Empresa o familia<input name="emp" value="${esc(ce ? ce.emp : S.pemp.name)}" maxlength="80" required placeholder="Nombre que va en la portada"></label>
${ps.map((P, i) => `<div class="pgo"><div><b>${esc(P.name)}</b><span>${Object.entries(P.pins).map(([sid, ks]) => `${esc(mName(sid))}${ks.length > 1 ? ' ×' + ks.length : ''}`).join(' · ')}</span></div><label class="fl">Presupuesto por mes<span class="mny"><i>$</i><input name="pr${i}" inputmode="numeric" data-in="mnyfmt" placeholder="Lo pone el comercial" value="${prv(P)}"></span></label></div>`).join('')}
<div class="pgopt"><label><input type="checkbox" name="precios" ${!ce || ce.opt.precios ? 'checked' : ''}> Mostrar los presupuestos en la carpeta</label><label><input type="checkbox" name="redes" ${ce && ce.opt.redes ? 'checked' : ''}> Sumar la página de redes sociales</label></div>
<label class="fl">Quién la está buscando<input name="quien" maxlength="40" list="dl-quien2" value="${esc(ce ? ce.quien : (ME && ME.name) || '')}" autocomplete="off"><datalist id="dl-quien2">${quienes().map(n => `<option value="${esc(n)}">`).join('')}</datalist></label>
<label class="chk"><input type="checkbox" name="aav" ${S.deals.some(d => d.id === S.pemp.did) || (ce && ce.did) ? '' : 'checked'}> Sumarla a Avance, en negociación, con probabilidad <select name="prob">${['alta', 'media', 'baja'].map(p => `<option value="${p}" ${p === 'media' ? 'selected' : ''}>${PROB_N[p].toLowerCase()}</option>`).join('')}</select></label>
<div class="mf"><span class="fgap"></span><button type="button" class="btn" data-act="closeModal">Cancelar</button><button type="submit" class="btn red" data-act="pgogo">${ce ? 'Actualizar la carpeta' : 'Armar la carpeta'}</button></div></form>`, 'wide');
};
ACT.pgogo = () => {
  const f = $('.pgof'); if (!f) return;
  const g = n => f.querySelector(`[name=${n}]`);
  const emp = g('emp').value.trim().slice(0, 80);
  if (!emp) { g('emp').focus(); toast('Poné el nombre de la empresa'); return; }
  const ps = S.props.filter(P => propCount(P));
  snap();
  const props = ps.map((P, i) => ({name: P.name, items: {...P.items}, precio: Math.max(0, Math.round(num(g('pr' + i).value))), lvl: nivDe(P.items)}));
  const quien = g('quien').value.trim().slice(0, 40);
  let did = S.pemp.did;
  if (g('aav').checked) {
    const P = ps[0], lvl = nivDe(P.items), L = niv(lvl);
    const d = {id: uid('e'), name: emp, lvl, prob: g('prob').value, amount: props[0].precio || (L ? L.obj : 0), cant: 1, quien, items: {...P.items}, pins: JSON.parse(JSON.stringify(P.pins)), logo: S.pemp.logo, cartel: S.pemp.cartel, ts: Date.now(), auto: false};
    d.stage = 2; S.deals.push(d); did = d.id;
  }
  const ce = UI.carpEdit && carOf(UI.carpEdit);
  if (ce) {
    ce.emp = emp; ce.logo = S.pemp.logo || ce.logo; ce.quien = quien; ce.props = props; if (did) ce.did = did;
    ce.opt.precios = g('precios').checked && props.some(p => p.precio > 0); ce.opt.redes = g('redes').checked;
    addQuien(quien); endCarpEdit(); closeModal(); save(); UI.carp = ce.id; setTab('carpeta', true); toast('Carpeta actualizada'); return;
  }
  const c = {id: uid('k'), ts: Date.now(), emp, logo: S.pemp.logo, quien, did, props, opt: {precios: g('precios').checked && props.some(p => p.precio > 0), redes: g('redes').checked, familias: false, corta: false, todos: false, niveles: false}};
  S.carps.unshift(c);
  if (quien && !S.collabs.some(x => deacc(x.name) === deacc(quien))) S.collabs.push({id: uid('c'), name: quien, phone: '', email: '', com: {}});
  S.props = []; S.pemp = {name: '', logo: '', cartel: '', did: ''}; UI.drawer = null;
  closeModal(); save(); UI.carp = c.id; setTab('carpeta', true); toast('Carpeta armada');
};

/* --- debajo del estadio: camisetas, redes y combos --- */
function kitsHTML() {
  const card = (id, n, f, b) => `<div class="kcard"><h4>${n}</h4><div class="kfb"><figure>${f}<figcaption>Frente</figcaption></figure>${b ? `<figure>${b}<figcaption>Espalda</figcaption></figure>` : ''}</div></div>`;
  return `<div class="kits">${card('primera', 'Primera AFA', jerseySVG(false) + shortSVG(false), jerseySVG(true) + shortSVG(true))}${card('entreno', 'Entrenamiento', trainSVG(false), trainSVG(true))}${card('pechera', 'Pechera de suplentes', bibSVG(false), bibSVG(true))}${card('femenino', 'Primera femenina', femSVG(false), '')}${card('rosarina', 'Primera Rosarina', rosSVG(false), '')}</div>`;
}
/* --- Redes: tres formatos con ejemplos reales del futsal (X, 2019 a 2026) --- */
const RFMT = [
  {k: 'basico', tag: 'Básico', t: 'Publicación compartida', d: 'Tu logo junto al de los demás sponsors, en las placas de la previa y del resultado. Una por semana.', sids: [['semana', 'Una por semana']], sl: [
    {src: 'img/redes/b1.webp', w: 680, h: 400, cap: 'Real · resultado de Primera C, 2019'},
    {src: 'img/redes/b2.webp', w: 680, h: 378, cap: 'Real · previa de los playoffs, 2019'},
    {src: 'img/redes/b3.webp', w: 637, h: 850, cap: 'Real · convocados, 2026'}]},
  {k: 'diseno', tag: 'Exclusivo', t: 'Diseño exclusivo', d: 'Una pieza solo para tu marca: los convocados, la figura del partido o una presentación. Cada quince días o una vez por mes.', sids: [['quin', 'Uno por quincena'], ['activ', 'Uno por mes']], sl: [
    {src: 'img/redes/e1.webp', w: 637, h: 850, cap: 'Así quedaría: los convocados presentados por tu marca', slot: [0.471, 0.9212, 0.4914, 0.0635]},
    {src: 'img/redes/e2.webp', w: 680, h: 850, cap: 'Real · alianza con Del Sol, 2026'},
    {src: 'img/redes/e3.webp', w: 800, h: 470, cap: 'Real · Plenit, 2021'}]},
  {k: 'video', tag: 'Exclusivo', t: 'Video exclusivo', d: 'Tu marca en el video del partido, junto al marcador. Uno por mes.', sids: [['video', 'Uno por mes']], sl: [
    {src: 'img/redes/v2.webp', w: 800, h: 450, cap: 'Así quedaría: tu marca junto al marcador', slot: [0.4625, 0.0378, 0.1725, 0.0978], play: true},
    {src: 'img/redes/v1.webp', w: 800, h: 450, cap: 'Real · Plenit junto al marcador, 2019', play: true}]}
];
function rslot(sl) {
  if (!sl.slot) return '';
  const [x, y, w, h] = sl.slot.map(v => (v * 100).toFixed(2) + '%'), lg = S.pemp.logo, nm = S.pemp.name;
  if (!lg && !nm) return '';
  return `<span class="rslot${lg ? (lightLogo(lg) ? ' dk' : '') : ' txt'}" style="left:${x};top:${y};width:${w};height:${h}">${lg ? `<img src="${esc(lg)}" alt="">` : `<b>${esc(nm)}</b>`}</span>`;
}
function rbtn(sid, label) {
  const x = SP[sid]; if (!x) return '';
  const a = UN[sid] || [], me = a.findIndex(u => u.st === 'me'), av = a.findIndex(u => u.st === 'av');
  const k = me >= 0 ? me : av >= 0 ? av : x.cap == null ? a.length : -1, on = me >= 0;
  const libres = x.cap == null ? 'Sin límite' : `${nf.format(a.filter(u => u.st === 'av').length)} de ${nf.format(x.cap)} libres`;
  return `<button class="radd${on ? ' on' : ''}" data-act="spview" data-sid="${esc(sid)}" ${k >= 0 ? `data-k="${k}"` : 'disabled'}><b>${on ? '✓' : '+'} ${esc(label)}</b><small>${on ? 'En la propuesta · tocá para sacarlo' : k < 0 ? 'Sin lugares libres' : libres}</small></button>`;
}
function phonesHTML() {
  UI.rc = UI.rc || {};
  return `<div class="redes3">${RFMT.map(f => {
    if (GUEST) { const m = f.sl.filter(sl => sl.slot); if (m.length) f = {...f, sl: m}; }
    const i = Math.min(UI.rc[f.k] || 0, f.sl.length - 1), on = f.sids.some(([sid]) => (UN[sid] || []).some(u => u.st === 'me'));
    const slides = f.sl.map(sl => `<div class="rsl"><img class="rbg" src="${sl.src}" alt="" loading="lazy"><div class="rsw ${sl.w / sl.h > 0.8 ? 'fw' : 'fh'}" style="aspect-ratio:${sl.w}/${sl.h}"><img src="${sl.src}" alt="" loading="lazy">${rslot(sl)}${sl.play ? '<i class="rplay" aria-hidden="true"></i><i class="rbar" aria-hidden="true"></i>' : ''}</div></div>`).join('');
    return `<article class="rfmt${on ? ' on' : ''}" data-f="${f.k}"><div class="rhd"><span class="rtag">${f.tag}</span><h4>${f.t}</h4><p>${f.d}</p></div>
<div class="rphone"><i class="rnotch"></i><div class="rig"><i class="rav"></i><span><b>futsalnewells</b><small>Estadio Claudio Newell</small></span></div>
<div class="rmedia"><div class="rcar" data-f="${f.k}" data-n="${f.sl.length}" data-i="${i}"><div class="rtr" style="transform:translateX(${-100 * i}%)">${slides}</div></div></div>
<div class="ract" aria-hidden="true"><i></i><i></i><i></i></div><div class="rln" aria-hidden="true"><i></i><i></i></div></div>
<div class="rdots">${f.sl.map((sl, j) => `<button data-act="rdot" data-i="${j}" aria-label="Ejemplo ${j + 1}" aria-current="${j === i}"></button>`).join('')}</div>
<p class="rcap">${esc(f.sl[i].cap)}</p><div class="rbtns">${f.sids.map(([sid, lab]) => rbtn(sid, lab)).join('')}</div></article>`;
  }).join('')}</div>`;
}
function rgo(c, i) {
  const f = RFMT.find(x => x.k === c.dataset.f); if (!f) return;
  i = ((i % f.sl.length) + f.sl.length) % f.sl.length; c.dataset.i = i; UI.rc = UI.rc || {}; UI.rc[f.k] = i;
  c.querySelector('.rtr').style.transform = `translateX(${-100 * i}%)`;
  const card = c.closest('.rfmt'); if (!card) return;
  card.querySelectorAll('.rdots button').forEach((b, j) => b.setAttribute('aria-current', String(j === i)));
  const cap = card.querySelector('.rcap'); if (cap) cap.textContent = f.sl[i].cap;
}
ACT.rdot = el => { const c = el.closest('.rfmt') && el.closest('.rfmt').querySelector('.rcar'); if (!c) return; c.dataset.hold = Date.now() + 9000; rgo(c, +el.dataset.i); };
setInterval(() => { if (UI.tab !== 'espacios' || document.hidden) return; $$('.rcar').forEach(c => { if (+c.dataset.n < 2 || c.matches(':hover') || +(c.dataset.hold || 0) > Date.now()) return; rgo(c, +c.dataset.i + 1); }); }, 3600);
let RTX = null;
document.addEventListener('touchstart', e => { const c = e.target.closest && e.target.closest('.rcar'); RTX = c ? {c, x: e.touches[0].clientX, y: e.touches[0].clientY} : null; }, {passive: true});
document.addEventListener('touchend', e => { if (!RTX) return; const t = e.changedTouches[0], dx = t.clientX - RTX.x, dy = t.clientY - RTX.y; if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) { RTX.c.dataset.hold = Date.now() + 9000; rgo(RTX.c, +RTX.c.dataset.i + (dx < 0 ? 1 : -1)); } RTX = null; }, {passive: true});
function combosHTML() {
  return `<div class="combos">${S.niv.map(L => {
    const sids = (L.opts || []).map(part => sidOfRole(part[0])).filter(Boolean);
    return `<button class="cbc${L.fam ? ' fam' : ''}" data-act="cbview" data-lvl="${L.id}"><span class="cbi">${sids.slice(0, 2).map(sid => { const s = photoSrc(sid); return s ? `<img src="${esc(s)}" alt="" loading="lazy">` : ''; }).join('')}</span><b>${esc(L.n)}</b><span>${esc(L.lleva)}</span><em>Ver qué incluye</em></button>`;
  }).join('')}</div>`;
}
ACT.cbview = el => {
  const L = niv(el.dataset.lvl); if (!L) return;
  const parts = (L.opts || []).map(part => part.map(sidOfRole).filter(Boolean));
  const un = UN;
  const body = parts.map((sids, j) => {
    const opts = sids.map(sid => { const a = un[sid] || [], x = SP[sid], libres = x.cap == null ? null : a.filter(u => u.st === 'av').length, src = photoSrc(sid); return `<figure class="cbo${libres === 0 ? ' off' : ''}">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : ''}<figcaption><b>${esc(mName(sid))}</b><small>${libres == null ? 'Sin límite' : libres ? `${nf.format(libres)} ${libres === 1 ? 'libre' : 'libres'}` : 'Ocupado'}</small></figcaption></figure>`; }).join('');
    return `<div class="cbp"><h5>${j === 0 ? 'Incluye' : 'Y además'}${sids.length > 1 ? ' uno de estos' : ''}</h5><div class="cbos">${opts}</div></div>`;
  }).join('');
  openModal(`<div class="mh"><h3>${esc(L.n)}</h3><button class="x" data-act="closeModal" aria-label="Cerrar">×</button></div>
<div class="mb"><p class="lead0">${esc(L.lleva)}.</p>${body}<p class="hint">${L.fam ? 'Nivel para familias e hinchas.' : 'Cada nivel incluye un cartel en el estadio. Se puede sumar más a medida.'}</p></div>
<div class="mf"><span class="fgap"></span><button class="btn" data-act="closeModal">Cerrar</button><button class="btn red" data-act="cbadd" data-lvl="${L.id}">Sumar a la propuesta</button></div>`, 'wide');
};
ACT.cbadd = el => {
  const L = niv(el.dataset.lvl); if (!L) return;
  const it = nivItems(L, 1, UN); closeModal();
  if (!Object.keys(it).length) { toast('No quedan lugares libres en este nivel'); return; }
  pickTarget(el, ids => {
    snap(); ensureProp();
    Object.entries(it).forEach(([sid, n]) => { const a = UN[sid] || []; let left = n; for (let k = 0; k < a.length + n && left > 0; k++) { const u = a[k]; if (!u || u.st === 'av') { addUnit(sid, k, ids.length ? ids : [0]); left--; } } });
    save(); refreshSpc(); pulse(); toast(`Sumaste ${L.n}`, 'Deshacer', undo); focus3D(Object.keys(it));
  });
};

/* --- la vista Espacios --- */
function renderSpc() {
  if (UI.spc !== 'inventario' || GUEST) UI.spc = 'estadio';
  UN = spaceUnits(); markMine(UN); ROLE = byRole();
  const vseg = GUEST ? '' : `<div class="seg" role="group" aria-label="Vista"><button data-act="spcv" data-v="estadio" aria-pressed="${UI.spc === 'estadio'}">Estadio</button><button data-act="spcv" data-v="inventario" aria-pressed="${UI.spc === 'inventario'}">Inventario</button></div>`;
  const leg = GUEST ? `<div class="eleg"><span><i class="lg l-av"></i>Libre</span><span><i class="lg l-rs"></i>Reservado</span><span><i class="lg l-me"></i>En tu propuesta</span></div>` : `<div class="eleg"><span><i class="lg l-av"></i>Libre</span><span><i class="lg l-cl"></i>Cerrado</span><span><i class="lg l-rs"></i>En negociación</span><span><i class="lg l-me"></i>En la propuesta</span></div>`;
  if (UI.spc === 'inventario') { $('#v-espacios').innerHTML = `<section class="ebar">${vseg}<p class="hint ebh">Cada espacio con sus lugares y quién los tiene.</p></section>${invHTML()}`; return; }
  const pv = Object.entries(PRESETS).map(([k, [n]]) => `<button class="pv" data-act="cpre" data-v="${k}" aria-pressed="false">${n}</button>`).join('');
  if (UI.drawer == null) UI.drawer = S.props.some(P => propCount(P)) || !!UI.dealEdit || !!UI.carpEdit;
  const dr = UI.drawer;
  $('#v-espacios').innerHTML = `<section class="ebar">${vseg}${leg}<label class="ecrowd"><input type="checkbox" data-ch="crowd" ${UI.crowd ? 'checked' : ''}> Público</label>${dr ? '' : `<button class="btn red sm" data-act="${narrow() ? 'pdopen' : 'pdtog'}">Propuestas <b>${nf.format(S.props.reduce((a, P) => a + propCount(P), 0))}</b></button>`}</section>
${UI.dealEdit ? `<p class="denote">Elegí los espacios de <b>${esc(S.pemp.name)}</b> y tocá <b>Guardar</b>.</p>` : UI.carpEdit && carOf(UI.carpEdit) ? `<p class="denote">Estás rearmando la carpeta de <b>${esc(carOf(UI.carpEdit).emp)}</b>. Cuando termines, tocá <b>Avanzar</b>. <button class="lnk" data-act="cecancel">Dejarla como estaba</button></p>` : ''}
<div class="elay${dr ? ' wd' : ''}"><div class="emain">
<section class="arena3 panel${UI.crowd ? '' : ' nocrowd'}" id="arena">
<div class="vp" id="vp" tabindex="0" aria-label="Estadio en 3D. Arrastrá para girar, rueda o pellizco para acercar."><div class="zoomer" id="zoomer"><div class="persp"><div class="world3" id="world3">${worldHTML()}</div></div></div></div>
<div class="ctl cpres" role="group" aria-label="Vistas">${pv}</div>
<div class="ctl czm" role="group" aria-label="Zoom"><button class="ib" data-act="czoom" data-v="0" aria-label="Alejar">−</button><span id="zlab">100%</span><button class="ib" data-act="czoom" data-v="1" aria-label="Acercar">+</button><button class="ib" data-act="crst" aria-label="Volver a la vista inicial" title="Volver a la vista inicial"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 108-8 8.4 8.4 0 00-6 2.6L4 9M4 4v5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
<p class="dragh">Tocá un cartel, una bandera o un palco para sumarlo · arrastrá para girar · rueda o pellizco para acercar</p></section>
<section class="erow"><h3 class="ph">Camisetas</h3><div id="kitsw">${kitsHTML()}</div></section>
<section class="erow"><h3 class="ph">Redes sociales <small>Ejemplos reales del futsal de Newell's</small></h3><div id="phonesw">${phonesHTML()}</div></section>
<section class="erow"><h3 class="ph">Combos</h3>${combosHTML()}</section>
</div>${dr ? `<aside class="pdraw panel${UI.sheet ? ' open' : ''}" id="pdraw" aria-label="Propuestas">${drawerHTML()}</aside>` : ''}</div>`;
  if (!UI.camInit) { UI.cam = camDefault(); UI.camInit = true; }
  camApply(false); armDnD();
}
RENDER.espacios = renderSpc;
/* refresca el estadio, las prendas y el panel sin mover la cámara */
function refreshSpc(soft) {
  if (UI.tab !== 'espacios' || UI.spc !== 'estadio' || !$('#world3')) { renderTab(); return; }
  UN = spaceUnits(); markMine(UN); ROLE = byRole();
  $('#world3').innerHTML = worldHTML(); camApply(false);
  const k = $('#kitsw'); if (k) k.innerHTML = kitsHTML();
  const p = $('#phonesw'); if (p) p.innerHTML = phonesHTML();
  if (!soft || !$('#pdraw input:focus')) renderDrawerOnly(); else { const h = $('#pdraw .pdh h3'); void h; }
}

/* --- inventario: lugares y quién los tiene, sin valores --- */
function invHTML() {
  const un = spaceUnits(), byG = {};
  S.spaces.forEach(x => { (byG[x.g] = byG[x.g] || []).push(x); });
  const gs = [...GROUPS.filter(g => byG[g]), ...Object.keys(byG).filter(g => !GROUPS.includes(g))];
  const row = x => {
    const a = un[x.id] || [], cl = a.filter(u => u.st === 'cl'), rs = a.filter(u => u.st === 'rs'), src = photoSrc(x.id);
    const quien = [...new Set([...cl, ...rs].map(u => u.who))].slice(0, 4).map(esc).join(', ');
    return `<div class="sp2" data-sp="${esc(x.id)}">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : '<span class="noimg"></span>'}<span class="spn"><input value="${esc(x.n)}" data-in="spf" data-f="n" aria-label="Nombre del espacio"><small>${esc(mDet(x.id))}</small></span>
<span class="spc">${x.cap == null ? '<b>Sin límite</b>' : `<input type="number" min="0" max="999" value="${x.cap}" data-ch="spcap" aria-label="Lugares"><small>lugares</small>`}</span>
<span class="spo"><b style="color:${PCOL.cerrado}">${nf.format(cl.length)}</b> cerrados · <b style="color:${PCOL.media}">${nf.format(rs.length)}</b> en negociación${x.cap != null ? ` · <b>${nf.format(Math.max(0, x.cap - cl.length - rs.length))}</b> libres` : ''}${quien ? `<small>${quien}</small>` : ''}</span>
<span class="spx"><button class="btn sm ghost" data-act="phchg" data-sid="${esc(x.id)}">Foto</button></span></div>`;
  };
  return `<section class="inv2">${gs.map(g => `<div class="sg panel"><div class="sgh"><h3>${esc(g)}</h3><span class="hint">${plural(byG[g].length, 'espacio', 'espacios')}</span></div>${byG[g].map(row).join('')}</div>`).join('')}</section>`;
}
CHG.spcap = el => { const x = spOf(el); if (!x) return; snap(); x.cap = clamp(Math.round(num(el.value)), 0, 999); save(); renderSpc(); };

/* --- piezas del 3D con el diseño de cada empresa (cartel 4×1 en los carteles anchos, logo en el resto) --- */
const imgStyle = src => src ? ` style="background-image:url('${esc(src)}')"` : '';
function board(it, cx, cy, w, h, rz, cls, extra) {
  const {sid, k, u} = it, img = unitImg(u, sid);
  return `<div class="bd ${cls || ''} ${stCls(u)}${dimC(u)}${img ? ' hasimg' : ''}${img && u && img === u.logo ? ' isl' + (lightLogo(img) ? ' dkp' : '') : ''}" style="left:${(cx - w / 2).toFixed(1)}px;top:${(cy - h).toFixed(1)}px;width:${w.toFixed(1)}px;height:${h}px;transform:${rz ? `rotateZ(${rz}deg) ` : ''}rotateX(-90deg)" data-act="spview" data-sid="${esc(sid)}" data-k="${k}" data-tip="${unitTip(sid, u, k)}"><div class="fr"${imgStyle(img)}><span>${extra || unitLabel(u, w < 56)}</span></div><div class="bb"></div></div>`;
}
function onWall(it, x, y, w, h, rot, cls, html) {
  const {sid, k, u} = it, img = unitImg(u, sid);
  return `<div class="ow ${cls} ${stCls(u)}${dimC(u)}${img ? ' hasimg' + (u && img === u.logo && lightLogo(img) ? ' dkp' : '') : ''}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform:translateZ(1.5px)${rot ? ` rotateZ(${rot}deg)` : ''}${img ? `;background-image:url('${esc(img)}')` : ''}" data-act="spview" data-sid="${esc(sid)}" data-k="${k}" data-tip="${unitTip(sid, u, k)}">${html}</div>`;
}
/* área de estampado de cada lugar (cuánto puede crecer el logo sin invadir) y color de fondo de la prenda */
const LOGOBOX = {pecho: [1.2, 1.62], espalta: [1.12, 1.3], espbaja: [1.1, 1.38], mangade: [1.1, 1.5], mangaiz: [1.1, 1.5], clavde: [1.14, 1.6], claviz: [1.14, 1.6], short: [1.12, 1.5], entpecho: [1.14, 1.45], entesp: [1.14, 1.45], pechera: [1.12, 1.42], xfem: [1.18, 1.58], xros: [1.18, 1.6]};
const RB = ['#c4141d', '#121214'];
const ZBG = {pecho: RB, espalta: RB, espbaja: RB, xfem: RB, xros: RB, mangade: ['#c4141d'], clavde: ['#c4141d'], mangaiz: ['#121214'], claviz: ['#121214'], short: ['#ecebe6'], entpecho: ['#141417'], entesp: ['#141417'], pechera: ['#d3121b']};
function zone(it, x, y, w, h, rot, label) {
  if (!it) return '';
  const {sid, k, u} = it, role = roleOf(SP[sid]);
  const t = rot ? ` transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"` : '';
  const st = u ? u.st : 'av', logo = u && st !== 'av' ? (u.logo || '') : '', nw = u && u.nw ? ' nw' : '';
  const head = `data-act="spview" data-sid="${esc(sid)}" data-k="${k}" data-tip="${unitTip(sid, u, k)}"${t}`;
  if (logo) {
    const [sx, sy] = LOGOBOX[role] || [1.1, 1.3], W2 = w * sx, H2 = h * sy, X2 = x + (w - W2) / 2, Y2 = y + (h - H2) / 2;
    const tone = logoTone(logo, ZBG[role]);
    const line = st === 'me' ? `<rect class="jsel" x="${X2 - 2}" y="${Y2 - 2}" width="${W2 + 4}" height="${H2 + 4}" rx="6" fill="none" stroke="#e3202b" stroke-width="2.4" stroke-dasharray="6 3"/>`
      : st === 'rs' ? `<rect x="${X2 - 2}" y="${Y2 - 2}" width="${W2 + 4}" height="${H2 + 4}" rx="6" fill="none" stroke="#f08c2b" stroke-width="1.8" stroke-dasharray="4 3"/>` : '';
    return `<g class="jz lg${st === 'me' ? ' me' : ''}${nw}${dimC(u)}" ${head}><rect x="${X2}" y="${Y2}" width="${W2}" height="${H2}" fill="transparent"/>${line}<image href="${esc(logo)}" x="${X2 + 2}" y="${Y2 + 2}" width="${W2 - 4}" height="${H2 - 4}" preserveAspectRatio="xMidYMid meet"${tone ? ` filter="url(#lg${tone})"` : ''}${st === 'rs' ? ' opacity=".82"' : ''}/></g>`;
  }
  const fill = st === 'cl' ? '#e3202b' : st === 'rs' ? 'url(#hatch)' : st === 'me' ? '#f7f6f2' : 'rgba(0,0,0,.38)';
  const stroke = st === 'av' ? '#efede7' : st === 'rs' ? '#f08c2b' : st === 'me' ? '#e3202b' : '#fff';
  const txt = st === 'av' ? (label || 'Libre') : (u.who || '');
  const fs = Math.min(17, h * 0.56, w / Math.max(4, txt.length) * 1.75);
  return `<g class="jz${st === 'me' ? ' me' : ''}${nw}${dimC(u)}" ${head}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="${st === 'me' ? 2.4 : 1.7}" ${st === 'av' ? 'stroke-dasharray="4 3"' : ''}/><text x="${x + w / 2}" y="${y + h / 2 + fs * 0.36}" text-anchor="middle" font-size="${fs.toFixed(1)}">${esc(txt.length > 15 ? txt.slice(0, 14) + '…' : txt)}</text></g>`;
}
/* color promedio de cada logo, para pasarlo a blanco (o negro) donde no se vería */
const LGI = new Map();
let LGT = 0;
function logoInfo(src) {
  const c = LGI.get(src); if (c) return c.done ? c : null;
  const e = {done: false}; e.p = new Promise(ok => { e.ok = ok; }); LGI.set(src, e);
  const im = new Image();
  im.onload = () => {
    try { const n = 40, cv = document.createElement('canvas'); cv.width = n; cv.height = n; const g = cv.getContext('2d'), r = Math.min(n / im.naturalWidth, n / im.naturalHeight); g.drawImage(im, 0, 0, im.naturalWidth * r, im.naturalHeight * r); const p = g.getImageData(0, 0, n, n).data; let R = 0, G = 0, B = 0, A = 0; for (let i = 0; i < p.length; i += 4) { const a = p[i + 3] / 255; R += p[i] * a; G += p[i + 1] * a; B += p[i + 2] * a; A += a; } if (A > 0) e.rgb = [R / A, G / A, B / A]; } catch (err) {}
    e.done = true; e.ok(); clearTimeout(LGT); LGT = setTimeout(logoRefresh, 60);
  };
  im.onerror = () => { e.done = true; e.ok(); };
  im.src = src; return null;
}
/* cuando se conoce el color de un logo nuevo, se redibuja lo que lo muestra */
function logoRefresh() {
  if (UI.tab === 'espacios') { if ($('#world3')) refreshSpc(true); else if ($('#kitsw')) $('#kitsw').innerHTML = kitsHTML(); }
  else if (UI.tab === 'avance' || UI.tab === 'carpeta') renderTab();
}
/* logos claros (blancos) sobre los fondos blancos del 3D, las tarjetas y los ejemplos de redes: van sobre una placa oscura */
function lightLogo(src) { return !!src && logoTone(src, ['#ffffff']) === 'k'; }
function logoReady(src) { if (!src) return Promise.resolve(); logoInfo(src); const e = LGI.get(src); return e && e.p ? e.p : Promise.resolve(); }
const relLum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function logoTone(src, bgs) {
  const i = logoInfo(src); if (!i || !i.rgb) return '';
  const L = relLum(i.rgb), bl = (bgs || ['#121214']).map(h => relLum(hexRgb(h)));
  const cr = Math.min(...bl.map(b => (Math.max(L, b) + 0.05) / (Math.min(L, b) + 0.05)));
  if (cr >= 2.2) return '';
  return bl.every(b => b > 0.5) ? 'k' : 'w';
}
(function () { const d = document.createElement('div'); d.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><filter id="lgw" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/></filter><filter id="lgk" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"/></filter></defs></svg>'; document.body.appendChild(d.firstChild); })();

/* cuando se suma algo del estadio desde abajo (un combo), el 3D se trae a la vista y apunta a ese lugar */
const CAM_OF = {clat: 'camara', cbanco: 'bancos', palco: 'palcos', carco: 'tanteador', ctan: 'tanteador', bred: 'tanteador', bfam: 'general', cdiv: 'general', back: 'general'};
function focus3D(sids) {
  const r = (sids || []).map(s => roleOf(SP[s])).find(x => CAM_OF[x]); if (!r) return;
  const a = $('#arena'); if (!a) return;
  const rc = a.getBoundingClientRect(); if (rc.top < 60 || rc.bottom > innerHeight) a.scrollIntoView({behavior: 'smooth', block: 'center'});
  const k = CAM_OF[r], p = PRESETS[k]; if (p) setTimeout(() => camSet(k === 'camara' ? camDefault() : {...p[1]}, true), 260);
}
