'use strict';
/* ===== delegación de eventos ===== */
const ACT = {}, INP = {}, CHG = {};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) { if (POP && !e.target.closest('.pop')) closePop(); return; }
  if (POP && !el.closest('.pop') && el.dataset.keep !== '1') closePop();
  const f = ACT[el.dataset.act];
  if (f) { try { f(el, e); } catch (err) { console.error(err); } }
});
document.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if (el && INP[el.dataset.in]) { try { INP[el.dataset.in](el, e); } catch (err) { console.error(err); } } });
document.addEventListener('change', e => { const el = e.target.closest('[data-ch]'); if (el && CHG[el.dataset.ch]) { try { CHG[el.dataset.ch](el, e); } catch (err) { console.error(err); } } if (e.target.dataset) delete e.target.dataset.sn; });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (POP) closePop(); else if ($('.scrim')) closeModal(); }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) { e.preventDefault(); undo(); }
});

/* ===== ventanitas ===== */
let POP = null;
function openPop(anchor, html, onReady) {
  closePop();
  const p = document.createElement('div'); p.className = 'pop'; p.innerHTML = html; document.body.appendChild(p); POP = p;
  const r = anchor.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
  let x = Math.min(r.left, innerWidth - w - 10), y = r.bottom + 6;
  if (y + h > innerHeight - 10) y = Math.max(10, r.top - h - 6);
  p.style.left = Math.max(10, x) + 'px'; p.style.top = y + 'px';
  if (onReady) onReady(p);
}
function closePop() { if (POP) { POP.remove(); POP = null; } }
function openModal(html, cls) {
  closeModal();
  const s = document.createElement('div'); s.className = 'scrim'; s.innerHTML = `<div class="modal ${cls || ''}" role="dialog" aria-modal="true">${html}</div>`;
  s.addEventListener('mousedown', e => { if (e.target === s) closeModal(); });
  document.body.appendChild(s);
  const f = s.querySelector('[autofocus],input,select,textarea,button'); if (f) f.focus();
  return s;
}
function closeModal() { const s = $('.scrim'); if (s) s.remove(); }
ACT.closeModal = () => closeModal();
let TIP = null;
function showTip(el, html) {
  if (!TIP) { TIP = document.createElement('div'); TIP.className = 'tip'; document.body.appendChild(TIP); }
  TIP.innerHTML = html; TIP.classList.add('on');
  const r = el.getBoundingClientRect(), w = TIP.offsetWidth, h = TIP.offsetHeight;
  let x = r.left + r.width / 2 - w / 2, y = r.top - h - 8;
  if (y < 8) y = r.bottom + 8;
  TIP.style.left = clamp(x, 8, innerWidth - w - 8) + 'px'; TIP.style.top = y + 'px';
}
function hideTip() { if (TIP) TIP.classList.remove('on'); }
document.addEventListener('mouseover', e => { const el = e.target.closest('[data-tip]'); if (el) showTip(el, el.dataset.tip); else hideTip(); });
document.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); if (el) showTip(el, el.dataset.tip); });
document.addEventListener('focusout', hideTip);
addEventListener('scroll', hideTip, {passive: true});

/* ===== encabezado y pestañas ===== */
const SHD = '<svg width="30" height="34" viewBox="0 0 30 34" aria-hidden="true"><path d="M15 1.6 27.8 5.6v10.1c0 7.9-5.4 13.6-12.8 16.7C7.6 29.3 2.2 23.6 2.2 15.7V5.6Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 2.6" stroke-linejoin="round"/><path d="M15 21.5v-9m-4 4 4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function renderHead() {
  $('#cw').innerHTML = S.crest ? `<button class="crest" data-act="crest" aria-label="Cambiar el escudo" title="Cambiar el escudo"><img src="${esc(S.crest)}" alt="Escudo"></button><button class="crx" data-act="crestrm" aria-label="Quitar el escudo" title="Quitar el escudo">×</button>` : `<button class="crest" data-act="crest" aria-label="Subir el escudo" title="Subir el escudo oficial">${SHD}</button>`;
  const bc = $('#b-car'); if (bc) bc.textContent = S.carps.length || '';
  const u = $('#undo'); if (u) u.disabled = !HIST.length;
}
function setTab(t, push) {
  if (!TABS.includes(t)) t = 'avance';
  if (GUEST) t = 'espacios';
  if (UI.dealEdit && t !== 'espacios' && typeof endDealEdit === 'function') endDealEdit();
  if (UI.carpEdit && t !== 'espacios' && typeof endCarpEdit === 'function') endCarpEdit();
  const moved = UI.tab !== t; if (moved && typeof flushFolders === 'function') flushFolders(); UI.tab = t; closePop(); hideTip();
  $$('.tab').forEach(b => { const on = b.dataset.tab === t; b.setAttribute('aria-selected', String(on)); if (on && b.parentElement && b.parentElement.scrollWidth > b.parentElement.clientWidth) { try { const p = b.parentElement; p.scrollTo({left: Math.max(0, b.offsetLeft - (p.clientWidth - b.offsetWidth) / 2), behavior: 'smooth'}); } catch (e) {} } });
  TABS.forEach(x => { $('#v-' + x).hidden = x !== t; });
  renderTab();
  if (moved && push) { try { scrollTo(0, 0); } catch (e) {} }
  if (push) { try { if (location.hash.slice(1) !== t) location.hash = t; } catch (e) {} }
}
const RENDER = {};
function renderTab() { try { (RENDER[UI.tab] || (() => {}))(); } catch (err) { console.error(err); } renderHead(); }
function renderAll() { idx(); renderTab(); if (UI.deal && typeof renderDrawer === 'function') renderDrawer(); }
ACT.tab = el => setTab(el.dataset.tab, true);
ACT.undo = () => undo();
ACT.reset = () => {
  openModal(`<div class="mh"><h3>Restablecer el plan</h3><button class="x" data-act="closeModal" aria-label="Cerrar">×</button></div><div class="mb"><p class="muted" style="margin:0">Vuelven los combos, precios y espacios iniciales (escenario equilibrado). Se conservan los colaboradores, el CRM, las fotos, el escudo y las carpetas.</p></div><div class="mf"><button class="btn" data-act="closeModal">Cancelar</button><button class="btn red" data-act="resetGo">Restablecer</button></div>`);
};
ACT.resetGo = () => {
  snap();
  const keep = {collabs: S.collabs.map(c => ({...c, com: {}})), deals: S.deals, crest: S.crest, photos: S.photos, folders: S.folders, target: S.target};
  S = norm({...keep}); idx(); closeModal(); UI.open = null; renderAll(); save(); toast('Plan restablecido', 'Deshacer', undo);
};
ACT.crest = () => $('#crestFile').click();
ACT.crestrm = () => { snap(); S.crest = null; renderAll(); save(); toast('Escudo quitado', 'Deshacer', undo); };
function readCrest(file) {
  if (!file || !/^image\//.test(file.type)) return;
  const u = URL.createObjectURL(file), im = new Image();
  im.onload = () => {
    const m = 192, r = Math.min(1, m / Math.max(im.width, im.height)), cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(im.width * r)); cv.height = Math.max(1, Math.round(im.height * r));
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u);
    let url = cv.toDataURL('image/png'); if (url.length > 120000) url = cv.toDataURL('image/webp', 0.85);
    snap(); S.crest = url; renderAll(); save(); toast('Escudo cargado');
  };
  im.onerror = () => { URL.revokeObjectURL(u); toast('No se pudo leer la imagen'); };
  im.src = u;
}
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.includes(h) && h !== UI.tab) setTab(h, false); });

/* ===== arranque ===== */
function start(data) {
  { const b = document.getElementById('toapp'); if (b) b.hidden = !(window.claude && !window.FIREBASE_CONFIG); }
  const st = data && data.v ? data : (lsGet(KEY3) || lsGet(KEY2) || lsGet(KEY1));
  S = norm(st ? JSON.parse(JSON.stringify(st)) : null); idx();
  const cf = $('#crestFile'); if (cf) cf.addEventListener('change', e => { readCrest(e.target.files[0]); e.target.value = ''; });
  const pf = $('#photoFile'); if (pf) pf.addEventListener('change', e => { const sid = pf.dataset.sid; if (sid) setPhoto(sid, e.target.files[0]); e.target.value = ''; });
  const h = location.hash.slice(1);
  setTab(TABS.includes(h) ? h : 'avance', false);
  setSync(lsOk ? 'Guardado en este navegador' : 'Sin guardar');
  connect();
}
function pickPhoto(sid) { const pf = $('#photoFile'); pf.dataset.sid = sid; pf.click(); }

/* ===== pasar los datos a la app del equipo (GitHub Pages + Firebase) =====
   Todo en un texto: plan, niveles, empresas, carpetas, escudo, logos y fotos (las imágenes van adentro). */
async function toData(u) {
  try { const r = await fetch(u); if (!r.ok) return ''; const b = await r.blob(); return await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result || '')); fr.onerror = () => ok(''); fr.readAsDataURL(b); }); } catch (e) { return ''; }
}
async function exportForApp() {
  const D = JSON.parse(JSON.stringify(S));
  const walk = async o => { for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'string' && v.startsWith('/_blob/')) o[k] = await toData(v); else if (v && typeof v === 'object') await walk(v); } };
  await walk(D);
  D.fotos = {};
  for (const sid of Object.keys(S.photos || {})) { const p = S.photos[sid], src = p && p.startsWith('/_blob/') ? p : PH[sid]; if (!src) continue; const d = src.startsWith('data:') ? src : await toData(src); if (d) D.fotos[sid] = d; }
  D.photos = Object.fromEntries(Object.keys(D.fotos).map(k => [k, 'fb']));
  D.app = 'nob-futsal'; D.exp = Date.now();
  return JSON.stringify(D);
}
ACT.toapp = async () => {
  openModal(`<div class="mh"><h3>Pasar los datos a la app del equipo</h3><button class="x" data-act="closeModal" aria-label="Cerrar">×</button></div><div class="mb"><p class="muted" style="margin:0 0 10px">Copiá este texto y pegalo en la app del equipo, en <b>Importar datos</b> (tocá tu inicial, arriba a la derecha). Lleva las empresas, las carpetas, los niveles, el escudo, los logos y las fotos.</p><textarea id="toappT" readonly rows="6" style="width:100%;font:12px/1.35 ui-monospace,monospace;background:#0b0b0d;color:#d8d6d0;border:1px solid #2a2a2e;border-radius:10px;padding:10px">Preparando…</textarea><p class="hint" id="toappM" style="margin:8px 0 0"></p></div><div class="mf"><button class="btn" data-act="closeModal">Cerrar</button><button class="btn red" data-act="toappCopy" id="toappB" disabled>Copiar</button></div>`);
  const t = await exportForApp(), ta = $('#toappT'); if (!ta) return;
  ta.value = t; const b = $('#toappB'); if (b) b.disabled = false;
  const m = $('#toappM'); if (m) m.textContent = 'Listo para copiar (' + Math.max(1, Math.round(t.length / 1024)) + ' KB).';
};
ACT.toappCopy = async () => {
  const ta = $('#toappT'); if (!ta) return; ta.focus(); ta.select();
  let ok = false; try { await navigator.clipboard.writeText(ta.value); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (er) { ok = false; } }
  toast(ok ? 'Copiado: pegalo en la app del equipo' : 'Seleccioná el texto y copialo con Ctrl+C');
};
