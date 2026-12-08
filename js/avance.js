'use strict';
/* ===== AVANCE: cuánto falta para los $20 millones por mes =====
   Estado actual: lo cerrado pinta la barra; los marcadores muestran hasta dónde llegaríamos si cerramos
   los de probabilidad alta, alta y media, o todos. Abajo: cerrados, lugares disponibles y en negociación.
   Proyección: con lo cerrado como base, cuánto sumaría cerrar más lugares de cada nivel y a qué valor. */

const PCOL = {cerrado: '#e3202b', alta: '#2fb36b', media: '#f08c2b', baja: '#9a978f'};
const sidOfRole = r => { const x = S.spaces.find(z => roleOf(z) === r); return x ? x.id : null; };
/* espacios de un nivel: en cada parte, el primer espacio con lugar libre */
function nivItems(L, cant, un) {
  un = un || spaceUnits();
  const it = {};
  (L.opts || []).forEach(part => {
    for (const r of part) {
      const sid = sidOfRole(r); if (!sid) continue;
      const x = SP[sid];
      if (x.cap == null) { it[sid] = (it[sid] || 0) + (L.id === 'abono' ? cant || 1 : 1); return; }
      const libre = (un[sid] || []).filter(u => u.st === 'av').length - (it[sid] || 0);
      if (libre > 0) { it[sid] = (it[sid] || 0) + 1; return; }
    }
  });
  return it;
}
/* con qué nivel se corresponde una selección de espacios (para lo que llega desde Espacios) */
function nivDe(items) {
  const rs = new Set(Object.keys(items || {}).map(k => roleOf(SP[k])));
  const has = a => a.some(r => rs.has(r));
  if (has(['pecho'])) return 'messi';
  if (has(['espalta', 'espbaja'])) return 'maradona';
  if (has(['mangaiz', 'mangade', 'claviz', 'clavde', 'xfem', 'xros'])) return 'bielsa';
  if (has(['short', 'entpecho', 'entesp', 'pechera'])) return 'martino';
  if (has(['palco'])) return 'isaac';
  if (has(['bfam']) && rs.size === 1) return 'claudio';
  if (has(['abono']) && rs.size === 1) return 'abono';
  return 'zanabria';
}
function sums() {
  const o = {cerrado: 0, alta: 0, media: 0, baja: 0};
  S.deals.forEach(d => { o[d.prob] = (o[d.prob] || 0) + mens(d); });
  return o;
}
/* cuántos lugares de cada nivel están cerrados, en negociación y libres */
function nivUso(L) {
  let cl = 0, ng = 0;
  S.deals.forEach(d => { if (d.lvl !== L.id) return; if (d.prob === 'cerrado') cl += unidades(d); else ng += unidades(d); });
  return {cl, ng, libre: Math.max(0, L.cap - cl - ng)};
}
const pctTxt = v => nf.format(Math.round(v * 100)) + '%';

/* --- la barra del objetivo --- */
function barHTML(cerr, tot, marks) {
  const T = S.target || 20000000;
  const top = Math.max(T, tot, ...marks.map(m => m.v)) * 1.04;
  const w = v => (Math.min(v, top) / top * 100).toFixed(2) + '%';
  const mk = marks.filter(m => m.v > cerr + 1).map(m => `<i class="mk" style="left:${w(m.v)};--c:${m.c}" title="${esc(m.t)}: ${money(m.v)} (${pctTxt(m.v / T)})"></i>`).join('');
  return `<div class="avbar" role="img" aria-label="${pctTxt(tot / T)} del objetivo">
<div class="trk">${tot > cerr ? `<div class="fill sim" style="width:${w(tot)}"></div>` : ''}<div class="fill" style="width:${w(cerr)}"></div>${mk}<i class="obj" style="left:${w(T)}"><span>Objetivo</span></i></div></div>`;
}
function heroHTML(cerr, tot, marks, title) {
  const T = S.target || 20000000, falta = T - tot;
  return `<section class="avhero panel">
<div class="avh-l"><span class="kick">Objetivo</span><b class="avobj">$${nf.format(T / 1e6)}<small> millones<br>por mes</small></b></div>
<div class="avh-r">
<div class="avnums"><b class="avpct">${pctTxt(tot / T)}</b><span>${title} · <b>${money(tot)}</b> por mes</span><span class="avfalta ${falta > 0 ? '' : 'ok'}">${falta > 0 ? 'Faltan ' + money(falta) : 'Sobran ' + money(-falta)}</span></div>
${barHTML(cerr, tot, marks)}
${marks.length ? `<div class="avleg">${marks.map(m => `<span style="--c:${m.c}"><i></i>${esc(m.t)}: <b>${money(m.v)}</b> · ${pctTxt(m.v / T)}</span>`).join('')}</div>` : ''}
</div></section>`;
}

/* --- tarjetas --- */
function empCard(d) {
  const L = niv(d.lvl), cl = d.prob === 'cerrado';
  const monto = L && L.per === 'semestre' ? `${nf.format(d.cant)} × ${money(d.amount)} por semestre` : `${money(d.amount)} por mes`;
  const logo = d.logo ? `<img class="elogo${lightLogo(d.logo) ? ' dk' : ''}" src="${esc(d.logo)}" alt="">` : '';
  return `<button class="emp p-${d.prob}" data-act="empedit" data-id="${esc(d.id)}" style="--c:${PCOL[d.prob]}">${logo}
<span class="en">${esc(d.name || 'Sin nombre')}</span>
<span class="em">${cl ? '' : `<em class="pchip">${PROB_N[d.prob]}</em>`}${esc(L ? L.n : 'Sin nivel')} · ${monto}</span>
<span class="eq">${d.quien ? (cl ? 'Lo acercó ' : 'La busca ') + esc(d.quien) : 'Sin responsable'}</span></button>`;
}
function nivRow(L) {
  const u = nivUso(L), full = u.libre <= 0, todo = u.cl >= (L.cap || 1);
  const cap = L.cap || 1, seg = (n, c) => n ? `<i style="width:${(Math.min(n, cap) / cap * 100).toFixed(1)}%;background:${c}"></i>` : '';
  const unit = L.id === 'abono' ? ['abono', 'abonos'] : L.fam ? ['familia', 'familias'] : ['lugar', 'lugares'];
  return `<button class="nrow${full ? ' full' : ''}" data-act="empnew" data-lvl="${L.id}" ${full ? `data-tip="${todo ? 'Completo: no quedan lugares en este nivel' : 'Sin lugares libres: el resto está en negociación'}"` : ''}>
<span class="nn">${esc(L.n)}<small>${esc(L.lleva)}</small></span>
<span class="nl"><b>${full ? (todo ? 'Completo' : 'Sin libres') : `${nf.format(u.libre)} ${u.libre === 1 ? 'libre' : 'libres'}`}</b><small>de ${plural(L.cap, unit[0], unit[1])}${u.ng ? ` · ${nf.format(u.ng)} en negociación` : ''}</small></span>
<span class="nv">${money(L.obj)}<small>sugerido por ${L.per}</small></span>
<span class="nb">${seg(u.cl, PCOL.cerrado)}${seg(u.ng, PCOL.media)}</span></button>`;
}
function estadoHTML() {
  const s = sums();
  const marks = [{t: 'Si cerramos los de alta', v: s.cerrado + s.alta, c: PCOL.alta}, {t: 'Alta y media', v: s.cerrado + s.alta + s.media, c: PCOL.media}, {t: 'Todas', v: s.cerrado + s.alta + s.media + s.baja, c: PCOL.baja}];
  const cl = S.deals.filter(d => d.prob === 'cerrado').sort((a, b) => mens(b) - mens(a));
  const ng = S.deals.filter(d => d.prob !== 'cerrado').sort((a, b) => PROBS.indexOf(a.prob) - PROBS.indexOf(b.prob) || mens(b) - mens(a));
  const niveles = [...S.niv].sort((a, b) => (nivUso(a).libre <= 0) - (nivUso(b).libre <= 0));
  return `${heroHTML(s.cerrado, s.cerrado, marks, 'cerrado')}
<section class="av3">
<div class="avcol"><h3>Cerrados <i>${nf.format(cl.length)}</i></h3>${cl.map(empCard).join('') || '<p class="avempty">Todavía no hay cerrados. Cuando se cierre uno, cargalo con <b>+ Agregar empresa</b>.</p>'}</div>
<div class="avcol mid"><h3>Lugares disponibles</h3><p class="hint">Tocá un nivel para cargar una empresa en ese lugar.</p>${niveles.map(nivRow).join('')}</div>
<div class="avcol"><h3>En negociación <i>${nf.format(ng.length)}</i></h3>
<div class="plegend">${['alta', 'media', 'baja'].map(p => `<span style="--c:${PCOL[p]}"><i></i>${PROB_N[p]}</span>`).join('')}</div>
${ng.map(empCard).join('') || '<p class="avempty">Nadie en negociación. Cargá cada empresa que estén buscando, con su probabilidad de cierre.</p>'}</div>
</section>`;
}

/* --- proyección: lo cerrado + lo que sumaríamos --- */
function prjInit() {
  if (UI.prj) return;
  UI.prj = {}; S.niv.forEach(L => { UI.prj[L.id] = {q: 0, p: L.obj}; });
}
const pStep = L => L.obj >= 1000000 ? 50000 : L.obj >= 200000 ? 10000 : 5000;
const pMax = L => Math.round(L.obj * 1.6 / pStep(L)) * pStep(L);
const pMin = L => Math.max(pStep(L), Math.floor(Math.min(L.min || L.obj, L.obj) * 0.8 / pStep(L)) * pStep(L));
function prjTotal() {
  const s = sums(); let t = s.cerrado;
  S.niv.forEach(L => { const r = UI.prj[L.id]; if (r) t += r.q * r.p / (L.per === 'semestre' ? 6 : 1); });
  return t;
}
function prjRow(L) {
  const r = UI.prj[L.id], u = nivUso(L), libres = Math.max(0, L.cap - u.cl);
  const lo = pMin(L), hi = pMax(L), st = pStep(L);
  const pos = v => ((v - lo) / (hi - lo) * 100).toFixed(1) + '%';
  const mes = r.q * r.p / (L.per === 'semestre' ? 6 : 1);
  return `<div class="pjr${r.q ? '' : ' cero'}" data-lvl="${L.id}">
<span class="pjn">${esc(L.n)}<small>${nf.format(u.cl)} ${u.cl === 1 ? 'cerrado' : 'cerrados'} de ${nf.format(L.cap)}</small></span>
<span class="pjq"><button class="ib" data-act="pjq" data-d="-1" aria-label="Uno menos de ${esc(L.n)}">−</button><b>${nf.format(r.q)}</b><button class="ib" data-act="pjq" data-d="1" aria-label="Uno más de ${esc(L.n)}" ${r.q >= libres ? 'disabled' : ''}>+</button><small>${libres ? `de ${nf.format(libres)} ${libres === 1 ? 'libre' : 'libres'}` : 'completo'}</small></span>
<span class="pjp"><span class="pjv">a <b>${money(r.p)}</b><small> por ${L.per}</small></span><span class="pjs"><input type="range" min="${lo}" max="${hi}" step="${st}" value="${clamp(r.p, lo, hi)}" data-in="pjp" aria-label="Valor de ${esc(L.n)}"><i class="tk" style="left:${pos(L.min)}" title="Mínimo"></i><i class="tk sug" style="left:${pos(L.obj)}" title="Valor sugerido"></i></span><span class="pjt"><span>mín. ${money(L.min)}</span><button class="lnk" data-act="pjsug">sugerido ${money(L.obj)}</button></span></span>
<span class="pjm">${mes ? '+ ' + money(mes) : '—'}<small>por mes</small></span></div>`;
}
function proyHTML() {
  prjInit();
  const s = sums(), tot = prjTotal();
  return `${heroHTML(s.cerrado, tot, [], tot > s.cerrado ? `lo cerrado (${money(s.cerrado)}) más lo que sumás abajo` : 'solo con lo cerrado')}
<section class="pjq-b"><button class="btn red" data-act="pjall">Cerrar todo lo que falta, al valor sugerido</button><button class="btn" data-act="pjzero">Volver a solo lo cerrado</button><span class="hint">Probá: sumá o restá lugares y mové el valor de cada nivel.</span></section>
<section class="pj panel">${S.niv.map(prjRow).join('')}</section>`;
}

function renderAvance() {
  const v = UI.av === 'proy' ? 'proy' : 'estado';
  $('#v-avance').innerHTML = `<div class="avtop"><div class="seg avseg" role="tablist" aria-label="Vista de avance"><button role="tab" data-act="avv" data-v="estado" aria-selected="${v === 'estado'}">Estado actual</button><button role="tab" data-act="avv" data-v="proy" aria-selected="${v === 'proy'}">Proyección</button></div>
<button class="btn red avadd" data-act="empnew"><span aria-hidden="true">+</span> Agregar empresa</button></div>
${v === 'proy' ? proyHTML() : estadoHTML()}`;
}
RENDER.avance = renderAvance;
ACT.avv = el => { UI.av = el.dataset.v; renderAvance(); };

/* proyección */
const pjOf = el => { const r = el.closest('[data-lvl]'); return r ? niv(r.dataset.lvl) : null; };
ACT.pjq = el => { const L = pjOf(el); if (!L) return; const r = UI.prj[L.id], libres = Math.max(0, L.cap - nivUso(L).cl); r.q = clamp(r.q + (+el.dataset.d) * (L.id === 'abono' ? 10 : 1), 0, libres); renderAvance(); };
INP.pjp = el => {
  const L = pjOf(el); if (!L) return; const r = UI.prj[L.id]; r.p = +el.value;
  const row = el.closest('.pjr'); row.querySelector('.pjv b').textContent = money(r.p);
  const mes = r.q * r.p / (L.per === 'semestre' ? 6 : 1); row.querySelector('.pjm').innerHTML = `${mes ? '+ ' + money(mes) : '—'}<small>por mes</small>`;
  clearTimeout(INP.pjp.t); INP.pjp.t = setTimeout(() => { const ae = document.activeElement && document.activeElement.dataset ? document.activeElement.closest('[data-lvl]') : null; const k = ae && ae.dataset.lvl; renderAvance(); if (k) { const i = $(`.pjr[data-lvl="${k}"] input[type=range]`); if (i) i.focus(); } }, 260);
};
ACT.pjsug = el => { const L = pjOf(el); if (!L) return; UI.prj[L.id].p = L.obj; renderAvance(); };
ACT.pjall = () => { S.niv.forEach(L => { UI.prj[L.id] = {q: Math.max(0, L.cap - nivUso(L).cl), p: L.obj}; }); renderAvance(); };
ACT.pjzero = () => { S.niv.forEach(L => { UI.prj[L.id] = {q: 0, p: L.obj}; }); renderAvance(); };

/* --- agregar o editar una empresa --- */
let EMPED = null;
function quienes() {
  const a = new Set(); S.collabs.forEach(c => c.name && a.add(c.name)); S.deals.forEach(d => d.quien && a.add(d.quien));
  return [...a].sort((x, y) => x.localeCompare(y, 'es'));
}
function empForm(d, isNew) {
  const L = niv(d.lvl) || S.niv[0];
  const opts = S.niv.map(x => { const u = nivUso(x), lib = u.libre + (!isNew && d.lvl === x.id ? unidades(d) : 0); return `<option value="${x.id}" ${x.id === d.lvl ? 'selected' : ''}>${esc(x.n)} · ${esc(x.lleva)}${lib <= 0 ? ' (completo)' : ''}</option>`; }).join('');
  const sp = Object.entries(d.items || {}).filter(([k]) => SP[k]).map(([k, n]) => `${esc(mName(k) || SP[k].n)}${n > 1 ? ' ×' + nf.format(n) : ''}`);
  const sem = L.per === 'semestre';
  return `<div class="mh"><h3>${isNew ? 'Agregar empresa' : 'Editar empresa'}</h3><button class="x" data-act="closeModal" aria-label="Cerrar">×</button></div>
<form class="mb empf" data-act-submit="empsave" onsubmit="return false">
<label class="fl">Empresa o familia<input name="name" value="${esc(d.name)}" maxlength="80" autocomplete="off" required autofocus placeholder="Ej.: Ferretería López"></label>
<div class="fl"><span>¿En qué estado está?</span><div class="pseg" role="radiogroup" aria-label="Estado">${PROBS.map(p => `<label style="--c:${PCOL[p]}"><input type="radio" name="prob" value="${p}" ${d.prob === p ? 'checked' : ''}><span>${p === 'cerrado' ? 'Cerrada' : 'Probabilidad ' + PROB_N[p].toLowerCase()}</span></label>`).join('')}</div></div>
<div class="frow"><label class="fl">Nivel<select name="lvl" data-ch="emplvl">${opts}</select></label>
<label class="fl">${sem ? 'Valor del abono, por semestre' : 'Monto por mes'}<span class="mny"><i>$</i><input name="amount" inputmode="numeric" value="${d.amount ? nf.format(d.amount) : ''}" data-in="mnyfmt" placeholder="${nf.format(L.obj)}"></span><small class="hint">Sugerido ${money(L.obj)} · mínimo ${money(L.min)}</small></label>
${sem ? `<label class="fl">Cantidad de abonos<input name="cant" type="number" min="1" max="999" value="${d.cant || 1}"></label>` : ''}</div>
<label class="fl">${d.prob === 'cerrado' ? 'Quién la acercó' : 'Quién la está buscando'}<input name="quien" value="${esc(d.quien)}" maxlength="40" list="dl-quien" autocomplete="off" placeholder="Nombre"><datalist id="dl-quien">${quienes().map(n => `<option value="${esc(n)}">`).join('')}</datalist></label>
<div class="fl"><span>Diseño, para verlo en el estadio 3D <small class="hint">(opcional)</small></span><div class="dzs">
<button type="button" class="dz${d.logo ? ' on' : ''}" data-act="empimg" data-k="logo">${d.logo ? `<img${lightLogo(d.logo) ? ' class="dk"' : ''} src="${esc(d.logo)}" alt="Logo">` : '<b>+</b>'}<span>Logo</span></button>
<button type="button" class="dz wide${d.cartel ? ' on' : ''}" data-act="empimg" data-k="cartel">${d.cartel ? `<img src="${esc(d.cartel)}" alt="Cartel">` : '<b>+</b>'}<span>Cartel 4×1</span></button></div></div>
<p class="hint">Espacios: ${sp.length ? sp.join(', ') : 'se asignan solos según el nivel'}. <button type="button" class="lnk" data-act="empver">${sp.length ? 'Verlos o cambiarlos en el estadio' : 'Elegirlos en el estadio'}</button></p>
<div class="mf">${isNew ? '' : '<button type="button" class="btn ghost danger" data-act="empdel">Eliminar</button>'}<span class="fgap"></span><button type="button" class="btn" data-act="closeModal">Cancelar</button><button type="submit" class="btn red" data-act="empsave">Guardar</button></div>
</form>`;
}
function openEmp(d, isNew) {
  EMPED = {d: JSON.parse(JSON.stringify(d)), isNew};
  const s = openModal(empForm(EMPED.d, isNew), 'emp');
  const f = s.querySelector('form'); f.addEventListener('submit', e => { e.preventDefault(); ACT.empsave(); });
  f.addEventListener('change', e => { if (e.target.name === 'prob') { const q = f.querySelector('[name=quien]').closest('label'); q.firstChild.textContent = e.target.value === 'cerrado' ? 'Quién la acercó' : 'Quién la está buscando'; } });
}
function readEmp() {
  const f = $('.empf'); if (!f || !EMPED) return null;
  const d = EMPED.d, g = n => f.querySelector(`[name=${n}]`);
  d.name = g('name').value.trim().slice(0, 80);
  d.prob = (f.querySelector('[name=prob]:checked') || {}).value || 'media';
  d.lvl = g('lvl').value; const L = niv(d.lvl);
  d.amount = Math.max(0, Math.round(num(g('amount').value))) || (L ? L.obj : 0);
  d.cant = g('cant') ? clamp(intOr(g('cant').value, 1), 1, 999) : 1;
  d.quien = g('quien').value.trim().slice(0, 40);
  return d;
}
ACT.empnew = el => {
  const lvl = el && el.dataset.lvl ? el.dataset.lvl : (S.niv.find(L => nivUso(L).libre > 0) || S.niv[0]).id;
  const L = niv(lvl);
  openEmp({id: uid('e'), name: '', lvl, prob: 'media', amount: L.obj, cant: 1, quien: (ME && ME.name) || '', items: {}, pins: {}, logo: null, cartel: null, ts: Date.now(), auto: true}, true);
};
ACT.empedit = el => { const d = S.deals.find(x => x.id === el.dataset.id); if (d) openEmp(d, false); };
CHG.emplvl = el => {
  const d = readEmp(); if (!d) return; const L = niv(d.lvl);
  d.amount = L.obj; if (d.auto !== false || !Object.keys(d.items).length) { d.items = {}; d.pins = {}; d.auto = true; }
  const s = $('.scrim .modal'); if (s) { s.innerHTML = empForm(d, EMPED.isNew); const f = s.querySelector('form'); f.addEventListener('submit', e => { e.preventDefault(); ACT.empsave(); }); }
};
INP.mnyfmt = el => { const v = Math.round(num(el.value)); const end = el.value.length - el.selectionStart; el.value = v ? nf.format(v) : ''; try { el.setSelectionRange(el.value.length - end, el.value.length - end); } catch (e) {} };
ACT.empsave = () => {
  const d = readEmp(); if (!d) return;
  if (!d.name) { const i = $('.empf [name=name]'); if (i) { i.focus(); i.setCustomValidity('Poné el nombre de la empresa o la familia'); i.reportValidity(); setTimeout(() => i.setCustomValidity(''), 1500); } return; }
  snap();
  const old = S.deals.find(x => x.id === d.id);
  const L = niv(d.lvl);
  if (!Object.keys(d.items || {}).length || (old && old.lvl !== d.lvl && d.auto !== false) || (d.lvl === 'abono' && old && old.cant !== d.cant)) {
    const un = spaceUnits(); if (old) { /* sus propios lugares cuentan como libres */ Object.entries(old.items || {}).forEach(([k]) => { (un[k] || []).forEach(u => { if (u.deal === old.id) u.st = 'av'; }); }); }
    d.items = L ? nivItems(L, d.cant, un) : {}; d.pins = {}; d.auto = true;
  }
  d.stage = d.prob === 'cerrado' ? 3 : 2; d.ts = d.ts || Date.now();
  if (old) Object.assign(old, d); else S.deals.push(d);
  if (d.quien && !S.collabs.some(c => deacc(c.name) === deacc(d.quien))) S.collabs.push({id: uid('c'), name: d.quien, phone: '', email: '', com: {}});
  EMPED = null; closeModal(); renderAll(); save();
  toast(old ? 'Empresa actualizada' : `${d.name} quedó en ${d.prob === 'cerrado' ? 'cerrados' : 'negociación'}`, 'Deshacer', undo);
};
ACT.empdel = () => {
  if (!EMPED) return; const id = EMPED.d.id, d = S.deals.find(x => x.id === id); if (!d) { closeModal(); return; }
  snap(); S.deals = S.deals.filter(x => x.id !== id); EMPED = null; closeModal(); renderAll(); save(); toast(`Eliminaste ${d.name || 'la empresa'}`, 'Deshacer', undo);
};
ACT.empimg = el => {
  const k = el.dataset.k;
  pickImage(k === 'cartel' ? {max: 1200, type: 'image/jpeg', q: 0.86} : {max: 640, type: 'image/png', logo: true}, ref => {
    if (!EMPED) return; EMPED.d[k] = ref;
    const b = $(`.empf [data-k="${k}"]`); if (b) { b.classList.add('on'); b.innerHTML = `<img src="${esc(ref)}" alt=""><span>${k === 'cartel' ? 'Cartel 4×1' : 'Logo'}</span>`; }
  });
};
ACT.empver = () => {
  const d = readEmp(); if (!d) return;
  if (!d.name) { const i = $('.empf [name=name]'); if (i) i.focus(); toast('Primero poné el nombre'); return; }
  const isNew = EMPED.isNew; EMPED = null; closeModal();
  if (typeof editDealSpaces === 'function') editDealSpaces(d, isNew);
};

/* imágenes de las empresas (logo y cartel): se suben como archivos del tablero; si no se puede, quedan livianas en el plan */
/* logo: se le saca el fondo liso (blanco o del color que sea) y se recorta a lo que ocupa, para que se vea grande y sin recuadro */
function cleanLogo(src) {
  return new Promise(ok => {
    const im = new Image();
    im.onload = () => {
      try {
        const w = im.naturalWidth, h = im.naturalHeight, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        const g = cv.getContext('2d', {willReadFrequently: true}); g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, w, h), p = d.data, B = [];
        for (let x = 0; x < w; x++) B.push(x, (h - 1) * w + x);
        for (let y = 0; y < h; y++) B.push(y * w, y * w + w - 1);
        const clear = B.filter(i => p[i * 4 + 3] < 40).length / B.length;
        if (clear < 0.6) {
          const key = i => ((p[i * 4] >> 4) << 8) | ((p[i * 4 + 1] >> 4) << 4) | (p[i * 4 + 2] >> 4), hist = new Map();
          B.forEach(i => hist.set(key(i), (hist.get(key(i)) || 0) + 1));
          let bk = 0, bn = 0; hist.forEach((n, k) => { if (n > bn) { bn = n; bk = k; } });
          if (bn / B.length >= 0.5) {
            let r = 0, gg = 0, b = 0, n = 0; B.forEach(i => { if (key(i) === bk) { r += p[i * 4]; gg += p[i * 4 + 1]; b += p[i * 4 + 2]; n++; } }); r /= n; gg /= n; b /= n;
            const t0 = 26, t1 = 78;
            for (let i = 0; i < p.length; i += 4) {
              const dr = p[i] - r, dg = p[i + 1] - gg, db = p[i + 2] - b, dist = Math.sqrt(dr * dr + dg * dg + db * db);
              const a = Math.min(dist <= t0 ? 0 : dist >= t1 ? 1 : (dist - t0) / (t1 - t0), p[i + 3] / 255);
              if (a > 0 && a < 1) { p[i] = Math.max(0, Math.min(255, (p[i] - (1 - a) * r) / a)); p[i + 1] = Math.max(0, Math.min(255, (p[i + 1] - (1 - a) * gg) / a)); p[i + 2] = Math.max(0, Math.min(255, (p[i + 2] - (1 - a) * b) / a)); }
              p[i + 3] = Math.round(a * 255);
            }
            g.putImageData(d, 0, 0);
          }
        }
        let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (p[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (x1 < 0) { ok(src); return; }
        const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.03), cx = Math.max(0, x0 - pad), cy = Math.max(0, y0 - pad), cw = Math.min(w, x1 + pad + 1) - cx, ch = Math.min(h, y1 + pad + 1) - cy;
        const o2 = document.createElement('canvas'); o2.width = cw; o2.height = ch; o2.getContext('2d').drawImage(cv, cx, cy, cw, ch, 0, 0, cw, ch);
        ok(o2.toDataURL('image/png'));
      } catch (e) { ok(src); }
    };
    im.onerror = () => ok(src);
    im.src = src;
  });
}
function pickImage(o, cb) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/png,image/jpeg,image/webp,image/svg+xml';
  inp.addEventListener('change', async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    if (!/^image\//.test(f.type)) { toast('Elegí un archivo de imagen'); return; }
    try {
      let data = await downscale(f, o.max, o.type, o.q || 0.86);
      if (o.logo) data = await cleanLogo(data);
      if (ASSETS && typeof ASSETS.upload === 'function') {
        try { const blob = await (await fetch(data)).blob(); const a = await ASSETS.upload(new File([blob], f.name.replace(/\.[a-z0-9]+$/i, '') + (o.type === 'image/png' ? '.png' : '.jpg'), {type: blob.type})); if (a && a.id) { cb('/_blob/' + a.id); return; } } catch (e) {}
      }
      if (data.length > 250000) { toast('La imagen es muy pesada. Probá con una más chica.'); return; }
      cb(data);
    } catch (e) { toast('No se pudo leer la imagen'); }
  });
  inp.click();
}
