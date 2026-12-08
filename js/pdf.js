'use strict';
/* ===== PDF: herramientas para armar el archivo (la carpeta usa carPdf) =====
   Dentro del artifact se guarda con la capacidad de descargas (el visor pide confirmar);
   en la app del equipo se descarga directo. */
const PDFLIB = {p: null};
function loadScript(src) { return new Promise((ok, no) => { if ([...document.scripts].some(s => s.src === src)) { ok(); return; } const s = document.createElement('script'); s.src = src; s.async = true; s.onload = () => ok(); s.onerror = () => no(new Error('no se pudo cargar ' + src)); document.head.appendChild(s); }); }
function pdfLibs() {
  if (!PDFLIB.p) PDFLIB.p = Promise.all([loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'), loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')]).then(() => ({h2c: window.html2canvas, J: window.jspdf && window.jspdf.jsPDF})).catch(e => { PDFLIB.p = null; throw e; });
  return PDFLIB.p;
}
const imgReady = im => im.complete && im.naturalWidth ? Promise.resolve() : new Promise(r => { im.onload = im.onerror = () => r(); setTimeout(r, 6000); });
/* html2canvas no respeta object-fit: recorto cada foto al tamaño en que se ve */
async function cropImgs(root) {
  for (const im of [...root.querySelectorAll('img')]) {
    await imgReady(im); if (!im.naturalWidth) continue;
    const cs = getComputedStyle(im), fit = cs.objectFit, r = im.getBoundingClientRect(); if (!r.width || !r.height) continue;
    if (fit !== 'cover' && fit !== 'contain') continue;
    const W = Math.round(r.width * 1.6), H = Math.round(r.height * 1.6), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), iw = im.naturalWidth, ih = im.naturalHeight, sc = fit === 'cover' ? Math.max(W / iw, H / ih) : Math.min(W / iw, H / ih);
    const dw = iw * sc, dh = ih * sc, pos = (cs.objectPosition || '50% 50%').split(' '), px = parseFloat(pos[0]) / 100 || 0.5, py = parseFloat(pos[1] || pos[0]) / 100 || 0.5;
    if (fit === 'contain') g.clearRect(0, 0, W, H);
    try { g.drawImage(im, (W - dw) * px, (H - dh) * py, dw, dh); im.src = cv.toDataURL(fit === 'contain' ? 'image/png' : 'image/jpeg', 0.9); im.style.objectFit = 'fill'; await imgReady(im); } catch (e) {}
  }
}
async function saveBlob(name, blob) {
  const c = window.claude;
  if (c && typeof c.use === 'function') {
    let dl = null; try { dl = await Promise.race([c.use('downloads'), new Promise(r => setTimeout(() => r(null), 4000))]); } catch (e) { dl = null; }
    if (dl) { try { await dl.save({filename: name, data: blob}); return 'saved'; } catch (e) { const k = e && e.code; if (k === 'declined') return 'declined'; if (k === 'rate_limited') return 'busy'; if (k === 'host_unavailable') return 'host'; } }
  }
  try { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(u); a.remove(); }, 5000); return 'saved'; } catch (e) { return 'fail'; }
}
let PDFBUSY = false;
