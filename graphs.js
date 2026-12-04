/* ExamNote — практикум «Графики»: разбор выражений, построение в реальном времени, параметры a, b, c, d. */
(function () {
  'use strict';
  const EXN = (window.EXN = window.EXN || { subjects: [] });

  /* ---------- разбор выражений ---------- */
  const FUNCS = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, tg: Math.tan, cot: x => 1 / Math.tan(x), ctg: x => 1 / Math.tan(x),
    asin: Math.asin, arcsin: Math.asin, acos: Math.acos, arccos: Math.acos, atan: Math.atan, arctan: Math.atan, arctg: Math.atan,
    sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, ln: Math.log, lg: Math.log10, log2: Math.log2, exp: Math.exp,
    floor: Math.floor, ceil: Math.ceil, sign: Math.sign
  };
  const FN_NAMES = Object.keys(FUNCS).sort((a, b) => b.length - a.length);
  const PARAMS = ['a', 'b', 'c', 'd'];

  function tokenize(src) {
    let s = String(src).toLowerCase().replace(/²/g, '^2').replace(/³/g, '^3').replace(/[×·]/g, '*').replace(/÷/g, '/')
      .replace(/[−–—]/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/,/g, '.').replace(/\s+/g, '');
    s = s.replace(/^(y|f\(x\))=/, '');
    const out = []; let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/[0-9.]/.test(ch)) {
        const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
        if (!m) throw new Error('Неверное число');
        out.push({ t: 'num', v: parseFloat(m[1]) }); i += m[1].length;
      } else if (/[a-zа-я]/.test(ch)) {
        let j = i; while (j < s.length && /[a-zа-я0-9]/.test(s[j]) && !(j > i && /[0-9]/.test(s[j]) && !/log2/.test(s.slice(i, j + 1)))) j++;
        const run = s.slice(i, j); let k = 0;
        while (k < run.length) {
          const rest = run.slice(k);
          const f = FN_NAMES.find(n => rest.startsWith(n));
          if (f) { out.push({ t: 'fn', v: f }); k += f.length; }
          else if (rest.startsWith('pi')) { out.push({ t: 'num', v: Math.PI }); k += 2; }
          else if (rest[0] === 'e') { out.push({ t: 'num', v: Math.E }); k += 1; }
          else if (rest[0] === 'x' || PARAMS.includes(rest[0])) { out.push({ t: 'var', v: rest[0] }); k += 1; }
          else if (/^log/.test(rest)) throw new Error('Вместо log используйте ln (натуральный), lg (десятичный) или log2');
          else throw new Error('Неизвестное обозначение «' + rest[0] + '»');
        }
        i = j;
      } else if ('+-*/^()'.includes(ch)) { out.push({ t: 'op', v: ch }); i++; }
      else if (ch === '|') throw new Error('Модуль записывайте так: abs(x)');
      else throw new Error('Недопустимый символ «' + ch + '»');
    }
    return out;
  }

  function compile(src) {
    const tk = tokenize(src);
    if (!tk.length) throw new Error('Введите выражение');
    let p = 0;
    const peek = () => tk[p], isOp = v => tk[p] && tk[p].t === 'op' && tk[p].v === v;
    const used = new Set();
    function expr() {
      let l = term();
      while (isOp('+') || isOp('-')) { const o = tk[p++].v, r = term(), a = l; l = o === '+' ? (x, v) => a(x, v) + r(x, v) : (x, v) => a(x, v) - r(x, v); }
      return l;
    }
    function startsAtom() { const t = peek(); return t && (t.t === 'num' || t.t === 'var' || t.t === 'fn' || (t.t === 'op' && t.v === '(')); }
    function term() {
      let l = unary();
      for (;;) {
        if (isOp('*') || isOp('/')) { const o = tk[p++].v, r = unary(), a = l; l = o === '*' ? (x, v) => a(x, v) * r(x, v) : (x, v) => a(x, v) / r(x, v); }
        else if (startsAtom()) { const r = unary(), a = l; l = (x, v) => a(x, v) * r(x, v); }
        else break;
      }
      return l;
    }
    function unary() {
      if (isOp('-')) { p++; const u = unary(); return (x, v) => -u(x, v); }
      if (isOp('+')) { p++; return unary(); }
      return power();
    }
    function power() {
      const b = atom();
      if (isOp('^')) { p++; const e = unary(); return (x, v) => Math.pow(b(x, v), e(x, v)); }
      return b;
    }
    function atom() {
      const t = tk[p++];
      if (!t) throw new Error('Выражение оборвано');
      if (t.t === 'num') return () => t.v;
      if (t.t === 'var') { used.add(t.v); return t.v === 'x' ? x => x : (x, v) => v[t.v]; }
      if (t.t === 'fn') {
        const f = FUNCS[t.v]; let arg;
        if (isOp('(')) { p++; arg = expr(); if (!isOp(')')) throw new Error('Не хватает закрывающей скобки'); p++; }
        else arg = power();
        return (x, v) => f(arg(x, v));
      }
      if (t.t === 'op' && t.v === '(') { const e = expr(); if (!isOp(')')) throw new Error('Не хватает закрывающей скобки'); p++; return e; }
      throw new Error('Неожиданный символ «' + t.v + '»');
    }
    const f = expr();
    if (p < tk.length) throw new Error('Лишний символ «' + tk[p].v + '»');
    return { f, params: PARAMS.filter(n => used.has(n)) };
  }
  EXN.graphCompile = compile;

  /* ---------- шаблоны ---------- */
  const PRESETS = [
    { n: 'Прямая', e: ['a*x+b'], p: { a: 1, b: 0 }, h: 'a — угловой коэффициент (наклон), b — сдвиг по оси y.' },
    { n: 'Парабола', e: ['a*(x-b)^2+c'], p: { a: 1, b: 0, c: 0 }, h: 'a — раскрытие ветвей (знак — направление), (b; c) — вершина параболы.' },
    { n: 'Гипербола', e: ['a/x'], p: { a: 1 }, h: 'a — «вытянутость»; при a<0 ветви в II и IV четвертях. Оси — асимптоты.' },
    { n: 'Кубическая', e: ['a*x^3+b*x'], p: { a: 1, b: -1 }, h: 'Кубическая функция: смотрите, как b влияет на число экстремумов.' },
    { n: 'Корень', e: ['a*sqrt(x-b)+c'], p: { a: 1, b: 0, c: 0 }, h: 'Областью определения служит x≥b, значит, график начинается в точке (b; c).' },
    { n: 'Модуль', e: ['a*abs(x-b)+c'], p: { a: 1, b: 0, c: 0 }, h: 'Вершина «уголка» в точке (b; c), a задаёт крутизну.' },
    { n: 'Синус', e: ['a*sin(b*x+c)'], p: { a: 1, b: 1, c: 0 }, h: 'a — амплитуда, период 2π/b, c — сдвиг фазы.' },
    { n: 'Косинус', e: ['a*cos(b*x+c)'], p: { a: 1, b: 1, c: 0 }, h: 'Косинус — тот же синус, сдвинутый на π/2.' },
    { n: 'Тангенс', e: ['tan(x)'], p: {}, h: 'Период π, вертикальные асимптоты x=π/2+πn.' },
    { n: 'Показательная', e: ['a^x'], p: { a: 2 }, h: 'При a>1 возрастает, при 0<a<1 убывает; график всегда проходит через (0; 1).' },
    { n: 'Логарифм', e: ['ln(x)/ln(a)'], p: { a: 2 }, h: 'Логарифм по основанию a: log_a(x). Определён при x>0, проходит через (1; 0).' },
    { n: 'Обратные', e: ['x^2', 'sqrt(x)', 'x'], p: {}, h: 'График y=√x симметричен ветви параболы y=x² относительно прямой y=x.' }
  ];
  const COLORS = ['#E0693F', '#3C7DD9', '#3C9A5F', '#9B59B6'];

  /* ---------- рисование ---------- */
  const nice = raw => { const e = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / e; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * e; };
  const fmtN = v => { const r = Math.round(v * 1e6) / 1e6; return Math.abs(r) < 1e-9 ? '0' : String(r); };

  function mount(root) {
    const KEY = 'examnote.graphs';
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* ignore */ }
    const S = {
      fns: (saved && saved.fns) || [{ src: 'a*(x-b)^2+c', on: true }],
      par: Object.assign({ a: 1, b: 0, c: 0, d: 1 }, (saved && saved.par) || {}),
      view: { cx: 0, cy: 0, sc: 40 }, hint: PRESETS[1].h, trace: null, anim: null
    };
    const persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ fns: S.fns, par: S.par })); } catch (e) { /* ignore */ } };
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    root.innerHTML = `<div class="fade gr">
      <div class="pagehead"><span class="ic">📈</span><div><h2>Графики</h2><small>выберите функцию или введите свою, меняйте параметры ползунками</small></div></div>
      <div class="chips" id="g-pre">${PRESETS.map((x, i) => `<button class="chip" data-i="${i}">${x.n}</button>`).join('')}</div>
      <div class="gwrap"><canvas id="g-cv"></canvas>
        <div class="gtools"><button class="tb" id="g-zi" aria-label="Увеличить">+</button><button class="tb" id="g-zo" aria-label="Уменьшить">−</button><button class="tb" id="g-rs" aria-label="Сбросить вид">⌂</button></div></div>
      <div class="gread" id="g-read">Коснитесь графика, чтобы увидеть значения. Перетаскивайте и сводите пальцы для масштаба.</div>
      <div class="gnote" id="g-hint"></div>
      <div id="g-fns"></div>
      <button class="tb" id="g-add">+ Добавить функцию</button>
      <div id="g-par"></div>
      <details class="gman"><summary>Как вводить функции</summary><p>Степень — ^ (x^2), умножение можно опускать (2x, a(x+1)). Функции: sin, cos, tan (tg), ctg, asin, acos, atan, sqrt, cbrt, abs, ln, lg, log2, exp. Константы: pi, e. Параметры a, b, c, d появятся ползунками автоматически. Модуль — abs(x), а не |x|.</p></details></div>`;

    const cv = root.querySelector('#g-cv'), ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, raf = 0, dirty = true;
    const compiled = [];
    const recompile = () => {
      S.fns.forEach((f, i) => {
        try { const c = compile(f.src); compiled[i] = { ok: true, f: c.f, params: c.params }; }
        catch (e) { compiled[i] = { ok: false, err: e.message, params: [] }; }
      });
      compiled.length = S.fns.length;
    };
    const cssv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
    function resize() {
      const r = cv.getBoundingClientRect(); dpr = window.devicePixelRatio || 1;
      W = Math.max(200, r.width); H = Math.max(200, r.height);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); dirty = true;
    }
    const toX = px => (px - W / 2) / S.view.sc + S.view.cx, toY = py => S.view.cy - (py - H / 2) / S.view.sc;
    const fromX = x => (x - S.view.cx) * S.view.sc + W / 2, fromY = y => H / 2 - (y - S.view.cy) * S.view.sc;

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = cssv('--card') || '#fff'; ctx.fillRect(0, 0, W, H);
      const line = cssv('--line') || '#ddd', ink = cssv('--ink') || '#333', mut = cssv('--mut') || '#777';
      const step = nice(60 / S.view.sc), sub = step / 5;
      const x0 = toX(0), x1 = toX(W), y1 = toY(0), y0 = toY(H);
      ctx.lineWidth = 1; ctx.font = '11px -apple-system,Segoe UI,Roboto,sans-serif';
      ctx.strokeStyle = line; ctx.globalAlpha = 0.45; ctx.beginPath();
      for (let x = Math.ceil(x0 / sub) * sub; x <= x1; x += sub) { const px = Math.round(fromX(x)) + 0.5; ctx.moveTo(px, 0); ctx.lineTo(px, H); }
      for (let y = Math.ceil(y0 / sub) * sub; y <= y1; y += sub) { const py = Math.round(fromY(y)) + 0.5; ctx.moveTo(0, py); ctx.lineTo(W, py); }
      ctx.stroke(); ctx.globalAlpha = 1; ctx.strokeStyle = line; ctx.beginPath();
      for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { const px = Math.round(fromX(x)) + 0.5; ctx.moveTo(px, 0); ctx.lineTo(px, H); }
      for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { const py = Math.round(fromY(y)) + 0.5; ctx.moveTo(0, py); ctx.lineTo(W, py); }
      ctx.stroke();
      const ax = Math.min(Math.max(fromX(0), 0), W), ay = Math.min(Math.max(fromY(0), 0), H);
      ctx.strokeStyle = ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, ay); ctx.lineTo(W, ay); ctx.moveTo(ax, 0); ctx.lineTo(ax, H); ctx.stroke();
      ctx.fillStyle = mut; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { if (Math.abs(x) < step / 2) continue; const ty = Math.min(Math.max(ay + 3, 2), H - 14); ctx.fillText(fmtN(x), fromX(x), ty); }
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { if (Math.abs(y) < step / 2) continue; const tx = Math.min(Math.max(ax - 4, 24), W - 2); ctx.fillText(fmtN(y), tx, fromY(y)); }
      ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillText('0', Math.min(Math.max(ax - 4, 24), W - 2), Math.min(Math.max(ay + 3, 2), H - 14));
      ctx.fillStyle = ink; ctx.font = 'italic 12px serif'; ctx.textAlign = 'left'; ctx.fillText('x', W - 14, Math.min(Math.max(ay - 16, 2), H - 16)); ctx.fillText('y', Math.min(Math.max(ax + 6, 2), W - 12), 4);
      // функции
      S.fns.forEach((fn, i) => {
        const c = compiled[i]; if (!fn.on || !c || !c.ok) return;
        ctx.strokeStyle = COLORS[i % COLORS.length]; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.beginPath();
        let prev = null, started = false;
        for (let px = -1; px <= W + 1; px += 0.7) {
          const x = toX(px); let y; try { y = c.f(x, S.par); } catch (e) { y = NaN; }
          if (typeof y !== 'number' || !isFinite(y)) { prev = null; started = false; continue; }
          const py = fromY(y);
          if (py < -H * 3 || py > H * 4) { prev = null; started = false; continue; }
          if (prev !== null && Math.abs(py - prev) > H * 1.2 && ((py - H / 2) * (prev - H / 2) < 0 || Math.abs(py - prev) > H * 3)) { started = false; }
          if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
          prev = py;
        }
        ctx.stroke();
      });
      // трассировка
      if (S.trace != null) {
        const x = S.trace; const px = fromX(x);
        ctx.strokeStyle = mut; ctx.setLineDash([4, 4]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke(); ctx.setLineDash([]);
        S.fns.forEach((fn, i) => {
          const c = compiled[i]; if (!fn.on || !c || !c.ok) return;
          let y; try { y = c.f(x, S.par); } catch (e) { return; }
          if (!isFinite(y)) return;
          ctx.fillStyle = COLORS[i % COLORS.length]; ctx.beginPath(); ctx.arc(px, fromY(y), 5, 0, 7); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        });
      }
    }
    function loop() {
      if (!cv.isConnected) { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); return; }
      if (dirty) { dirty = false; draw(); }
      raf = requestAnimationFrame(loop);
    }

    /* ---------- интерфейс: функции и параметры ---------- */
    const fnsBox = root.querySelector('#g-fns'), parBox = root.querySelector('#g-par'), read = root.querySelector('#g-read'), hint = root.querySelector('#g-hint');
    function renderFns() {
      fnsBox.innerHTML = S.fns.map((f, i) => `<div class="gfn"><button class="gdot" data-i="${i}" style="background:${f.on ? COLORS[i % COLORS.length] : 'transparent'};border-color:${COLORS[i % COLORS.length]}" aria-label="Показать или скрыть"></button>
        <span class="gy">y =</span><input class="gin" data-i="${i}" value="${esc(f.src)}" autocapitalize="off" autocomplete="off" spellcheck="false" inputmode="text">
        ${S.fns.length > 1 ? `<button class="gx" data-i="${i}" aria-label="Удалить функцию">×</button>` : ''}</div><div class="gerr" id="ge${i}"></div>`).join('');
      hint.textContent = S.hint || ''; hint.hidden = !S.hint;
      showErrs();
    }
    function showErrs() { compiled.forEach((c, i) => { const el = root.querySelector('#ge' + i); if (el) el.textContent = c && !c.ok ? c.err : ''; }); }
    function renderPar() {
      const need = PARAMS.filter(n => compiled.some(c => c && c.params.includes(n)));
      parBox.innerHTML = need.length ? '<div class="sec">Параметры</div>' + need.map(n => `<div class="gpar"><b>${n}</b><input type="range" min="${S.rng && S.rng[n] ? S.rng[n][0] : -5}" max="${S.rng && S.rng[n] ? S.rng[n][1] : 5}" step="0.1" value="${S.par[n]}" data-n="${n}"><output id="gv-${n}">${fmtN(S.par[n])}</output><button class="tb gplay" data-n="${n}" aria-label="Анимировать">${S.anim === n ? '❚❚' : '▶'}</button></div>`).join('') : '';
    }
    function refresh() { recompile(); renderPar(); showErrs(); dirty = true; persist(); }

    root.querySelector('#g-pre').addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b) return;
      const pr = PRESETS[Number(b.dataset.i)];
      S.fns = pr.e.map(src => ({ src, on: true })); Object.assign(S.par, pr.p); S.hint = pr.h; S.anim = null;
      S.view = { cx: 0, cy: 0, sc: 40 }; S.trace = null;
      root.querySelectorAll('#g-pre .chip').forEach(c => c.classList.toggle('on', c === b));
      renderFns(); refresh();
    });
    fnsBox.addEventListener('input', e => {
      if (!e.target.classList.contains('gin')) return;
      S.fns[Number(e.target.dataset.i)].src = e.target.value; S.hint = ''; hint.hidden = true; recompile(); showErrs(); renderPar(); dirty = true; persist();
    });
    fnsBox.addEventListener('click', e => {
      const d = e.target.closest('.gdot'), x = e.target.closest('.gx');
      if (d) { const f = S.fns[Number(d.dataset.i)]; f.on = !f.on; renderFns(); refresh(); }
      if (x) { S.fns.splice(Number(x.dataset.i), 1); renderFns(); refresh(); }
    });
    root.querySelector('#g-add').addEventListener('click', () => {
      if (S.fns.length >= 4) return;
      S.fns.push({ src: 'x', on: true }); S.hint = ''; renderFns(); refresh();
    });
    parBox.addEventListener('input', e => {
      const n = e.target.dataset.n; if (!n || e.target.type !== 'range') return;
      S.par[n] = parseFloat(e.target.value); root.querySelector('#gv-' + n).textContent = fmtN(S.par[n]); dirty = true; persist();
    });
    parBox.addEventListener('click', e => {
      const b = e.target.closest('.gplay'); if (!b) return;
      S.anim = S.anim === b.dataset.n ? null : b.dataset.n; renderPar();
      if (S.anim) tick(performance.now(), 1);
    });
    function tick(t, dir) {
      if (!S.anim || !cv.isConnected) return;
      const n = S.anim, inp = parBox.querySelector('input[data-n="' + n + '"]'); if (!inp) { S.anim = null; return; }
      const lo = parseFloat(inp.min), hi = parseFloat(inp.max);
      let v = S.par[n] + dir * 0.04; if (v >= hi) { v = hi; dir = -1; } if (v <= lo) { v = lo; dir = 1; }
      S.par[n] = v; inp.value = v; const o = root.querySelector('#gv-' + n); if (o) o.textContent = fmtN(v); dirty = true;
      requestAnimationFrame(tt => tick(tt, dir));
    }

    /* ---------- жесты ---------- */
    const ptrs = new Map(); let moved = false, startPt = null, pinch0 = null;
    const rel = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    function setTrace(px) {
      S.trace = toX(px); dirty = true;
      const lines = [];
      S.fns.forEach((fn, i) => {
        const c = compiled[i]; if (!fn.on || !c || !c.ok) return;
        let y; try { y = c.f(S.trace, S.par); } catch (e) { y = NaN; }
        lines.push(`<span style="color:${COLORS[i % COLORS.length]}">●</span> x = ${fmtN(Math.round(S.trace * 1000) / 1000)}, y = ${isFinite(y) ? fmtN(Math.round(y * 1000) / 1000) : 'не определено'}`);
      });
      read.innerHTML = lines.join('<br>') || 'Нет видимых функций.';
    }
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, rel(e)); moved = false; startPt = rel(e);
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), sc: S.view.sc }; }
    });
    cv.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return;
      const prev = ptrs.get(e.pointerId), cur = rel(e); ptrs.set(e.pointerId, cur);
      if (ptrs.size === 1) {
        if (Math.hypot(cur.x - startPt.x, cur.y - startPt.y) > 4) moved = true;
        if (moved) { S.view.cx -= (cur.x - prev.x) / S.view.sc; S.view.cy += (cur.y - prev.y) / S.view.sc; dirty = true; }
      } else if (ptrs.size === 2 && pinch0) {
        moved = true; const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const wx = toX(mx), wy = toY(my); S.view.sc = Math.min(4000, Math.max(3, pinch0.sc * d / pinch0.d));
        S.view.cx = wx - (mx - W / 2) / S.view.sc; S.view.cy = wy + (my - H / 2) / S.view.sc; dirty = true;
      }
    });
    const up = e => {
      if (ptrs.size === 1 && !moved && ptrs.has(e.pointerId)) setTrace(rel(e).x);
      ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => {
      e.preventDefault(); const p = rel(e), wx = toX(p.x), wy = toY(p.y);
      S.view.sc = Math.min(4000, Math.max(3, S.view.sc * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
      S.view.cx = wx - (p.x - W / 2) / S.view.sc; S.view.cy = wy + (p.y - H / 2) / S.view.sc; dirty = true;
    }, { passive: false });
    const zoom = k => { S.view.sc = Math.min(4000, Math.max(3, S.view.sc * k)); dirty = true; };
    root.querySelector('#g-zi').addEventListener('click', () => zoom(1.4));
    root.querySelector('#g-zo').addEventListener('click', () => zoom(1 / 1.4));
    root.querySelector('#g-rs').addEventListener('click', () => { S.view = { cx: 0, cy: 0, sc: 40 }; S.trace = null; dirty = true; });

    window.addEventListener('resize', resize);
    renderFns(); recompile(); renderPar(); showErrs();
    requestAnimationFrame(() => { resize(); loop(); });
    EXN._gstate = S; // для проверки в тестах
  }
  EXN.graphs = { mount };
})();
