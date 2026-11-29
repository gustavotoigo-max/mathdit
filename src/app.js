{
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MINZ = 0.2, MAXZ = 6;

/* ---------------- PDF.js worker ---------------- */
const pdfjsLib = window.pdfjsLib;
{
  const src = document.getElementById('pdfworker-src').textContent;
  let ok = false;
  try {
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    pdfjsLib.GlobalWorkerOptions.workerPort = new Worker(url);
    ok = true;
  } catch (e) { /* sem worker */ }
  if (!ok) { const s = document.createElement('script'); s.textContent = src; document.head.appendChild(s); }
}

/* ---------------- Ícones ---------------- */
const IC = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  undo: 'M3 7v6h6M21 17a9 9 0 0 0-15-6.7L3 13',
  redo: 'M21 7v6h-6M3 17a9 9 0 0 1 15-6.7L21 13',
  zin: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3M8 11h6M11 8v6',
  zout: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3M8 11h6',
  export: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 18v-6M9 15l3 3 3-3',
  open: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 12v6M9 15h6',
  hand: 'M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15',
  select: 'M4 4l7 17 2.5-7.5L21 11z',
  pen: 'M17 3l4 4L8 20H4v-4zM14 6l4 4',
  hl: 'M9 11l-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4',
  neon: 'M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2zM19 3v4M21 5h-4',
  strike: 'M16 4H9a3 3 0 0 0-2.83 4M14 12a4 4 0 0 1 0 8H6M4 12h16',
  text: 'M4 7V4h16v3M9 20h6M12 4v16',
  shape: 'M3 3h8v8H3zM21 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM17 2l4.5 7h-9z',
  tag: 'M12 2H2v10l9.3 9.3a1 1 0 0 0 1.4 0l8.6-8.6a1 1 0 0 0 0-1.4zM7 7h.01',
  image: 'M3 3h18v18H3zM21 15l-5-5L5 21M9.5 8.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z',
  eraser: 'M7 21l-4.3-4.3a1 1 0 0 1 0-1.4l10-10a1 1 0 0 1 1.4 0l5.6 5.6a1 1 0 0 1 0 1.4L11 21zM22 21H7M5 11l9 9',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
  front: 'M5 3h14M12 21V7M6 13l6-6 6 6',
  back: 'M5 21h14M12 3v14M6 11l6 6 6-6',
  check: 'M20 6L9 17l-5-5',
  close: 'M18 6L6 18M6 6l12 12',
  home: 'M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  stylus: 'M12 19l7-7 3 3-7 7zM18 13l-1.5-7.5L2 2l3.5 14.5L13 18zM2 2l7.6 7.6M13 11a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  share: 'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  broom: 'M3 21l7-7M14 4l6 6M9.5 9.5l5 5-4 6.5-7.5-7.5z',
  help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01',
  fit: 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4',
  math: 'M18 4H6l6 8-6 8h12',
  plot: 'M3 3v18h18M7 15l4-6 4 4 5-8',
  calc: 'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM8 6h8v4H8zM8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01',
  newfile: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5',
  addpage: 'M5 3h10l4 4v14H5zM12 10v8M8 14h8',
  // formas
  s_rect: 'M4 6h16v12H4z', s_ellipse: 'M21 12c0 3.3-4 6-9 6s-9-2.7-9-6 4-6 9-6 9 2.7 9 6z', s_line: 'M4 20L20 4',
  s_arrow: 'M4 20L20 4M10 4h10v10', s_tri: 'M12 4l9 16H3z', s_diamond: 'M12 3l9 9-9 9-9-9z',
  s_check: 'M4 12l5 5L20 6', s_cross: 'M5 5l14 14M19 5L5 19', s_star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
};
const ico = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24"><path d="${IC[n]}"/></svg>`;

/* ---------------- Configuração ---------------- */
const FONTS = [
  { id: 'hand', label: 'Manuscrita', css: "'NCaveat', cursive" },
  { id: 'sans', label: 'Roboto', css: "'NRoboto', Roboto, sans-serif" },
  { id: 'serif', label: 'Serifada', css: "'NMerri', Georgia, serif" },
  { id: 'marker', label: 'Marcador', css: "'NMarker', cursive" },
  { id: 'script', label: 'Caligrafia', css: "'NDancing', cursive" },
  { id: 'mono', label: 'Máquina', css: "'NMono', monospace" },
];
const PEN_COLORS = ['#111111', '#e53935', '#1e88e5', '#43a047', '#fb8c00', '#8e24aa', '#fdd835', '#6d4c41', '#757575', '#ffffff'];
const HL_COLORS = ['#fff176', '#a5d6a7', '#f48fb1', '#81d4fa', '#ffcc80', '#ce93d8'];
const NEON_COLORS = ['#ff2bd6', '#00e5ff', '#39ff14', '#ffea00', '#ff6d00', '#b026ff'];
const TAG_COLORS = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#455a64'];
const TAG_PRESETS = ['Importante', 'Revisar', 'Dúvida', 'OK', 'Pendente', 'Urgente', 'Ver depois'];
const SHAPES = [['rect', 'Retângulo'], ['ellipse', 'Elipse'], ['line', 'Linha'], ['arrow', 'Seta'], ['tri', 'Triângulo'], ['diamond', 'Losango'], ['star', 'Estrela'], ['check', 'Certo'], ['cross', 'Errado']];
const TOOLS = [['hand', 'Mover'], ['select', 'Selecionar'], ['pen', 'Caneta'], ['hl', 'Marca-texto'], ['neon', 'Neon'], ['strike', 'Riscar'], ['text', 'Texto'], ['math', 'Fórmula'], ['shape', 'Formas'], ['tag', 'Etiqueta'], ['image', 'Imagem'], ['eraser', 'Borracha']];
const PEN_ONLY = new Set(['pen', 'hl', 'neon', 'strike', 'shape', 'eraser']); // no modo caneta, o dedo rola nessas ferramentas
const DEF = {
  pen: { color: '#1e88e5', w: 3 },
  hl: { color: '#fff176', w: 18, straight: true },
  neon: { color: '#ff2bd6', w: 6, dur: 3 },
  strike: { color: '#e53935', w: 3 },
  text: { color: '#111111', font: 'hand', size: 24, bold: false, italic: false, bg: 'none' },
  shape: { color: '#e53935', w: 3, kind: 'rect', fill: 'none' },
  tag: { color: '#e53935', style: 'tag' },
  eraser: { r: 16 },
  math: { color: '#111111', size: 32 },
  stylus: false, penAsked: false, tool: 'pen',
};
function loadSet() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem('pdfnotas.set') || '{}') || {}; } catch (e) { }
  const out = {};
  for (const k in DEF) out[k] = (typeof DEF[k] === 'object') ? { ...DEF[k], ...(s[k] || {}) } : (k in s ? s[k] : DEF[k]);
  return out;
}
function saveSet() { try { localStorage.setItem('pdfnotas.set', JSON.stringify(S.set)); } catch (e) { } }

/* ---------------- Estado ---------------- */
const S = {
  doc: null, annots: {}, zoom: 1, fit: true,
  set: loadSet(), tool: 'pen', sel: null, action: null,
  undo: [], redo: [], neon: [], editor: null, penDown: false, cursor: null, lastTap: null, optsHidden: false,
};
S.tool = S.set.tool === 'image' ? 'pen' : (S.set.tool || 'pen');

/* ---------------- Banco local (IndexedDB) ---------------- */
const DB = (() => {
  let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      try {
        const r = indexedDB.open('pdfnotas', 1);
        r.onupgradeneeded = () => { const db = r.result; for (const n of ['meta', 'files', 'annots']) if (!db.objectStoreNames.contains(n)) db.createObjectStore(n, { keyPath: 'id' }); };
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode), r = fn(t.objectStore(store));
      let out; if (r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  }
  return {
    get: (st, k) => tx(st, 'readonly', s => s.get(k)).catch(() => undefined),
    all: st => tx(st, 'readonly', s => s.getAll()).catch(() => []),
    put: (st, v) => tx(st, 'readwrite', s => s.put(v)),
    del: (st, k) => tx(st, 'readwrite', s => s.delete(k)).catch(() => { }),
  };
})();
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }

/* ---------------- UI utilitária ---------------- */
let toastT = 0;
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => t.style.display = 'none', ms); }
function loading(msg) { const l = $('#loading'); if (msg === false) { l.style.display = 'none'; return; } $('#loadmsg').textContent = msg; l.style.display = 'flex'; }
function modal(html, onMount) {
  return new Promise(resolve => {
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal" role="dialog">${html}</div>`;
    document.body.appendChild(bg);
    const close = v => { bg.remove(); resolve(v); };
    const t0 = performance.now();
    bg.addEventListener('click', e => { if (performance.now() - t0 < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
    bg.addEventListener('click', e => { if (e.target === bg) close(null); const b = e.target.closest('[data-r]'); if (b) close(b.dataset.r); });
    if (onMount) onMount(bg.firstChild, close);
  });
}
async function confirmBox(title, text, okLabel = 'Confirmar', danger = true) {
  const r = await modal(`<h3>${esc(title)}</h3><p>${esc(text)}</p><div class="acts"><button class="btn" data-r="no">Cancelar</button><button class="btn ${danger ? 'danger' : 'pri'}" data-r="ok">${esc(okLabel)}</button></div>`);
  return r === 'ok';
}

/* ---------------- Anotações: modelo ---------------- */
function list(pi) { return S.annots[pi] || (S.annots[pi] = []); }
function snapshot() { const o = {}; for (const k in S.annots) o[k] = S.annots[k].slice(); return o; }
function pushHistory() { S.undo.push(snapshot()); if (S.undo.length > 150) S.undo.shift(); S.redo.length = 0; }
function undo() { commitEditor(); if (!S.undo.length) return; S.redo.push(snapshot()); S.annots = S.undo.pop(); S.sel = null; afterChange(); }
function redo() { commitEditor(); if (!S.redo.length) return; S.undo.push(snapshot()); S.annots = S.redo.pop(); S.sel = null; afterChange(); }
function cloneObj(o) { const c = { ...o }; if (o.pts) c.pts = o.pts.slice(); return c; }
function addObj(pi, o) { pushHistory(); list(pi).push(o); afterChange(pi); }
function removeObj(pi, o) { pushHistory(); S.annots[pi] = list(pi).filter(x => x !== o); if (S.sel && S.sel.id === o.id) S.sel = null; afterChange(pi); }
function replaceObj(pi, o, n) { const a = list(pi), k = a.indexOf(o); if (k >= 0) a[k] = n; }
function selObj() { if (!S.sel) return null; return list(S.sel.page).find(o => o.id === S.sel.id) || null; }
function afterChange(pi) { if (pi == null) dirtyAll(); else dirtyPage(pi); scheduleSave(); updUndo(); if (S.tool === 'select') renderOpts(); }
function updUndo() { $('#bundo').disabled = !S.undo.length; $('#bredo').disabled = !S.redo.length; }

/* ---------------- Medidas ---------------- */
const mctx = document.createElement('canvas').getContext('2d');
const fontOf = id => (FONTS.find(f => f.id === id) || FONTS[0]).css;
const fontCss = (o, size) => (o.italic ? 'italic ' : '') + (o.bold ? '700 ' : '400 ') + (size || o.size) + 'px ' + fontOf(o.font);
const TEXT_BG = { none: null, yellow: '#fff59d', white: '#ffffff', pink: '#f8bbd0' };
function textMetrics(o) {
  mctx.font = fontCss(o);
  const lines = String(o.text || '').split('\n');
  let w = 0; for (const l of lines) w = Math.max(w, mctx.measureText(l).width);
  const lh = o.size * 1.25, pad = TEXT_BG[o.bg] ? o.size * 0.22 : 0;
  return { lines, lh, pad, w: w + pad * 2, h: lines.length * lh + pad * 2 };
}
const TAG_FONT = "'NRoboto', Roboto, sans-serif";
function tagMetrics(o) {
  const size = o.size || 16;
  if (o.style === 'note') {
    mctx.font = '400 ' + size + 'px ' + TAG_FONT;
    const maxW = size * 11, words = String(o.text || '').split(/(\s+)/), lines = [];
    for (const para of String(o.text || '').split('\n')) {
      let line = '';
      for (const w of para.split(' ')) {
        const t = line ? line + ' ' + w : w;
        if (mctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
      }
      lines.push(line);
    }
    let w = 0; for (const l of lines) w = Math.max(w, mctx.measureText(l).width);
    const pad = size * 0.8, lh = size * 1.3;
    return { lines, lh, pad, size, w: Math.max(w, size * 5) + pad * 2, h: lines.length * lh + pad * 2 };
  }
  mctx.font = '700 ' + size + 'px ' + TAG_FONT;
  const tw = mctx.measureText(o.text || '').width, h = size * 1.9;
  return { size, tw, h, w: tw + h * 0.55 + size * 1.0 + size * 0.7 };
}
function bbox(o) {
  switch (o.type) {
    case 'pen': case 'hl': case 'neon': {
      const p = o.pts; let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
      for (let k = 0; k < p.length; k += 2) { if (p[k] < a) a = p[k]; if (p[k] > c) c = p[k]; if (p[k + 1] < b) b = p[k + 1]; if (p[k + 1] > d) d = p[k + 1]; }
      const r = o.w / 2; return { x: a - r, y: b - r, w: c - a + 2 * r, h: d - b + 2 * r };
    }
    case 'text': { const m = textMetrics(o); return { x: o.x, y: o.y, w: Math.max(m.w, 6), h: m.h }; }
    case 'tag': { const m = tagMetrics(o); return { x: o.x, y: o.y, w: m.w, h: m.h }; }
    case 'image': case 'math': return { x: o.x, y: o.y, w: o.w, h: o.h };
    default: {
      const r = o.type === 'arrow' ? Math.max(10, o.w * 4) * 0.6 : o.w / 2;
      return { x: Math.min(o.x1, o.x2) - r, y: Math.min(o.y1, o.y2) - r, w: Math.abs(o.x2 - o.x1) + 2 * r, h: Math.abs(o.y2 - o.y1) + 2 * r };
    }
  }
}
function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  let t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0; t = clamp(t, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
function hit(o, x, y, tol, forSelect) {
  const b = bbox(o);
  if (x < b.x - tol || x > b.x + b.w + tol || y < b.y - tol || y > b.y + b.h + tol) return false;
  switch (o.type) {
    case 'pen': case 'hl': case 'neon': {
      const p = o.pts, lim = o.w / 2 + tol;
      if (p.length <= 2) return Math.hypot(x - p[0], y - p[1]) <= lim;
      for (let k = 0; k < p.length - 2; k += 2) if (distSeg(x, y, p[k], p[k + 1], p[k + 2], p[k + 3]) <= lim) return true;
      return false;
    }
    case 'line': case 'arrow': case 'strike': return distSeg(x, y, o.x1, o.y1, o.x2, o.y2) <= o.w / 2 + tol;
    case 'rect': case 'tri': case 'diamond': case 'ellipse': {
      if (forSelect || o.fill !== 'none') return true;
      const lim = o.w / 2 + tol;
      if (o.type === 'ellipse') {
        const rx = Math.max(1, Math.abs(o.x2 - o.x1) / 2), ry = Math.max(1, Math.abs(o.y2 - o.y1) / 2);
        const cx = (o.x1 + o.x2) / 2, cy = (o.y1 + o.y2) / 2, d = Math.hypot((x - cx) / rx, (y - cy) / ry);
        return Math.abs(d - 1) * Math.min(rx, ry) <= lim;
      }
      const x0 = Math.min(o.x1, o.x2), x1 = Math.max(o.x1, o.x2), y0 = Math.min(o.y1, o.y2), y1 = Math.max(o.y1, o.y2);
      return Math.min(Math.abs(x - x0), Math.abs(x - x1)) <= lim || Math.min(Math.abs(y - y0), Math.abs(y - y1)) <= lim;
    }
    default: return true;
  }
}
function topHit(pi, x, y, tol, forSelect) {
  const a = list(pi);
  for (let k = a.length - 1; k >= 0; k--) if (a[k].type !== 'hl' && hit(a[k], x, y, tol, forSelect)) return a[k];
  for (let k = a.length - 1; k >= 0; k--) if (a[k].type === 'hl' && hit(a[k], x, y, tol, forSelect)) return a[k];
  return null;
}

/* ---------------- Desenho ---------------- */
const imgCache = new Map();
function getImg(o) {
  let im = imgCache.get(o.iid);
  if (!im) { im = new Image(); im.onload = () => dirtyAll(); im.src = o.src; imgCache.set(o.iid, im); }
  return im;
}
function tracePts(ctx, p) {
  const n = p.length / 2;
  ctx.beginPath(); ctx.moveTo(p[0], p[1]);
  if (n === 1) { ctx.lineTo(p[0] + 0.01, p[1]); return; }
  if (n === 2) { ctx.lineTo(p[2], p[3]); return; }
  for (let k = 1; k < n - 1; k++) { const x = p[2 * k], y = p[2 * k + 1]; ctx.quadraticCurveTo(x, y, (x + p[2 * k + 2]) / 2, (y + p[2 * k + 3]) / 2); }
  ctx.lineTo(p[2 * n - 2], p[2 * n - 1]);
}
function strokePts(ctx, p, color, w, cap) { tracePts(ctx, p); ctx.lineCap = cap; ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(); }
function lum(hex) { const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
function tint(hex, k) { const n = parseInt(hex.slice(1), 16); const f = c => Math.round(c + (255 - c) * k); return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`; }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drawNeon(ctx, o, s, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  ctx.shadowColor = o.color; ctx.shadowBlur = o.w * 2.6 * s;
  strokePts(ctx, o.pts, o.color, o.w, 'round'); ctx.stroke();
  ctx.shadowBlur = 0; strokePts(ctx, o.pts, 'rgba(255,255,255,.8)', Math.max(0.8, o.w * 0.33), 'round');
  ctx.restore();
}
function drawText(ctx, o) {
  const m = textMetrics(o), bg = TEXT_BG[o.bg];
  if (bg) { ctx.fillStyle = bg; rr(ctx, o.x, o.y, m.w, m.h, o.size * 0.15); ctx.fill(); }
  ctx.font = fontCss(o); ctx.fillStyle = o.color; ctx.textBaseline = 'middle';
  m.lines.forEach((l, k) => ctx.fillText(l, o.x + m.pad, o.y + m.pad + k * m.lh + m.lh / 2));
}
function drawTag(ctx, o) {
  const m = tagMetrics(o), x = o.x, y = o.y;
  if (o.style === 'note') {
    const f = m.size * 1.1;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
    ctx.fillStyle = tint(o.color, 0.72);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + m.w, y); ctx.lineTo(x + m.w, y + m.h - f); ctx.lineTo(x + m.w - f, y + m.h); ctx.lineTo(x, y + m.h); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.fillStyle = tint(o.color, 0.45); ctx.beginPath(); ctx.moveTo(x + m.w, y + m.h - f); ctx.lineTo(x + m.w - f, y + m.h - f); ctx.lineTo(x + m.w - f, y + m.h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = o.color; ctx.fillRect(x, y, m.w, m.size * 0.28);
    ctx.font = '400 ' + m.size + 'px ' + TAG_FONT; ctx.fillStyle = '#222'; ctx.textBaseline = 'middle';
    m.lines.forEach((l, k) => ctx.fillText(l, x + m.pad, y + m.pad + k * m.lh + m.lh / 2));
    return;
  }
  const h = m.h, p = h * 0.55, r = h * 0.22;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1.5;
  ctx.fillStyle = o.color;
  ctx.beginPath(); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + p, y); ctx.lineTo(x + m.w - r, y); ctx.arcTo(x + m.w, y, x + m.w, y + r, r);
  ctx.lineTo(x + m.w, y + h - r); ctx.arcTo(x + m.w, y + h, x + m.w - r, y + h, r); ctx.lineTo(x + p, y + h); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + p * 0.72, y + h / 2, m.size * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.font = '700 ' + m.size + 'px ' + TAG_FONT; ctx.fillStyle = lum(o.color) > 0.62 ? '#1d1d1d' : '#fff'; ctx.textBaseline = 'middle';
  ctx.fillText(o.text || '', x + p + m.size * 0.5, y + h / 2 + m.size * 0.04);
}
function drawShape(ctx, o) {
  const x = Math.min(o.x1, o.x2), y = Math.min(o.y1, o.y2), w = Math.abs(o.x2 - o.x1), h = Math.abs(o.y2 - o.y1);
  ctx.strokeStyle = o.color; ctx.lineWidth = o.w; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const fillIt = () => {
    if (o.fill === 'solid') { ctx.fillStyle = o.color; ctx.fill(); }
    else if (o.fill === 'soft') { ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = o.color; ctx.fill(); ctx.restore(); }
  };
  ctx.beginPath();
  switch (o.type) {
    case 'line': case 'strike': ctx.moveTo(o.x1, o.y1); ctx.lineTo(o.x2, o.y2); ctx.stroke(); break;
    case 'arrow': {
      const a = Math.atan2(o.y2 - o.y1, o.x2 - o.x1), L = Math.max(10, o.w * 4);
      const bx = o.x2 - L * 0.8 * Math.cos(a), by = o.y2 - L * 0.8 * Math.sin(a);
      ctx.moveTo(o.x1, o.y1); ctx.lineTo(bx, by); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(o.x2, o.y2); ctx.lineTo(o.x2 - L * Math.cos(a - 0.45), o.y2 - L * Math.sin(a - 0.45));
      ctx.lineTo(o.x2 - L * Math.cos(a + 0.45), o.y2 - L * Math.sin(a + 0.45)); ctx.closePath(); ctx.fillStyle = o.color; ctx.fill(); ctx.lineWidth = Math.min(o.w, 2); ctx.stroke(); break;
    }
    case 'rect': ctx.rect(x, y, w, h); fillIt(); ctx.stroke(); break;
    case 'ellipse': ctx.ellipse(x + w / 2, y + h / 2, Math.max(w / 2, 0.1), Math.max(h / 2, 0.1), 0, 0, Math.PI * 2); fillIt(); ctx.stroke(); break;
    case 'tri': ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); fillIt(); ctx.stroke(); break;
    case 'diamond': ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w, y + h / 2); ctx.lineTo(x + w / 2, y + h); ctx.lineTo(x, y + h / 2); ctx.closePath(); fillIt(); ctx.stroke(); break;
    case 'star': {
      const cx = x + w / 2, cy = y + h / 2;
      for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.42 : 1, a = -Math.PI / 2 + k * Math.PI / 5; const px = cx + Math.cos(a) * r * w / 2, py = cy + Math.sin(a) * r * h / 2; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.closePath(); fillIt(); ctx.stroke(); break;
    }
    case 'check': ctx.lineWidth = Math.max(o.w, Math.min(w, h) * 0.12); ctx.moveTo(x + w * 0.08, y + h * 0.55); ctx.lineTo(x + w * 0.38, y + h * 0.86); ctx.lineTo(x + w * 0.94, y + h * 0.12); ctx.stroke(); break;
    case 'cross': ctx.lineWidth = Math.max(o.w, Math.min(w, h) * 0.12); ctx.moveTo(x + w * 0.12, y + h * 0.12); ctx.lineTo(x + w * 0.88, y + h * 0.88); ctx.moveTo(x + w * 0.88, y + h * 0.12); ctx.lineTo(x + w * 0.12, y + h * 0.88); ctx.stroke(); break;
  }
}
function drawObj(ctx, o, s) {
  ctx.save();
  switch (o.type) {
    case 'pen': strokePts(ctx, o.pts, o.color, o.w, 'round'); break;
    case 'hl': strokePts(ctx, o.pts, o.color, o.w, o.pts.length === 4 ? 'butt' : 'round'); break;
    case 'neon': drawNeon(ctx, o, s, 1); break;
    case 'text': drawText(ctx, o); break;
    case 'tag': drawTag(ctx, o); break;
    case 'image': case 'math': {
      const im = getImg(o);
      if (im.complete && im.naturalWidth) ctx.drawImage(im, o.x, o.y, o.w, o.h);
      else { ctx.strokeStyle = '#999'; ctx.setLineDash([4, 4]); ctx.strokeRect(o.x, o.y, o.w, o.h); }
      break;
    }
    default: drawShape(ctx, o);
  }
  ctx.restore();
}
function selCorners(b) { const p = 5 / S.zoom; return [[b.x - p, b.y - p], [b.x + b.w + p, b.y - p], [b.x + b.w + p, b.y + b.h + p], [b.x - p, b.y + b.h + p]]; }
function drawSelection(ctx, o) {
  const b = bbox(o), c = selCorners(b), z = S.zoom;
  ctx.save(); ctx.lineWidth = 1.5 / z; ctx.strokeStyle = '#1a73e8'; ctx.setLineDash([6 / z, 4 / z]);
  ctx.strokeRect(c[0][0], c[0][1], c[2][0] - c[0][0], c[2][1] - c[0][1]); ctx.setLineDash([]);
  for (const [x, y] of c) { ctx.beginPath(); ctx.arc(x, y, 8 / z, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2 / z; ctx.stroke(); }
  ctx.restore();
}
function neonAlpha(n, now) { const age = now - n.born, fade = Math.min(800, n.life * 0.4); return age < n.life - fade ? 1 : Math.max(0, (n.life - age) / fade); }
function clearCtx(c, s) { const ctx = c.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height); ctx.setTransform(s, 0, 0, s, 0, 0); return ctx; }
function drawPage(p) {
  const s = p.rendered, i = p.i, objs = S.annots[i] || [];
  const a = S.action, live = a && a.page === i && a.obj ? a.obj : null;
  const hidden = S.editor && S.editor.pi === i ? S.editor.orig : null;
  let ctx = clearCtx(p.hlC, s);
  for (const o of objs) if (o.type === 'hl') drawObj(ctx, o, s);
  if (live && live.type === 'hl') drawObj(ctx, live, s);
  ctx = clearCtx(p.inkC, s);
  for (const o of objs) if (o.type !== 'hl' && o !== hidden) drawObj(ctx, o, s);
  if (live && live.type !== 'hl') drawObj(ctx, live, s);
  const now = performance.now();
  for (const n of S.neon) if (n.page === i) drawNeon(ctx, n, s, neonAlpha(n, now));
  if (S.sel && S.sel.page === i && S.tool === 'select') { const o = selObj(); if (o) drawSelection(ctx, o); }
  if (S.cursor && S.cursor.page === i) {
    ctx.beginPath(); ctx.arc(S.cursor.x, S.cursor.y, S.set.eraser.r / S.zoom, 0, Math.PI * 2);
    ctx.lineWidth = 1.5 / S.zoom; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill(); ctx.stroke();
  }
}
const dirty = new Set(); let rafD = 0;
function dirtyPage(i) { dirty.add(i); if (!rafD) rafD = requestAnimationFrame(flush); }
function dirtyAll() { if (!S.doc) return; for (const p of S.doc.pages) dirty.add(p.i); if (!rafD) rafD = requestAnimationFrame(flush); }
function flush() { rafD = 0; if (!S.doc) { dirty.clear(); return; } for (const i of dirty) { const p = S.doc.pages[i]; if (p && p.rendered) drawPage(p); } dirty.clear(); }
let neonRaf = 0;
function runNeon() {
  if (neonRaf) return;
  const tick = () => {
    const now = performance.now(), pages = new Set(S.neon.map(n => n.page));
    S.neon = S.neon.filter(n => now - n.born < n.life);
    for (const pi of pages) dirtyPage(pi);
    neonRaf = S.neon.length ? requestAnimationFrame(tick) : 0;
  };
  neonRaf = requestAnimationFrame(tick);
}

/* ---------------- Páginas ---------------- */
const V = $('#viewer'), P = $('#pages');
function pxScale(p) { const dpr = Math.min(window.devicePixelRatio || 1, 3); let s = S.zoom * dpr; const max = 14e6; if (p.w * p.h * s * s > max) s = Math.sqrt(max / (p.w * p.h)); return s; }
async function renderPage(p) {
  const s = pxScale(p);
  if (p.rendered === s || p.want === s) return;
  if (p.task) { try { p.task.cancel(); } catch (e) { } p.task = null; }
  p.want = s;
  const doc = S.doc;
  let page; try { page = await doc.pdf.getPage(p.i + 1); } catch (e) { p.want = 0; return; }
  if (S.doc !== doc || p.want !== s) return;
  const vp = page.getViewport({ scale: s });
  const c = document.createElement('canvas'); c.className = 'c-pdf'; c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
  const task = page.render({ canvasContext: c.getContext('2d'), viewport: vp });
  p.task = task;
  try { await task.promise; } catch (e) { if (p.task === task) { p.task = null; p.want = 0; } return; }
  if (p.task !== task || S.doc !== doc) return;
  p.task = null; p.want = 0;
  p.el.replaceChild(c, p.pdfC); p.pdfC = c;
  for (const cv of [p.hlC, p.inkC]) { cv.width = c.width; cv.height = c.height; }
  p.rendered = c.width / p.w;
  drawPage(p);
}
function releasePage(p) {
  if (p.task) { try { p.task.cancel(); } catch (e) { } p.task = null; }
  p.rendered = 0; p.want = 0;
  for (const c of [p.pdfC, p.hlC, p.inkC]) { c.width = 0; c.height = 0; }
}
let rerT = 0;
function scheduleRerender() { clearTimeout(rerT); rerT = setTimeout(() => { if (S.doc) for (const p of S.doc.pages) if (p.visible) renderPage(p); }, 180); }
function layout() {
  if (!S.doc) return;
  for (const p of S.doc.pages) { p.el.style.width = p.w * S.zoom + 'px'; p.el.style.height = p.h * S.zoom + 'px'; }
  $('#zoomlbl').textContent = Math.round(S.zoom * 100) + '%';
  styleEditor();
  scheduleRerender();
}
let ioNear = null, ioFar = null;
function buildPages() {
  P.innerHTML = '';
  for (const p of S.doc.pages) {
    const el = document.createElement('div'); el.className = 'page'; el.dataset.i = p.i;
    el.innerHTML = '<canvas class="c-pdf"></canvas><canvas class="c-hl"></canvas><canvas class="c-ink"></canvas><div class="pnum">' + (p.i + 1) + '</div>';
    p.el = el; p.pdfC = el.children[0]; p.hlC = el.children[1]; p.inkC = el.children[2]; p.rendered = 0; p.visible = false;
    P.appendChild(el);
  }
  if (ioNear) ioNear.disconnect(); if (ioFar) ioFar.disconnect();
  ioNear = new IntersectionObserver(es => { for (const e of es) { const p = S.doc.pages[+e.target.dataset.i]; p.visible = e.isIntersecting; if (p.visible) renderPage(p); } }, { root: V, rootMargin: '120% 60%' });
  ioFar = new IntersectionObserver(es => { for (const e of es) if (!e.isIntersecting) releasePage(S.doc.pages[+e.target.dataset.i]); }, { root: V, rootMargin: '350% 200%' });
  for (const p of S.doc.pages) { ioNear.observe(p.el); ioFar.observe(p.el); }
}
function maxPageW() { return Math.max(...S.doc.pages.map(p => p.w)); }
function fitWidth(keep) {
  const z = clamp((V.clientWidth - 24) / maxPageW(), MINZ, MAXZ);
  if (keep) setZoom(z); else { S.zoom = z; layout(); }
  S.fit = true;
}
function pageAt(cx, cy, any) {
  for (const p of S.doc.pages) {
    if (!any && !p.visible) continue;
    const r = p.el.getBoundingClientRect();
    if (cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom) return p;
  }
  return null;
}
function nearestPage(cy) {
  let best = S.doc.pages[0], bd = Infinity;
  for (const p of S.doc.pages) { const r = p.el.getBoundingClientRect(); const d = cy < r.top ? r.top - cy : cy > r.bottom ? cy - r.bottom : 0; if (d < bd) { bd = d; best = p; } if (d === 0) break; }
  return best;
}
function toPage(p, cx, cy) { const r = p.el.getBoundingClientRect(); return { x: (cx - r.left) * p.w / r.width, y: (cy - r.top) * p.h / r.height }; }
function setZoom(z, anc) {
  z = clamp(z, MINZ, MAXZ);
  if (!anc) {
    const vr = V.getBoundingClientRect(), cx = vr.left + vr.width / 2, cy = vr.top + vr.height / 2;
    const p = pageAt(cx, cy, true) || nearestPage(cy), pt = toPage(p, cx, cy);
    anc = { page: p, anchor: pt, client: { x: cx, y: cy } };
  }
  S.zoom = z; S.fit = false; layout();
  const pr = anc.page.el.getBoundingClientRect();
  V.scrollLeft += pr.left + anc.anchor.x * z - anc.client.x;
  V.scrollTop += pr.top + anc.anchor.y * z - anc.client.y;
}
function currentPage() {
  if (!S.doc) return 0;
  const vr = V.getBoundingClientRect();
  const p = pageAt(vr.left + vr.width / 2, vr.top + vr.height / 2, true) || nearestPage(vr.top + vr.height / 2);
  return p.i;
}
let indT = 0;
function updIndicator() {
  if (!S.doc) return;
  const el = $('#pgind'); el.textContent = (currentPage() + 1) + ' / ' + S.doc.pages.length; el.style.display = 'block';
  clearTimeout(indT); indT = setTimeout(() => { el.style.display = S.doc && S.doc.pages.length > 1 ? 'block' : 'none'; }, 50);
}
let scrollRaf = 0;
V.addEventListener('scroll', () => { if (!scrollRaf) scrollRaf = requestAnimationFrame(() => { scrollRaf = 0; updIndicator(); scheduleMetaPage(); }); }, { passive: true });
function scrollToPage(i, y) {
  const p = S.doc.pages[i]; if (!p) return;
  const top = p.el.offsetTop + (y != null ? y * S.zoom - V.clientHeight / 3 : -10);
  V.scrollTop = Math.max(0, top);
}

/* ---------------- Ponteiros (desenho, gestos) ---------------- */
const ptrs = new Map();
let gesture = null, inertia = 0;
function touchList() { return [...ptrs.entries()].filter(([, p]) => p.type === 'touch'); }
function stopInertia() { if (inertia) cancelAnimationFrame(inertia); inertia = 0; }
function startInertia(vx, vy) {
  if (Math.hypot(vx, vy) < 0.08) return;
  let last = performance.now();
  const step = t => { const dt = Math.min(40, t - last); last = t; V.scrollLeft -= vx * dt; V.scrollTop -= vy * dt; const f = Math.pow(0.996, dt); vx *= f; vy *= f; inertia = Math.hypot(vx, vy) > 0.02 ? requestAnimationFrame(step) : 0; };
  inertia = requestAnimationFrame(step);
}
function startPan(id, x, y) { gesture = { type: 'pan', ptr: id, lx: x, ly: y, samples: [] }; }
function movePan(x, y) {
  const g = gesture, dx = x - g.lx, dy = y - g.ly;
  V.scrollLeft -= dx; V.scrollTop -= dy; g.lx = x; g.ly = y;
  const t = performance.now(); g.samples.push({ t, dx, dy }); while (g.samples.length > 1 && t - g.samples[0].t > 90) g.samples.shift();
}
function endPan() {
  const g = gesture; gesture = null;
  const s = g.samples, now = performance.now();
  if (s.length < 2 || now - s[s.length - 1].t > 70) return;
  let dx = 0, dy = 0; for (const q of s) { dx += q.dx; dy += q.dy; }
  const dt = Math.max(16, s[s.length - 1].t - s[0].t);
  startInertia(dx / dt, dy / dt);
}
function startPinch() {
  stopInertia();
  const t = touchList().slice(0, 2), a = t[0][1], b = t[1][1];
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const page = pageAt(mx, my, true) || nearestPage(my);
  const pr = P.getBoundingClientRect();
  gesture = { type: 'pinch', ids: t.map(e => e[0]), d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, m0: { x: mx, y: my }, m: { x: mx, y: my }, z0: S.zoom, s: 1, page, anchor: toPage(page, mx, my) };
  P.style.transformOrigin = (mx - pr.left) + 'px ' + (my - pr.top) + 'px';
  P.style.willChange = 'transform';
}
function movePinch() {
  const g = gesture, a = ptrs.get(g.ids[0]), b = ptrs.get(g.ids[1]); if (!a || !b) return;
  g.s = clamp(Math.hypot(a.x - b.x, a.y - b.y) / g.d0, MINZ / g.z0, MAXZ / g.z0);
  g.m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  P.style.transform = `translate(${g.m.x - g.m0.x}px,${g.m.y - g.m0.y}px) scale(${g.s})`;
}
function endPinch() {
  const g = gesture; gesture = null;
  P.style.transform = ''; P.style.willChange = '';
  if (Math.abs(g.s - 1) < 0.01) { V.scrollLeft -= g.m.x - g.m0.x; V.scrollTop -= g.m.y - g.m0.y; return; }
  setZoom(g.z0 * g.s, { page: g.page, anchor: g.anchor, client: g.m });
}

V.addEventListener('contextmenu', e => e.preventDefault());
V.addEventListener('pointerdown', e => {
  if (!S.doc || e.target.closest('.editor')) return;
  if (e.pointerType === 'mouse' && e.button === 1) { e.preventDefault(); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, type: 'mouse' }); V.setPointerCapture(e.pointerId); startPan(e.pointerId, e.clientX, e.clientY); return; }
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (S.editor) { commitEditor(); return; }
  if (e.pointerType === 'touch' && S.penDown) return; // ignora a palma da mão enquanto a caneta encosta
  if (e.pointerType === 'pen') autoStylus();
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
  try { V.setPointerCapture(e.pointerId); } catch (er) { }
  stopInertia();
  if (e.pointerType === 'touch') {
    if (touchList().length >= 2) {
      if (S.action && ptrs.get(S.action.ptr) && ptrs.get(S.action.ptr).type === 'touch') cancelAction();
      if (gesture && gesture.type === 'pan') gesture = null;
      startPinch(); return;
    }
    if (S.tool === 'hand' || (S.set.stylus && PEN_ONLY.has(S.tool))) { startPan(e.pointerId, e.clientX, e.clientY); return; }
  }
  if (e.pointerType === 'pen') S.penDown = true;
  if (S.tool === 'hand') { startPan(e.pointerId, e.clientX, e.clientY); return; }
  startAction(e);
});
V.addEventListener('pointermove', e => {
  const pp = ptrs.get(e.pointerId);
  if (!pp) {
    if (S.tool === 'eraser' && e.pointerType !== 'touch' && S.doc) {
      const p = pageAt(e.clientX, e.clientY);
      const old = S.cursor && S.cursor.page;
      S.cursor = p ? { page: p.i, ...toPage(p, e.clientX, e.clientY) } : null;
      if (old != null) dirtyPage(old); if (p) dirtyPage(p.i);
    }
    return;
  }
  pp.x = e.clientX; pp.y = e.clientY;
  if (gesture) { if (gesture.type === 'pinch') movePinch(); else if (gesture.ptr === e.pointerId) movePan(e.clientX, e.clientY); return; }
  const a = S.action; if (!a || a.ptr !== e.pointerId) return;
  const evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
  for (const ev of (evs.length ? evs : [e])) { moveAction(a, toPage(a.p, ev.clientX, ev.clientY), ev); if (S.action !== a) break; }
  if (S.action === a) dirtyPage(a.page);
});
function endPtr(e, cancel) {
  const pp = ptrs.get(e.pointerId); if (!pp) return;
  ptrs.delete(e.pointerId);
  if (e.pointerType === 'pen') S.penDown = false;
  if (gesture) {
    if (gesture.type === 'pinch') { if (gesture.ids.includes(e.pointerId)) endPinch(); }
    else if (gesture.ptr === e.pointerId) endPan();
    return;
  }
  const a = S.action; if (!a || a.ptr !== e.pointerId) return;
  if (cancel) { cancelAction(); return; }
  S.action = null;
  finishAction(a, toPage(a.p, e.clientX, e.clientY));
}
V.addEventListener('pointerup', e => endPtr(e, false));
V.addEventListener('pointercancel', e => endPtr(e, true));
V.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && S.cursor && !ptrs.has(e.pointerId)) { const pg = S.cursor.page; S.cursor = null; dirtyPage(pg); } });
V.addEventListener('wheel', e => {
  if (!S.doc || !(e.ctrlKey || e.metaKey)) return;
  e.preventDefault();
  const p = pageAt(e.clientX, e.clientY, true) || nearestPage(e.clientY);
  setZoom(S.zoom * Math.exp(-e.deltaY * 0.0022), { page: p, anchor: toPage(p, e.clientX, e.clientY), client: { x: e.clientX, y: e.clientY } });
}, { passive: false });

function autoStylus() {
  if (S.set.stylus || S.set.penAsked) return;
  S.set.stylus = true; S.set.penAsked = true; saveSet(); renderDrawer();
  toast('Caneta detectada: agora a caneta desenha e o dedo rola a página. Dá para mudar no menu ☰.', 5000);
}
function startAction(e) {
  const p = pageAt(e.clientX, e.clientY), t = S.tool;
  if (!p) {
    if (t === 'select' && S.sel) { S.sel = null; dirtyAll(); renderOpts(); }
    if (e.pointerType === 'touch') startPan(e.pointerId, e.clientX, e.clientY);
    return;
  }
  const pt = toPage(p, e.clientX, e.clientY), st = S.set[t] || {};
  const a = { ptr: e.pointerId, ptype: e.pointerType, page: p.i, p, x0: pt.x, y0: pt.y, cx0: e.clientX, cy0: e.clientY, moved: false, tool: t };
  switch (t) {
    case 'pen': a.obj = { id: uid(), type: 'pen', color: st.color, w: st.w, pts: [pt.x, pt.y] }; a.sm = { ...pt }; break;
    case 'hl': a.obj = { id: uid(), type: 'hl', color: st.color, w: st.w, pts: [pt.x, pt.y] }; a.straight = st.straight; a.sm = { ...pt }; break;
    case 'neon': a.obj = { id: uid(), type: 'neon', color: st.color, w: st.w, pts: [pt.x, pt.y] }; a.sm = { ...pt }; break;
    case 'strike': a.obj = { id: uid(), type: 'strike', color: st.color, w: st.w, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y }; break;
    case 'shape': a.obj = { id: uid(), type: st.kind, color: st.color, w: st.w, fill: st.fill, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y }; break;
    case 'eraser': S.cursor = { page: p.i, x: pt.x, y: pt.y }; eraseAt(a, pt); break;
    case 'select': selectDown(a, pt); break;
  }
  S.action = a; dirtyPage(p.i);
}
function cancelAction() {
  const a = S.action; if (!a) return; S.action = null;
  if (a.snap) { S.annots = a.snap; S.undo.pop(); updUndo(); }
  S.cursor = null; dirtyAll();
}
function convertToPan(a, ev) { S.action = null; startPan(a.ptr, ev.clientX, ev.clientY); movePan(ev.clientX, ev.clientY); }
function addPt(o, pt) { const p = o.pts, n = p.length, dx = pt.x - p[n - 2], dy = pt.y - p[n - 1]; if (dx * dx + dy * dy < (1.3 / S.zoom) ** 2) return; p.push(pt.x, pt.y); }
// Estabilizador: o traço segue o dedo/caneta com um leve atraso, o que tira o tremido das curvas
function addSmooth(a, pt) { const k = a.ptype === 'mouse' ? 0.55 : 0.4; a.sm.x += (pt.x - a.sm.x) * k; a.sm.y += (pt.y - a.sm.y) * k; addPt(a.obj, a.sm); }
function catchUp(a, pt) { if (!a.sm) return; for (let k = 0; k < 5; k++) { a.sm.x += (pt.x - a.sm.x) * 0.55; a.sm.y += (pt.y - a.sm.y) * 0.55; addPt(a.obj, a.sm); } }
function smoothPts(p, passes) {
  const n = p.length / 2; if (n < 4) return p;
  let a = p;
  for (let s = 0; s < passes; s++) {
    const b = a.slice();
    for (let i = 1; i < n - 1; i++) { b[2 * i] = (a[2 * i - 2] + 2 * a[2 * i] + a[2 * i + 2]) / 4; b[2 * i + 1] = (a[2 * i - 1] + 2 * a[2 * i + 1] + a[2 * i + 3]) / 4; }
    a = b;
  }
  return a;
}
function moveAction(a, pt, ev) {
  if (!a.moved && Math.hypot(ev.clientX - a.cx0, ev.clientY - a.cy0) > (a.ptype === 'touch' ? 8 : a.ptype === 'pen' ? 10 : 4)) a.moved = true;
  const o = a.obj;
  switch (a.tool) {
    case 'pen': case 'neon': addSmooth(a, pt); break;
    case 'hl':
      if (a.straight) { let y = pt.y; if (Math.abs(pt.y - a.y0) < Math.abs(pt.x - a.x0) * 0.25) y = a.y0; o.pts = [a.x0, a.y0, pt.x, y]; }
      else addSmooth(a, pt);
      break;
    case 'strike': { let y2 = pt.y; const ang = Math.abs(Math.atan2(pt.y - a.y0, pt.x - a.x0)); if (ang < 0.18 || ang > Math.PI - 0.18) y2 = a.y0; o.x2 = pt.x; o.y2 = y2; break; }
    case 'shape': o.x2 = pt.x; o.y2 = pt.y; break;
    case 'eraser': S.cursor = { page: a.page, x: pt.x, y: pt.y }; eraseAt(a, pt); break;
    case 'select': selectMove(a, pt, ev); break;
    case 'text': case 'tag': case 'math': if (a.moved && a.ptype === 'touch') convertToPan(a, ev); break;
  }
}
const STAMPS = new Set(['check', 'cross', 'star']);
function finishAction(a, pt) {
  const o = a.obj;
  switch (a.tool) {
    case 'pen': case 'hl': if (!(o.type === 'hl' && a.straight)) { catchUp(a, pt); o.pts = smoothPts(o.pts, 3); } addObj(a.page, o); break;
    case 'neon': catchUp(a, pt); o.pts = smoothPts(o.pts, 3); S.neon.push({ ...o, page: a.page, born: performance.now(), life: S.set.neon.dur * 1000 }); runNeon(); break;
    case 'strike': if (a.moved) addObj(a.page, o); break;
    case 'shape': {
      if (!a.moved || (Math.abs(o.x2 - o.x1) < 4 && Math.abs(o.y2 - o.y1) < 4)) {
        const k = o.type;
        if (STAMPS.has(k)) { o.x1 = pt.x - 16; o.y1 = pt.y - 16; o.x2 = pt.x + 16; o.y2 = pt.y + 16; }
        else if (k === 'line' || k === 'arrow') { o.x1 = pt.x - 40; o.x2 = pt.x + 40; o.y1 = o.y2 = pt.y; }
        else { o.x1 = pt.x - 45; o.y1 = pt.y - 28; o.x2 = pt.x + 45; o.y2 = pt.y + 28; }
      }
      addObj(a.page, o); break;
    }
    case 'text': case 'tag': case 'math': {
      // com caneta/mouse, um toque que "escorrega" um pouco continua valendo como toque
      if (a.moved && a.ptype === 'touch') break;
      const tp = a.ptype === 'touch' ? pt : { x: a.x0, y: a.y0 };
      if (a.tool === 'text') textTap(a.page, tp); else if (a.tool === 'tag') tagTap(a.page, tp); else mathTap(a.page, tp);
      break;
    }
    case 'select': selectUp(a); break;
    case 'eraser': if (a.ptype === 'touch') S.cursor = null; if (a.erased) afterChange(a.page); break;
  }
  dirtyPage(a.page);
}
function eraseAt(a, pt) {
  const tol = S.set.eraser.r / S.zoom, arr = list(a.page);
  const victims = arr.filter(o => hit(o, pt.x, pt.y, tol, false));
  if (!victims.length) return;
  if (!a.erased) { a.snap = snapshot(); pushHistory(); a.erased = true; updUndo(); }
  S.annots[a.page] = arr.filter(o => !victims.includes(o));
  if (S.sel && victims.some(v => v.id === S.sel.id)) S.sel = null;
}

/* ---- Selecionar / mover / redimensionar ---- */
const KEEP_ASPECT = new Set(['image', 'math', 'text', 'tag', 'check', 'cross', 'star']);
function selectDown(a, pt) {
  const cur = selObj();
  if (cur && S.sel.page === a.page) {
    const b = bbox(cur), c = selCorners(b), tol = 24 / S.zoom;
    for (let k = 0; k < 4; k++) if (Math.hypot(pt.x - c[k][0], pt.y - c[k][1]) <= tol) {
      const bc = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]];
      a.mode = 'resize'; a.o0 = cur; a.ob = b; a.fixed = bc[(k + 2) % 4]; return;
    }
  }
  const o = topHit(a.page, pt.x, pt.y, 12 / S.zoom, true);
  if (o) {
    a.dbl = S.lastTap && S.lastTap.id === o.id && performance.now() - S.lastTap.t < 400;
    S.sel = { page: a.page, id: o.id }; a.mode = 'move'; a.o0 = o; a.ob = bbox(o);
  } else { S.sel = null; a.mode = 'none'; }
  dirtyAll(); renderOpts();
}
function transformInto(dst, src, ob, nb) {
  const kx = ob.w ? nb.w / ob.w : 1, ky = ob.h ? nb.h / ob.h : 1;
  const mx = x => nb.x + (x - ob.x) * kx, my = y => nb.y + (y - ob.y) * ky;
  switch (src.type) {
    case 'pen': case 'hl': case 'neon': dst.pts = src.pts.map((v, i) => i % 2 ? my(v) : mx(v)); break;
    case 'text': case 'tag': dst.size = Math.max(4, (src.size || 16) * ky); dst.x = mx(src.x); dst.y = my(src.y); break;
    case 'image': case 'math': dst.x = mx(src.x); dst.y = my(src.y); dst.w = src.w * kx; dst.h = src.h * ky; if (src.type === 'math') dst.size = Math.max(4, (src.size || 32) * ky); break;
    default: dst.x1 = mx(src.x1); dst.y1 = my(src.y1); dst.x2 = mx(src.x2); dst.y2 = my(src.y2);
  }
}
function selectMove(a, pt, ev) {
  if (a.mode === 'none') { if (a.moved && a.ptype === 'touch') convertToPan(a, ev); return; }
  if (!a.moved) return;
  if (!a.cur) { a.snap = snapshot(); pushHistory(); a.cur = cloneObj(a.o0); replaceObj(a.page, a.o0, a.cur); updUndo(); }
  let nb;
  if (a.mode === 'move') nb = { x: a.ob.x + pt.x - a.x0, y: a.ob.y + pt.y - a.y0, w: a.ob.w, h: a.ob.h };
  else {
    const [fx, fy] = a.fixed; let w = pt.x - fx, h = pt.y - fy;
    const sw = Math.sign(w) || 1, sh = Math.sign(h) || 1; let aw = Math.max(8, Math.abs(w)), ah = Math.max(8, Math.abs(h));
    if (KEEP_ASPECT.has(a.o0.type) && a.ob.h > 0) { const r = a.ob.w / a.ob.h; if (aw / ah > r) ah = aw / r; else aw = ah * r; }
    w = aw * sw; h = ah * sh;
    nb = { x: Math.min(fx, fx + w), y: Math.min(fy, fy + h), w: aw, h: ah };
  }
  transformInto(a.cur, a.o0, a.ob, nb);
}
function selectUp(a) {
  if (a.mode === 'move' && !a.moved) {
    if (a.dbl && (a.o0.type === 'text' || a.o0.type === 'tag' || a.o0.type === 'math')) { S.lastTap = null; editObj(a.page, a.o0); return; }
    S.lastTap = { id: a.o0.id, t: performance.now() };
  }
  if (a.cur) afterChange(a.page);
}
function editObj(pi, o) { if (o.type === 'text') openTextEditor(pi, o); else if (o.type === 'tag') openTagDialog(pi, null, o); else if (o.type === 'math') openMathDialog(pi, null, o); }

/* ---- Texto ---- */
function textTap(pi, pt) {
  const o = topHit(pi, pt.x, pt.y, 6 / S.zoom, true);
  if (o && o.type === 'text') return openTextEditor(pi, o);
  if (o && o.type === 'tag') return openTagDialog(pi, null, o);
  openTextEditor(pi, null, pt);
}
function openTextEditor(pi, obj, pt) {
  commitEditor();
  const p = S.doc.pages[pi], st = S.set.text;
  if (obj) Object.assign(st, { font: obj.font, size: Math.round(obj.size), color: obj.color, bold: !!obj.bold, italic: !!obj.italic, bg: obj.bg || 'none' });
  const o = obj ? { ...obj } : { id: uid(), type: 'text', x: pt.x, y: pt.y - st.size * 0.65, text: '', font: st.font, size: st.size, color: st.color, bold: st.bold, italic: st.italic, bg: st.bg };
  const ta = document.createElement('textarea'); ta.className = 'editor'; ta.value = o.text || ''; ta.rows = 1;
  ta.setAttribute('autocapitalize', 'sentences');
  p.el.appendChild(ta);
  S.editor = { pi, o, orig: obj, ta };
  ta.addEventListener('input', () => { S.editor && (S.editor.o.text = ta.value); autosize(); });
  ta.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); commitEditor(); } });
  styleEditor();
  ta.focus({ preventScroll: true });
  setTimeout(() => { try { ta.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { } }, 350);
  if (S.tool !== 'text') setTool('text', true); else renderOpts();
  dirtyPage(pi);
}
function styleEditor() {
  const e = S.editor; if (!e) return;
  const o = e.o, z = S.zoom, ta = e.ta, m = textMetrics({ ...o, text: o.text || ' ' });
  ta.style.left = (o.x + m.pad) * z + 'px'; ta.style.top = (o.y + m.pad) * z + 'px';
  ta.style.font = fontCss(o, o.size * z); ta.style.lineHeight = (o.size * 1.25 * z) + 'px'; ta.style.color = o.color;
  ta.style.background = TEXT_BG[o.bg] ? TEXT_BG[o.bg] : 'rgba(255,255,255,.55)';
  autosize();
}
function autosize() {
  const e = S.editor; if (!e) return;
  const ta = e.ta, m = textMetrics({ ...e.o, text: (ta.value || ' ') + 'W' });
  ta.style.width = Math.max(60, (m.w - m.pad * 2) * S.zoom + 8) + 'px';
  ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px';
}
function commitEditor() {
  const e = S.editor; if (!e) return; S.editor = null;
  const text = e.ta.value.replace(/\s+$/, '');
  e.ta.remove();
  const o = { ...e.o, text };
  if (e.orig) {
    if (!text) removeObj(e.pi, e.orig);
    else if (JSON.stringify(o) !== JSON.stringify(e.orig)) { pushHistory(); replaceObj(e.pi, e.orig, o); afterChange(e.pi); }
  } else if (text) addObj(e.pi, o);
  renderOpts(); dirtyPage(e.pi);
}

/* ---- Etiquetas ---- */
function tagTap(pi, pt) {
  const o = topHit(pi, pt.x, pt.y, 6 / S.zoom, true);
  if (o && o.type === 'tag') return openTagDialog(pi, null, o);
  openTagDialog(pi, pt, null);
}
function openTagDialog(pi, pt, obj) {
  const st = S.set.tag;
  let color = obj ? obj.color : st.color, style = obj ? obj.style : st.style;
  const html = `<h3>${obj ? 'Editar etiqueta' : 'Nova etiqueta'}</h3>
    <input type="text" id="tgtx" maxlength="200" placeholder="Texto da etiqueta" value="${esc(obj ? obj.text : '')}">
    <div class="row">${TAG_PRESETS.map(t => `<button class="chip" data-pre="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <div class="row" id="tgcol">${TAG_COLORS.map(c => `<button class="sw${c === color ? ' on' : ''}" data-c="${c}" style="background:${c}" aria-label="cor"></button>`).join('')}</div>
    <div class="row" id="tgsty"><button class="chip${style === 'tag' ? ' on' : ''}" data-st="tag">${ico('tag')} Etiqueta</button><button class="chip${style === 'note' ? ' on' : ''}" data-st="note">${ico('s_rect')} Nota adesiva</button></div>
    <div class="acts">${obj ? '<button class="btn danger" data-r="del">Excluir</button>' : ''}<button class="btn" data-r="no">Cancelar</button><button class="btn pri" id="tgok">OK</button></div>`;
  modal(html, (m, close) => {
    const inp = $('#tgtx', m); setTimeout(() => inp.focus(), 60);
    m.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.pre) { inp.value = b.dataset.pre; inp.focus(); }
      if (b.dataset.c) { color = b.dataset.c; m.querySelectorAll('#tgcol .sw').forEach(x => x.classList.toggle('on', x === b)); }
      if (b.dataset.st) { style = b.dataset.st; m.querySelectorAll('#tgsty .chip').forEach(x => x.classList.toggle('on', x === b)); }
      if (b.id === 'tgok') done();
    });
    inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') done(); });
    function done() {
      const text = inp.value.trim(); if (!text) { inp.focus(); return; }
      st.color = color; st.style = style; saveSet();
      if (obj) { pushHistory(); replaceObj(pi, obj, { ...obj, text, color, style }); afterChange(pi); }
      else { const o = { id: uid(), type: 'tag', text, color, style, size: 16, x: pt.x, y: pt.y }; const m2 = tagMetrics(o); o.y -= m2.h / 2; addObj(pi, o); }
      close('ok'); renderDrawer();
    }
  }).then(r => { if (r === 'del' && obj) { removeObj(pi, obj); renderDrawer(); } });
}

/* ---- Imagens ---- */
function fileToDataURL(f) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); }); }
function loadImage(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; }); }
async function prepImage(file) {
  const raw = await fileToDataURL(file);
  const im = await loadImage(raw);
  const max = 1800, k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
  if (k === 1 && file.size < 1.5e6 && /image\/(png|jpeg)/.test(file.type)) return { src: raw, im };
  const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  const src = /png|gif|webp/.test(file.type) ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.88);
  return { src, im: await loadImage(src) };
}
async function insertImage(file) {
  if (!S.doc) return;
  loading('Inserindo imagem…');
  try {
    const { src, im } = await prepImage(file);
    const pi = currentPage(), p = S.doc.pages[pi];
    let w = im.naturalWidth, h = im.naturalHeight; const k = Math.min(1, p.w * 0.6 / w, p.h * 0.4 / h); w *= k; h *= k;
    const vr = V.getBoundingClientRect(), pr = p.el.getBoundingClientRect();
    const cy = clamp(((vr.top + vr.height / 2) - pr.top) / S.zoom, h / 2, p.h - h / 2);
    const o = { id: uid(), type: 'image', iid: uid(), src, x: p.w / 2 - w / 2, y: cy - h / 2, w, h };
    imgCache.set(o.iid, im);
    addObj(pi, o);
    S.sel = { page: pi, id: o.id }; setTool('select');
    toast('Arraste para mover. Puxe os cantos para mudar o tamanho.');
  } catch (e) { console.warn(e); toast('Não consegui abrir essa imagem.'); }
  loading(false);
}

/* ---------------- Salvar ---------------- */
let saveT = 0;
function setSaveSt(c) { const el = $('#savest'); el.className = 'doconly ' + (c || ''); el.title = c === 'err' ? 'Não foi possível salvar no aparelho' : c === 'busy' ? 'Salvando…' : 'Salvo no aparelho'; }
function scheduleSave() { setSaveSt('busy'); clearTimeout(saveT); saveT = setTimeout(saveNow, 600); }
async function saveNow() {
  clearTimeout(saveT);
  if (!S.doc) return;
  const data = {}; for (const k in S.annots) if (S.annots[k].length) data[k] = S.annots[k];
  try { await DB.put('annots', { id: S.doc.id, data, updated: Date.now() }); setSaveSt(''); } catch (e) { setSaveSt('err'); }
}
let metaT = 0;
function scheduleMetaPage() { clearTimeout(metaT); metaT = setTimeout(async () => { if (!S.doc) return; const m = await DB.get('meta', S.doc.id); if (m) { m.lastPage = currentPage(); DB.put('meta', m).catch(() => { }); } }, 1200); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { commitEditor(); saveNow(); } });
window.addEventListener('pagehide', () => saveNow());

/* ---------------- Abrir documentos ---------------- */
async function docId(name, buf) {
  try { const h = await crypto.subtle.digest('SHA-256', buf.subarray(0, Math.min(buf.length, 2 << 20))); return [...new Uint8Array(h)].slice(0, 10).map(b => b.toString(16).padStart(2, '0')).join('') + '_' + buf.length; }
  catch (e) { let h = 2166136261; const n = Math.min(buf.length, 2 << 20); for (let i = 0; i < n; i += 7) { h ^= buf[i]; h = Math.imul(h, 16777619); } return (h >>> 0).toString(16) + '_' + buf.length; }
}
async function openFile(file, extra) {
  if (!file) return;
  if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) { toast('Escolha um arquivo PDF.'); return; }
  loading('Abrindo ' + file.name + '…');
  try {
    const buf = new Uint8Array(await file.arrayBuffer());
    const id = await docId(file.name, buf);
    try { await DB.put('files', { id, data: buf }); } catch (e) { console.warn('sem espaço para guardar o PDF', e); }
    await loadDoc(id, file.name, buf, extra);
  } catch (e) { console.warn(e); loading(false); toast('Não consegui abrir esse arquivo.'); }
}
function askPassword(wrong) {
  return modal(`<h3>PDF protegido</h3><p>${wrong ? 'Senha incorreta. Tente de novo.' : 'Digite a senha para abrir este PDF.'}</p><input type="password" id="pw"><div class="acts"><button class="btn" data-r="__cancel">Cancelar</button><button class="btn pri" id="pwok">Abrir</button></div>`,
    (m, close) => { const i = $('#pw', m); setTimeout(() => i.focus(), 60); $('#pwok', m).onclick = () => close(i.value); i.onkeydown = e => { if (e.key === 'Enter') close(i.value); }; })
    .then(v => (v == null || v === '__cancel') ? null : v);
}
async function loadDoc(id, name, buf, extra) {
  extra = extra || {};
  await closeDoc();
  loading('Abrindo ' + name + '…');
  const task = pdfjsLib.getDocument({ data: buf.slice(), isEvalSupported: false });
  let password = null;
  task.onPassword = (cb, reason) => { loading(false); askPassword(reason === 2).then(pw => { if (pw == null) task.destroy(); else { password = pw; loading('Abrindo…'); cb(pw); } }); };
  let pdf;
  try { pdf = await task.promise; } catch (e) { loading(false); if (!/destroy/i.test(String(e && e.message))) toast('Não consegui abrir este PDF.'); return; }
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const pg = await pdf.getPage(i), vp = pg.getViewport({ scale: 1 });
    pages.push({ i: i - 1, w: vp.width, h: vp.height });
    if (i % 25 === 0) loading(`Lendo páginas ${i} de ${pdf.numPages}…`);
  }
  const saved = await DB.get('annots', id);
  const meta = (await DB.get('meta', id)) || {};
  if (extra.template) meta.template = extra.template;
  S.doc = { id, name, bytes: buf, pdf, pages, password, template: meta.template || null };
  S.annots = (saved && saved.data) || {}; S.undo = []; S.redo = []; S.sel = null; S.neon = []; S.action = null;
  document.body.classList.remove('nodoc'); $('#home').style.display = 'none';
  $('#docname').textContent = name.replace(/\.pdf$/i, '');
  buildPages(); fitWidth(); updUndo(); setSaveSt(''); renderOpts(); renderDrawer();
  V.scrollTop = 0; V.scrollLeft = 0;
  if (extra.gotoPage != null) requestAnimationFrame(() => scrollToPage(extra.gotoPage));
  else if (meta.lastPage) requestAnimationFrame(() => scrollToPage(meta.lastPage));
  updIndicator();
  loading(false);
  let thumb = meta.thumb;
  if (!thumb) { try { thumb = await makeThumb(pdf); } catch (e) { } }
  if (extra.gotoPage != null) thumb = meta.thumb;
  DB.put('meta', { ...meta, id, name, size: buf.length, pages: pdf.numPages, opened: Date.now(), thumb }).catch(() => { });
  try { history.replaceState(null, '', location.pathname); } catch (e) { }
}
async function makeThumb(pdf) {
  const pg = await pdf.getPage(1), vp0 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 120 / vp0.width });
  const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
  await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  return c.toDataURL('image/jpeg', 0.7);
}
async function closeDoc() {
  commitEditor();
  if (!S.doc) return;
  await saveNow();
  const d = S.doc; S.doc = null;
  if (ioNear) ioNear.disconnect(); if (ioFar) ioFar.disconnect();
  for (const p of d.pages) releasePage(p);
  P.innerHTML = '';
  try { await d.pdf.destroy(); } catch (e) { }
  imgCache.clear();
}
async function goHome() {
  await closeDoc();
  document.body.classList.add('nodoc'); $('#home').style.display = 'flex'; $('#docname').textContent = 'PDF Notas'; $('#pgind').style.display = 'none';
  renderRecents(); renderDrawer();
}
async function renderRecents() {
  const all = (await DB.all('meta')).sort((a, b) => (b.opened || 0) - (a.opened || 0));
  const el = $('#recents');
  if (!all.length) { el.innerHTML = '<div class="empty">Nenhum documento ainda. Os PDFs que você abrir ficam aqui, com as anotações salvas.</div>'; return; }
  el.innerHTML = all.map(m => `<div class="recent" data-id="${esc(m.id)}">${m.thumb ? `<img alt="" src="${esc(m.thumb)}">` : '<div class="ph"></div>'}
    <button class="tx" data-open="${esc(m.id)}" style="text-align:left"><b>${esc(m.name)}</b><small>${m.pages || '?'} pág. · ${new Date(m.opened || Date.now()).toLocaleDateString('pt-BR')}</small></button>
    <button class="hb" data-del="${esc(m.id)}" aria-label="Remover">${ico('trash')}</button></div>`).join('');
}
$('#recents').addEventListener('click', async e => {
  const o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]');
  if (o) {
    const id = o.dataset.open; loading('Abrindo…');
    const f = await DB.get('files', id), m = await DB.get('meta', id);
    if (!f) { loading(false); toast('O arquivo não está mais guardado. Abra o PDF de novo.'); return; }
    await loadDoc(id, (m && m.name) || 'documento.pdf', f.data);
  }
  if (d) {
    const id = d.dataset.del, m = await DB.get('meta', id);
    if (await confirmBox('Remover do app?', `"${m ? m.name : ''}" e todas as anotações dele serão apagados deste aparelho. O arquivo original não é afetado.`, 'Remover')) {
      await DB.del('meta', id); await DB.del('files', id); await DB.del('annots', id); renderRecents();
    }
  }
});

/* ---------------- Exportar ---------------- */
async function ensureAssets() {
  try { await Promise.all(FONTS.map(f => document.fonts.load('400 20px ' + f.css))); await document.fonts.ready; } catch (e) { }
  const ims = [];
  for (const k in S.annots) for (const o of S.annots[k]) if (o.type === 'image') { const im = getImg(o); if (!im.complete) ims.push(new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); })); }
  await Promise.all(ims);
}
function layerCanvas(p, objs, sc) {
  const c = document.createElement('canvas'); c.width = Math.ceil(p.w * sc); c.height = Math.ceil(p.h * sc);
  const ctx = c.getContext('2d'); ctx.setTransform(sc, 0, 0, sc, 0, 0);
  for (const o of objs) drawObj(ctx, o, sc);
  return c;
}
const toBlob = (c, type, q) => new Promise(r => c.toBlob(r, type, q));
async function exportVector() {
  const { PDFDocument, degrees, BlendMode } = window.PDFLib;
  const doc = await PDFDocument.load(S.doc.bytes, { updateMetadata: false });
  const pages = doc.getPages();
  let n = 0;
  for (const p of S.doc.pages) {
    const objs = S.annots[p.i] || []; if (!objs.length) continue;
    loading(`Gravando anotações… página ${p.i + 1}`);
    const pg = pages[p.i], cb = pg.getCropBox(), rot = ((pg.getRotation().angle % 360) + 360) % 360;
    const sc = Math.min(2.8, Math.sqrt(14e6 / (p.w * p.h)));
    for (const layer of ['hl', 'ink']) {
      const sub = objs.filter(o => layer === 'hl' ? o.type === 'hl' : o.type !== 'hl'); if (!sub.length) continue;
      const blob = await toBlob(layerCanvas(p, sub, sc), 'image/png');
      const img = await doc.embedPng(new Uint8Array(await blob.arrayBuffer()));
      let x = cb.x, y = cb.y, w = cb.width, h = cb.height;
      if (rot === 90) { x = cb.x + cb.width; w = cb.height; h = cb.width; }
      else if (rot === 180) { x = cb.x + cb.width; y = cb.y + cb.height; }
      else if (rot === 270) { y = cb.y + cb.height; w = cb.height; h = cb.width; }
      const opt = { x, y, width: w, height: h, rotate: degrees(rot) };
      if (layer === 'hl') opt.blendMode = BlendMode.Multiply;
      pg.drawImage(img, opt); n++;
    }
  }
  return doc.save();
}
async function exportRaster() {
  const { PDFDocument } = window.PDFLib;
  const out = await PDFDocument.create();
  for (const p of S.doc.pages) {
    loading(`Gerando página ${p.i + 1} de ${S.doc.pages.length}…`);
    const sc = Math.min(2.2, Math.sqrt(10e6 / (p.w * p.h)));
    const pg = await S.doc.pdf.getPage(p.i + 1), vp = pg.getViewport({ scale: sc });
    const c = document.createElement('canvas'); c.width = Math.ceil(p.w * sc); c.height = Math.ceil(p.h * sc);
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: ctx, viewport: vp }).promise;
    const objs = S.annots[p.i] || [];
    const hl = objs.filter(o => o.type === 'hl'), ink = objs.filter(o => o.type !== 'hl');
    if (hl.length) { ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(layerCanvas(p, hl, sc), 0, 0); ctx.globalCompositeOperation = 'source-over'; }
    if (ink.length) ctx.drawImage(layerCanvas(p, ink, sc), 0, 0);
    const blob = await toBlob(c, 'image/jpeg', 0.9);
    const img = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
    const page = out.addPage([p.w, p.h]); page.drawImage(img, { x: 0, y: 0, width: p.w, height: p.h });
  }
  return out.save();
}
async function exportPdf() {
  if (!S.doc) return;
  commitEditor();
  loading('Gerando PDF…');
  let bytes, raster = false;
  try {
    await ensureAssets();
    try { bytes = await exportVector(); } catch (e) { console.warn('exportação direta falhou, usando imagem', e); raster = true; bytes = await exportRaster(); }
  } catch (e) { console.warn(e); loading(false); toast('Não consegui gerar o PDF.'); return; }
  loading(false);
  const name = S.doc.name.replace(/\.pdf$/i, '') + ' (anotado).pdf';
  const file = new File([bytes], name, { type: 'application/pdf' });
  const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
  const kb = bytes.length > 1048576 ? (bytes.length / 1048576).toFixed(1) + ' MB' : Math.round(bytes.length / 1024) + ' KB';
  modal(`<h3>PDF pronto</h3><p><b style="color:var(--ink)">${esc(name)}</b><br>${kb}${raster ? ' · as páginas foram gravadas como imagem (PDF protegido)' : ''}</p>
    <div class="acts" style="justify-content:stretch;flex-direction:column">
      ${canShare ? `<button class="btn pri" id="exsh" style="display:flex;align-items:center;justify-content:center;gap:8px">${ico('share')} Compartilhar / salvar no Drive</button>` : ''}
      <button class="btn ${canShare ? '' : 'pri'}" id="exdl" style="display:flex;align-items:center;justify-content:center;gap:8px">${ico('download')} Baixar no aparelho</button>
      <button class="btn" data-r="x">Fechar</button></div>`, (m, close) => {
    const sh = $('#exsh', m);
    if (sh) sh.onclick = async () => { try { await navigator.share({ files: [file], title: name }); close(); } catch (e) { if (e && e.name !== 'AbortError') toast('O compartilhamento não está disponível aqui. Use "Baixar".'); } };
    $('#exdl', m).onclick = async () => {
      if (dlCap) {
        try { await dlCap.save({ filename: name, data: file }); close(); return; }
        catch (e) { try { await dlCap.save({ filename: name, data: bytes }); close(); return; } catch (e2) { toast('Download cancelado ou bloqueado.'); return; } }
      }
      try {
        const url = URL.createObjectURL(file), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000); toast('Salvo em Downloads.'); close();
      } catch (e) { toast('O download foi bloqueado aqui. Abra o app instalado para exportar.'); }
    };
  });
}

let dlCap = null;
try { if (window.claude && window.claude.use) window.claude.use('downloads').then(d => { dlCap = d; }).catch(() => { }); } catch (e) { }

/* ---------------- Barra de ferramentas e opções ---------------- */
function renderToolbar() {
  $('#toolbar').innerHTML = TOOLS.map(([id, label]) => `<button class="tb${S.tool === id ? ' on' : ''}" data-tool="${id}"><span class="ic">${ico(id)}</span>${label}</button>`).join('');
  const on = $('#toolbar .tb.on'); if (on) try { on.scrollIntoView({ inline: 'nearest', block: 'nearest' }); } catch (e) { }
}
function setTool(t, keepEditor, fromBar) {
  if (t === 'image') { $('#fimg').click(); return; }
  if (!keepEditor) commitEditor();
  if (S.tool === t) { if (fromBar) S.optsHidden = !S.optsHidden; renderOpts(); dirtyAll(); return; }
  S.tool = t; S.set.tool = t; saveSet(); S.optsHidden = false;
  if (t !== 'eraser' && S.cursor) S.cursor = null;
  renderToolbar(); renderOpts(); dirtyAll();
}
$('#toolbar').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool, false, true); });
const swatches = (cols, cur, key = 'color') => cols.map(c => `<button class="sw${c.toLowerCase() === String(cur).toLowerCase() ? ' on' : ''}" data-k="${key}" data-v="${c}" style="background:${c}" aria-label="cor ${c}"></button>`).join('')
  + `<label class="sw custom${cols.map(x => x.toLowerCase()).includes(String(cur).toLowerCase()) ? '' : ' on'}" aria-label="outra cor"><input type="color" data-k="${key}" value="${/^#[0-9a-f]{6}$/i.test(cur) ? cur : '#000000'}"></label>`;
const range = (key, min, max, val, step = 1) => `<input type="range" data-k="${key}" min="${min}" max="${max}" step="${step}" value="${val}"><span class="wv">${val}</span>`;
const chip = (key, val, label, on, extra = '') => `<button class="chip${on ? ' on' : ''} ${extra}" data-k="${key}" data-v="${esc(val)}">${label}</button>`;
const grp = (inner, label) => `<div class="grp">${label ? `<span class="lbl">${label}</span>` : ''}${inner}</div>`;
const SEP = '<span class="sep"></span>';
function renderOpts() {
  const el = $('#opts'), t = S.tool, st = S.set[t];
  el.classList.toggle('hide', S.optsHidden || !S.doc);
  let h = '';
  switch (t) {
    case 'hand': h = `<span class="lbl">Arraste para rolar · pinça com dois dedos para zoom · <b style="color:var(--ink)">${S.set.stylus ? 'Modo caneta ligado' : 'Dedo desenha nas ferramentas'}</b></span>`; break;
    case 'pen': h = grp(swatches(PEN_COLORS, st.color)) + SEP + grp(range('w', 1, 24, st.w), 'Espessura'); break;
    case 'hl': h = grp(swatches(HL_COLORS, st.color)) + SEP + grp(range('w', 6, 44, st.w), 'Espessura') + SEP + chip('straight', st.straight ? '0' : '1', 'Linha reta', st.straight); break;
    case 'neon': h = grp(swatches(NEON_COLORS, st.color)) + SEP + grp(range('w', 2, 20, st.w), 'Espessura') + SEP + grp([2, 3, 5, 8].map(d => chip('dur', d, d + ' s', st.dur === d)).join(''), 'Some em'); break;
    case 'strike': h = grp(swatches(PEN_COLORS, st.color)) + SEP + grp(range('w', 1, 12, st.w), 'Espessura') + `<span class="lbl">Linha reta (trava na horizontal)</span>`; break;
    case 'shape': h = grp(SHAPES.map(([k, l]) => `<button class="chip ico${st.kind === k ? ' on' : ''}" data-k="kind" data-v="${k}" aria-label="${l}" title="${l}">${ico('s_' + k)}</button>`).join(''))
      + SEP + grp(chip('fill', 'none', 'Vazio', st.fill === 'none') + chip('fill', 'soft', 'Suave', st.fill === 'soft') + chip('fill', 'solid', 'Cheio', st.fill === 'solid'), 'Fundo')
      + SEP + grp(swatches(PEN_COLORS, st.color)) + SEP + grp(range('w', 1, 16, st.w), 'Espessura'); break;
    case 'text': {
      const ed = S.editor ? `<button class="chip on" data-act="done">${ico('check')} Concluir</button>${SEP}` : '';
      h = ed + grp(FONTS.map(f => `<button class="chip${st.font === f.id ? ' on' : ''}" data-k="font" data-v="${f.id}" style="font-family:${esc(f.css)};font-size:16px">${f.label}</button>`).join(''))
        + SEP + grp([12, 16, 20, 28, 40, 56].map(s => chip('size', s, s, st.size === s)).join('') + range('size', 8, 120, st.size), 'Tamanho')
        + SEP + grp(chip('bold', st.bold ? '0' : '1', '<b>N</b>', st.bold, 'ico') + chip('italic', st.italic ? '0' : '1', '<i>I</i>', st.italic, 'ico'))
        + SEP + grp(swatches(PEN_COLORS, st.color))
        + SEP + grp(chip('bg', 'none', 'Sem', st.bg === 'none') + chip('bg', 'yellow', 'Amarelo', st.bg === 'yellow') + chip('bg', 'white', 'Branco', st.bg === 'white') + chip('bg', 'pink', 'Rosa', st.bg === 'pink'), 'Fundo');
      if (!S.editor) h = `<span class="lbl">Toque na página para escrever</span>${SEP}` + h;
      break;
    }
    case 'tag': h = `<span class="lbl">Toque na página para colocar uma etiqueta ou nota</span>` + SEP + grp(chip('style', 'tag', ico('tag') + ' Etiqueta', st.style === 'tag') + chip('style', 'note', ico('s_rect') + ' Nota', st.style === 'note')) + SEP + grp(swatches(TAG_COLORS, st.color)); break;
    case 'math': h = `<span class="lbl">Toque na página para escrever uma fórmula (estilo LaTeX)</span>` + SEP + grp(swatches(PEN_COLORS.slice(0, 9), st.color)) + SEP + grp([20, 32, 44, 60].map(z => chip('size', z, z, st.size === z)).join(''), 'Tamanho'); break;
    case 'eraser': h = `<span class="lbl">Toque ou passe sobre a anotação para apagar</span>` + SEP + grp(range('r', 6, 50, st.r), 'Tamanho') + SEP + `<button class="chip danger" data-act="clearpage">${ico('broom')} Limpar página</button>`; break;
    case 'select': {
      const o = selObj();
      if (!o) { h = `<span class="lbl">Toque numa anotação para selecionar · arraste para mover · cantos para redimensionar · toque duas vezes num texto para editar</span>`; break; }
      const colorable = !['image', 'math'].includes(o.type);
      const pal = o.type === 'hl' ? HL_COLORS : o.type === 'neon' ? NEON_COLORS : o.type === 'tag' ? TAG_COLORS : PEN_COLORS;
      h = `<button class="chip" data-act="del">${ico('trash')} Excluir</button><button class="chip" data-act="dup">${ico('copy')} Duplicar</button>`
        + ((o.type === 'text' || o.type === 'tag' || o.type === 'math') ? `<button class="chip" data-act="edit">${ico('pen')} Editar</button>` : '')
        + `<button class="chip ico" data-act="front" title="Trazer para frente">${ico('front')}</button><button class="chip ico" data-act="back" title="Enviar para trás">${ico('back')}</button>`
        + (colorable ? SEP + grp(swatches(pal, o.color, 'selcolor')) : '');
      break;
    }
  }
  el.innerHTML = h;
}
function applySetting(k, v, live) {
  const t = S.tool;
  if (k === 'selcolor') {
    const o = selObj(); if (!o) return;
    pushHistory(); const n = { ...o, color: v }; replaceObj(S.sel.page, o, n); afterChange(S.sel.page); return;
  }
  const st = S.set[t]; if (!st) return;
  const num = ['w', 'size', 'r', 'dur'].includes(k), bool = ['straight', 'bold', 'italic'].includes(k);
  st[k] = num ? +v : bool ? v === '1' : v;
  saveSet();
  if (t === 'text' && S.editor) { const map = { font: 'font', size: 'size', color: 'color', bold: 'bold', italic: 'italic', bg: 'bg' }; if (map[k]) { S.editor.o[map[k]] = st[k]; styleEditor(); } }
  if (!live) renderOpts();
}
const OPTS = $('#opts');
OPTS.addEventListener('pointerdown', e => { if (S.editor && e.target.closest('button,label,input')) e.preventDefault(); }); // mantém o teclado aberto
OPTS.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.k) { applySetting(b.dataset.k, b.dataset.v); if (S.editor) S.editor.ta.focus({ preventScroll: true }); return; }
  const act = b.dataset.act, o = selObj();
  if (act === 'done') commitEditor();
  else if (act === 'clearpage') {
    const pi = currentPage();
    if (!list(pi).length) { toast('Esta página não tem anotações.'); return; }
    if (await confirmBox('Limpar página ' + (pi + 1) + '?', 'Todas as anotações desta página serão apagadas. Dá para desfazer.', 'Limpar')) { pushHistory(); S.annots[pi] = []; S.sel = null; afterChange(pi); }
  }
  else if (o) {
    const pi = S.sel.page, arr = list(pi);
    if (act === 'del') { removeObj(pi, o); renderDrawer(); }
    else if (act === 'dup') { const c = cloneObj(o); c.id = uid(); transformInto(c, o, bbox(o), { ...bbox(o), x: bbox(o).x + 14, y: bbox(o).y + 14 }); addObj(pi, c); S.sel = { page: pi, id: c.id }; renderOpts(); renderDrawer(); }
    else if (act === 'edit') editObj(pi, o);
    else if (act === 'front' || act === 'back') { pushHistory(); const k = arr.indexOf(o); arr.splice(k, 1); act === 'front' ? arr.push(o) : arr.unshift(o); afterChange(pi); }
  }
});
OPTS.addEventListener('input', e => {
  const i = e.target; if (!i.dataset.k) return;
  if (i.type === 'range') { const w = i.nextElementSibling; if (w) w.textContent = i.value; applySetting(i.dataset.k, i.value, true); }
});
OPTS.addEventListener('change', e => {
  const i = e.target; if (!i.dataset.k) return;
  if (i.type === 'color') applySetting(i.dataset.k, i.value);
  if (i.type === 'range') { if (S.tool === 'text') renderOpts(); if (S.editor) S.editor.ta.focus({ preventScroll: true }); }
});

/* ---------------- PDF em branco ---------------- */
const MM = 72 / 25.4;
const PAPERS = [['a4', 'A4 em pé', 595.28, 841.89], ['a4l', 'A4 deitado', 841.89, 595.28], ['letter', 'Carta', 612, 792], ['a5', 'A5', 419.53, 595.28]];
const BGS = [['blank', 'Branco'], ['lined', 'Pautado'], ['grid', 'Quadriculado'], ['dots', 'Pontilhado']];
function drawTemplate(page, bg) {
  const { rgb } = window.PDFLib, { width: w, height: h } = page.getSize(), c = rgb(0.74, 0.82, 0.91);
  if (bg === 'lined') {
    for (let y = h - 25 * MM; y > 12 * MM; y -= 8 * MM) page.drawLine({ start: { x: 12 * MM, y }, end: { x: w - 12 * MM, y }, thickness: 0.6, color: c });
    page.drawLine({ start: { x: 25 * MM, y: h - 8 * MM }, end: { x: 25 * MM, y: 8 * MM }, thickness: 0.7, color: rgb(0.95, 0.6, 0.6) });
  } else if (bg === 'grid') {
    const st = 5 * MM, gc = rgb(0.82, 0.87, 0.94);
    for (let x = st; x < w; x += st) page.drawLine({ start: { x, y: 0 }, end: { x, y: h }, thickness: 0.4, color: gc });
    for (let y = st; y < h; y += st) page.drawLine({ start: { x: 0, y }, end: { x: w, y }, thickness: 0.4, color: gc });
  } else if (bg === 'dots') {
    const st = 5 * MM;
    for (let x = st; x < w; x += st) for (let y = st; y < h; y += st) page.drawCircle({ x, y, size: 0.6, color: rgb(0.6, 0.67, 0.76) });
  }
}
function newBlankDialog() {
  let paper = 'a4', bg = 'lined', pages = 5;
  const d = new Date(), def = 'Caderno ' + String(d.getDate()).padStart(2, '0') + '-' + String(d.getMonth() + 1).padStart(2, '0');
  const row = (key, items, cur) => `<div class="row" data-g="${key}">${items.map(([v, l]) => `<button class="chip${String(v) === String(cur) ? ' on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>`;
  modal(`<h3>Novo PDF em branco</h3>
    <input type="text" id="nbname" maxlength="80" value="${esc(def)}">
    <div class="lbl" style="margin-top:12px">Tamanho</div>${row('paper', PAPERS.map(p => [p[0], p[1]]), paper)}
    <div class="lbl">Fundo</div>${row('bg', BGS, bg)}
    <div class="lbl">Páginas</div>${row('pages', [[1, '1'], [5, '5'], [10, '10'], [20, '20'], [50, '50']], pages)}
    <p style="font-size:13px">Depois dá para adicionar mais páginas pelo menu ☰.</p>
    <div class="acts"><button class="btn" data-r="x">Cancelar</button><button class="btn pri" id="nbok">Criar</button></div>`, (m, close) => {
    m.addEventListener('click', async e => {
      const b = e.target.closest('[data-v]'), g = b && b.closest('[data-g]');
      if (g) { g.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); const v = b.dataset.v; if (g.dataset.g === 'paper') paper = v; else if (g.dataset.g === 'bg') bg = v; else pages = +v; return; }
      if (e.target.closest('#nbok')) {
        const name = ($('#nbname', m).value.trim() || def).replace(/[\\/:*?"<>|]/g, '-');
        close('ok'); loading('Criando…');
        try {
          const P0 = PAPERS.find(p => p[0] === paper), doc = await window.PDFLib.PDFDocument.create();
          doc.setTitle(name);
          for (let i = 0; i < pages; i++) drawTemplate(doc.addPage([P0[2], P0[3]]), bg);
          const bytes = await doc.save();
          await openFile(new File([bytes], name + '.pdf', { type: 'application/pdf' }), { template: { bg } });
        } catch (er) { console.warn(er); loading(false); toast('Não consegui criar o arquivo.'); }
      }
    });
  });
}
async function addBlankPage() {
  if (!S.doc) return;
  commitEditor(); loading('Adicionando página…');
  let doc;
  try { doc = await window.PDFLib.PDFDocument.load(S.doc.bytes, { updateMetadata: false }); }
  catch (e) { loading(false); toast('Este PDF é protegido; não dá para adicionar páginas nele.'); return; }
  const last = S.doc.pages[S.doc.pages.length - 1], bg = (S.doc.template && S.doc.template.bg) || 'blank';
  drawTemplate(doc.addPage([last.w, last.h]), bg);
  const bytes = await doc.save();
  const { id, name } = S.doc, n = S.doc.pages.length;
  await saveNow();
  try { await DB.put('files', { id, data: bytes }); } catch (e) { }
  await loadDoc(id, name, bytes, { gotoPage: n });
  toast('Página ' + (n + 1) + ' adicionada.');
}

/* ---------------- Calculadora ---------------- */
function calcEval(src) {
  const s = String(src).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '.').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/\s+/g, '').toLowerCase();
  const toks = []; let i = 0;
  while (i < s.length) {
    const c = s[i], m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(s.slice(i));
    if (m) { toks.push({ t: 'n', v: parseFloat(m[0]) }); i += m[0].length; continue; }
    const id = /^[a-z]+/.exec(s.slice(i));
    if (id) { toks.push({ t: 'id', v: id[0] }); i += id[0].length; continue; }
    if ('+-*/^%()!'.includes(c)) { toks.push({ t: c }); i++; continue; }
    throw new Error('caractere inválido');
  }
  let open = 0; for (const t of toks) { if (t.t === '(') open++; else if (t.t === ')') open--; }
  while (open-- > 0) toks.push({ t: ')' });
  let k = 0;
  const peek = () => toks[k], eat = t => { if (toks[k] && toks[k].t === t) { k++; return true; } return false; };
  const RAD = Math.PI / 180;
  const FN = { sqrt: Math.sqrt, sin: x => Math.sin(x * RAD), cos: x => Math.cos(x * RAD), tan: x => Math.tan(x * RAD), log: Math.log10, ln: Math.log, abs: Math.abs };
  const CONST = { pi: Math.PI, e: Math.E };
  function expr() { let v = term(); for (;;) { if (eat('+')) v += term(); else if (eat('-')) v -= term(); else return v; } }
  function term() {
    let v = unary();
    for (;;) {
      if (eat('*')) v *= unary(); else if (eat('/')) v /= unary();
      else { const p = peek(); if (p && (p.t === 'n' || p.t === 'id' || p.t === '(')) v *= unary(); else return v; }
    }
  }
  function unary() { if (eat('-')) return -unary(); if (eat('+')) return unary(); return power(); }
  function power() { const b = postfix(); if (eat('^')) return Math.pow(b, unary()); return b; }
  function postfix() { let v = primary(); for (;;) { if (eat('%')) v /= 100; else if (eat('!')) { if (v < 0 || v > 170 || v % 1) throw new Error('fatorial'); let f = 1; for (let j = 2; j <= v; j++) f *= j; v = f; } else return v; } }
  function primary() {
    const t = toks[k++];
    if (!t) throw new Error('incompleto');
    if (t.t === 'n') return t.v;
    if (t.t === '(') { const v = expr(); if (!eat(')')) throw new Error(')'); return v; }
    if (t.t === 'id') {
      if (t.v in CONST) return CONST[t.v];
      if (t.v in FN) { if (eat('(')) { const v = expr(); if (!eat(')')) throw new Error(')'); return FN[t.v](v); } return FN[t.v](power()); }
    }
    throw new Error('inválido');
  }
  const v = expr(); if (k < toks.length) throw new Error('sobrou');
  return v;
}
function fmtNum(v) {
  if (!isFinite(v)) return 'Erro';
  let r = parseFloat(v.toPrecision(12));
  if (Object.is(r, -0)) r = 0;
  return String(r).replace('.', ',');
}
const CALC = { expr: '', last: '', hist: [], el: null };
function calcRender() {
  const el = CALC.el; if (!el) return;
  $('.ex', el).textContent = CALC.last ? CALC.last : CALC.expr || '';
  let r = '';
  if (CALC.last) r = CALC.expr;
  else if (CALC.expr) { try { r = fmtNum(calcEval(CALC.expr)); } catch (e) { r = ''; } }
  $('.res', el).textContent = r || (CALC.expr ? '…' : '0');
  $('.hist', el).innerHTML = CALC.hist.slice(0, 6).map((h, n) => `<button data-h="${n}">${esc(h.e)} = <b>${esc(h.r)}</b></button>`).join('');
  $('#cins', el).disabled = !S.doc;
}
function calcResult() { try { return CALC.last ? CALC.expr : fmtNum(calcEval(CALC.expr)); } catch (e) { return ''; } }
function calcKey(k) {
  if (CALC.last && /^([0-9,(π√]|sin|cos|tan|log|ln)$/.test(k)) { CALC.expr = ''; }
  if (k !== '=' && k !== '⌫') CALC.last = '';
  switch (k) {
    case 'C': CALC.expr = ''; CALC.last = ''; break;
    case '⌫': CALC.last = ''; CALC.expr = CALC.expr.replace(/(sin\(|cos\(|tan\(|log\(|ln\(|√\(|.)$/, ''); break;
    case '=': {
      if (!CALC.expr || CALC.last) break;
      let r; try { r = fmtNum(calcEval(CALC.expr)); } catch (e) { r = 'Erro'; }
      if (r !== 'Erro') { CALC.hist.unshift({ e: CALC.expr, r }); CALC.hist = CALC.hist.slice(0, 20); }
      CALC.last = CALC.expr + ' ='; CALC.expr = r === 'Erro' ? CALC.expr : r; if (r === 'Erro') { CALC.last = ''; toast('Expressão inválida.'); }
      break;
    }
    case 'x²': CALC.expr += '^2'; break;
    case '√': CALC.expr += '√('; break;
    case 'sin': case 'cos': case 'tan': case 'log': case 'ln': CALC.expr += k + '('; break;
    default: CALC.expr += k;
  }
  calcRender();
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) { }
  try { const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; }
}
function buildCalc() {
  const el = document.createElement('div'); el.id = 'calc';
  const rows = [['sin', 'cos', 'tan', 'log', 'ln'], ['C', '(', ')', '%', '÷'], ['√', '7', '8', '9', '×'], ['x²', '4', '5', '6', '−'], ['^', '1', '2', '3', '+'], ['π', '0', ',', '⌫', '=']];
  const cls = k => /^(sin|cos|tan|log|ln)$/.test(k) ? 'fn' : k === '=' ? 'eq' : /^[÷×−+^%()C√⌫]$|x²|π/.test(k) ? 'op' : '';
  el.innerHTML = `<div class="ch">${ico('calc')}<b>Calculadora</b><small>ângulos em graus</small><button class="hb" data-c="close" aria-label="Fechar">${ico('close')}</button></div>
    <div class="disp"><div class="ex"></div><div class="res">0</div></div>
    <div class="keys">${rows.flat().map(k => `<button class="k ${cls(k)}" data-k="${k}">${k}</button>`).join('')}</div>
    <div class="ca"><button class="btn pri" id="ccopy">${ico('copy')} Copiar</button><button class="btn" id="cins">${ico('text')} Inserir no PDF</button></div>
    <div class="hist"></div>`;
  document.body.appendChild(el); CALC.el = el;
  el.addEventListener('pointerdown', e => { if (e.target.closest('.k')) e.preventDefault(); });
  el.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) calcKey(b.dataset.k);
    else if (b.dataset.c === 'close') el.classList.remove('on');
    else if (b.dataset.h) { CALC.expr = CALC.hist[+b.dataset.h].r; CALC.last = ''; calcRender(); }
    else if (b.id === 'ccopy') { const r = calcResult(); if (!r || r === 'Erro') { toast('Nada para copiar.'); return; } toast(await copyText(r) ? 'Copiado: ' + r : 'Não consegui copiar aqui.'); }
    else if (b.id === 'cins') {
      const r = calcResult(); if (!r || r === 'Erro' || !S.doc) return;
      const exprTxt = CALC.last ? CALC.last.replace(/ =$/, '') : CALC.expr;
      const text = exprTxt && exprTxt !== r ? exprTxt + ' = ' + r : r;
      const pi = currentPage(), p = S.doc.pages[pi], st = S.set.text;
      const vr = V.getBoundingClientRect(), pr = p.el.getBoundingClientRect();
      const o = { id: uid(), type: 'text', text, font: st.font, size: st.size, color: st.color, bold: st.bold, italic: st.italic, bg: st.bg, x: 0, y: 0 };
      const m = textMetrics(o);
      o.x = clamp(p.w / 2 - m.w / 2, 4, p.w - m.w); o.y = clamp(((vr.top + vr.height / 2) - pr.top) / S.zoom - m.h / 2, 4, p.h - m.h);
      addObj(pi, o); S.sel = { page: pi, id: o.id }; setTool('select'); toast('Resultado inserido. Arraste para posicionar.');
    }
  });
  // arrastar pelo título
  const head = $('.ch', el); let drag = null;
  head.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; const r = el.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top }; head.setPointerCapture(e.pointerId); });
  head.addEventListener('pointermove', e => {
    if (!drag) return;
    const x = clamp(e.clientX - drag.dx, 0, innerWidth - el.offsetWidth), y = clamp(e.clientY - drag.dy, 0, innerHeight - 60);
    el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto';
  });
  head.addEventListener('pointerup', () => { drag = null; });
  return el;
}
function toggleCalc() { const el = CALC.el || buildCalc(); el.classList.toggle('on'); calcRender(); }
document.addEventListener('keydown', e => {
  if (!CALC.el || !CALC.el.classList.contains('on') || (e.target.closest && e.target.closest('input,textarea')) || e.ctrlKey || e.metaKey) return;
  const map = { '*': '×', '/': '÷', '-': '−', 'Enter': '=', '=': '=', 'Backspace': '⌫', '.': ',', 'Delete': 'C' };
  const k = map[e.key] || (/^[0-9,+^%()]$/.test(e.key) ? e.key : null);
  if (e.key === 'Escape') { CALC.el.classList.remove('on'); e.stopImmediatePropagation(); return; }
  if (k) { e.preventDefault(); e.stopImmediatePropagation(); calcKey(k); }
}, true);

/* ---------------- Fórmulas (estilo LaTeX, via MathJax) ---------------- */
let mjP = null;
function loadMathJax() {
  if (mjP) return mjP;
  mjP = new Promise((res, rej) => {
    const to = setTimeout(() => rej(new Error('timeout')), 25000);
    window.MathJax = {
      svg: { fontCache: 'none' }, options: { enableMenu: false },
      startup: { typeset: false, ready: () => { window.MathJax.startup.defaultReady(); window.MathJax.startup.promise.then(() => { clearTimeout(to); try { document.head.appendChild(window.MathJax.svgStylesheet()); } catch (e) { } res(window.MathJax); }, rej); } },
    };
    const s = document.createElement('script'); s.textContent = document.getElementById('mathjax-src').textContent; document.head.appendChild(s);
  });
  mjP.catch(() => { mjP = null; });
  return mjP;
}
async function texToSvg(latex, color, size) {
  const MJ = await loadMathJax();
  let node;
  try { node = MJ.tex2svg(latex && latex.trim() ? latex : '\\,', { display: true }); } catch (e) { return { err: String(e.message || e) }; }
  const svg = node.querySelector('svg'); if (!svg) return { err: 'não foi possível montar a fórmula' };
  const en = svg.querySelector('[data-mjx-error]');
  const err = en ? (en.getAttribute('data-mjx-error') || 'erro na fórmula') : '';
  const vb = (svg.getAttribute('viewBox') || '0 0 1000 1000').split(/[\s,]+/).map(Number);
  const w = vb[2] / 1000 * size, h = vb[3] / 1000 * size;
  svg.setAttribute('width', (vb[2] / 10).toFixed(1)); svg.setAttribute('height', (vb[3] / 10).toFixed(1));
  for (const a of ['style', 'role', 'focusable', 'aria-hidden']) svg.removeAttribute(a);
  let markup = new XMLSerializer().serializeToString(svg).replace(/currentColor/g, color);
  if (!/^<svg[^>]*xmlns=/.test(markup)) markup = markup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  return { src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup), w, h, err };
}
const MT_TPL = [['a/b', '\\frac{|}{}'], ['√x', '\\sqrt{|}'], ['ⁿ√x', '\\sqrt[n]{|}'], ['xⁿ', '^{|}'], ['xₙ', '_{|}'], ['( )', '\\left( | \\right)'], ['Σ', '\\sum_{i=1}^{n} |'], ['∫', '\\int_{a}^{b} | \\, dx'], ['lim', '\\lim_{x \\to \\infty} |'], ['vetor', '\\vec{|}'], ['matriz', '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}'], ['sistema', '\\begin{cases} x + y = 1 \\\\ x - y = 0 \\end{cases}'], ['texto', '\\text{|}']];
const MT_SYM = [['α', '\\alpha '], ['β', '\\beta '], ['γ', '\\gamma '], ['δ', '\\delta '], ['Δ', '\\Delta '], ['θ', '\\theta '], ['λ', '\\lambda '], ['μ', '\\mu '], ['π', '\\pi '], ['σ', '\\sigma '], ['ω', '\\omega '], ['Ω', '\\Omega '], ['±', '\\pm '], ['×', '\\times '], ['÷', '\\div '], ['·', '\\cdot '], ['≤', '\\leq '], ['≥', '\\geq '], ['≠', '\\neq '], ['≈', '\\approx '], ['∞', '\\infty '], ['→', '\\to '], ['⇒', '\\Rightarrow '], ['⇔', '\\Leftrightarrow '], ['∈', '\\in '], ['∉', '\\notin '], ['⊂', '\\subset '], ['∪', '\\cup '], ['∩', '\\cap '], ['∀', '\\forall '], ['∃', '\\exists '], ['∂', '\\partial '], ['∇', '\\nabla '], ['°', '^\\circ ']];
const MT_EX = [['Bhaskara', 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}'], ['Delta', '\\Delta = b^2 - 4ac'], ['Pitágoras', 'a^2 + b^2 = c^2'], ['Círculo', 'A = \\pi r^2'], ['Média', '\\bar{x} = \\frac{1}{n} \\sum_{i=1}^{n} x_i']];
function mathTap(pi, pt) {
  const o = topHit(pi, pt.x, pt.y, 6 / S.zoom, true);
  if (o && o.type === 'math') return openMathDialog(pi, null, o);
  openMathDialog(pi, pt, null);
}
function insertTpl(ta, tpl) {
  const a = ta.selectionStart, b = ta.selectionEnd, sel = ta.value.slice(a, b);
  let t = tpl, caret;
  if (t.includes('|')) { caret = a + t.indexOf('|') + sel.length; t = t.replace('|', sel); } else caret = a + t.length;
  ta.value = ta.value.slice(0, a) + t + ta.value.slice(b);
  ta.focus(); ta.setSelectionRange(caret, caret);
  ta.dispatchEvent(new Event('input'));
}
function openMathDialog(pi, pt, obj) {
  const st = S.set.math;
  let color = obj ? obj.color : st.color, size = obj ? Math.round(obj.size) : st.size, cur = null;
  const btns = (list, attr) => list.map(([l, v], n) => `<button class="chip" data-${attr}="${n}">${esc(l)}</button>`).join('');
  modal(`<h3>${obj ? 'Editar fórmula' : 'Nova fórmula'}</h3>
    <div class="mprev" id="mprev">Carregando o editor de fórmulas…</div>
    <div id="merr"></div>
    <textarea class="mtex" id="mtex" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Ex.: x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}">${esc(obj ? obj.latex : '')}</textarea>
    <div class="massist" id="massist"></div>
    <div class="lbl" style="margin-top:8px">Modelos</div><div class="mrow">${btns(MT_TPL, 'tp')}</div>
    <div class="lbl">Símbolos</div><div class="mrow">${btns(MT_SYM, 'sy')}</div>
    <div class="lbl">Exemplos</div><div class="mrow">${btns(MT_EX, 'ex')}</div>
    <div class="row" id="mcol">${PEN_COLORS.slice(0, 9).map(c => `<button class="sw${c === color ? ' on' : ''}" data-c="${c}" style="background:${c}" aria-label="cor"></button>`).join('')}</div>
    <div class="row" id="msz"><span class="lbl" style="align-self:center">Tamanho</span>${[20, 32, 44, 60].map(z => `<button class="chip${z === size ? ' on' : ''}" data-z="${z}">${z}</button>`).join('')}</div>
    <div class="acts">${obj ? '<button class="btn danger" data-r="del">Excluir</button>' : ''}<button class="btn" data-r="x">Cancelar</button><button class="btn pri" id="mok">${obj ? 'Salvar' : 'Inserir'}</button></div>`, (m, close) => {
    const ta = $('#mtex', m), prev = $('#mprev', m), errEl = $('#merr', m), as = $('#massist', m);
    let tmr = 0, seq = 0, aseq = 0, atmr = 0, lastAsk = '';
    // ---- assistente: calcula resultado/passos/gráfico da fórmula digitada
    const assistIdle = () => { as.innerHTML = ta.value.trim() ? `<button class="chip" id="mcalc">${ico('math')} Calcular resultado, passos e gráfico</button>` : ''; };
    const runAssist = async () => {
      const latex = ta.value.trim(); if (!latex || latex === lastAsk) return;
      lastAsk = latex; const my = ++aseq;
      as.innerHTML = `<div class="svst" style="display:flex;margin:0"><span class="spn"></span><span>${SOLV.ready ? 'Calculando…' : 'Carregando o resolvedor… (só demora na primeira vez)'}</span></div>`;
      const r = await solveReq({ kind: 'latex', latex });
      if (my !== aseq) return;
      if (!r.ok) { as.innerHTML = `<div class="lbl" style="padding:4px 0">${esc(r.error || 'Não deu para calcular esta fórmula.')}</div>`; if (r.fatal) lastAsk = ''; return; }
      addSuggestions(latex, r.kind, r.plots || []);
      const srcs = (r.plots || []).map(p => p.src).filter(plottable);
      as.innerHTML = `<div class="lbl">Sugestão · ${esc(KN_ALL[r.kind] || 'Resultado')} · ${r.steps.length} passos</div><div class="mx mxa"></div>
        <div class="acts2">
          <button class="chip" data-mi="ans">${ico('check')} Inserir com a resposta</button>
          <button class="chip" data-mi="steps">${ico('math')} Inserir com passo a passo</button>
          ${srcs.length ? `<button class="chip" data-mi="plot">${ico('plot')} Inserir com o gráfico</button><button class="chip" data-mi="openplot">${ico('plot')} Abrir no gráfico</button>` : ''}
        </div>`;
      renderTex(r.answer, $('.mxa', as));
      as._r = r; as._srcs = srcs;
    };
    const scheduleAssist = () => { clearTimeout(atmr); if (!ta.value.trim()) { as.innerHTML = ''; lastAsk = ''; return; } if (SOLV.ready) atmr = setTimeout(runAssist, 900); else if (ta.value.trim() !== lastAsk) assistIdle(); };
    const commitFormula = async () => {
      const latex = ta.value.trim(); if (!latex) { ta.focus(); return null; }
      const r = await texToSvg(latex, color, size);
      if (r.err || !r.src) { errEl.textContent = 'Corrija a fórmula antes de inserir: ' + (r.err || 'erro'); return null; }
      st.color = color; st.size = size; saveSet();
      const base = { type: 'math', latex, color, size, src: r.src, iid: uid(), w: r.w, h: r.h };
      let o;
      if (obj) { o = { ...obj, ...base }; pushHistory(); replaceObj(pi, obj, o); afterChange(pi); }
      else { o = { id: uid(), ...base, x: pt.x - r.w / 2, y: pt.y - r.h / 2 }; addObj(pi, o); }
      S.sel = { page: pi, id: o.id };
      return o;
    };
    const update = async () => {
      const my = ++seq, latex = ta.value;
      try {
        const r = await texToSvg(latex, color, size);
        if (my !== seq) return;
        cur = r; errEl.textContent = r.err ? 'Erro: ' + r.err : '';
        if (!latex.trim()) { prev.textContent = 'A prévia aparece aqui'; return; }
        if (r.src) { prev.innerHTML = ''; const im = new Image(); im.src = r.src; im.alt = 'prévia'; im.style.height = Math.max(24, Math.min(200, r.h * 1.4)) + 'px'; prev.appendChild(im); }
      } catch (e) { prev.textContent = 'Não consegui carregar o editor de fórmulas.'; }
    };
    ta.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(update, 220); scheduleAssist(); });
    update(); scheduleAssist(); setTimeout(() => ta.focus(), 80);
    m.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'mcalc') { runAssist(); return; }
      if (b.dataset.mi) {
        const r = as._r, srcs = as._srcs || [], kind = b.dataset.mi;
        const o = await commitFormula(); if (!o) return;
        close('ok');
        if (kind === 'ans') await insertMathLatex(r.answer, Math.max(16, size * 0.85), color);
        else if (kind === 'steps') await insertMathLatex(stepsLatex(r), 16);
        else if (kind === 'plot') { const src = plotImageFor(srcs); if (src) placeImageSrc(src, await loadImage(src)); }
        else if (kind === 'openplot') { openPlot(srcs); return; }
        toast('Inserido ao lado da fórmula. Arraste para ajustar.');
        return;
      }
      if (b.dataset.tp) insertTpl(ta, MT_TPL[+b.dataset.tp][1]);
      else if (b.dataset.sy) insertTpl(ta, MT_SYM[+b.dataset.sy][1]);
      else if (b.dataset.ex) { ta.value = MT_EX[+b.dataset.ex][1]; ta.dispatchEvent(new Event('input')); }
      else if (b.dataset.c) { color = b.dataset.c; m.querySelectorAll('#mcol .sw').forEach(x => x.classList.toggle('on', x === b)); update(); }
      else if (b.dataset.z) { size = +b.dataset.z; m.querySelectorAll('#msz .chip').forEach(x => x.classList.toggle('on', x === b)); update(); }
      else if (b.id === 'mok') { const o = await commitFormula(); if (o) close('ok'); }
    });
  }).then(r => { if (r === 'del' && obj) removeObj(pi, obj); });
}

/*__PANELS__*/

/* ---------------- Menu lateral ---------------- */
function renderDrawer() {
  const tags = [];
  if (S.doc) for (const k in S.annots) for (const o of S.annots[k]) if (o.type === 'tag') tags.push({ pi: +k, o });
  tags.sort((a, b) => a.pi - b.pi || a.o.y - b.o.y);
  $('#drawer').innerHTML = `
    <button class="di" data-d="open">${ico('open')}<span>Abrir PDF</span></button>
    <button class="di" data-d="new">${ico('newfile')}<span>Novo PDF em branco<span class="sub">Pautado, quadriculado, pontilhado ou liso</span></span></button>
    <button class="di" data-d="home">${ico('home')}<span>Documentos recentes</span></button>
    ${S.doc ? `<button class="di" data-d="export">${ico('export')}<span>Exportar PDF anotado<span class="sub">Gera um PDF novo com tudo gravado</span></span></button>
    <button class="di" data-d="addpage">${ico('addpage')}<span>Adicionar página em branco<span class="sub">No final do documento</span></span></button>
    <button class="di" data-d="goto">${ico('fit')}<span>Ir para página…</span></button>` : ''}
    <h4>Matemática</h4>
    <button class="di" data-d="calc">${ico('calc')}<span>Calculadora</span></button>
    <button class="di" data-d="solve">${ico('math')}<span>Resolver passo a passo<span class="sub">Equações, derivadas, integrais, limites, EDOs</span></span></button>
    <button class="di" data-d="plot">${ico('plot')}<span>Gráficos de funções</span></button>
    <button class="di" data-d="stylus">${ico('stylus')}<span>Só a caneta desenha<span class="sub">O dedo rola a página (bom para tablet com caneta)</span></span><span class="tg${S.set.stylus ? ' on' : ''}"></span></button>
    ${S.doc ? `<h4>Etiquetas deste PDF (${tags.length})</h4>${tags.length ? tags.map((t, n) => `<button class="tagrow" data-tag="${n}"><i style="background:${esc(t.o.color)}"></i><span>${esc(t.o.text)}</span><small>pág. ${t.pi + 1}</small></button>`).join('') : '<div class="lbl" style="padding:4px 12px;color:var(--mut);font-size:13px">Nenhuma etiqueta ainda.</div>'}` : ''}
    <h4>Ajuda</h4>
    <button class="di" data-d="help">${ico('help')}<span>Como usar</span></button>`;
  $('#drawer')._tags = tags;
}
function openDrawer(v) { document.body.classList.toggle('drawer', v); }
$('#drawer-bg').onclick = () => openDrawer(false);
$('#drawer').addEventListener('click', async e => {
  const t = e.target.closest('[data-tag]');
  if (t) { const it = $('#drawer')._tags[+t.dataset.tag]; openDrawer(false); scrollToPage(it.pi, it.o.y); S.sel = { page: it.pi, id: it.o.id }; setTool('select'); dirtyAll(); return; }
  const d = e.target.closest('[data-d]'); if (!d) return;
  const k = d.dataset.d;
  if (k === 'stylus') { S.set.stylus = !S.set.stylus; S.set.penAsked = true; saveSet(); renderDrawer(); renderOpts(); toast(S.set.stylus ? 'Modo caneta: a caneta desenha, o dedo rola.' : 'O dedo também desenha.'); return; }
  openDrawer(false);
  if (k === 'open') $('#fpdf').click();
  else if (k === 'home') goHome();
  else if (k === 'export') exportPdf();
  else if (k === 'goto') gotoDialog();
  else if (k === 'new') newBlankDialog();
  else if (k === 'addpage') addBlankPage();
  else if (k === 'calc') toggleCalc();
  else if (k === 'solve') openSolver();
  else if (k === 'plot') openPlot();
  else if (k === 'help') helpDialog();
});
function gotoDialog() {
  if (!S.doc) return;
  modal(`<h3>Ir para página</h3><p>De 1 a ${S.doc.pages.length}</p><input type="number" id="gpg" min="1" max="${S.doc.pages.length}" value="${currentPage() + 1}" inputmode="numeric"><div class="acts"><button class="btn" data-r="x">Cancelar</button><button class="btn pri" id="gok">Ir</button></div>`, (m, close) => {
    const i = $('#gpg', m); setTimeout(() => { i.focus(); i.select(); }, 60);
    const go = () => { const n = clamp(parseInt(i.value, 10) || 1, 1, S.doc.pages.length); scrollToPage(n - 1); close(); };
    $('#gok', m).onclick = go; i.onkeydown = e => { if (e.key === 'Enter') go(); };
  });
}
function helpDialog() {
  modal(`<h3>Como usar</h3>
  <p><b style="color:var(--ink)">Ferramentas</b> ficam na barra de baixo. Toque de novo na ferramenta ativa para esconder ou mostrar as opções (cores, espessura, fontes).</p>
  <p><b style="color:var(--ink)">Rolar e zoom:</b> use dois dedos (arrastar e pinçar) em qualquer ferramenta, ou a ferramenta Mover.</p>
  <p><b style="color:var(--ink)">Neon</b> é temporário: some sozinho depois de alguns segundos e não fica salvo — bom para apresentar.</p>
  <p><b style="color:var(--ink)">Apagar:</b> a Borracha remove a anotação inteira que ela tocar. Os botões ↶ ↷ desfazem e refazem.</p>
  <p><b style="color:var(--ink)">Fórmulas:</b> escreva no estilo LaTeX (ex.: <code>\\frac{a}{b}</code>) ou use os botões de modelos e símbolos. Toque duas vezes numa fórmula (em Selecionar) para editar.</p>
  <p><b style="color:var(--ink)">Imagens:</b> depois de inserir, arraste para mover e puxe os cantos para mudar o tamanho.</p>
  <p><b style="color:var(--ink)">Salvamento:</b> tudo fica salvo automaticamente neste aparelho. O PDF original nunca é alterado; use Exportar para gerar uma cópia anotada.</p>
  <div class="acts"><button class="btn pri" data-r="x">Entendi</button></div>`);
}

/* ---------------- Botões do topo ---------------- */
$('#bmenu').innerHTML = ico('menu'); $('#bundo').innerHTML = ico('undo'); $('#bredo').innerHTML = ico('redo');
$('#bzin').innerHTML = ico('zin'); $('#bzout').innerHTML = ico('zout'); $('#bexport').innerHTML = ico('export');
$('#bopen').innerHTML = ico('open') + 'Abrir PDF';
$('#bnew').innerHTML = ico('newfile') + 'Novo PDF em branco';
$('#bcalc').innerHTML = ico('math');
$('#bnew').onclick = newBlankDialog;
$('#bcalc').onclick = () => mathMenu($('#bcalc'));
$('#bmenu').onclick = () => { renderDrawer(); openDrawer(true); };
$('#bundo').onclick = undo; $('#bredo').onclick = redo;
$('#bzin').onclick = () => setZoom(S.zoom * 1.25);
$('#bzout').onclick = () => setZoom(S.zoom / 1.25);
$('#zoomlbl').onclick = () => fitWidth(true);
$('#bexport').onclick = exportPdf;
$('#bopen').onclick = () => $('#fpdf').click();
$('#pgind').onclick = gotoDialog;
$('#fpdf').onchange = e => { const f = e.target.files[0]; e.target.value = ''; openFile(f); };
$('#fimg').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) insertImage(f); };
document.addEventListener('dragover', e => e.preventDefault());
document.addEventListener('drop', e => {
  e.preventDefault(); const f = e.dataTransfer && e.dataTransfer.files[0]; if (!f) return;
  if (/^image\//.test(f.type) && S.doc) insertImage(f); else openFile(f);
});
document.addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,textarea')) return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && S.tool === 'select' && selObj()) { removeObj(S.sel.page, selObj()); renderDrawer(); }
  else if (e.key === 'Escape') { if (document.body.classList.contains('drawer')) openDrawer(false); else if (S.sel) { S.sel = null; dirtyAll(); renderOpts(); } }
});
let rzT = 0;
window.addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (!S.doc) return; if (S.fit && !S.editor) fitWidth(); else layout(); }, 150); });

/* ---------------- Início ---------------- */
Promise.all(FONTS.map(f => document.fonts.load('400 20px ' + f.css).catch(() => { }))).then(() => dirtyAll());
renderToolbar(); renderOpts(); renderDrawer(); renderRecents(); updUndo();
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.self === window.top) {
  navigator.serviceWorker.register('sw.js').catch(() => { });
}
(async () => {
  if (!/[?&]shared=1/.test(location.search)) return;
  try {
    const c = await caches.open('pdfnotas-share'), r = await c.match('shared-file');
    if (r) { const blob = await r.blob(); const name = decodeURIComponent(r.headers.get('x-name') || 'compartilhado.pdf'); await c.delete('shared-file'); await openFile(new File([blob], name, { type: 'application/pdf' })); }
  } catch (e) { console.warn(e); }
})();
window.__pdfnotas = { S, openFile, exportPdf, exportVector, exportRaster, setTool, setZoom, undo, redo };
}
