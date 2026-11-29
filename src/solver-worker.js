// PDF Notas — worker do resolvedor: carrega Python (Pyodide) + SymPy e roda o solver.py
import { loadPyodide } from './py/pyodide.mjs';

let py = null, ready = null;
const url = p => new URL(p, import.meta.url).href;

async function init() {
  postMessage({ type: 'status', msg: 'Carregando o motor matemático… (só demora na primeira vez)' });
  py = await loadPyodide({ indexURL: url('./py/') });
  postMessage({ type: 'status', msg: 'Carregando o SymPy…' });
  await py.loadPackage([url('./py/mpmath-1.3.0-py3-none-any.whl'), url('./py/sympy-1.14.0-py3-none-any.whl'), url('./py/antlr4_python3_runtime-4.11.1-py3-none-any.whl')]);
  postMessage({ type: 'status', msg: 'Preparando o resolvedor…' });
  const src = await (await fetch(url('./solver.py'))).text();
  py.runPython(src);
  postMessage({ type: 'status', msg: '' });
  return py;
}

onmessage = async e => {
  const { id, req } = e.data;
  try {
    if (!ready) ready = init();
    await ready;
    if (req.kind === 'warmup') { postMessage({ type: 'result', id, res: '{"ok":true,"warm":true}' }); return; }
    const res = py.globals.get('run')(JSON.stringify(req));
    postMessage({ type: 'result', id, res });
  } catch (err) {
    ready = null;
    postMessage({ type: 'result', id, res: JSON.stringify({ ok: false, fatal: true, error: 'Não consegui carregar o resolvedor: ' + (err && err.message || err) }) });
  }
};
