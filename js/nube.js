'use strict';
/* ===== Nube: la app compartida del equipo (GitHub Pages + Firebase, plan gratuito Spark) =====
   Cada persona entra con su cuenta de Google. Entran quien administra y los Gmail que habilite en "Personas con acceso".
   Los datos se guardan por partes (plan, marca, empresas, carpetas, fotos, actividad) para que varias personas carguen
   a la vez sin pisarse: cada empresa y cada carpeta es un documento propio. Cada documento guarda su contenido como texto (j). */
(function () {
  const CFG = window.FIREBASE_CONFIG || null;
  const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
  const N = window.NUBE = {on: false, ready: false, owner: false, members: {}, empty: false};
  let db = null, auth = null, last = null, pushT = 0, pushing = false, pushAgain = false, unsub = [], got = {}, buf = {}, typingQ = false;
  const J = o => JSON.stringify(o === undefined ? null : o);
  const PLAN = ['v', 'target', 'conc', 'opt', 'concEd', 'spaces', 'mec', 'pat', 'niv'];
  const MARCA = ['crest', 'clogo'];
  const pick = (s, ks) => Object.fromEntries(ks.map(k => [k, s[k] === undefined ? null : s[k]]));
  const byId = a => Object.fromEntries((a || []).map(x => [x.id, J(x)]));
  const snapOf = s => ({plan: J(pick(s, PLAN)), marca: J(pick(s, MARCA)), col: byId(s.collabs), deal: byId(s.deals), carp: byId(s.carps), log: new Set((s.log || []).map(x => x.ts + '|' + x.txt))});
  const emptySnap = () => ({plan: '', marca: '', col: {}, deal: {}, carp: {}, log: new Set()});
  const clean = o => JSON.parse(JSON.stringify(o));
  const mail = u => String((u && u.email) || '').trim().toLowerCase();
  const hhmm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const unj = d => { if (!d) return null; if (typeof d.j === 'string') { try { return JSON.parse(d.j); } catch (e) { return null; } } return null; };
  const KEYS = ['plan', 'marca', 'col', 'deal', 'carp', 'log', 'fotos', 'pub', 'sol'];

  /* --- pantalla de entrada --- */
  function gate(html) { const g = document.getElementById('gate'); if (!g) return; g.hidden = !html; if (html) g.querySelector('.gbox').innerHTML = html; }
  const brand = `<div class="glogo"><span></span></div><h2>Ingresos del futsal 2027</h2>`;
  const loginHTML = () => `${brand}<p>Entrá con tu cuenta de Google para ver cómo vamos y cargar los avances del equipo.</p><button class="btn red gbtn" data-act="glogin">Entrar con Google</button><p class="hint">Entran los Gmail que habilitó quien administra la app.</p><div class="gor"><span>o</span></div><button class="btn gbtn" data-act="gguest">Entrar como invitado</button><p class="hint">Mirá los espacios en el estadio, armá tu propuesta y un comercial se contacta con vos.</p>`;
  const waitHTML = t => `${brand}<p class="hint">${esc(t)}</p>`;
  const noAccessHTML = e => `${brand}<p>Entraste como <b>${esc(e)}</b>, que todavía no tiene acceso.</p><p class="hint">Pedile a quien administra la app que te sume en <em>Personas con acceso</em> con ese Gmail.</p><button class="btn" data-act="glogout">Entrar con otra cuenta</button>`;
  function banner(t) { const b = document.getElementById('nbanner'); if (!b) return; b.hidden = !t; b.textContent = t || ''; }
  function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.appendChild(s); }); }

  N.boot = async function () {
    if (!CFG) { banner('Modo de prueba: lo que cargues queda solo en este dispositivo. Falta conectar la base compartida.'); return; }
    gate(waitHTML('Conectando…'));
    try { for (const f of ['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-firestore-compat.js']) await loadScript(SDK + f); }
    catch (e) { gate(`${brand}<p>No se pudo conectar. Revisá internet y volvé a intentar.</p><button class="btn red" data-act="greload">Reintentar</button>`); return; }
    firebase.initializeApp(CFG);
    auth = firebase.auth(); db = firebase.firestore();
    auth.onAuthStateChanged(onUser);
    try { await auth.getRedirectResult(); } catch (e) { if (e && e.code !== 'auth/no-auth-event') gate(loginHTML()); }
  };
  ACT.greload = () => location.reload();
  ACT.glogin = async () => {
    const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({prompt: 'select_account'});
    try { await auth.signInWithPopup(p); }
    catch (e) { if (e && /popup|cancel/.test(e.code || '')) { try { await auth.signInWithRedirect(p); } catch (er) { toast('No se pudo abrir el inicio de sesión'); } } else toast('No se pudo entrar: ' + ((e && e.code) || 'error')); }
  };
  ACT.gguest = async () => { try { await auth.signInAnonymously(); } catch (e) { toast('No se pudo entrar como invitado'); } };
  ACT.glogout = async () => { closePop(); closeModal(); stop(); try { await auth.signOut(); } catch (e) {} location.reload(); };

  async function onUser(u) {
    stop();
    if (!u) { N.on = false; N.guest = false; GUEST = false; document.body.classList.remove('guest'); ME = null; userChip(null); gate(loginHTML()); return; }
    if (u.isAnonymous) { guestStart(u); return; }
    if (GUEST) { location.reload(); return; }
    const e = mail(u); N.email = e;
    let ok = false; N.owner = false;
    try { await db.collection('miembros').limit(1).get(); N.owner = true; ok = true; } catch (er) {}
    if (!ok) { try { ok = (await db.doc('miembros/' + e).get()).exists; } catch (er) { ok = false; } }
    if (!ok) { gate(noAccessHTML(e)); return; }
    N.user = u; N.on = true; N.ready = false; got = {}; buf = {}; last = null;
    gate(waitHTML('Cargando los datos del equipo…')); setSync('Conectando…'); userChip(u); listen();
  }
  function stop() { unsub.forEach(f => { try { f(); } catch (e) {} }); unsub = []; N.ready = false; clearTimeout(pushT); }

  /* --- escuchar los cambios del resto del equipo --- */
  function listen() {
    const sub = (q, key, fn) => unsub.push(q.onSnapshot(s => { if (s.metadata && s.metadata.hasPendingWrites) return; fn(s); got[key] = true; maybeReady(); }, () => { setSync('Sin permiso para leer los datos'); if (!N.ready) gate(noAccessHTML(mail(N.user))); }));
    const docs = qs => qs.docs.map(x => unj(x.data())).filter(Boolean);
    sub(db.doc('planes/main'), 'plan', sn => { N.empty = !sn.exists; const d = sn.exists ? unj(sn.data()) : null; if (!N.ready) { buf.plan = d; return; } if (d) applyRemote({plan: d}); });
    sub(db.doc('planes/marca'), 'marca', sn => { const d = sn.exists ? unj(sn.data()) : null; if (!N.ready) { buf.marca = d; return; } if (d) applyRemote({marca: d}); });
    sub(db.collection('colaboradores'), 'col', qs => { const a = docs(qs); if (!N.ready) { buf.col = a; return; } applyRemote({col: a}); });
    sub(db.collection('empresas'), 'deal', qs => { const a = docs(qs); if (!N.ready) { buf.deal = a; return; } applyRemote({deal: a}); });
    sub(db.collection('carpetas'), 'carp', qs => { const a = docs(qs); if (!N.ready) { buf.carp = a; return; } applyRemote({carp: a}); });
    sub(db.collection('actividad').orderBy('ts', 'desc').limit(60), 'log', qs => { const a = docs(qs); if (!N.ready) { buf.log = a; return; } applyRemote({log: a}); });
    sub(db.collection('fotos'), 'fotos', qs => { qs.docChanges().forEach(ch => { if (ch.type === 'removed') delete PH[ch.doc.id]; else PH[ch.doc.id] = ch.doc.data().url; }); const ids = qs.docs.map(x => x.id); if (!N.ready) { buf.fotos = ids; return; } applyRemote({fotos: ids}); });
    sub(db.doc('publico/espacios'), 'pub', sn => { N.lastPub = sn.exists ? String((sn.data() || {}).j || '') : ''; });
    sub(db.collection('solicitudes'), 'sol', qs => { N.solBuf = qs.docs.map(x => ({id: x.id, c: unj(x.data())})).filter(x => x.c); if (N.ready) takeSol(); });
    if (N.owner) unsub.push(db.collection('miembros').onSnapshot(qs => { N.members = Object.fromEntries(qs.docs.map(x => [x.id, x.data()])); const ul = document.getElementById('mlist'); if (ul) ul.outerHTML = listHTML(); }, () => {}));
  }
  function maybeReady() {
    if (N.ready || !KEYS.every(k => got[k])) return;
    N.ready = true; gate(null);
    if (N.empty) {
      last = emptySnap();
      if (N.owner) offerImport(); else banner('Todavía no se cargaron los datos del equipo. Esperá a que quien administra la app los suba.');
    } else { applyRemote(buf, true); }
    buf = {}; identify(); setSync('Guardado', true);
    takeSol();
    setTimeout(() => { if (N.ready && !N.empty && J(pubOf(S)) !== N.lastPub) N.touch(); }, 1500);
  }
  /* mezcla: lo que cambió acá y todavía no se subió se respeta; lo demás viene de la nube */
  function applyRemote(r, first) {
    const raw = clean(S), keepIds = {col: new Set(), deal: new Set(), carp: new Set()};
    if (r.plan) PLAN.forEach(k => { if (r.plan[k] !== undefined && r.plan[k] !== null) raw[k] = r.plan[k]; });
    if (r.marca) MARCA.forEach(k => { if (r.marca[k] !== undefined) raw[k] = r.marca[k]; });
    const merge = (field, key, arr) => {
      const loc = new Map((raw[field] || []).map(x => [x.id, x])), rem = new Map(arr.map(x => [x.id, x])), base = (!first && last) ? last[key] : null, out = [];
      rem.forEach((x, id) => { const l = loc.get(id); if (base && l && J(l) !== base[id]) { out.push(l); keepIds[key].add(id); } else out.push(x); });
      if (base) loc.forEach((l, id) => { if (!rem.has(id) && (!(id in base) || J(l) !== base[id])) { out.push(l); keepIds[key].add(id); } });
      raw[field] = out;
    };
    if (r.col) merge('collabs', 'col', r.col);
    if (r.deal) merge('deals', 'deal', r.deal);
    if (r.carp) { merge('carps', 'carp', r.carp); raw.carps.sort((a, b) => (b.ts || 0) - (a.ts || 0)); }
    if (r.log) raw.log = r.log;
    if (r.fotos) { const ids = new Set(r.fotos); raw.photos = raw.photos || {}; Object.keys(raw.photos).forEach(k => { if (raw.photos[k] === 'fb' && !ids.has(k)) delete raw.photos[k]; }); ids.forEach(k => { raw.photos[k] = 'fb'; }); }
    S = norm(raw); idx(); lsPut(KEY3, S);
    const now = snapOf(S);
    if (first || !last) last = now;
    else {
      if (r.plan) last.plan = now.plan;
      if (r.marca) last.marca = now.marca;
      ['col', 'deal', 'carp'].forEach(key => { if (!r[key]) return; const nb = {}; Object.entries(now[key]).forEach(([id, j]) => { nb[id] = keepIds[key].has(id) ? last[key][id] : j; }); Object.keys(last[key]).forEach(id => { if (keepIds[key].has(id) && !(id in nb)) nb[id] = last[key][id]; }); last[key] = nb; });
      if (r.log) last.log = now.log;
    }
    identify(); repaint();
  }
  const typing = () => { const a = document.activeElement; return !!(a && a !== document.body && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)); };
  function repaint() { if (typing()) { typingQ = true; return; } typingQ = false; closePop(); renderAll(); }
  document.addEventListener('focusout', () => setTimeout(() => { if (typingQ && !typing()) repaint(); }, 120));

  /* --- subir lo que cambió acá (en tandas, para no pasar el límite de cada envío) --- */
  N.touch = () => { if (!N.on || GUEST) return; clearTimeout(pushT); pushT = setTimeout(push, 500); setSync('Guardando…'); };
  async function push() {
    pushT = 0;
    if (!N.on || !N.ready || !last || (N.empty && !N.owner)) return;
    if (pushing) { pushAgain = true; return; }
    pushing = true;
    const cur = snapOf(S), ops = [], who = ME ? ME.name : '', now = Date.now();
    const put = (path, j) => ops.push({path, data: {j, ts: now, por: who}, n: j.length + 200});
    const del = path => ops.push({path, del: true, n: 100});
    if (cur.plan !== last.plan) put('planes/main', cur.plan);
    if (cur.marca !== last.marca) put('planes/marca', cur.marca);
    const diff = (key, coll) => { Object.entries(cur[key]).forEach(([id, j]) => { if (last[key][id] !== j) put(coll + '/' + id, j); }); Object.keys(last[key]).forEach(id => { if (!(id in cur[key])) del(coll + '/' + id); }); };
    diff('col', 'colaboradores'); diff('deal', 'empresas'); diff('carp', 'carpetas');
    const pj = J(pubOf(S)); if (pj !== N.lastPub) { ops.push({path: 'publico/espacios', data: {j: pj, ts: now}, n: pj.length + 100}); }
    const done = [...N.solDel].filter(id => id in cur.carp); done.forEach(id => del('solicitudes/' + id));
    (S.log || []).forEach(x => { const k = x.ts + '|' + x.txt; if (!last.log.has(k)) ops.push({path: 'actividad/' + (x.ts || now) + '-' + Math.random().toString(36).slice(2, 8), data: {j: J(x), ts: x.ts || now}, n: 300}); });
    try {
      if (ops.length) {
        let b = db.batch(), sz = 0, cnt = 0;
        for (const o of ops) {
          if (cnt && (sz + o.n > 6e6 || cnt >= 400)) { await b.commit(); b = db.batch(); sz = 0; cnt = 0; }
          if (o.del) b.delete(db.doc(o.path)); else b.set(db.doc(o.path), o.data);
          sz += o.n; cnt++;
        }
        if (cnt) await b.commit();
      }
      last = cur; N.empty = false; banner(''); setSync('Guardado · ' + hhmm(Date.now()), true);
      N.lastPub = pj; done.forEach(id => N.solDel.delete(id));
    } catch (e) { console.error(e); setSync('No se pudo guardar: revisá la conexión'); toast('No se pudo guardar el último cambio. Revisá la conexión.'); }
    pushing = false;
    if (pushAgain) { pushAgain = false; push(); }
  }
  addEventListener('beforeunload', e => { if (pushT || pushing) { if (pushT) push(); e.preventDefault(); e.returnValue = ''; } });

  /* --- fotos (y las carpetas de la versión anterior, por si quedó alguna) --- */
  N.saveFolder = async F => { try { await db.doc('carpetasViejas/' + F.id).set({j: J(F), ts: Date.now()}); return true; } catch (e) { return false; } };
  N.loadFolder = async id => { try { const sn = await db.doc('carpetasViejas/' + id).get(); return sn.exists ? unj(sn.data()) : null; } catch (e) { return null; } };
  N.delFolder = async id => { try { await db.doc('carpetasViejas/' + id).delete(); } catch (e) {} };
  N.setPhoto = async (sid, url) => { if (url.length > 900000) { toast('La foto es muy pesada'); return false; } try { await db.doc('fotos/' + sid).set({url, ts: Date.now(), por: ME ? ME.name : ''}); return true; } catch (e) { return false; } };
  N.delPhoto = async sid => { try { await db.doc('fotos/' + sid).delete(); } catch (e) {} };

  /* --- quién soy --- */
  function identify() {
    if (!N.user) return; const e = mail(N.user);
    const c = S.collabs.find(x => String(x.email || '').trim().toLowerCase() === e);
    const m = N.members[e];
    const nm = c ? c.name : (m && m.name) || String(N.user.displayName || e).split(' ')[0];
    ME = {id: c ? c.id : '', name: nm, email: e};
    const ch = document.getElementById('uchip'); if (ch) { ch.textContent = initials(nm); ch.title = nm + ' · ' + e; }
  }
  function userChip(u) {
    let ch = document.getElementById('uchip');
    if (!u) { if (ch) ch.remove(); return; }
    if (!ch) { ch = document.createElement('button'); ch.id = 'uchip'; ch.className = 'uchip'; ch.dataset.act = 'umenu'; ch.setAttribute('aria-label', 'Tu cuenta'); const t = document.querySelector('.tools'); if (t) t.appendChild(ch); }
    ch.textContent = initials(u.displayName || u.email);
  }
  ACT.umenu = el => {
    if (GUEST) { openPop(el, `<div class="umenu"><b>Invitado</b><small>Solo ves los espacios del estadio</small><button class="btn sm" data-act="glogout">Salir</button></div>`); return; }
    const e = mail(N.user);
    openPop(el, `<div class="umenu"><b>${esc(ME ? ME.name : '')}</b><small>${esc(e)}${N.owner ? ' · administra' : ''}</small>${N.owner ? '<button class="btn sm" data-act="members">Personas con acceso</button><button class="btn sm" data-act="nimport">Importar datos</button>' : ''}<button class="btn sm" data-act="nexport">Copiar respaldo</button><button class="btn sm ghost" data-act="glogout">Salir</button></div>`);
  };
  ACT.nexport = async () => { closePop(); const t = JSON.stringify(S); try { await navigator.clipboard.writeText(t); toast('Respaldo copiado: pegalo en un archivo para guardarlo'); } catch (e) { openModal(`<div class="mh"><h3>Respaldo</h3><button class="x" data-act="closeModal" aria-label="Cerrar">×</button></div><div class="mb"><textarea class="nimp" readonly rows="8">${esc(t)}</textarea></div>`); } };

  /* --- importar los datos del tablero (o un respaldo) --- */
  const impHTML = (tit, intro, extra) => `<div class="mh"><h3>${tit}</h3><button class="x" data-act="closeModal" aria-label="Cerrar">×</button></div><div class="mb"><p class="muted" style="margin:0 0 10px">${intro}</p><textarea class="nimp" id="nimp" rows="7" placeholder="Pegá acá el texto copiado"></textarea><p class="hint" id="nimpm" style="margin:8px 0 0"></p></div><div class="mf">${extra || '<button class="btn" data-act="closeModal">Cancelar</button>'}<button class="btn red" data-act="nimpGo">Importar</button></div>`;
  function offerImport() {
    openModal(impHTML('La base del equipo está vacía', 'Pegá el texto que copiaste del tablero (botón del celular, arriba a la derecha, <b>Pasar los datos a la app del equipo</b>). Así todos arrancan con la misma información.', '<button class="btn" data-act="nimpLocal">Empezar con el plan de ejemplo</button>'));
  }
  ACT.nimport = () => { closePop(); openModal(impHTML('Importar datos', 'Reemplaza los datos de todo el equipo (plan, niveles, empresas, carpetas, escudo, logos y fotos) por los que pegues.')); };
  ACT.nimpGo = async () => {
    const m = document.getElementById('nimpm'), ta = document.getElementById('nimp'); let d;
    try { d = JSON.parse(ta.value); } catch (e) { m.textContent = 'Eso no parece el texto copiado del tablero.'; m.classList.add('warn'); return; }
    if (!d || typeof d !== 'object' || !(Array.isArray(d.deals) || Array.isArray(d.niv) || Array.isArray(d.pat))) { m.textContent = 'Faltan datos: copiá de nuevo desde el tablero.'; m.classList.add('warn'); return; }
    m.classList.remove('warn'); m.textContent = 'Subiendo los datos…'; const bt = document.querySelector('[data-act=nimpGo]'); if (bt) bt.disabled = true;
    await replaceAll(d); closeModal(); toast('Datos importados para todo el equipo');
  };
  ACT.nimpLocal = async () => { await replaceAll(clean(S)); closeModal(); toast('Plan subido para todo el equipo'); };
  async function replaceAll(d) {
    const fotos = d.fotos && typeof d.fotos === 'object' ? d.fotos : {};
    delete d.fotos; delete d.app; delete d.exp;
    S = norm({...d, log: S.log}); idx(); lsPut(KEY3, S);
    const prev = last || emptySnap(); last = {plan: '', marca: '', col: prev.col, deal: prev.deal, carp: prev.carp, log: prev.log};
    S.log = [{ts: Date.now(), who: ME ? ME.name : '', txt: 'subió los datos del equipo'}].concat(S.log || []);
    N.empty = false; banner(''); identify(); renderAll();
    await push();
    let nf = 0;
    for (const [sid, url] of Object.entries(fotos)) {
      if (typeof url !== 'string' || !url.startsWith('data:image/') || url.length > 900000) continue;
      try { await db.doc('fotos/' + sid).set({url, ts: Date.now(), por: ME ? ME.name : ''}); PH[sid] = url; nf++; } catch (e) {}
    }
    if (nf) renderAll();
  }


  /* --- lo que ve un invitado: espacios y lugares tomados, sin nombres, logos ni precios --- */
  N.solDel = new Set();
  function pubOf(s) {
    const z = o => ({...o, val: 0, obj: 0, min: 0, price: 0});
    return {v: s.v, spaces: (s.spaces || []).map(x => ({...x, val: 0})), niv: (s.niv || []).map(L => ({...L, obj: 0, min: 0})), mec: (s.mec || []).map(z), pat: (s.pat || []).map(z), conc: s.conc, opt: s.opt, concEd: s.concEd, crest: s.crest || '',
      deals: (s.deals || []).filter(occupies).map(d => ({id: d.id, name: 'Reservado', lvl: d.lvl, prob: 'media', amount: 0, cant: d.cant, quien: '', items: d.items, pins: d.pins || {}, ts: d.ts, auto: d.auto, stage: d.stage === 3 ? 2 : d.stage}))};
  }
  /* las propuestas que mandan los invitados entran como carpetas sin leer */
  function takeSol() {
    if (GUEST || !N.ready || !N.solBuf) return;
    let n = 0, last1 = '';
    N.solBuf.forEach(({id, c}) => {
      if (S.carps.some(x => x.id === id)) { N.solDel.add(id); return; }
      const k = norm({carps: [{...c, id, src: 'invitado', leido: false}]}).carps[0]; if (!k) return;
      S.carps.unshift(k); N.solDel.add(id); n++; last1 = k.emp;
    });
    if (n) { idx(); renderAll(); toast(n === 1 ? `Llegó una propuesta de ${last1}: está en Carpeta` : `Llegaron ${n} propuestas nuevas: están en Carpeta`); }
    if (n || N.solDel.size) N.touch();
  }
  /* --- invitado --- */
  let guestUnsub = null;
  function guestBuild(pub) {
    const keep = (() => { try { return JSON.parse(localStorage.getItem('nob-futsal-invitado') || 'null') || {}; } catch (e) { return {}; } })();
    const cur = GUEST ? {props: S.props, pemp: S.pemp} : {props: keep.props, pemp: keep.pemp};
    S = norm({...pub, props: cur.props || [], pemp: cur.pemp || {name: '', logo: '', cartel: '', did: ''}, carps: [], collabs: [], log: [], photos: {}, clogo: {}});
    idx();
  }
  async function guestStart(u) {
    stop(); N.on = false; N.guest = true;
    ['avance', 'carpeta'].forEach(t => { const v = document.getElementById('v-' + t); if (v) v.innerHTML = ''; });
    gate(waitHTML('Cargando el estadio…'));
    guestUnsub = db.doc('publico/espacios').onSnapshot(sn => {
      const pub = sn.exists ? unj(sn.data()) : null;
      if (!pub) { gate(`${brand}<p>Todavía no hay espacios publicados para invitados.</p><p class="hint">Probá de nuevo en un rato.</p><button class="btn" data-act="glogout">Volver</button>`); return; }
      const first = !GUEST;
      guestBuild(pub); GUEST = true; ME = {id: '', name: 'Invitado', email: ''};
      document.body.classList.add('guest');
      const h = document.querySelector('.brand h1'); if (h) h.innerHTML = 'Tu marca en el futsal';
      userChip({displayName: 'Invitado'}); banner(''); setSync('');
      if (first) { gate(null); UI.drawer = null; setTab('espacios', true); } else if (UI.tab === 'espacios') refreshSpc(true);
    }, () => gate(`${brand}<p>No se pudo cargar el estadio. Revisá internet y volvé a intentar.</p><button class="btn red" data-act="greload">Reintentar</button>`));
    unsub.push(() => { if (guestUnsub) guestUnsub(); guestUnsub = null; });
  }
  N.guestAsk = () => {
    const ps = S.props.filter(P => propCount(P)); if (!ps.length) return;
    openModal(`<div class="mh"><h3>Enviá tu propuesta</h3><button class="x" data-act="closeModal" aria-label="Cerrar">×</button></div>
<form class="mb gform" onsubmit="return false"><p class="muted" style="margin:0 0 12px">Un comercial del futsal de Newell's se va a contactar con vos para pasarte la propuesta y los valores.</p>
<label class="fl">Empresa o familia <b class="req">*</b><input name="emp" value="${esc(S.pemp.name || '')}" maxlength="80" required autocomplete="organization"></label>
<label class="fl">Tu nombre<input name="nombre" maxlength="60" autocomplete="name"></label>
<label class="fl">Mail<input name="mail" type="email" inputmode="email" maxlength="120" autocomplete="email" placeholder="Para recibir la propuesta"></label>
<label class="fl">WhatsApp<input name="wa" type="tel" inputmode="tel" maxlength="40" autocomplete="tel" placeholder="Con característica, por ejemplo 341 555 1234"></label>
<p class="hint" id="gfm">Dejá al menos un mail o un WhatsApp.</p>
<div class="mf"><span class="fgap"></span><button type="button" class="btn" data-act="closeModal">Seguir armando</button><button type="submit" class="btn red" data-act="gsend">Enviar propuesta</button></div></form>`, 'wide');
  };
  ACT.gsend = async el => {
    const f = document.querySelector('.gform'); if (!f) return;
    const g = n => String(f.querySelector(`[name=${n}]`).value || '').trim(), m = document.getElementById('gfm');
    const emp = g('emp').slice(0, 80), nombre = g('nombre').slice(0, 60), mailv = g('mail').slice(0, 120), wa = g('wa').slice(0, 40);
    const bad = t => { if (m) { m.textContent = t; m.classList.add('warn'); } };
    if (!emp) { bad('Poné el nombre de la empresa o la familia.'); return; }
    if (!mailv && !wa) { bad('Dejá un mail o un WhatsApp para que te contacten.'); return; }
    if (mailv && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mailv)) { bad('Revisá el mail.'); return; }
    if (wa && wa.replace(/[^0-9]/g, '').length < 8) { bad('Revisá el WhatsApp.'); return; }
    const ps = S.props.filter(P => propCount(P));
    const c = {id: uid('k'), ts: Date.now(), emp, logo: S.pemp.logo || '', quien: '', did: '', props: ps.map(P => ({name: P.name, items: {...P.items}, precio: 0, lvl: nivDe(P.items)})),
      opt: {precios: false, redes: true, familias: false, corta: false, todos: false, niveles: false}, src: 'invitado', leido: false, contacto: {nombre, mail: mailv, wa}};
    let j = J(c); if (j.length > 440000) { c.logo = ''; j = J(c); }
    if (el) el.disabled = true; if (m) { m.classList.remove('warn'); m.textContent = 'Enviando…'; }
    try {
      await db.doc('solicitudes/' + c.id).set({j, ts: Date.now(), uid: auth.currentUser.uid, leido: false});
      S.props = []; S.pemp = {name: '', logo: '', cartel: '', did: ''}; UI.drawer = null; save(); renderAll();
      openModal(`<div class="mh"><h3>¡Listo, recibimos tu propuesta!</h3><button class="x" data-act="closeModal" aria-label="Cerrar">×</button></div><div class="mb"><p>Gracias, <b>${esc(nombre || emp)}</b>. Un comercial del futsal de Newell's se va a contactar con vos ${mailv && wa ? 'por mail o WhatsApp' : mailv ? 'por mail' : 'por WhatsApp'} para pasarte la propuesta.</p><p class="lemaok">Más juntos que nunca</p></div><div class="mf"><button class="btn red" data-act="closeModal">Listo</button></div>`);
    } catch (e) { console.error(e); if (el) el.disabled = false; bad('No se pudo enviar. Revisá la conexión y probá de nuevo.'); }
  };

  /* --- personas con acceso (solo quien administra) --- */
  const listHTML = () => {
    const ms = Object.values(N.members).filter(m => m && m.email).sort((a, b) => (a.ts || 0) - (b.ts || 0));
    return `<ul class="mlist" id="mlist"><li><span><b>${esc(N.email || '')}</b><small>Administra la app</small></span></li>${ms.map(m => `<li><span><b>${esc(m.email)}</b>${m.name ? `<small>${esc(m.name)}</small>` : ''}</span><button class="btn sm ghost" data-act="accDel" data-email="${esc(m.email)}">Quitar</button></li>`).join('')}</ul>`;
  };
  ACT.members = () => {
    closePop();
    openModal(`<div class="mh"><h3>Personas con acceso</h3><button class="x" data-act="closeModal" aria-label="Cerrar">×</button></div><div class="mb"><p class="muted" style="margin:0 0 12px">Entran con su cuenta de Google y ven y cargan lo mismo que vos, en la compu o en el celular.</p>${listHTML()}<div class="madd"><input id="maddE" type="email" inputmode="email" placeholder="Gmail de la persona" autocomplete="off"><input id="maddN" type="text" placeholder="Nombre (opcional)" autocomplete="off"><button class="btn red" data-act="accAdd">Dar acceso</button></div><p class="hint" id="maddM" style="margin:8px 0 0"></p></div>`);
  };
  ACT.accAdd = async () => {
    const eI = document.getElementById('maddE'), nI = document.getElementById('maddN'), m = document.getElementById('maddM');
    const e = String(eI && eI.value || '').trim().toLowerCase(), nm = String(nI && nI.value || '').trim().slice(0, 40);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) { if (m) { m.textContent = 'Escribí un mail válido.'; m.classList.add('warn'); } return; }
    if (e === N.email) { if (m) { m.textContent = 'Ese mail ya administra la app.'; m.classList.remove('warn'); } return; }
    try { await db.doc('miembros/' + e).set({email: e, name: nm, por: ME ? ME.name : '', ts: Date.now()}); if (eI) eI.value = ''; if (nI) nI.value = ''; if (m) { m.classList.remove('warn'); m.textContent = 'Listo: ' + e + ' ya puede entrar.'; } }
    catch (er) { if (m) { m.textContent = 'No se pudo dar acceso. Revisá la conexión.'; m.classList.add('warn'); } }
  };
  ACT.accDel = async el => { try { await db.doc('miembros/' + el.dataset.email).delete(); toast('Acceso quitado'); } catch (e) { toast('No se pudo quitar el acceso'); } };
})();
