/* ================= Painéis: Resolver passo a passo + Gráficos ================= */
const PANELS = { stack: [] };
function openPanel(id) {
  const el = document.getElementById(id); if (!el) return;
  el.classList.add('on');
  if (!PANELS.stack.includes(id)) { PANELS.stack.push(id); try { history.pushState({ pdfnotasPanel: id }, ''); } catch (e) { } }
}
function closePanel(id, fromPop) {
  const el = document.getElementById(id); if (!el) return;
  el.classList.remove('on');
  const k = PANELS.stack.indexOf(id);
  if (k >= 0) { PANELS.stack.splice(k, 1); if (!fromPop) { try { if (history.state && history.state.pdfnotasPanel) history.back(); } catch (e) { } } }
}
window.addEventListener('popstate', () => { const id = PANELS.stack[PANELS.stack.length - 1]; if (id) closePanel(id, true); });

let lastField = null;
document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('.panel input[type=text], .panel textarea')) lastField = e.target; });
function insertAtField(txt) {
  const f = lastField; if (!f || !document.body.contains(f)) return;
  const a = f.selectionStart ?? f.value.length, b = f.selectionEnd ?? a;
  f.value = f.value.slice(0, a) + txt + f.value.slice(b);
  const c = a + txt.length; f.focus(); try { f.setSelectionRange(c, c); } catch (e) { }
  f.dispatchEvent(new Event('input', { bubbles: true }));
}
const KEYS = ['x', '^', '(', ')', '/', '*', '√', 'π', 'e', 'sen(', 'cos(', 'tg(', 'ln(', 'log(', '∞', '=', "'", 'y', '<', '>'];
const keyRow = () => `<div class="mrow keys">${KEYS.map(k => `<button class="chip" data-ins="${esc(k)}">${esc(k)}</button>`).join('')}</div>`;
document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('[data-ins]')) e.preventDefault(); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ins]'); if (b) insertAtField(b.dataset.ins); });

function visibleCenter(pi) {
  const p = S.doc.pages[pi], vr = V.getBoundingClientRect(), pr = p.el.getBoundingClientRect();
  return { x: p.w / 2, y: clamp(((vr.top + vr.height / 2) - pr.top) / S.zoom, 0, p.h) };
}
function nearPos(p, b, w, h, prefer) {
  const gap = 12, cy = clamp(b.y + b.h / 2 - h / 2, 4, Math.max(4, p.h - h)), cx = clamp(b.x, 4, Math.max(4, p.w - w));
  const below = () => b.y + b.h + gap + h <= p.h ? { x: cx, y: b.y + b.h + gap } : null;
  const above = () => b.y - gap - h >= 0 ? { x: cx, y: b.y - gap - h } : null;
  const right = () => b.x + b.w + gap + w <= p.w ? { x: b.x + b.w + gap, y: cy } : null;
  const left = () => b.x - gap - w >= 0 ? { x: b.x - gap - w, y: cy } : null;
  for (const f of (prefer === 'below' ? [below, right, above, left] : [right, left, below, above])) { const r = f(); if (r) return r; }
  return { x: cx, y: clamp(b.y + b.h + gap, 4, Math.max(4, p.h - h)) }; // sem espaço: sobrepõe (dá para mover depois)
}
async function insertMathLatex(latex, size, color) {
  if (!S.doc) { toast('Abra ou crie um PDF primeiro.'); return false; }
  const r = await texToSvg(latex, color || '#111111', size || 28);
  if (r.err || !r.src) { toast('Não consegui montar a fórmula.'); return false; }
  const so = selObj(), near = so && ['math', 'text', 'image', 'tag'].includes(so.type) ? { pi: S.sel.page, b: bbox(so) } : null;
  const pi = near ? near.pi : currentPage(), p = S.doc.pages[pi], c = visibleCenter(pi);
  let w = r.w, h = r.h; const k = Math.min(1, (p.w * 0.9) / w); w *= k; h *= k;
  const pos = near ? nearPos(p, near.b, w, h, 'below') : { x: (p.w - w) / 2, y: clamp(c.y - h / 2, 4, Math.max(4, p.h - h)) };
  const o = { id: uid(), type: 'math', latex, color: color || '#111111', size: (size || 28) * k, src: r.src, iid: uid(), w, h, x: pos.x, y: pos.y };
  addObj(pi, o); S.sel = { page: pi, id: o.id }; setTool('select');
  return true;
}
function placeImageSrc(src, im) {
  // se houver uma equação/texto selecionado, o gráfico vai ao lado dela (pode sobrepor outras anotações)
  const so = selObj(), near = so && ['math', 'text', 'image', 'tag'].includes(so.type) ? { pi: S.sel.page, b: bbox(so) } : null;
  const pi = near ? near.pi : currentPage(), p = S.doc.pages[pi], c = visibleCenter(pi);
  let w = im.naturalWidth, h = im.naturalHeight; const k = Math.min(1, p.w * (near ? 0.5 : 0.8) / w, p.h * 0.45 / h); w *= k; h *= k;
  let x = (p.w - w) / 2, y = clamp(c.y - h / 2, 4, Math.max(4, p.h - h));
  if (near) {
    const b = near.b, gap = 12, aR = p.w - (b.x + b.w) - gap - 6, aL = b.x - gap - 6, side = Math.max(aR, aL);
    const fitSide = side >= w || side >= 170;
    if (fitSide) {
      if (side < w) { const r = side / w; w *= r; h *= r; }
      x = aR >= aL ? b.x + b.w + gap : b.x - gap - w;
      y = clamp(b.y + b.h / 2 - h / 2, 4, Math.max(4, p.h - h));
    } else ({ x, y } = nearPos(p, b, w, h, 'below'));
  }
  const o = { id: uid(), type: 'image', iid: uid(), src, x, y, w, h };
  imgCache.set(o.iid, im); addObj(pi, o); S.sel = { page: pi, id: o.id }; setTool('select');
}

/* ---------------- Resolver ---------------- */
const SV_KINDS = [['auto', 'Automático'], ['equation', 'Equação'], ['system', 'Sistema'], ['simplify', 'Simplificar'], ['factor', 'Fatorar'], ['derivative', 'Derivada'], ['integral', 'Integral'], ['limit', 'Limite'], ['ode', 'Eq. diferencial']];
const SV_EX = {
  auto: [{ t: 'x^2 - 5x + 6 = 0' }, { t: 'd/dx x^2 sen(x)' }, { t: 'integral x e^x dx' }, { t: 'lim x->0 sen(x)/x' }, { t: "y'' + y = 0" }, { t: '2x + y = 7; x - y = -1' }, { t: '∫_0^1 x^2 dx' }],
  equation: [{ t: '2x + 3 = 11' }, { t: 'x^2 - 5x + 6 = 0' }, { t: '(x+1)/(x-2) = 3' }, { t: '2^x = 8' }, { t: 'x^2 - 4 > 0' }, { t: 'e^x = x + 2' }],
  system: [{ t: '2x + y = 7\nx - y = -1' }, { t: 'x + y + z = 6\n2x - y + z = 3\nx + 2y - z = 2' }, { t: 'x^2 + y^2 = 25\nx + y = 7' }],
  simplify: [{ t: '(x+1)^2 - (x-1)^2' }, { t: '(x^2-1)/(x-1)' }, { t: 'sen(x)^2 + cos(x)^2' }, { t: '1/2 + 1/3' }, { t: '√2 · √8' }],
  factor: [{ t: 'x^2 - 5x + 6' }, { t: 'x^3 - 8' }, { t: 'x^4 - 1' }, { t: '2x^2 + 4x' }],
  derivative: [{ t: 'x^2 sen(x)' }, { t: 'ln(x^2+1)/x' }, { t: 'e^(3x) cos(2x)' }, { t: 'sqrt(1 + x^2)' }, { t: 'x^3 - 2x', order: 2 }],
  integral: [{ t: 'x e^x' }, { t: 'sen(x)^2 cos(x)' }, { t: '1/(x^2 - 1)' }, { t: 'x^2', a: '0', b: '1' }, { t: 'e^(-x)', a: '0', b: '∞' }],
  limit: [{ t: 'sen(x)/x', point: '0' }, { t: '(x^2-1)/(x-1)', point: '1' }, { t: '(3x^2+1)/(x^2-2)', point: '∞' }, { t: '(1 + 1/x)^x', point: '∞' }, { t: '1/x', point: '0+' }],
  ode: [{ t: "y'' + y = 0" }, { t: "y' = x y" }, { t: "y' + 2y = e^x" }, { t: "y'' - 3y' + 2y = 0", ics: "y(0)=1, y'(0)=0" }, { t: "y'' + 4y = sen(x)" }],
};
const SV_PH = { auto: 'Digite qualquer conta: equação, derivada, integral, limite…', equation: 'Ex.: x^2 - 5x + 6 = 0', system: 'Uma equação por linha', simplify: 'Ex.: (x+1)^2 - (x-1)^2', factor: 'Ex.: x^2 - 5x + 6', derivative: 'f(x) = …   ex.: x^2 sen(x)', integral: 'f(x) = …   ex.: x e^x', limit: 'f(x) = …   ex.: sen(x)/x', ode: "Ex.: y'' + y = 0" };
const SV = { kind: 'auto', last: null, order: 1 };
const SOLV = { w: null, seq: 0, pend: new Map(), ready: false };
function svStatus(m) { const st = $('#sv-status'); if (!st) return; st.lastChild.textContent = m || ''; st.style.display = m ? 'flex' : 'none'; }
function solverWorker() {
  if (SOLV.w) return SOLV.w;
  const w = new Worker('solver-worker.js', { type: 'module' });
  w.onmessage = e => {
    const d = e.data;
    if (d.type === 'status') svStatus(d.msg);
    else if (d.type === 'result') { const r = JSON.parse(d.res); if (r.ok) SOLV.ready = true; const p = SOLV.pend.get(d.id); if (p) { SOLV.pend.delete(d.id); p(r); } }
  };
  w.onerror = e => { const err = { ok: false, fatal: true, error: 'O resolvedor não conseguiu iniciar aqui. Ele funciona no app instalado (GitHub Pages).' }; for (const [, p] of SOLV.pend) p(err); SOLV.pend.clear(); try { w.terminate(); } catch (er) { } SOLV.w = null; };
  SOLV.w = w; return w;
}
function solveReq(req) {
  return new Promise(res => {
    const id = ++SOLV.seq; let w;
    try { w = solverWorker(); } catch (e) { res({ ok: false, fatal: true, error: 'O resolvedor não pode rodar aqui. Use o app instalado (GitHub Pages).' }); return; }
    const ms = SOLV.ready ? 45000 : 180000;
    const t = setTimeout(() => { if (SOLV.pend.has(id)) { SOLV.pend.delete(id); try { w.terminate(); } catch (e) { } SOLV.w = null; SOLV.ready = false; svStatus(''); res({ ok: false, error: SOLV.ready ? 'O cálculo demorou demais e foi interrompido. Tente escrever de outro jeito.' : 'O resolvedor demorou demais para carregar. Verifique a internet (só na primeira vez) e tente de novo.' }); } }, ms);
    SOLV.pend.set(id, r => { clearTimeout(t); res(r); });
    w.postMessage({ id, req });
  });
}
function buildSolver() {
  const el = document.createElement('div'); el.className = 'panel'; el.id = 'psolve';
  el.innerHTML = `<div class="ph"><button class="hb" data-close aria-label="Voltar"><svg class="i" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button><b>Resolver passo a passo</b></div>
  <div class="pbody"><div class="pin">
    <div class="mrow" id="sv-kinds">${SV_KINDS.map(([k, l]) => `<button class="chip${k === SV.kind ? ' on' : ''}" data-kind="${k}">${l}</button>`).join('')}</div>
    <textarea class="mtex" id="sv-in" spellcheck="false" autocapitalize="off" autocomplete="off" rows="2"></textarea>
    <div id="sv-extra" class="svx"></div>
    ${keyRow()}
    <div class="lbl">Exemplos</div><div class="mrow" id="sv-ex"></div>
    <button class="bigbtn" id="sv-go">${ico('check')} Resolver</button>
    <div id="sv-status" class="svst"><span class="spn"></span><span></span></div>
    <div id="sv-out"></div>
    <p class="lbl" style="margin-top:18px">Dicas: use ^ para potência (x^2), * ou espaço para multiplicar (2x, x y), sen/cos/tg em radianos, ln = logaritmo natural, log = base 10, ∞ ou inf para infinito.</p>
  </div></div>`;
  document.body.appendChild(el);
  el.querySelector('[data-close]').onclick = () => closePanel('psolve');
  el.addEventListener('click', e => {
    const k = e.target.closest('[data-kind]');
    if (k) { SV.kind = k.dataset.kind; el.querySelectorAll('#sv-kinds .chip').forEach(c => c.classList.toggle('on', c === k)); svKindUI(); return; }
    const ex = e.target.closest('[data-exi]');
    if (ex) { const it = SV_EX[SV.kind][+ex.dataset.exi]; $('#sv-in').value = it.t; svKindUI(it); return; }
    const o = e.target.closest('[data-ord]');
    if (o) { SV.order = +o.dataset.ord; el.querySelectorAll('[data-ord]').forEach(c => c.classList.toggle('on', c === o)); return; }
  });
  $('#sv-go').onclick = svSolve;
  $('#sv-in').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && SV.kind !== 'system') { e.preventDefault(); svSolve(); } });
  svKindUI();
  return el;
}
function svKindUI(fill) {
  const k = SV.kind, x = $('#sv-extra'), f = fill || {};
  $('#sv-in').placeholder = SV_PH[k]; $('#sv-in').rows = k === 'system' ? 4 : 2;
  const fld = (id, label, val, ph, w) => `<label class="fld" style="${w ? 'flex:0 0 ' + w : ''}"><span>${label}</span><input type="text" id="${id}" value="${esc(val || '')}" placeholder="${esc(ph || '')}" autocapitalize="off" autocomplete="off"></label>`;
  let h = '';
  if (k === 'derivative') { SV.order = f.order || SV.order || 1; h = fld('sv-var', 'Variável', '', 'x', '90px') + `<div class="fld"><span>Ordem</span><div class="row" style="margin:0">${[1, 2, 3].map(n => `<button class="chip${n === SV.order ? ' on' : ''}" data-ord="${n}">${n}ª</button>`).join('')}</div></div>`; }
  else if (k === 'integral') h = fld('sv-var', 'Variável', '', 'x', '90px') + fld('sv-a', 'De (opcional)', f.a, 'a') + fld('sv-b', 'Até (opcional)', f.b, 'b');
  else if (k === 'limit') h = fld('sv-var', 'Variável', '', 'x', '90px') + fld('sv-pt', 'Tende a', f.point || '0', '0, 1, ∞, 0+');
  else if (k === 'equation') h = fld('sv-var', 'Incógnita (opcional)', '', 'x', '150px');
  else if (k === 'ode') h = fld('sv-ics', 'Condições iniciais (opcional)', f.ics, "y(0)=1, y'(0)=0");
  x.innerHTML = h;
  $('#sv-ex').innerHTML = SV_EX[k].map((it, n) => `<button class="chip mono" data-exi="${n}">${esc(it.t.replace(/\n/g, ' ; '))}${it.point ? ' (x→' + esc(it.point) + ')' : ''}${it.a ? ' [' + esc(it.a) + ', ' + esc(it.b) + ']' : ''}</button>`).join('');
}
const val = id => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
async function renderTex(latex, host) {
  try {
    const MJ = await loadMathJax();
    const node = MJ.tex2svg(latex, { display: true });
    host.appendChild(node);
  } catch (e) { host.textContent = latex; }
}
async function svSolve() {
  const text = $('#sv-in').value.trim();
  if (!text) { $('#sv-in').focus(); return; }
  const req = { kind: SV.kind, text };
  if (val('sv-var')) req.var = val('sv-var');
  if (SV.kind === 'derivative') req.order = SV.order;
  if (SV.kind === 'integral') { req.a = val('sv-a'); req.b = val('sv-b'); }
  if (SV.kind === 'limit') req.point = val('sv-pt') || '0';
  if (SV.kind === 'ode') req.ics = val('sv-ics');
  const out = $('#sv-out'); out.innerHTML = '';
  $('#sv-go').disabled = true;
  if (SOLV.ready) svStatus('Resolvendo…');
  loadMathJax().catch(() => { });
  const r = await solveReq(req);
  $('#sv-go').disabled = false; svStatus('');
  if (!r.ok) { out.innerHTML = `<div class="sverr">${esc(r.error || 'Não consegui resolver.')}</div>`; return; }
  SV.last = r;
  addSuggestions(text, r.kind, r.plots || []);
  const KN = Object.fromEntries(SV_KINDS); KN.inequality = 'Inequação';
  out.innerHTML = `<div class="lbl" style="margin:14px 0 6px">${SV.kind === 'auto' ? 'Detectado: ' + esc(KN[r.kind] || r.kind) + ' · ' : ''}${r.steps.length} passos</div>`;
  let n = 0;
  for (const st of r.steps) {
    const d = document.createElement('div'); d.className = 'step'; d.style.marginLeft = Math.min(st.l, 4) * 14 + 'px';
    if (st.l) d.classList.add('sub');
    if (st.t) { const p = document.createElement('p'); p.innerHTML = (st.l ? '' : `<b>${++n}.</b> `) + esc(st.t); d.appendChild(p); }
    if (st.m) { const m = document.createElement('div'); m.className = 'mx'; d.appendChild(m); renderTex(st.m, m); }
    out.appendChild(d);
  }
  const ans = document.createElement('div'); ans.className = 'answer';
  ans.innerHTML = `<div class="lbl">Resposta</div><div class="mx"></div>
    <div class="acts2">
      <button class="chip" data-a="copy">${ico('copy')} Copiar</button>
      <button class="chip" data-a="latex">${ico('copy')} Copiar LaTeX</button>
      <button class="chip" data-a="ins">${ico('math')} Inserir resposta no PDF</button>
      <button class="chip" data-a="insall">${ico('math')} Inserir passo a passo</button>
      ${r.plots && r.plots.length ? `<button class="chip" data-a="plot">${ico('plot')} Ver gráfico</button>` : ''}
    </div>`;
  out.appendChild(ans); renderTex(r.answer, $('.mx', ans));
  ans.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'copy') toast(await copyText(r.text) ? 'Copiado: ' + r.text : 'Não consegui copiar aqui.');
    else if (a === 'latex') toast(await copyText(r.answer) ? 'LaTeX copiado.' : 'Não consegui copiar aqui.');
    else if (a === 'ins') { if (await insertMathLatex(r.answer, 28)) { closePanel('psolve'); toast('Resposta inserida. Arraste para posicionar.'); } }
    else if (a === 'insall') { if (await insertMathLatex(stepsLatex(r), 16)) { closePanel('psolve'); toast('Resolução inserida. Puxe os cantos para ajustar o tamanho.'); } }
    else if (a === 'plot') { const n = openPlot(r.plots.map(p => p.src)); if (n) toast(n + (n > 1 ? ' funções adicionadas' : ' função adicionada') + ' ao gráfico (sobreposto às que já estavam).'); }
  });
  setTimeout(() => out.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
}
function texEsc(s) { return String(s).replace(/\\/g, '\\backslash ').replace(/([{}$&#%_])/g, '\\$1').replace(/\^/g, '\\hat{}').replace(/~/g, '\\sim '); }
function stepsLatex(r) {
  const rows = []; let n = 0;
  for (const st of r.steps) {
    if (st.t) rows.push('\\text{' + texEsc((st.l ? '   ' : (++n) + '. ') + st.t) + '}');
    if (st.m) rows.push('\\displaystyle ' + st.m);
  }
  rows.push('\\textbf{Resposta: }\\displaystyle ' + r.answer);
  return '\\begin{array}{l}' + rows.join(' \\\\[4pt] ') + '\\end{array}';
}
function openSolver(prefill) {
  if (!document.getElementById('psolve')) buildSolver();
  openPanel('psolve');
  if (prefill) $('#sv-in').value = prefill;
  if (!SOLV.ready && !SOLV.pend.size) { svStatus('Preparando o resolvedor… (só demora na primeira vez)'); solveReq({ kind: 'warmup' }).then(r => { svStatus(''); if (!r.ok) $('#sv-out').innerHTML = `<div class="sverr">${esc(r.error)}</div>`; }); }
  setTimeout(() => $('#sv-in').focus(), 120);
}

/* ---------------- Gráficos ---------------- */
const KN_ALL = Object.assign(Object.fromEntries(SV_KINDS), { inequality: 'Inequação', function: 'Fórmula (função)', auto: '' });
const SUGG = { list: [] };
try { SUGG.list = JSON.parse(localStorage.getItem('pdfnotas.sugg') || '[]') || []; } catch (e) { SUGG.list = []; }
function saveSugg() { try { localStorage.setItem('pdfnotas.sugg', JSON.stringify(SUGG.list.slice(0, 12))); } catch (e) { } }
const normSrc = s => String(s || '').replace(/\s+/g, '').toLowerCase();
function plottable(src) {
  try { const f = compileExpr(src); let ok = 0; for (let x = -9.7; x <= 10; x += 0.53) { const v = f(x); if (isFinite(v)) ok++; } return ok >= 4; } catch (e) { return false; }
}
function addSuggestions(problem, kind, plots) {
  const items = (plots || []).filter(p => p && p.src && plottable(p.src)).map(p => ({ src: p.src, label: p.label || 'f(x)' }));
  if (items.length === 1 && items[0].label === 'lado esquerdo') items[0].label = 'f(x)';
  if (!items.length) return;
  SUGG.list = SUGG.list.filter(g => g.problem !== problem);
  SUGG.list.unshift({ problem, kind, items, t: Date.now() });
  SUGG.list = SUGG.list.slice(0, 12); saveSugg(); renderSugg();
}
const isPlotted = src => PL.fns.some(f => normSrc(f.src) === normSrc(src));
const shortSrc = s => s.length > 34 ? s.slice(0, 32) + '…' : s;
function renderSugg() {
  const el = $('#pl-sugg'); if (!el) return;
  if (!SUGG.list.length) { el.innerHTML = '<span class="lbl">As funções das contas que você resolver em "Resolver passo a passo" aparecem aqui como sugestões.</span>'; return; }
  el.innerHTML = `<div class="sgh"><span class="lbl">Sugestões das suas resoluções · toque para sobrepor no gráfico</span><button class="lnk" data-sgclear>Limpar</button></div>`
    + SUGG.list.slice(0, 6).map((g, gi) => `<div class="sgg"><div class="sgp">${esc(KN_ALL[g.kind] || '')}${KN_ALL[g.kind] ? ' · ' : ''}<span class="mono">${esc(g.problem.replace(/\n/g, ' ; '))}</span></div>
      <div class="mrow">${g.items.length > 1 ? `<button class="chip" data-sga="${gi}">${g.items.every(it => isPlotted(it.src)) ? 'Tirar todas' : 'Sobrepor todas'}</button>` : ''}${g.items.map((it, ii) => `<button class="chip sgc${isPlotted(it.src) ? ' on' : ''}" data-sg="${gi}:${ii}">${isPlotted(it.src) ? '✓' : '+'} ${esc(it.label)}: <span class="mono">${esc(shortSrc(it.src))}</span></button>`).join('')}</div></div>`).join('');
}
function removeFnBySrc(src) {
  const k = PL.fns.findIndex(f => normSrc(f.src) === normSrc(src)); if (k < 0) return;
  PL.fns.splice(k, 1); PL.fns.forEach((f, n) => f.color = PL_COLORS[n % PL_COLORS.length]);
  if (!PL.fns.length) { addFn(''); }
}
function toggleSugg(src) {
  if (isPlotted(src)) removeFnBySrc(src); else addPlotFns([src]);
  renderFns(); renderSugg(); PL.trace = null; plotSchedule();
}
const PL_COLORS = ['#e53935', '#1e88e5', '#43a047', '#8e24aa', '#fb8c00', '#00897b', '#6d4c41'];
const PL = { fns: [], cx: 0, cy: 0, sx: 40, sy: 40, trace: null, pts: [], el: null, cv: null };
const MF = {
  sin: Math.sin, sen: Math.sin, cos: Math.cos, tan: Math.tan, tg: Math.tan, asin: Math.asin, arcsen: Math.asin, arcsin: Math.asin, acos: Math.acos, arccos: Math.acos,
  atan: Math.atan, arctg: Math.atan, arctan: Math.atan, sinh: Math.sinh, senh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs,
  exp: Math.exp, ln: Math.log, log: Math.log10, log2: Math.log2, floor: Math.floor, ceil: Math.ceil, sign: Math.sign, sec: a => 1 / Math.cos(a), csc: a => 1 / Math.sin(a),
  cossec: a => 1 / Math.sin(a), cot: a => 1 / Math.tan(a), cotg: a => 1 / Math.tan(a),
  erf: z => { const s = Math.sign(z), a = Math.abs(z), t = 1 / (1 + 0.3275911 * a); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); },
};
const MNAMES = Object.keys(MF).concat(['pi', 'x', 'e']).sort((a, b) => b.length - a.length);
function compileExpr(src) {
  let s = String(src).trim().replace(/^\s*(y|f\s*\(\s*x\s*\))\s*=\s*/i, '');
  s = s.replace(/×|·/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/²/g, '^2').replace(/³/g, '^3').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/\*\*/g, '^').replace(/(\d),(\d)/g, '$1.$2').toLowerCase().replace(/\s+/g, '');
  if (!s) throw new Error('vazio');
  const T = []; let i = 0;
  while (i < s.length) {
    const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(s.slice(i));
    if (m && !(m[2] && /[a-z(]/.test(s[i + m[0].length] || ''))) { T.push({ t: 'n', v: parseFloat(m[0]) }); i += m[0].length; continue; }
    const m2 = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (m2) { T.push({ t: 'n', v: parseFloat(m2[0]) }); i += m2[0].length; continue; }
    if (/[a-z]/.test(s[i])) {
      const nm = MNAMES.find(n => s.startsWith(n, i));
      if (!nm) throw new Error('nome desconhecido');
      T.push({ t: 'id', v: nm }); i += nm.length; continue;
    }
    if ('+-*/^()|'.includes(s[i])) { T.push({ t: s[i] }); i++; continue; }
    throw new Error('caractere inválido');
  }
  let k = 0, absOpen = 0;
  const eat = t => (T[k] && T[k].t === t) ? (k++, true) : false;
  const startsPrimary = q => q && (q.t === 'n' || q.t === 'id' || q.t === '(' || (q.t === '|' && !absOpen));
  function expr() { let f = term(); for (;;) { if (eat('+')) { const a = f, b = term(); f = x => a(x) + b(x); } else if (eat('-')) { const a = f, b = term(); f = x => a(x) - b(x); } else return f; } }
  function term() {
    let f = unary();
    for (;;) {
      if (eat('*')) { const a = f, b = unary(); f = x => a(x) * b(x); }
      else if (eat('/')) { const a = f, b = unary(); f = x => a(x) / b(x); }
      else if (startsPrimary(T[k])) { const a = f, b = unary(); f = x => a(x) * b(x); }
      else return f;
    }
  }
  function unary() { if (eat('-')) { const a = unary(); return x => -a(x); } if (eat('+')) return unary(); return power(); }
  function power() { const b = primary(); if (eat('^')) { const e = unary(); return x => Math.pow(b(x), e(x)); } return b; }
  function primary() {
    const q = T[k++]; if (!q) throw new Error('incompleto');
    if (q.t === 'n') { const v = q.v; return () => v; }
    if (q.t === '(') { const f = expr(); if (!eat(')')) throw new Error(')'); return f; }
    if (q.t === '|') { absOpen++; const f = expr(); absOpen--; if (!eat('|')) throw new Error('|'); return x => Math.abs(f(x)); }
    if (q.t === 'id') {
      if (q.v === 'x') return x => x;
      if (q.v === 'pi') return () => Math.PI;
      if (q.v === 'e') return () => Math.E;
      const fn = MF[q.v];
      if (eat('(')) { const a = expr(); if (!eat(')')) throw new Error(')'); return x => fn(a(x)); }
      const a = power(); return x => fn(a(x));
    }
    throw new Error('inválido');
  }
  const f = expr(); if (k < T.length) throw new Error('sobrou');
  return f;
}
function niceStep(raw) { const p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
function fmtAxis(v, step) { const d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9)); return (Math.abs(v) < step / 1e6 ? 0 : v).toFixed(d).replace('.', ','); }
function fmtPt(v) { if (!isFinite(v)) return '—'; const a = Math.abs(v); let s = a !== 0 && (a < 1e-4 || a >= 1e7) ? v.toExponential(3) : String(parseFloat(v.toFixed(4))); return s.replace('.', ','); }
function drawPlot(ctx, W, H, o) {
  const { cx, cy, sx, sy } = o, k = o.k || 1;
  ctx.save(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  const X = v => W / 2 + (v - cx) * sx, Y = v => H / 2 - (v - cy) * sy;
  const x0 = cx - W / 2 / sx, x1 = cx + W / 2 / sx, y0 = cy - H / 2 / sy, y1 = cy + H / 2 / sy;
  const st = niceStep(70 * k / sx), mn = st / 5, sty = niceStep(60 * k / sy), mny = sty / 5;
  ctx.lineWidth = 1 * k;
  ctx.strokeStyle = '#f1f4f8'; ctx.beginPath();
  for (let v = Math.ceil(x0 / mn) * mn; v <= x1; v += mn) { ctx.moveTo(X(v), 0); ctx.lineTo(X(v), H); }
  for (let v = Math.ceil(y0 / mny) * mny; v <= y1; v += mny) { ctx.moveTo(0, Y(v)); ctx.lineTo(W, Y(v)); }
  ctx.stroke();
  ctx.strokeStyle = '#dde3ea'; ctx.beginPath();
  for (let v = Math.ceil(x0 / st) * st; v <= x1; v += st) { ctx.moveTo(X(v), 0); ctx.lineTo(X(v), H); }
  for (let v = Math.ceil(y0 / sty) * sty; v <= y1; v += sty) { ctx.moveTo(0, Y(v)); ctx.lineTo(W, Y(v)); }
  ctx.stroke();
  const ax = clamp(X(0), 0, W), ay = clamp(Y(0), 0, H);
  ctx.strokeStyle = '#5f6670'; ctx.lineWidth = 1.4 * k; ctx.beginPath(); ctx.moveTo(0, ay); ctx.lineTo(W, ay); ctx.moveTo(ax, 0); ctx.lineTo(ax, H); ctx.stroke();
  ctx.fillStyle = '#5f6670'; ctx.font = `${12 * k}px 'NRoboto', sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  const lyX = ay + 4 * k > H - 16 * k ? ay - 18 * k : ay + 4 * k;
  for (let v = Math.ceil(x0 / st) * st; v <= x1; v += st) { if (Math.abs(v) < st / 2) continue; ctx.fillText(fmtAxis(v, st), X(v), lyX); }
  ctx.textAlign = ax > W - 40 * k ? 'right' : 'left'; ctx.textBaseline = 'middle';
  const lxY = ax > W - 40 * k ? ax - 5 * k : ax + 5 * k;
  for (let v = Math.ceil(y0 / sty) * sty; v <= y1; v += sty) { if (Math.abs(v) < sty / 2) continue; ctx.fillText(fmtAxis(v, sty), lxY, Y(v)); }
  // funções
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const f of o.fns) {
    if (!f.fn || f.hidden) continue;
    ctx.strokeStyle = f.color; ctx.lineWidth = 2.4 * k; ctx.beginPath();
    let pen = false, py = 0; const stepPx = 0.5 * k;
    for (let px = 0; px <= W; px += stepPx) {
      const xv = x0 + px / sx; let yv; try { yv = f.fn(xv); } catch (e) { yv = NaN; }
      if (!isFinite(yv)) { pen = false; continue; }
      const yy = Y(yv);
      if (pen && Math.abs(yy - py) > H * 1.2) pen = false;
      const yc = clamp(yy, -H * 4, H * 5);
      if (pen) ctx.lineTo(px, yc); else ctx.moveTo(px, yc);
      pen = true; py = yy;
    }
    ctx.stroke();
  }
  // pontos notáveis
  if (o.pts) for (const p of o.pts) {
    const px = X(p.x), py2 = Y(p.y); if (px < -10 || px > W + 10 || py2 < -10 || py2 > H + 10) continue;
    ctx.beginPath(); ctx.arc(px, py2, 3.5 * k, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = p.color; ctx.lineWidth = 2 * k; ctx.stroke();
  }
  if (o.trace) {
    const p = o.trace, px = X(p.x), py2 = Y(p.y);
    ctx.beginPath(); ctx.arc(px, py2, 5 * k, 0, Math.PI * 2); ctx.fillStyle = p.color; ctx.fill();
    const lab = `(${fmtPt(p.x)}; ${fmtPt(p.y)})`; ctx.font = `600 ${13 * k}px 'NRoboto', sans-serif`;
    const tw = ctx.measureText(lab).width + 14 * k, th = 24 * k;
    let lx = px + 10 * k, ly = py2 - th - 8 * k; if (lx + tw > W) lx = px - tw - 10 * k; if (ly < 0) ly = py2 + 10 * k;
    ctx.fillStyle = 'rgba(23,25,30,.88)'; rr(ctx, lx, ly, tw, th, 6 * k); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(lab, lx + 7 * k, ly + th / 2);
  }
  if (o.legend) {
    let ly = 10 * k; ctx.font = `${13 * k}px 'NRoboto', sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (const f of o.fns) { if (!f.fn || f.hidden) continue; const lab = 'y = ' + f.src; const tw = ctx.measureText(lab).width; ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(8 * k, ly - 2 * k, tw + 30 * k, 20 * k); ctx.fillStyle = f.color; ctx.fillRect(12 * k, ly + 6 * k, 14 * k, 3 * k); ctx.fillStyle = '#222'; ctx.fillText(lab, 32 * k, ly + 8 * k); ly += 22 * k; }
  }
  ctx.restore();
}
function plotRedraw() {
  const cv = PL.cv; if (!cv || !PL.el.classList.contains('on')) return;
  const dpr = Math.min(devicePixelRatio || 1, 3), W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawPlot(ctx, W, H, { cx: PL.cx, cy: PL.cy, sx: PL.sx, sy: PL.sy, fns: PL.fns, pts: PL.pts, trace: PL.trace });
}
let plRaf = 0, ptsT = 0;
function plotSchedule() { if (!plRaf) plRaf = requestAnimationFrame(() => { plRaf = 0; plotRedraw(); }); clearTimeout(ptsT); ptsT = setTimeout(computePoints, 180); }
function bisect(g, a, b) { let fa = g(a); for (let i = 0; i < 60; i++) { const m = (a + b) / 2, fm = g(m); if ((fa < 0) === (fm < 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }
function rootsOf(g, x0, x1, n) {
  const out = []; const h = (x1 - x0) / n; let xp = x0, gp = g(x0);
  for (let i = 1; i <= n; i++) {
    const xc = x0 + i * h, gc = g(xc);
    if (isFinite(gp) && isFinite(gc)) {
      if (gc === 0) out.push(xc);
      else if ((gp < 0) !== (gc < 0) && gp !== 0) { const r = bisect(g, xp, xc), gr = g(r); if (isFinite(gr) && Math.abs(gr) < 1e-6 * (1 + Math.abs(gp) + Math.abs(gc))) out.push(r); }
    }
    xp = xc; gp = gc;
  }
  return out;
}
function computePoints() {
  const cv = PL.cv; if (!cv) return;
  const W = cv.clientWidth, x0 = PL.cx - W / 2 / PL.sx, x1 = PL.cx + W / 2 / PL.sx, pts = [];
  const live = PL.fns.filter(f => f.fn && !f.hidden);
  live.forEach(f => {
    const n = PL.fns.indexOf(f) + 1, safe = x => { try { return f.fn(x); } catch (e) { return NaN; } };
    for (const r of rootsOf(safe, x0, x1, 700)) pts.push({ x: r, y: 0, color: f.color, lab: `Raiz de f${n}` });
    const h = (x1 - x0) / 7000, d = x => (safe(x + h) - safe(x - h)) / (2 * h);
    for (const r of rootsOf(d, x0, x1, 700)) { const yv = safe(r); if (!isFinite(yv)) continue; const c = safe(r + 50 * h) + safe(r - 50 * h) - 2 * yv; pts.push({ x: r, y: yv, color: f.color, lab: (c < 0 ? 'Máximo' : 'Mínimo') + ` de f${n}` }); }
    const y0v = safe(0); if (isFinite(y0v) && x0 <= 0 && x1 >= 0) pts.push({ x: 0, y: y0v, color: f.color, lab: `f${n} corta o eixo y` });
  });
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j], g = x => { try { return a.fn(x) - b.fn(x); } catch (e) { return NaN; } };
    for (const r of rootsOf(g, x0, x1, 700)) pts.push({ x: r, y: a.fn(r), color: '#333', lab: `Interseção f${PL.fns.indexOf(a) + 1} e f${PL.fns.indexOf(b) + 1}` });
  }
  const seen = []; PL.pts = pts.filter(p => { const k = seen.find(q => Math.abs(q.x - p.x) < 1e-6 && Math.abs(q.y - p.y) < 1e-6 && q.lab === p.lab); if (k) return false; seen.push(p); return true; }).slice(0, 40);
  $('#pl-pts').innerHTML = PL.pts.length ? PL.pts.map((p, n) => `<button class="chip" data-pt="${n}"><i style="background:${p.color}"></i>${esc(p.lab)}: (${fmtPt(p.x)}; ${fmtPt(p.y)})</button>`).join('') : '<span class="lbl">Raízes, máximos, mínimos e interseções visíveis aparecem aqui.</span>';
  plotRedraw();
}
function renderFns() {
  $('#pl-fns').innerHTML = PL.fns.map((f, n) => `<div class="plf${f.err ? ' err' : ''}"><button class="dot${f.hidden ? ' off' : ''}" data-tog="${n}" style="background:${f.color}" aria-label="mostrar/ocultar"></button><span class="lbl">f${n + 1}(x) =</span><input type="text" data-fn="${n}" value="${esc(f.src)}" placeholder="ex.: x^2 - 2" autocapitalize="off" autocomplete="off" spellcheck="false"><button class="hb" data-del="${n}" aria-label="Remover">${ico('close')}</button></div>`).join('')
    + `<div class="row" style="margin:4px 0"><button class="chip" id="pl-add">+ Adicionar função</button>${PL.fns.filter(f => f.src.trim()).length > 1 ? '<button class="chip" id="pl-clear">Limpar gráfico</button>' : ''}</div>`;
}
// adiciona funções por cima das que já estão no gráfico (não substitui); devolve quantas entraram
function addPlotFns(srcs) {
  const wasEmpty = !PL.fns.some(f => f.fn);
  PL.fns = PL.fns.filter(f => f.src.trim() && !(f.isDefault && f.src === 'x^2 - 2'));
  let n = 0;
  for (const s of srcs) { if (!s || isPlotted(s) || PL.fns.length >= 10) continue; addFn(s); n++; }
  if (!PL.fns.length) addFn('');
  PL.fns.forEach((f, i) => f.color = PL_COLORS[i % PL_COLORS.length]);
  PL.needFit = wasEmpty;
  return n;
}
function setFn(n, src) { const f = PL.fns[n]; f.src = src; try { f.fn = src.trim() ? compileExpr(src) : null; f.err = false; } catch (e) { f.fn = null; f.err = !!src.trim(); } }
function addFn(src, isDefault) { const n = PL.fns.length; PL.fns.push({ src: '', color: PL_COLORS[n % PL_COLORS.length], isDefault: !!isDefault }); setFn(n, src || ''); }
function fitView() { const cv = PL.cv; Object.assign(PL, computeFit(PL.fns, cv.clientWidth || 360, cv.clientHeight || 300)); }
function computeFit(fns, W, H) {
  // escala igual nos dois eixos (x de −10 a 10); só ajusta o eixo y se a curva ficar quase toda fora da tela
  const PL = { sx: W / 20, sy: W / 20, cx: 0, cy: 0 };
  const ys = [];
  for (const f of fns) { if (!f.fn || f.hidden) continue; for (let i = 0; i <= 400; i++) { const xv = -10 + i / 20; let yv; try { yv = f.fn(xv); } catch (e) { } if (isFinite(yv)) ys.push(yv); } }
  if (!ys.length) return PL;
  const half = H / 2 / PL.sy, inside = ys.filter(v => Math.abs(v) <= half).length;
  if (inside / ys.length >= 0.25) return PL;
  ys.sort((a, b) => a - b);
  const lo = ys[Math.floor(ys.length * 0.1)], hi = ys[Math.floor(ys.length * 0.9)];
  PL.cy = (lo + hi) / 2;
  if (hi - lo > 2 * half * 0.8) PL.sy = H * 0.8 / (hi - lo);
  return PL;
}
function plotImageFor(srcs) {
  const fns = srcs.map((s, i) => { try { return { src: s, fn: compileExpr(s), color: PL_COLORS[i % PL_COLORS.length] }; } catch (e) { return null; } }).filter(Boolean);
  if (!fns.length) return null;
  const W = 1200, H = 900, v = computeFit(fns, W, H), c = document.createElement('canvas'); c.width = W; c.height = H;
  drawPlot(c.getContext('2d'), W, H, { ...v, k: 1.6, fns, legend: true });
  return c.toDataURL('image/png');
}
function buildPlot() {
  const el = document.createElement('div'); el.className = 'panel'; el.id = 'pplot';
  el.innerHTML = `<div class="ph"><button class="hb" data-close aria-label="Voltar"><svg class="i" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button><b>Gráficos</b><button class="btn pri" id="pl-ins" style="margin-right:6px">Inserir no PDF</button></div>
   <div class="plwrap"><div class="plside"><div id="pl-fns" class="plfns"></div><div id="pl-sugg" class="plsugg"></div>${keyRow()}<div id="pl-pts" class="plpts"></div></div>
   <div class="plcv"><canvas id="pl-cv"></canvas><div class="plz"><button class="hb" data-z="in" aria-label="Aproximar">${ico('zin')}</button><button class="hb" data-z="out" aria-label="Afastar">${ico('zout')}</button><button class="hb" data-z="fit" aria-label="Centralizar">${ico('home')}</button></div></div></div>`;
  document.body.appendChild(el);
  PL.el = el; PL.cv = $('#pl-cv', el);
  el.querySelector('[data-close]').onclick = () => closePanel('pplot');
  el.addEventListener('input', e => { const i = e.target.closest('[data-fn]'); if (!i) return; PL.fns[+i.dataset.fn].isDefault = false; setFn(+i.dataset.fn, i.value); i.parentElement.classList.toggle('err', !!PL.fns[+i.dataset.fn].err); PL.trace = null; plotSchedule(); });
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.sg) { const [gi, ii] = b.dataset.sg.split(':').map(Number); toggleSugg(SUGG.list[gi].items[ii].src); return; }
    if (b.dataset.sga != null) { const g = SUGG.list[+b.dataset.sga]; if (g.items.every(it => isPlotted(it.src))) g.items.forEach(it => removeFnBySrc(it.src)); else addPlotFns(g.items.map(it => it.src)); renderFns(); renderSugg(); if (PL.needFit) fitView(); PL.trace = null; plotSchedule(); return; }
    if (b.dataset.sgclear != null) { SUGG.list = []; saveSugg(); renderSugg(); return; }
    if (b.id === 'pl-clear') { PL.fns = []; addFn(''); renderFns(); renderSugg(); PL.trace = null; plotSchedule(); return; }
    if (b.id === 'pl-add') { addFn(''); renderFns(); const ins = el.querySelectorAll('[data-fn]'); ins[ins.length - 1].focus(); }
    else if (b.dataset.del != null) { PL.fns.splice(+b.dataset.del, 1); PL.fns.forEach((f, n) => f.color = PL_COLORS[n % PL_COLORS.length]); if (!PL.fns.length) addFn(''); renderFns(); renderSugg(); PL.trace = null; plotSchedule(); }
    else if (b.dataset.tog != null) { const f = PL.fns[+b.dataset.tog]; f.hidden = !f.hidden; b.classList.toggle('off', f.hidden); plotSchedule(); }
    else if (b.dataset.z) { if (b.dataset.z === 'fit') fitView(); else { const f = b.dataset.z === 'in' ? 1.5 : 1 / 1.5; PL.sx *= f; PL.sy *= f; } plotSchedule(); }
    else if (b.dataset.pt != null) { const p = PL.pts[+b.dataset.pt]; PL.trace = { ...p }; PL.cx = p.x; PL.cy = p.y; plotSchedule(); }
    else if (b.id === 'pl-ins') plotInsert();
  });
  // gestos no gráfico
  const cv = PL.cv, pp = new Map(); let g = null;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pp.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pp.size === 1) g = { t: 'pan', x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false }; else if (pp.size === 2) { const [a, b] = [...pp.values()]; g = { t: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, sx: PL.sx, sy: PL.sy, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, cx: PL.cx, cy: PL.cy }; } });
  cv.addEventListener('pointermove', e => {
    const p = pp.get(e.pointerId); if (!p || !g) return; p.x = e.clientX; p.y = e.clientY;
    if (g.t === 'pan' && pp.size === 1) { const dx = e.clientX - g.x, dy = e.clientY - g.y; if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) > 6) g.moved = true; if (g.moved) { PL.cx -= dx / PL.sx; PL.cy += dy / PL.sy; } g.x = e.clientX; g.y = e.clientY; plotSchedule(); }
    else if (g.t === 'pinch' && pp.size >= 2) {
      const [a, b] = [...pp.values()], r = cv.getBoundingClientRect(), W = r.width, H = r.height;
      const f = clamp(Math.hypot(a.x - b.x, a.y - b.y) / g.d, 1e-6 / g.sx, 1e7 / g.sx), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const wx = g.cx + (g.mx - r.left - W / 2) / g.sx, wy = g.cy - (g.my - r.top - H / 2) / g.sy;
      PL.sx = g.sx * f; PL.sy = g.sy * f; PL.cx = wx - (mx - r.left - W / 2) / PL.sx; PL.cy = wy + (my - r.top - H / 2) / PL.sy; plotSchedule();
    }
  });
  const up = e => {
    if (!pp.has(e.pointerId)) return; pp.delete(e.pointerId);
    if (g && g.t === 'pan' && !g.moved && pp.size === 0) plotTrace(e.clientX, e.clientY);
    if (pp.size === 0) g = null; else if (g && g.t === 'pinch') g = { t: 'none' };
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(), W = r.width, H = r.height; const wx = PL.cx + (e.clientX - r.left - W / 2) / PL.sx, wy = PL.cy - (e.clientY - r.top - H / 2) / PL.sy; const f = Math.exp(-e.deltaY * 0.0015); PL.sx *= f; PL.sy *= f; PL.cx = wx - (e.clientX - r.left - W / 2) / PL.sx; PL.cy = wy + (e.clientY - r.top - H / 2) / PL.sy; plotSchedule(); }, { passive: false });
  new ResizeObserver(() => plotSchedule()).observe(cv);
  return el;
}
function plotTrace(cxp, cyp) {
  const r = PL.cv.getBoundingClientRect(), W = r.width, H = r.height, xv = PL.cx + (cxp - r.left - W / 2) / PL.sx;
  let best = null, bd = 44;
  for (const f of PL.fns) { if (!f.fn || f.hidden) continue; let yv; try { yv = f.fn(xv); } catch (e) { continue; } if (!isFinite(yv)) continue; const py = r.top + H / 2 - (yv - PL.cy) * PL.sy, d = Math.abs(py - cyp); if (d < bd) { bd = d; best = { x: xv, y: yv, color: f.color }; } }
  PL.trace = best; plotSchedule();
}
function openPlot(exprs) {
  if (!PL.el) buildPlot();
  let n = 0, first = !PL.fns.length;
  if (exprs && exprs.length) n = addPlotFns(exprs);
  if (!PL.fns.length) addFn('x^2 - 2', true);
  renderFns(); renderSugg(); openPanel('pplot'); PL.trace = null;
  requestAnimationFrame(() => { if (first || PL.needFit) fitView(); PL.needFit = false; plotSchedule(); });
  return n;
}
async function plotInsert() {
  if (!S.doc) { toast('Abra ou crie um PDF primeiro.'); return; }
  const W0 = PL.cv.clientWidth, H0 = PL.cv.clientHeight, k = 1400 / W0;
  const c = document.createElement('canvas'); c.width = 1400; c.height = Math.round(H0 * k);
  drawPlot(c.getContext('2d'), c.width, c.height, { cx: PL.cx, cy: PL.cy, sx: PL.sx * k, sy: PL.sy * k, k: k * 0.9, fns: PL.fns, pts: PL.pts, trace: PL.trace, legend: true });
  const src = c.toDataURL('image/png'), im = await loadImage(src);
  placeImageSrc(src, im); closePanel('pplot'); toast('Gráfico inserido. Arraste para mover e puxe os cantos para redimensionar.');
}

/* ---------------- Menu de matemática ---------------- */
function mathMenu(anchor) {
  let m = $('#mathpop');
  if (m) { m.remove(); return; }
  m = document.createElement('div'); m.id = 'mathpop'; m.className = 'pop';
  m.innerHTML = `<button data-m="calc">${ico('calc')}<span>Calculadora<small>Contas rápidas, copiar resultado</small></span></button>
    <button data-m="solve">${ico('math')}<span>Resolver passo a passo<small>Equações, derivadas, integrais, limites, EDOs</small></span></button>
    <button data-m="plot">${ico('plot')}<span>Gráficos<small>Plotar funções e inserir no PDF</small></span></button>`;
  document.body.appendChild(m);
  const r = anchor.getBoundingClientRect(); m.style.top = (r.bottom + 6) + 'px'; m.style.right = Math.max(8, innerWidth - r.right) + 'px';
  const close = ev => { if (!m.contains(ev.target) && ev.target !== anchor && !anchor.contains(ev.target)) { m.remove(); document.removeEventListener('pointerdown', close, true); } };
  setTimeout(() => document.addEventListener('pointerdown', close, true), 0);
  m.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; m.remove(); document.removeEventListener('pointerdown', close, true); const k = b.dataset.m; if (k === 'calc') toggleCalc(); else if (k === 'solve') openSolver(); else openPlot(); });
}
