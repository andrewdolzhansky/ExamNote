/* ExamNote — физика: интерактивные модели (бросок, колебания, цепь, линза, газ). */
(function () {
  'use strict';
  const EXN = window.EXN = window.EXN || {};
  const TABS = [['proj', '🏹 Бросок'], ['osc', '〰 Колебания'], ['circ', '🔌 Цепь'], ['lens', '🔍 Линза'], ['gas', '🎈 Газ']];
  const f2 = (x, n = 2) => (Math.round(x * Math.pow(10, n)) / Math.pow(10, n)).toString().replace('.', ',');
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888';

  function shell(root, spec) { // spec: sliders [{k,l,min,max,step,v,u}], extra html
    const w = document.createElement('div'); w.className = 'psim';
    w.innerHTML = `<canvas class="pcv" width="720" height="420"></canvas><div class="pro"></div><div class="pct"></div>`;
    root.appendChild(w);
    const cv = w.querySelector('canvas'), ro = w.querySelector('.pro'), ct = w.querySelector('.pct');
    const P = {};
    (spec.extra || '') && ct.insertAdjacentHTML('beforeend', spec.extra);
    spec.sliders.forEach(s => {
      P[s.k] = s.v;
      const d = document.createElement('label'); d.className = 'psl';
      d.innerHTML = `<span>${s.l}: <b>${f2(s.v, s.step < 1 ? 1 : 0)}</b> ${s.u || ''}</span><input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${s.v}">`;
      d.querySelector('input').oninput = e => { P[s.k] = +e.target.value; d.querySelector('b').textContent = f2(P[s.k], s.step < 1 ? 1 : 0); spec.onchange && spec.onchange(P); };
      ct.appendChild(d);
    });
    return { w, cv, ctx: cv.getContext('2d'), ro, ct, P };
  }
  function loop(S, fn) { let t0 = performance.now(); const f = t => { if (!S.cv.isConnected) return; fn((t - t0) / 1000); requestAnimationFrame(f); }; requestAnimationFrame(f); }
  const btn = (S, txt, fn) => { const b = document.createElement('button'); b.className = 'chip'; b.textContent = txt; b.onclick = fn; S.ct.appendChild(b); return b; };
  function axes(c, W, H, x0, y0, sx, sy, xl, yl, nx, ny) {
    c.strokeStyle = 'rgba(120,100,90,.35)'; c.fillStyle = css('--mut'); c.lineWidth = 1; c.font = '22px sans-serif';
    c.beginPath(); c.moveTo(x0, 10); c.lineTo(x0, y0); c.lineTo(W - 10, y0); c.stroke();
    c.fillText(xl, W - 80, y0 + 26); c.fillText(yl, x0 + 6, 20);
  }

  // ---------- Бросок ----------
  function proj(root) {
    const S = shell(root, { sliders: [{ k: 'v', l: 'Скорость v₀', min: 1, max: 40, step: 1, v: 20, u: 'м/с' }, { k: 'a', l: 'Угол α', min: 0, max: 90, step: 1, v: 45, u: '°' }, { k: 'h', l: 'Высота h₀', min: 0, max: 30, step: 1, v: 0, u: 'м' }], onchange: () => { t0 = 0; } });
    let t0 = 0; const g = 9.8, { ctx: c, cv, P } = S;
    const calc = () => { const a = P.a * Math.PI / 180, vx = P.v * Math.cos(a), vy = P.v * Math.sin(a); const T = (vy + Math.sqrt(vy * vy + 2 * g * P.h)) / g; return { vx, vy, T, L: vx * T, H: P.h + vy * vy / (2 * g) }; };
    btn(S, '↻ Повторить', () => { t0 = 0; });
    loop(S, dt => {
      const r = calc(); t0 = Math.min(t0 + 0.016, r.T);
      const W = cv.width, H = cv.height, pad = 40, X = Math.max(r.L, 10) * 1.1, Y = Math.max(r.H, 5) * 1.2, k = Math.min((W - pad - 20) / X, (H - 40) / Y);
      c.clearRect(0, 0, W, H); const x0 = pad, y0 = H - 30; axes(c, W, H, x0, y0, k, k, 'x, м', 'y, м');
      c.strokeStyle = '#E0693F'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath();
      for (let t = 0; t <= r.T; t += r.T / 80) { const x = r.vx * t, y = P.h + r.vy * t - g * t * t / 2; c.lineTo(x0 + x * k, y0 - y * k); } c.stroke(); c.setLineDash([]);
      const x = r.vx * t0, y = P.h + r.vy * t0 - g * t0 * t0 / 2; const px = x0 + x * k, py = y0 - y * k;
      c.fillStyle = '#E0693F'; c.beginPath(); c.arc(px, py, 9, 0, 7); c.fill();
      const vyn = r.vy - g * t0; c.strokeStyle = '#2F6FD0'; c.lineWidth = 3; c.beginPath(); c.moveTo(px, py); c.lineTo(px + r.vx * 3, py - vyn * 3); c.stroke();
      c.font = '22px sans-serif'; c.fillStyle = css('--ink'); c.fillText('v = ' + f2(Math.hypot(r.vx, vyn), 1) + ' м/с, t = ' + f2(t0, 1) + ' с', px + 12, py - 12);
      S.ro.innerHTML = `<b>t полёта</b> = ${f2(r.T)} с · <b>дальность L</b> = ${f2(r.L)} м · <b>макс. высота</b> = ${f2(r.H)} м<br><small>x = v₀cosα·t; y = h₀ + v₀sinα·t − gt²/2; g = 9,8 м/с². Дальность при h₀=0 максимальна при α = 45°.</small>`;
    });
  }

  // ---------- Колебания ----------
  function osc(root) {
    const S = shell(root, { extra: `<select class="psel"><option value="s">Пружинный маятник</option><option value="p">Математический маятник</option></select>`, sliders: [{ k: 'A', l: 'Амплитуда', min: 1, max: 10, step: 1, v: 5, u: '' }, { k: 'p1', l: 'Масса m (пружина) / длина L×0,1 м (маятник)', min: 1, max: 20, step: 1, v: 5, u: '' }, { k: 'p2', l: 'Жёсткость k, Н/м (пружина)', min: 5, max: 100, step: 5, v: 20, u: '' }] });
    const { ctx: c, cv, P } = S, sel = S.ct.querySelector('select'); let t = 0;
    loop(S, () => {
      t += 0.016; const spring = sel.value === 's', m = P.p1 * 0.1, k = P.p2, L = P.p1 * 0.1;
      const T = spring ? 2 * Math.PI * Math.sqrt(m / k) : 2 * Math.PI * Math.sqrt(L / 9.8), w = 2 * Math.PI / T;
      const W = cv.width, H = cv.height; c.clearRect(0, 0, W, H);
      const x = Math.cos(w * t) * P.A / 10; // относительное
      c.strokeStyle = css('--ink'); c.fillStyle = '#E0693F'; c.lineWidth = 3;
      if (spring) { const cx = 200 + x * 130; c.beginPath(); c.moveTo(20, 80); c.lineTo(20, 140); c.stroke(); c.beginPath(); c.moveTo(20, 110); for (let i = 0; i <= 24; i++) c.lineTo(20 + (cx - 40 - 20) * i / 24, 110 + (i % 2 ? 14 : -14) * (i > 0 && i < 24)); c.lineTo(cx - 25, 110); c.stroke(); c.fillRect(cx - 25, 85, 50, 50); }
      else { const ang = Math.cos(w * t) * P.A * 0.06, px = 200, py = 20, len = 130, bx = px + Math.sin(ang) * len, by = py + Math.cos(ang) * len; c.beginPath(); c.moveTo(px, py); c.lineTo(bx, by); c.stroke(); c.beginPath(); c.arc(bx, by, 16, 0, 7); c.fill(); }
      // график x(t)
      const gx = 20, gy = 330, gw = W - 40; axes(c, W, H, gx, gy, 1, 1, 't', 'x'); c.strokeStyle = '#2F6FD0'; c.lineWidth = 2; c.beginPath();
      for (let i = 0; i <= 200; i++) { const tt = t - 3 + i / 200 * 3; const xx = Math.cos(w * tt) * P.A / 10; c.lineTo(gx + i / 200 * gw, gy - 5 - (xx + 1) * 0 - xx * 70 - 0); } c.stroke();
      S.ro.innerHTML = `<b>T</b> = ${f2(T)} с · <b>ν</b> = ${f2(1 / T)} Гц · <b>ω</b> = ${f2(w)} рад/с<br><small>${spring ? 'T = 2π√(m/k): растёт с массой, убывает с жёсткостью; не зависит от амплитуды.' : 'T = 2π√(L/g): не зависит от массы и амплитуды (малые углы).'}</small>`;
    });
  }

  // ---------- Цепь ----------
  function circ(root) {
    const S = shell(root, { extra: `<select class="psel"><option value="s">Последовательно</option><option value="p">Параллельно</option></select>`, sliders: [{ k: 'U', l: 'Напряжение U', min: 1, max: 24, step: 1, v: 12, u: 'В' }, { k: 'R1', l: 'R₁', min: 1, max: 50, step: 1, v: 10, u: 'Ом' }, { k: 'R2', l: 'R₂', min: 1, max: 50, step: 1, v: 20, u: 'Ом' }], onchange: () => draw() });
    const { ctx: c, cv, P } = S, sel = S.ct.querySelector('select'); sel.onchange = () => draw();
    function res(x, y, w, l) { c.fillStyle = css('--card'); c.strokeStyle = css('--ink'); c.lineWidth = 3; c.fillRect(x, y, w, 36); c.strokeRect(x, y, w, 36); c.fillStyle = css('--ink'); c.font = 'bold 24px sans-serif'; c.fillText(l, x + 8, y + 24); }
    function draw() {
      const ser = sel.value === 's', { U, R1, R2 } = P, R = ser ? R1 + R2 : R1 * R2 / (R1 + R2), I = U / R;
      const I1 = ser ? I : U / R1, I2 = ser ? I : U / R2, U1 = ser ? I * R1 : U, U2 = ser ? I * R2 : U;
      const W = cv.width, H = cv.height; c.clearRect(0, 0, W, H); c.strokeStyle = css('--ink'); c.lineWidth = 3; c.font = '24px sans-serif';
      c.beginPath(); c.moveTo(80, 60); c.lineTo(80, 360); c.lineTo(640, 360); c.lineTo(640, 60); c.stroke();
      c.fillStyle = css('--card'); c.fillRect(70, 190, 20, 40); c.strokeRect(70, 190, 20, 40); c.fillStyle = css('--ink'); c.fillText('U=' + U + ' В', 20, 215);
      if (ser) { c.beginPath(); c.moveTo(80, 60); c.lineTo(640, 60); c.stroke(); c.clearRect(180, 40, 90, 40); c.clearRect(440, 40, 90, 40); res(180, 42, 90, 'R₁=' + R1); res(440, 42, 90, 'R₂=' + R2); }
      else { c.beginPath(); c.moveTo(80, 60); c.lineTo(640, 60); c.moveTo(280, 60); c.lineTo(280, 360); c.moveTo(480, 60); c.lineTo(480, 360); c.stroke(); c.clearRect(262, 140, 36, 140); c.clearRect(462, 140, 36, 140); c.save(); c.translate(262, 140); res(0, 0, 0, ''); c.restore(); c.fillStyle = css('--card'); c.fillRect(262, 150, 36, 90); c.strokeRect(262, 150, 36, 90); c.fillRect(462, 150, 36, 90); c.strokeRect(462, 150, 36, 90); c.fillStyle = css('--ink'); c.fillText('R₁=' + R1, 300, 200); c.fillText('R₂=' + R2, 500, 200); }
      // бегущие точки
      S.ro.innerHTML = `<b>R общ</b> = ${f2(R)} Ом · <b>I общ</b> = ${f2(I)} А · <b>P</b> = ${f2(U * I)} Вт<br>R₁: U=${f2(U1)} В, I=${f2(I1)} А, P=${f2(U1 * I1)} Вт<br>R₂: U=${f2(U2)} В, I=${f2(I2)} А, P=${f2(U2 * I2)} Вт<br><small>${ser ? 'Последовательно: I одинаков, U складываются, R = R₁ + R₂.' : 'Параллельно: U одинаково, I складываются, 1/R = 1/R₁ + 1/R₂.'}</small>`;
    }
    draw();
  }

  // ---------- Линза ----------
  function lens(root) {
    const S = shell(root, { extra: `<select class="psel"><option value="c">Собирающая</option><option value="d">Рассеивающая</option></select>`, sliders: [{ k: 'F', l: 'Фокусное расстояние |F|', min: 5, max: 30, step: 1, v: 15, u: 'см' }, { k: 'd', l: 'Расстояние до предмета d', min: 3, max: 60, step: 1, v: 30, u: 'см' }, { k: 'h', l: 'Высота предмета h', min: 2, max: 10, step: 1, v: 6, u: 'см' }], onchange: () => draw() });
    const { ctx: c, cv, P } = S, sel = S.ct.querySelector('select'); sel.onchange = () => draw();
    function draw() {
      const conv = sel.value === 'c', F = conv ? P.F : -P.F, d = P.d, h = P.h; let f = 1 / (1 / F - 1 / d); if (Math.abs(d - F) < 1e-6) f = 1e6;
      const G = -f / d, hi = h * G, W = cv.width, H = cv.height, ox = W / 2, oy = H / 2, k = 5.4;
      c.clearRect(0, 0, W, H); c.lineWidth = 2; c.strokeStyle = 'rgba(120,100,90,.5)'; c.beginPath(); c.moveTo(0, oy); c.lineTo(W, oy); c.stroke();
      c.strokeStyle = '#2F6FD0'; c.lineWidth = 4; c.beginPath(); c.moveTo(ox, oy - 170); c.lineTo(ox, oy + 170); c.stroke();
      c.fillStyle = '#2F6FD0'; c.font = '24px sans-serif'; c.fillText(conv ? '▲' : '▼', ox - 6, oy - 172);
      [-1, 1].forEach(s => { c.fillStyle = css('--ink'); c.beginPath(); c.arc(ox + s * P.F * k, oy, 4, 0, 7); c.fill(); c.fillText('F', ox + s * P.F * k - 4, oy + 20); });
      const px = ox - d * k, py = oy - h * k; c.strokeStyle = '#E0693F'; c.lineWidth = 4; c.beginPath(); c.moveTo(px, oy); c.lineTo(px, py); c.stroke();
      const real = f > 0, ix = ox + f * k, iy = oy - hi * k; // hi<0 перевёрнуто
      if (Math.abs(f) < 1e5 && Math.abs(ix) < 5000) { c.strokeStyle = real ? '#2E8B57' : 'rgba(46,139,87,.7)'; c.setLineDash(real ? [] : [6, 5]); c.lineWidth = 4; c.beginPath(); c.moveTo(ix, oy); c.lineTo(ix, iy); c.stroke(); c.setLineDash([]); }
      // лучи
      const ray = (x1, y1, x2, y2, dash) => { c.strokeStyle = '#E0693F'; c.lineWidth = 2; c.setLineDash(dash ? [6, 6] : []); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); };
      if (Math.abs(f) < 1e5) {
        ray(px, py, ox, py); ray(px, py, ox, oy + (py - oy) * 0 + 0 * 1 + (iy - oy) * 0 + (oy - oy)); // 1) параллельный до линзы; 2) через центр — ниже
        const ext = (x1, y1, x2, y2, L) => { const dx = x2 - x1, dy = y2 - y1, n = Math.hypot(dx, dy) || 1; return [x2 + dx / n * L, y2 + dy / n * L]; };
        if (real) { ray(ox, py, ix, iy); const e1 = ext(ox, py, ix, iy, 120); ray(ix, iy, e1[0], e1[1]); ray(px, py, ix, iy); const e2 = ext(px, py, ix, iy, 120); ray(ix, iy, e2[0], e2[1]); }
        else { const e1 = ext(ix, iy, ox, py, 260); ray(ox, py, e1[0], e1[1]); ray(ix, iy, ox, py, true); const e2 = ext(ix, iy, ox, oy + (py - oy) * (ox - ix) / (px - ix) * 0 + 0, 0); const cy2 = oy + (iy - oy) * (ox - ix) / (ix - ix || 1) * 0; const sl = (iy - py) / (ix - px); const yc = py + sl * (ox - px); ray(px, py, ox, yc); ray(ox, yc, ox + 260, yc + sl * 260); ray(ix, iy, ox, yc, true); }
      }
      const kind = Math.abs(d - P.F) < 0.01 && conv ? 'изображения нет (лучи параллельны)' : `${real ? 'действительное' : 'мнимое'}, ${G < 0 ? 'перевёрнутое' : 'прямое'}, ${Math.abs(G) > 1 ? 'увеличенное' : Math.abs(G) < 1 ? 'уменьшенное' : 'равное'}`;
      S.ro.innerHTML = `<b>f</b> = ${Math.abs(f) > 1e5 ? '∞' : f2(f, 1)} см · <b>Γ</b> = ${Math.abs(f) > 1e5 ? '∞' : f2(Math.abs(G))} · <b>D</b> = ${f2(100 / F, 1)} дптр<br>Изображение: ${kind}<br><small>1/F = 1/d + 1/f; Γ = f/d. Собирающая: d &gt; 2F — уменьшенное перевёрнутое; F &lt; d &lt; 2F — увеличенное перевёрнутое; d &lt; F — мнимое прямое увеличенное. Рассеивающая всегда даёт мнимое прямое уменьшенное.</small>`;
    }
    draw();
  }

  // ---------- Газ ----------
  function gas(root) {
    const S = shell(root, { extra: `<select class="psel"><option value="T">Изотермический (T = const)</option><option value="P">Изобарный (p = const)</option><option value="V">Изохорный (V = const)</option></select>`, sliders: [{ k: 'n', l: 'Количество вещества ν', min: 1, max: 5, step: 1, v: 1, u: 'моль' }, { k: 'T', l: 'Начальная температура T₁', min: 200, max: 600, step: 10, v: 300, u: 'К' }, { k: 'x', l: 'Состояние процесса (от 1 к 2)', min: 0, max: 100, step: 1, v: 0, u: '%' }], onchange: () => draw() });
    const { ctx: c, cv, P } = S, sel = S.ct.querySelector('select'); sel.onchange = () => draw(); const R = 8.31; let auto = 0;
    btn(S, '▶ Анимация', () => { auto = auto ? 0 : 1; });
    function draw() {
      const typ = sel.value, T1 = P.T, V1 = 0.02 * P.n, p1 = P.n * R * T1 / V1, s = P.x / 100; let V = V1, p = p1, T = T1;
      if (typ === 'T') { V = V1 * (1 + s * 2); p = P.n * R * T1 / V; } else if (typ === 'P') { V = V1 * (1 + s); T = p1 * V / (P.n * R); } else { T = T1 * (1 + s); p = P.n * R * T / V1; }
      const W = cv.width, H = cv.height; c.clearRect(0, 0, W, H); const x0 = 60, y0 = H - 40, Vm = V1 * 3.2, pm = p1 * 2.2, kx = (W - 260) / Vm, ky = (y0 - 20) / pm;
      axes(c, W, H, x0, y0, kx, ky, 'V', 'p'); c.lineWidth = 3; c.strokeStyle = '#2F6FD0'; c.beginPath();
      if (typ === 'T') for (let v = V1; v <= V1 * 3; v += V1 / 40) c.lineTo(x0 + v * kx, y0 - P.n * R * T1 / v * ky); else if (typ === 'P') { c.moveTo(x0 + V1 * kx, y0 - p1 * ky); c.lineTo(x0 + V1 * 2 * kx, y0 - p1 * ky); } else { c.moveTo(x0 + V1 * kx, y0 - p1 * ky); c.lineTo(x0 + V1 * kx, y0 - p1 * 2 * ky); }
      c.stroke(); c.fillStyle = '#E0693F'; c.beginPath(); c.arc(x0 + V * kx, y0 - p * ky, 9, 0, 7); c.fill();
      // цилиндр
      const cx = W - 190, cy = 40, h = 40 + (V / V1) * 60; c.strokeStyle = css('--ink'); c.lineWidth = 3; c.strokeRect(cx, cy, 120, 250); c.fillStyle = 'rgba(224,105,63,.22)'; c.fillRect(cx + 2, cy + 250 - h * 2.2 / 1.6, 116, h * 2.2 / 1.6 - 2); c.fillStyle = css('--ink'); c.fillRect(cx - 4, cy + 250 - h * 2.2 / 1.6 - 8, 128, 8);
      for (let i = 0; i < 18; i++) { const hh = h * 2.2 / 1.6, a = performance.now() / 400 * (T / 300) + i * 2.1; c.fillStyle = '#E0693F'; c.beginPath(); c.arc(cx + 14 + (Math.abs(Math.sin(a * (1 + i % 3 * .3))) * 90), cy + 250 - 8 - Math.abs(Math.cos(a * .7 + i)) * (hh - 20), 4, 0, 7); c.fill(); }
      S.ro.innerHTML = `<b>p</b> = ${f2(p / 1000, 1)} кПа · <b>V</b> = ${f2(V * 1000, 1)} л · <b>T</b> = ${f2(T, 0)} К<br><small>pV = νRT (R = 8,31 Дж/(моль·К)). ${typ === 'T' ? 'Закон Бойля–Мариотта: pV = const, ΔU = 0, Q = A.' : typ === 'P' ? 'Закон Гей-Люссака: V/T = const, A = pΔV, Q = ΔU + A.' : 'Закон Шарля: p/T = const, A = 0, Q = ΔU.'}</small>`;
    }
    draw(); loop(S, () => { if (auto) { const inp = S.ct.querySelectorAll('input')[2]; inp.value = (+inp.value + 1) % 101; inp.dispatchEvent(new Event('input')); } else draw(); });
  }

  const MAP = { proj, osc, circ, lens, gas };
  EXN.phys = { mount(el, tab) {
    tab = MAP[tab] ? tab : 'proj';
    el.innerHTML = `<div class="chips etabs">${TABS.map(t => `<a class="chip${t[0] === tab ? ' on' : ''}" href="#/p/phys/${t[0]}">${t[1]}</a>`).join('')}</div><div class="pbody"></div>`;
    MAP[tab](el.querySelector('.pbody'));
  } };
})();
