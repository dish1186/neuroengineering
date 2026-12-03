/* Minimal stand-in for the claude.ai dashboard runtime, so the explorers run as static pages.
   Pages set window.DASH_SOURCES = {id: "data/file.json"} and window.DASH_PARAMS = {...} before this loads. */
(function () {
  const sources = window.DASH_SOURCES || {};
  const defaults = Object.assign({}, window.DASH_PARAMS || {});
  let params = Object.assign({}, defaults);
  const store = {};        // id -> {status, data}
  const calcs = {};        // id -> {inputs, fn}
  const calcCache = {};    // id -> {key, value}
  const draws = {};        // name -> fn | {mount, update, unmount}
  const mounted = new WeakMap();
  const onDataFns = [];
  let version = 0, scheduled = false;

  function load(id) {
    if (store[id]) return;
    store[id] = {status: 'loading', data: []};
    fetch(sources[id]).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((json) => { const rows = Array.isArray(json) ? json : (json.rows || json.data || json.results || json); store[id] = {status: 'ok', data: rows}; version++; schedule(); })
      .catch(() => { store[id] = {status: 'error', data: []}; version++; schedule(); });
  }
  function columnsOf(rows) { return Array.isArray(rows) && rows[0] && typeof rows[0] === 'object' ? Object.keys(rows[0]) : []; }
  function data(id) {
    if (calcs[id]) return runCalc(id);
    if (!(id in sources)) return {status: 'missing', data: [], columns: []};
    load(id);
    const s = store[id];
    return {status: s.status, data: s.data, columns: columnsOf(s.data), refreshing: false, truncated: false, message: ''};
  }
  function runCalc(id) {
    const c = calcs[id];
    const ins = c.inputs.map((i) => data(i));
    const bad = ins.find((d) => d.status !== 'ok');
    if (bad) return {status: bad.status === 'error' ? 'error' : bad.status, data: null, columns: []};
    const key = version + '|' + JSON.stringify(params);
    if (calcCache[id] && calcCache[id].key === key) return calcCache[id].value;
    let value;
    try { const out = c.fn(...ins.map((d) => d.data)); value = {status: 'ok', data: out, columns: columnsOf(out)}; }
    catch (e) { console.error('calc ' + id, e); value = {status: 'error', data: null, columns: [], message: String(e)}; }
    calcCache[id] = {key, value};
    return value;
  }
  function runDraw(name, el) {
    const d = draws[name]; if (!d) return;
    try {
      if (typeof d === 'function') d(el);
      else {
        if (!mounted.has(el)) { el.replaceChildren(); mounted.set(el, d.mount ? d.mount(el) : undefined); }
        if (d.update) d.update(el, mounted.get(el));
      }
    } catch (e) { console.error('draw ' + name, e); }
  }
  const sizes = new WeakMap();
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver((entries) => {
    entries.forEach((en) => {
      const el = en.target, w = Math.round(en.contentRect.width), prev = sizes.get(el);
      sizes.set(el, w);
      if (prev !== undefined && prev !== w && el.dataset.draw) runDraw(el.dataset.draw, el);
    });
  }) : null;
  function runAll() {
    scheduled = false;
    onDataFns.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
    document.querySelectorAll('[data-draw]').forEach((el) => {
      if (ro && !sizes.has(el)) { sizes.set(el, Math.round(el.getBoundingClientRect().width)); ro.observe(el); }
      runDraw(el.dataset.draw, el);
    });
  }
  function schedule() { if (!scheduled) { scheduled = true; requestAnimationFrame(runAll); } }

  window.dash = {
    data,
    calc(id, def) { calcs[id] = def; },
    loader() {},
    draw(name, fn) {
      if (fn === undefined) { document.querySelectorAll('[data-draw="' + name + '"]').forEach((el) => runDraw(name, el)); return; }
      draws[name] = fn;
    },
    onData(fn) { onDataFns.push(fn); },
    params() { return Object.assign({}, params); },
    setParams(p) { Object.keys(p).forEach((k) => { if (p[k] === null || p[k] === undefined) delete params[k]; else params[k] = p[k]; }); version++; schedule(); },
    resetParams() { params = Object.assign({}, defaults); version++; schedule(); },
    setLink(name) { try { history.replaceState(null, '', '#' + name); } catch (e) {} },
    refresh() {},
    colors: ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'],
  };
  window.claude = {use: () => Promise.resolve(null)};
  document.addEventListener('DOMContentLoaded', () => { Object.keys(sources).forEach(load); schedule(); });
  window.addEventListener('beforeprint', runAll);
})();
