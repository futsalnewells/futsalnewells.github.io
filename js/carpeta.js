'use strict';
/* ===== CARPETA: el historial, la carpeta a medida de cada empresa y su PDF =====
   Las páginas usan el diseño de la carpeta estándar del 7/12 (css/carpeta-doc.css y js/carpeta-base.js, generados). */
const COPT = [
  ['precios', 'Mostrar los precios', 'El presupuesto de cada propuesta y, si los sumás, el de cada nivel.'],
  ['completa', 'Carpeta completa', 'Historia, presente, comunidad, el legado y cómo cuidamos a cada sponsor.'],
  ['todos', 'Todos los espacios', 'La ropa y el estadio completos, por si quiere sumar algo.'],
  ['niveles', 'Niveles de patrocinio', 'De Messi a Zanabria.'],
  ['redes', 'Redes sociales', 'Formatos del Instagram del futsal donde puede aparecer su marca.'],
  ['familias', 'Familias e hinchas', 'Isaac, Claudio y el abono.']
];
const carOf = id => S.carps.find(c => c.id === id);
const CUR = () => UI.carp ? carOf(UI.carp) : null;
const copt = (c, k) => k === 'completa' ? !c.opt.corta : !!c.opt[k];
const cesc = v => esc(v == null ? '' : String(v));
const spOrd = sid => { const i = S.spaces.findIndex(x => x.id === sid); return i < 0 ? 999 : i; };
const propIts = p => Object.entries(p.items || {}).filter(([sid, n]) => SP[sid] && n > 0).sort((a, b) => spOrd(a[0]) - spOrd(b[0]));
const isFamC = c => c.props.length > 0 && c.props.every(p => { const L = niv(p.lvl); return !!(L && L.fam); });
const perOf = p => p.lvl === 'abono' ? 'semestre' : 'mes';
const carFile = c => ('Carpeta futsal Newells' + (c.emp ? ' - ' + c.emp : '')).replace(/[^\p{L}\p{N} ._-]+/gu, '').replace(/\s+/g, ' ').trim().slice(0, 90) + '.pdf';
function preciosTxt(c) {
  const n = c.props.length, base = n ? `${n} ${n === 1 ? 'propuesta' : 'propuestas'}` : 'Carpeta estándar';
  const pr = c.props.map(p => p.precio).filter(v => v > 0);
  if (!pr.length) return base;
  const lo = Math.min(...pr), hi = Math.max(...pr);
  return `${base} · ${lo === hi ? money(lo) : money(lo) + ' a ' + money(hi)} por mes`;
}
function addQuien(q) { if (q && !S.collabs.some(x => deacc(x.name) === deacc(q))) S.collabs.push({id: uid('c'), name: q, phone: '', email: '', com: {}}); }

/* ---------- logos de la empresa en la carpeta ----------
   Siempre sin fondo, también los que se subieron antes de que el tablero los limpiara.
   Si sobre el color de atrás no se distinguen, van en blanco. Se preparan una vez y se recuerdan. */
const CLOGO = new Map();
function logoOnBg(src, bg) {
  return new Promise(ok => {
    const im = new Image();
    im.onload = () => {
      try {
        const w = im.naturalWidth, h = im.naturalHeight, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        const g = cv.getContext('2d', {willReadFrequently: true}); g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, w, h), p = d.data; let r = 0, gg = 0, b = 0, n = 0;
        for (let i = 0; i < p.length; i += 16) { const a = p[i + 3] / 255; if (a > 0.5) { r += p[i] * a; gg += p[i + 1] * a; b += p[i + 2] * a; n += a; } }
        if (!n) { ok(src); return; }
        const L = relLum([r / n, gg / n, b / n]), B = relLum(hexRgb(bg)), cr = (Math.max(L, B) + 0.05) / (Math.min(L, B) + 0.05);
        if (cr >= 2.2) { ok(src); return; }
        const v = B < 0.4 ? 255 : 18;
        for (let i = 0; i < p.length; i += 4) { p[i] = v; p[i + 1] = v; p[i + 2] = v; }
        g.putImageData(d, 0, 0); ok(cv.toDataURL('image/png'));
      } catch (e) { ok(src); }
    };
    im.onerror = () => ok(src);
    im.src = src;
  });
}
function carLogo(src, bg) {
  if (!src) return '';
  const k = (bg || '') + '|' + src; let e = CLOGO.get(k);
  if (!e) {
    e = {v: ''}; CLOGO.set(k, e);
    e.p = cleanLogo(src).then(v => bg ? logoOnBg(v, bg) : v).then(v => { e.v = v || src; }, () => { e.v = src; })
      .then(() => { if (UI.tab === 'carpeta') renderCar(); });
  }
  return e.v;
}
const LOGO_BG = {portada: '#D81F26', caja: '#121212'};
async function carLogosReady(c) {
  if (!c || !c.logo) return;
  carLogo(c.logo, LOGO_BG.portada); carLogo(c.logo, LOGO_BG.caja); carLogo(c.logo);
  await Promise.all([...CLOGO.values()].map(e => e.p).filter(Boolean));
  await logoReady(carLogo(c.logo));
}

/* ---------- páginas ---------- */
const cpie = (i, N) => `<div class="pie"><div class="izq">${CAR_LEMA}<span>Futsal de Newell's Old Boys</span></div><span>${i} / ${N}</span></div>`;
const clubLogo = k => (S.clogo && S.clogo[k]) || (k === 'nob' ? S.crest || '' : '');
function cClub(k, alt) { const v = clubLogo(k); return v ? `<figure class="logo set"><img src="${cesc(v)}" alt="${alt}"></figure>` : ''; }
function pgPortada(c) {
  const lg = carLogo(c.logo, LOGO_BG.portada);
  const para = c.emp ? `<div class="para"><span>Preparada para</span>${c.logo ? `<i>${lg ? `<img src="${cesc(lg)}" alt="${cesc(c.emp)}">` : ''}</i>` : `<b>${cesc(c.emp)}</b>`}</div>` : '';
  return `<section class="page p1" aria-label="Portada"><div class="foto"><img src="${CAR_IMG.portada}" alt="El Claudio Newell lleno durante un partido de futsal"></div>
<div class="roja"><div class="logos">${cClub('nob', "Escudo de Newell's Old Boys")}${cClub('afa', 'Logo de AFA')}</div>
<div class="tit${para ? ' conpara' : ''}"><h1>${isFamC(c) ? 'Tu familia' : 'Tu marca'}, en el Templo del Futsal</h1><p class="anio">Propuesta comercial 2027</p>${para}</div></div>
<div class="lema-portada" aria-label="Más juntos que nunca"><span class="r">Más juntos</span><span class="n">que nunca</span></div></section>`;
}
const PPMAX = 8;
function pgProp(c, p, i, n) {
  const its = propIts(p), L = niv(p.lvl), auto = /^propuesta\s*\d*$/i.test((p.name || '').trim());
  const title = auto ? (L ? 'Nivel ' + L.n : 'Tu marca en el Templo') : p.name;
  const kick = (n > 1 ? `Propuesta ${i + 1} de ${n}` : 'Nuestra propuesta') + (L && !title.includes(L.n) ? ' · Nivel ' + L.n : '');
  const chunks = []; for (let k = 0; k < its.length; k += PPMAX) chunks.push(its.slice(k, k + PPMAX));
  const showP = c.opt.precios && p.precio > 0;
  return chunks.map((ch, j) => {
    const g = ch.length <= 4 ? ch.length || 1 : 8;
    const cards = ch.map(([sid, q]) => { const src = photoSrc(sid); return `<div class="esp">${src ? `<img src="${cesc(src)}" alt="">` : '<div class="noimg"></div>'}<h4>${cesc(mName(sid))}${q > 1 ? ` <em>× ${q}</em>` : ''}</h4><p>${cesc(mDet(sid))}</p></div>`; }).join('');
    const box = j === chunks.length - 1
      ? `<aside class="pbox">${c.logo ? `<i class="plg">${carLogo(c.logo, LOGO_BG.caja) ? `<img src="${cesc(carLogo(c.logo, LOGO_BG.caja))}" alt="${cesc(c.emp)}">` : ''}</i>` : ''}<span class="k">Incluye</span><ul>${its.map(([sid, q]) => `<li>${q > 1 ? q + ' × ' : ''}${cesc(mName(sid))}</li>`).join('')}</ul>${showP ? `<div class="pr"><span class="k">Inversión</span><b>${money(p.precio)}</b><small>por ${perOf(p)} · temporada 2027</small></div>` : ''}</aside>`
      : '<aside class="pbox sig"><span class="k">Sigue en la página siguiente</span></aside>';
    return `<section class="page pp" aria-label="${cesc(title)}"><div class="pad"><p class="kick">${cesc(kick)}</p><h2 class="t1">${cesc(title)}</h2>${c.emp ? `<p class="sub2">Para ${cesc(c.emp)}</p>` : ''}<div class="ppw"><div class="ppg g${g}">${cards}</div>${box}</div></div></section>`;
  });
}
const CNIV = [
  ['messi', 'r0', 'Main sponsor', 'Pecho de la camiseta AFA', 'Un cartel lateral de cámara', 12, 'Exclusivo'],
  ['maradona', 'r1', 'La espalda de la camiseta', 'Espalda alta o espalda baja', 'Un cartel lateral de cámara', 9, 'Cupo limitado'],
  ['bielsa', 'r3', 'Mangas y frente', 'Manga o frente superior', 'Un cartel lateral de cámara', 7, 'Cupo limitado'],
  ['martino', 'r5', 'Short, entrenamiento y banco', 'Short, camiseta de entrenamiento o pechera de suplentes', 'Un cartel en el estadio', 5, 'Cupo limitado'],
  ['zanabria', 'e3', 'Presencia en el Templo', '', 'Un cartel en el estadio', 3, 'Cupo limitado']];
function pgNiveles(c) {
  const R = CAR_IMG.ropa, E = CAR_IMG.estadio, im = {r0: R[0], r1: R[1], r3: R[3], r5: R[5], e3: E[3]}, P = c.opt.precios;
  return `<section class="page p9" aria-label="Niveles de patrocinio"><div class="pad"><h2 class="t1">Niveles de patrocinio</h2><p class="sub2">Llevan nombres de leyendas leprosas. Cada nivel incluye un cartel en el estadio.</p><div class="niveles">${CNIV.map(([id, k, rol, ropa, est, bw, cupo]) => { const L = niv(id); return `<div class="niv" style="--bw:${bw}px"><img src="${im[k]}" alt=""><h3>${cesc(L ? L.n : id)}</h3><p class="rol">${rol}</p><span class="cupo">${cupo}</span><dl><div><dt>En la ropa</dt><dd${ropa ? '' : ' class="no"'}>${ropa || 'Sin indumentaria'}</dd></div><div><dt>En el estadio</dt><dd>${est}</dd></div></dl>${P && L ? `<p class="npr">${money(L.obj)}<small>por mes</small></p>` : ''}</div>`; }).join('')}</div>${P ? '' : '<p class="nota2">¿Querés sumar más carteles o presencia en redes? Lo armamos a medida de tu marca.</p>'}</div></section>`;
}
function pgFamilias(c) {
  const F = CAR_IMG.fams, pr = (id, per) => { const L = niv(id); return c.opt.precios && L ? `<p class="npr">${money(L.obj)}<small>por ${per}</small></p>` : ''; };
  return `<section class="page p10" aria-label="Para familias e hinchas"><div class="pad"><h2 class="t1">Para familias e hinchas</h2><p class="sub2">No hace falta una empresa para sostener al futsal. Los niveles para familias llevan los nombres de Isaac y Claudio Newell, la familia que le dio nombre al club.</p><div class="fams">
<div><img src="${F[0]}" alt=""><h3>Isaac</h3><p class="rol">Palco y bandera</p><p class="d">El nombre de tu familia en un palco del Claudio Newell, y su bandera en la tribuna.</p>${pr('isaac', 'mes')}</div>
<div><img src="${F[1]}" alt=""><h3>Claudio</h3><p class="rol">Bandera de la familia</p><p class="d">La bandera de tu familia en la tribuna, detrás de los arcos, partido tras partido.</p>${pr('claudio', 'mes')}</div>
<div><img src="${F[2]}" alt=""><h3>Abono</h3><p class="rol">Para cada hincha</p><p class="d">Todos los partidos de local de la Primera AFA durante el semestre.</p>${pr('abono', 'semestre')}</div></div></div></section>`;
}
/* redes: los tres formatos con ejemplos reales (y el logo de la empresa donde iría) */
function credImg(src, w, h, bw, bh, slot, logo, play) {
  const r = Math.min(bw / w, bh / h), W = Math.round(w * r), H = Math.round(h * r);
  const sl = slot && logo ? `<span class="cslot${lightLogo(logo) ? ' dk' : ''}" style="left:${(slot[0] * 100).toFixed(2)}%;top:${(slot[1] * 100).toFixed(2)}%;width:${(slot[2] * 100).toFixed(2)}%;height:${(slot[3] * 100).toFixed(2)}%"><img src="${cesc(logo)}" alt=""></span>` : '';
  return `<span class="cimg" style="width:${W}px;height:${H}px"><img src="${src}" alt="" style="width:${W}px;height:${H}px">${sl}${play ? '<i class="cplay"></i>' : ''}</span>`;
}
function pgRedes(c) {
  const L = carLogo(c.logo) || '', bw = 442, bh = 400;
  const col = (tag, t, d, imgs, cap) => `<div class="rcol"><div class="rbox">${imgs}</div><p class="rcp">${cap}</p><span class="rtg${tag === 'Básico' ? ' b' : ''}">${tag}</span><h3>${t}</h3><p class="d">${d}</p></div>`;
  return `<section class="page pr8" aria-label="Redes sociales"><div class="pad"><h2 class="t1">Tu marca en nuestras redes</h2><p class="sub2">Tres formatos para el Instagram y la X del futsal de Newell's (@futsalnewells), con ejemplos reales del club.</p><div class="r3">
${col('Básico', 'Publicación compartida', 'Tu logo junto al de los demás sponsors, en las placas de la previa y del resultado. Una por semana.', credImg('img/redes/b3.webp', 637, 850, bw, bh), 'Real · convocados, 2026')}
${col('Exclusivo', 'Diseño exclusivo', 'Una pieza solo para tu marca: los convocados, la figura del partido o una presentación. Cada quince días o una vez por mes.', credImg('img/redes/e1.webp', 637, 850, bw, bh, [0.471, 0.9212, 0.4914, 0.0635], L), L ? 'Así quedaría con tu marca' : 'Así quedaría: los convocados presentados por tu marca')}
${col('Exclusivo', 'Video exclusivo', 'Tu marca en el video del partido, junto al marcador. Uno por mes.', credImg('img/redes/v1.webp', 800, 450, bw, bh / 2 - 4, null, '', true) + credImg('img/redes/v2.webp', 800, 450, bw, bh / 2 - 4, [0.4625, 0.0378, 0.1725, 0.0978], L, true), 'Arriba, real: Plenit junto al marcador, 2019. Abajo, con tu marca')}
</div></div></section>`;
}
function pgCierre(c) {
  const h = CAR_PG.cierre;
  return c.quien ? h.replace('Respondé a quien te acercó esta carpeta.', `Escribile a ${cesc(c.quien)}, que te acercó esta carpeta.`) : h;
}
function carPages(c) {
  const P = [pgPortada(c)];
  if (!c.opt.corta) ['historia', 'presente', 'comunidad', 'grande', 'cuida'].forEach(k => P.push(CAR_PG[k]));
  const ps = c.props.filter(p => propIts(p).length);
  ps.forEach((p, i) => P.push(...pgProp(c, p, i, ps.length)));
  if (c.opt.todos) P.push(CAR_PG.ropa, CAR_PG.estadio);
  if (c.opt.niveles) P.push(pgNiveles(c));
  if (c.opt.redes) P.push(pgRedes(c));
  if (c.opt.familias) P.push(pgFamilias(c));
  P.push(pgCierre(c));
  const N = P.length;
  return P.map((h, i) => i === 0 || i === N - 1 || h.includes('class="pie"') ? h : h.replace(/<\/section>\s*$/, cpie(i + 1, N) + '</section>'));
}

/* ---------- pantalla ---------- */
function cRow(c) {
  return `<div class="crow panel"><button class="cmain" data-act="copen" data-id="${c.id}">${c.logo ? `<img class="clg${lightLogo(carLogo(c.logo) || c.logo) ? ' dk' : ''}" src="${cesc(carLogo(c.logo) || c.logo)}" alt="">` : `<span class="clg ini" aria-hidden="true">${cesc(initials(c.emp || '?'))}</span>`}<span class="cn"><b>${cesc(c.emp || 'Sin nombre')}${c.src === 'invitado' && !c.leido ? ' <em class="cunread">No leído</em>' : ''}</b><small>${c.src === 'invitado' ? 'Pedida por la app' + (c.contacto ? ' · ' + cesc([c.contacto.mail, c.contacto.wa].filter(Boolean).join(' · ')) : '') : cesc(preciosTxt(c))}</small></span><span class="cq">${c.quien ? 'La acerca ' + cesc(c.quien) : ''}<small>${fdate(c.ts)}</small></span></button><button class="btn sm" data-act="cpdf" data-id="${c.id}">Descargar PDF</button></div>`;
}
function carListHTML() {
  return `<section class="ctop"><div><h2 class="ctit">Carpetas</h2><p class="hint">Las que armás en Espacios con <b>Avanzar</b> quedan guardadas acá. Abrí una para cambiarla o bajarla en PDF.</p></div><button class="btn red cnew" data-act="cnew"><span aria-hidden="true">+</span> Nueva carpeta</button></section>
${S.carps.some(c => c.src === 'invitado' && !c.leido) ? `<p class="cnew-note"><em class="cunread">${nf.format(S.carps.filter(c => c.src === 'invitado' && !c.leido).length)} sin leer</em> Propuestas pedidas desde la app por invitados.</p>` : ''}
${S.carps.length ? `<div class="clist">${S.carps.map(cRow).join('')}</div>` : '<div class="cempty panel"><b>Todavía no hay carpetas.</b><span>Tocá <b>Nueva carpeta</b>, o elegí espacios con la empresa en <b>Espacios</b> y después <b>Avanzar</b>.</span></div>'}`;
}
function cdz(act, v, label, k, rm) {
  return `<div class="cdzw"><button type="button" class="dz${v ? ' on' : ''}" data-act="${act}"${k ? ` data-k="${k}"` : ''}>${v ? `<img${lightLogo(v) ? ' class="dk"' : ''} src="${cesc(v)}" alt="">` : '<b aria-hidden="true">+</b>'}<span>${label}</span></button>${v && rm !== false ? `<button type="button" class="lnk" data-act="${act}x"${k ? ` data-k="${k}"` : ''}>Quitar</button>` : ''}</div>`;
}
function cPropHTML(p, i) {
  const its = propIts(p), L = niv(p.lvl), per = perOf(p);
  const opts = GROUPS.map(g => { const xs = S.spaces.filter(x => x.g === g); return xs.length ? `<optgroup label="${cesc(g)}">${xs.map(x => { const q = p.items[x.id] || 0, full = x.cap != null && q >= x.cap; return `<option value="${x.id}"${full ? ' disabled' : ''}>${cesc(mName(x.id))}</option>`; }).join('')}</optgroup>` : ''; }).join('');
  return `<div class="cpr">
<div class="cprh"><input class="cpn" data-in="cpname" data-i="${i}" value="${cesc(p.name)}" maxlength="40" aria-label="Nombre de la propuesta">${L ? `<span class="cnv">${cesc(L.n)}</span>` : ''}<button type="button" class="ib" data-act="cprdel" data-i="${i}" aria-label="Quitar ${cesc(p.name)}">×</button></div>
<ul class="cits">${its.map(([sid, q]) => { const src = photoSrc(sid); return `<li>${src ? `<img src="${cesc(src)}" alt="">` : '<i></i>'}<span>${cesc(mName(sid))}${q > 1 ? ` <em>× ${q}</em>` : ''}</span><button type="button" class="ib" data-act="citrm" data-i="${i}" data-sid="${sid}" aria-label="Sacar ${cesc(mName(sid))}">×</button></li>`; }).join('') || '<li class="none">Sin espacios todavía</li>'}</ul>
<div class="cpra"><select data-ch="citadd" data-i="${i}" aria-label="Sumar un espacio a ${cesc(p.name)}"><option value="">+ Sumar un espacio</option>${opts}</select><label class="mny" title="Presupuesto por ${per}"><i>$</i><input data-in="cprice" data-i="${i}" inputmode="numeric" value="${p.precio ? nf.format(p.precio) : ''}" placeholder="por ${per}" aria-label="Presupuesto por ${per} de ${cesc(p.name)}"></label></div></div>`;
}
function carEdHTML(c) {
  return `<section class="cedtop"><button class="btn ghost" data-act="cback">← Todas las carpetas</button><span class="fgap"></span><button class="btn ghost" data-act="cdup">Duplicar</button><button class="btn ghost danger" data-act="cdel">Borrar</button><button class="btn red" data-act="cpdf" data-id="${c.id}">Descargar PDF</button></section>
${c.src === 'invitado' && c.contacto ? `<div class="csol panel"><b>Propuesta pedida desde la app</b><span>${cesc(c.contacto.nombre || c.emp)}${c.contacto.mail ? ` · <a href="mailto:${cesc(c.contacto.mail)}">${cesc(c.contacto.mail)}</a>` : ''}${c.contacto.wa ? ` · <a href="https://wa.me/${cesc(c.contacto.wa.replace(/[^0-9]/g, ''))}" target="_blank" rel="noopener">WhatsApp ${cesc(c.contacto.wa)}</a>` : ''}</span><small>Mandale la carpeta en PDF por donde la pidió.</small></div>` : ''}
<div class="ced"><form class="cform panel" onsubmit="return false" aria-label="Datos de la carpeta">
<label class="fl">Empresa o familia<input data-in="cfld" data-k="emp" value="${cesc(c.emp)}" maxlength="80" placeholder="Va en la portada"></label>
<div class="fl"><span>Logo de la empresa</span>${cdz('clogo', c.logo, 'Logo')}</div>
<label class="fl">Quién la acerca<input data-in="cfld" data-k="quien" value="${cesc(c.quien)}" maxlength="40" list="dl-cq" autocomplete="off"><datalist id="dl-cq">${quienes().map(n => `<option value="${cesc(n)}">`).join('')}</datalist></label>
<h3 class="csec">Propuestas</h3>
${c.props.map(cPropHTML).join('') || '<p class="hint">Sin propuestas: la carpeta presenta al club y todos los espacios.</p>'}
<div class="cpra2"><button type="button" class="btn sm" data-act="cpradd">+ Otra propuesta</button><button type="button" class="btn sm ghost" data-act="cestadio">Rearmar en el estadio</button></div>
<h3 class="csec">Qué lleva la carpeta</h3>
<div class="copts">${COPT.map(([k, t, d]) => `<label class="copt"><input type="checkbox" data-ch="copt" data-k="${k}" ${copt(c, k) ? 'checked' : ''}><span><b>${t}</b><small>${d}</small></span></label>`).join('')}</div>
<h3 class="csec">Logos del club</h3>
<p class="hint">Van en la portada de todas las carpetas. Subilos en PNG, con fondo transparente.</p>
<div class="dzs">${cdz('cclub', clubLogo('nob'), "Escudo de Newell's", 'nob', !!S.clogo.nob)}${cdz('cclub', clubLogo('afa'), 'Logo de AFA', 'afa')}</div>
</form>
<section class="cprevw" aria-label="Vista previa de la carpeta"><div class="cprevh"><b>Así queda</b><span id="cpn"></span></div><div class="cprev cdoc" id="cprev"></div></section></div>`;
}
function carZoom() { const b = $('#cprev'); if (b && b.clientWidth) b.style.setProperty('--z', (b.clientWidth / 1600).toFixed(4)); }
function carPrev(c) {
  const b = $('#cprev'); if (!b) return;
  const pg = carPages(c);
  b.innerHTML = pg.map(h => `<div class="cpw">${h}</div>`).join('');
  carZoom();
  const n = $('#cpn'); if (n) n.textContent = `${pg.length} páginas`;
}
let CPT = 0;
function carPrevSoon(c) { clearTimeout(CPT); CPT = setTimeout(() => carPrev(c), 350); }
addEventListener('resize', () => { if (UI.tab === 'carpeta') carZoom(); });
function renderCar() {
  const v = $('#v-carpeta'); if (!v) return;
  if (typeof renderHead === 'function') renderHead();
  const c = CUR();
  if (!c) { UI.carp = null; v.innerHTML = carListHTML(); return; }
  v.innerHTML = carEdHTML(c); carPrev(c);
}
RENDER.carpeta = renderCar;

/* ---------- acciones ---------- */
ACT.copen = el => { UI.carp = el.dataset.id; const c = carOf(UI.carp); if (c && c.src === 'invitado' && !c.leido) { c.leido = true; save(); } renderCar(); scrollTo(0, 0); };
ACT.cback = () => { UI.carp = null; renderCar(); scrollTo(0, 0); };
ACT.cdup = () => { const c = CUR(); if (!c) return; snap(); const d = JSON.parse(JSON.stringify(c)); d.id = uid('k'); d.ts = Date.now(); S.carps.unshift(d); UI.carp = d.id; save(); renderCar(); toast('Hiciste una copia de la carpeta'); };
ACT.cdel = () => { const c = CUR(); if (!c) return; snap(); S.carps = S.carps.filter(x => x !== c); UI.carp = null; save(); renderCar(); toast(`Borraste la carpeta de ${c.emp || 'sin nombre'}`, 'Deshacer', undo); };
ACT.cpdf = el => { const c = carOf(el.dataset.id) || CUR(); if (c) carPdf(c, el); };
INP.cfld = el => { const c = CUR(); if (!c) return; c[el.dataset.k] = el.value.slice(0, +el.getAttribute('maxlength') || 80); save(); carPrevSoon(c); };
INP.cpname = el => { const c = CUR(), p = c && c.props[+el.dataset.i]; if (!p) return; p.name = el.value.slice(0, 40); save(); carPrevSoon(c); };
INP.cprice = (el, e) => { INP.mnyfmt(el, e); const c = CUR(), p = c && c.props[+el.dataset.i]; if (!p) return; p.precio = Math.max(0, Math.round(num(el.value))); save(); carPrevSoon(c); };
CHG.copt = el => { const c = CUR(); if (!c) return; const k = el.dataset.k; if (k === 'completa') c.opt.corta = !el.checked; else c.opt[k] = el.checked; save(); carPrev(c); };
CHG.citadd = el => {
  const c = CUR(), p = c && c.props[+el.dataset.i], sid = el.value; el.value = '';
  if (!p || !SP[sid]) return;
  const cap = SP[sid].cap; if (cap != null && (p.items[sid] || 0) >= cap) { toast('No hay más lugares de ese espacio'); return; }
  snap(); p.items[sid] = (p.items[sid] || 0) + 1; p.lvl = nivDe(p.items); save(); renderCar();
};
ACT.citrm = el => { const c = CUR(), p = c && c.props[+el.dataset.i], sid = el.dataset.sid; if (!p || !p.items[sid]) return; snap(); if (p.items[sid] > 1) p.items[sid]--; else delete p.items[sid]; p.lvl = nivDe(p.items); save(); renderCar(); toast(`Sacaste ${mName(sid)}`, 'Deshacer', undo); };
ACT.cprdel = el => { const c = CUR(), i = +el.dataset.i; if (!c || !c.props[i]) return; snap(); const n = c.props[i].name; c.props.splice(i, 1); save(); renderCar(); toast(`Quitaste ${n}`, 'Deshacer', undo); };
ACT.cpradd = () => { const c = CUR(); if (!c) return; if (c.props.length >= 8) { toast('Hasta 8 propuestas por carpeta'); return; } snap(); c.props.push({name: 'Propuesta ' + (c.props.length + 1), items: {}, precio: 0, lvl: ''}); save(); renderCar(); };
ACT.clogo = () => { const c = CUR(); if (!c) return; pickImage({max: 640, type: 'image/png', logo: true}, ref => { snap(); c.logo = ref; save(); renderCar(); }); };
ACT.clogox = () => { const c = CUR(); if (!c || !c.logo) return; snap(); c.logo = ''; save(); renderCar(); };
ACT.cclub = el => { const k = el.dataset.k; pickImage({max: 480, type: 'image/png'}, ref => { snap(); S.clogo[k] = ref; save(); renderCar(); }); };
ACT.cclubx = el => { snap(); S.clogo[el.dataset.k] = ''; save(); renderCar(); };

/* nueva carpeta */
ACT.cnew = () => {
  openModal(`<div class="mh"><h3>Nueva carpeta</h3><button class="x" data-act="closeModal" aria-label="Cerrar">×</button></div>
<form class="mb cnf" onsubmit="return false">
<label class="fl">Empresa o familia<input name="emp" maxlength="80" placeholder="Va en la portada" required></label>
<fieldset class="cnk"><legend>¿Qué le vas a ofrecer?</legend>
<label class="cnr"><input type="radio" name="k" value="niv" checked><span><b>Uno o más niveles</b><small>Cada nivel va como una propuesta, con su precio sugerido.</small></span></label>
<div class="cnl" role="group" aria-label="Niveles">${S.niv.map(L => `<label><input type="checkbox" name="lv" value="${L.id}" data-ch="cnlv"><span>${cesc(L.n)}</span></label>`).join('')}</div>
<label class="cnr"><input type="radio" name="k" value="est"><span><b>Elegir los espacios con la empresa</b><small>Se abre Espacios para armar las propuestas en el estadio.</small></span></label>
<label class="cnr"><input type="radio" name="k" value="std"><span><b>La carpeta estándar</b><small>El club, todos los espacios y los niveles, sin precios.</small></span></label>
</fieldset>
<label class="fl">Quién la acerca<input name="quien" maxlength="40" list="dl-cq2" value="${cesc((ME && ME.name) || '')}" autocomplete="off"><datalist id="dl-cq2">${quienes().map(n => `<option value="${cesc(n)}">`).join('')}</datalist></label>
<div class="mf"><span class="fgap"></span><button type="button" class="btn" data-act="closeModal">Cancelar</button><button type="submit" class="btn red" data-act="cnewgo">Armar la carpeta</button></div></form>`, 'wide');
};
CHG.cnlv = el => { const r = el.form && el.form.querySelector('input[name=k][value=niv]'); if (r && el.checked) r.checked = true; };
ACT.cnewgo = () => {
  const f = $('.cnf'); if (!f) return;
  const emp = f.emp.value.trim().slice(0, 80), quien = f.quien.value.trim().slice(0, 40), k = (f.querySelector('input[name=k]:checked') || {}).value;
  if (!emp) { f.emp.focus(); toast('Poné el nombre de la empresa o la familia'); return; }
  if (k === 'est') {
    snap(); if (UI.dealEdit) endDealEdit(); if (UI.carpEdit) endCarpEdit();
    S.props = [{id: uid('p'), name: 'Propuesta 1', items: {}, pins: {}}];
    S.pemp = {name: emp, logo: '', cartel: '', did: ''}; addQuien(quien);
    closeModal(); save(); UI.drawer = true; UI.spc = 'estadio'; setTab('espacios', true);
    toast('Tocá los espacios que le interesan y después Avanzar'); return;
  }
  let props = [], opt;
  if (k === 'niv') {
    const lv = [...f.querySelectorAll('input[name=lv]:checked')].map(x => x.value).filter(id => niv(id));
    if (!lv.length) { toast('Marcá al menos un nivel'); return; }
    const un = spaceUnits(), sinLugar = [];
    props = lv.map(id => {
      const L = niv(id); let it = nivItems(L, 1, un);
      if (!Object.keys(it).length) { sinLugar.push(L.n); it = {}; (L.opts || []).forEach(part => { const sid = sidOfRole(part[0]); if (sid) it[sid] = 1; }); }
      return {name: 'Nivel ' + L.n, items: it, precio: L.obj, lvl: id};
    });
    opt = {precios: true, corta: false, todos: false, niveles: false, redes: false, familias: false};
    if (sinLugar.length) setTimeout(() => toast(`${sinLugar.join(' y ')}: no quedan lugares libres, igual va en la carpeta`), 400);
  } else opt = {precios: false, corta: false, todos: true, niveles: true, redes: false, familias: true};
  snap();
  const c = {id: uid('k'), ts: Date.now(), emp, logo: '', quien, did: '', props, opt};
  S.carps.unshift(c); addQuien(quien);
  closeModal(); save(); UI.carp = c.id; renderCar(); scrollTo(0, 0); toast('Carpeta armada');
};

/* rearmar las propuestas de una carpeta en el estadio: al tocar Avanzar se actualiza la misma carpeta */
ACT.cestadio = () => {
  const c = CUR(); if (!c) return;
  if (UI.dealEdit) endDealEdit();
  if (!UI.carpEdit) UI.propBackup = {props: S.props, pemp: S.pemp};
  const un = spaceUnits(), fuera = [];
  S.props = (c.props.length ? c.props : [{name: 'Propuesta 1', items: {}}]).map(p => {
    const pins = {};
    Object.entries(p.items || {}).forEach(([sid, n]) => {
      if (!SP[sid]) return;
      const a = un[sid] || [], own = k => c.did && a[k].deal === c.did;
      const ks = a.map((u, k) => u.st === 'av' || own(k) ? k : -1).filter(k => k >= 0).sort((x, y) => own(y) - own(x)).slice(0, n);
      if (SP[sid].cap == null) for (let k = a.length; ks.length < n; k++) ks.push(k);
      if (ks.length) pins[sid] = ks;
      if (ks.length < n) fuera.push(mName(sid));
    });
    return {id: uid('p'), name: p.name, items: Object.fromEntries(Object.entries(pins).map(([s, ks]) => [s, ks.length])), pins};
  });
  S.pemp = {name: c.emp, logo: c.logo, cartel: (S.pemp && S.pemp.cartel) || '', did: c.did};
  UI.carpEdit = c.id; UI.drawer = true; UI.spc = 'estadio'; setTab('espacios', true);
  if (fuera.length) toast(`Ya no están libres: ${[...new Set(fuera)].join(', ')}`);
};
function endCarpEdit() { const b = UI.propBackup; if (b) { S.props = b.props; S.pemp = b.pemp; } UI.propBackup = null; UI.carpEdit = null; }
ACT.cecancel = () => { const id = UI.carpEdit; endCarpEdit(); save(); UI.carp = id; setTab('carpeta', true); };

/* ---------- PDF: cada página a 1600 x 900 ---------- */
async function carPdf(c, btn) {
  if (PDFBUSY) return; PDFBUSY = true;
  const lab = btn && btn.textContent, set = t => { if (btn) btn.textContent = t; };
  if (btn) btn.disabled = true; set('Preparando el PDF…');
  const host = document.createElement('div'); host.className = 'pdfhost cdoc'; host.setAttribute('aria-hidden', 'true'); document.body.appendChild(host);
  try {
    const {h2c, J} = await pdfLibs(); if (!h2c || !J) throw new Error('libs');
    try { await Promise.all([...['700', '800', '900'].map(w => document.fonts.load(`${w} 60px "Big Shoulders Display"`)), ...['400', '500', '600', '700'].map(w => document.fonts.load(`${w} 20px Barlow`))]); await document.fonts.ready; } catch (e) {}
    await carLogosReady(c);
    const pages = carPages(c), doc = new J({orientation: 'landscape', unit: 'pt', format: [960, 540], compress: true});
    for (let i = 0; i < pages.length; i++) {
      set(`Armando el PDF… ${i + 1} de ${pages.length}`);
      host.innerHTML = pages[i];
      const el = host.querySelector('.page');
      await cropImgs(host);
      const cv = await h2c(el, {scale: 1.2, backgroundColor: '#000000', useCORS: true, logging: false, width: 1600, height: 900, windowWidth: 1700, windowHeight: 1000, scrollX: 0, scrollY: 0});
      if (i) doc.addPage([960, 540], 'landscape');
      doc.addImage(cv.toDataURL('image/jpeg', 0.88), 'JPEG', 0, 0, 960, 540, undefined, 'FAST');
    }
    set('Guardando…');
    const name = carFile(c), r = await saveBlob(name, doc.output('blob'));
    toast(r === 'saved' ? 'PDF listo: ' + name : r === 'declined' ? 'No se guardó el PDF' : r === 'busy' ? 'Hay una descarga esperando confirmación' : r === 'host' ? 'Esta app no deja guardar archivos: abrila en el navegador o la compu' : 'No se pudo guardar el PDF');
  } catch (e) { console.error(e); toast('No se pudo armar el PDF. Revisá la conexión e intentá de nuevo.'); }
  finally { host.remove(); if (btn) { btn.disabled = false; btn.textContent = lab; } PDFBUSY = false; }
}
