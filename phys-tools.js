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

  // ---------- общий ползунок времени ----------
  function timeCtl(S, jumps, onSeek) {
    const d = document.createElement('div'); d.className = 'ptm';
    d.innerHTML = `<div class="ptr"><button class="chip on ptp">⏸ Пауза</button><b class="ptv"></b></div><input class="pts" type="range" min="0" max="1" step="0.001" value="0"><div class="ptj"></div>`;
    S.cv.after(d);
    const btn = d.querySelector('.ptp'), sl = d.querySelector('.pts'), val = d.querySelector('.ptv'), jb = d.querySelector('.ptj');
    const C = { playing: true, t: 0, max: 1, set(t, max) { if (max !== undefined) { C.max = max; sl.max = max; } C.t = t; sl.value = t; val.textContent = 't = ' + f2(t, 2) + ' с'; } };
    btn.onclick = () => { if (!C.playing && C.t >= C.max - 1e-6) { C.set(0); } C.playing = !C.playing; btn.textContent = C.playing ? '⏸ Пауза' : '▶ Играть'; };
    sl.oninput = () => { C.playing = false; btn.textContent = '▶ Играть'; C.set(+sl.value); onSeek && onSeek(); };
    (jumps || []).forEach(j => { const b2 = document.createElement('button'); b2.className = 'chip'; b2.textContent = j[0]; b2.onclick = () => { C.playing = false; btn.textContent = '▶ Играть'; C.set(Math.min(j[1](), C.max)); onSeek && onSeek(); }; jb.appendChild(b2); });
    C.stop = () => { C.playing = false; btn.textContent = '↻ Сначала'; };
    return C;
  }

  // ---------- Бросок ----------
  function proj(root) {
    const g = 9.8; let TC;
    const S = shell(root, { sliders: [{ k: 'v', l: 'Скорость v₀', min: 1, max: 40, step: 1, v: 20, u: 'м/с' }, { k: 'a', l: 'Угол α', min: 0, max: 90, step: 1, v: 45, u: '°' }, { k: 'h', l: 'Высота h₀', min: 0, max: 30, step: 1, v: 0, u: 'м' }], onchange: () => { const r = calc(); TC.set(0, r.T); TC.playing = true; TC.btnReset(); } });
    const { ctx: c, cv, P } = S;
    const calc = () => { const a = P.a * Math.PI / 180, vx = P.v * Math.cos(a), vy = P.v * Math.sin(a); const T = (vy + Math.sqrt(vy * vy + 2 * g * P.h)) / g; return { vx, vy, T, L: vx * T, H: P.h + vy * vy / (2 * g), tt: vy / g }; };
    TC = timeCtl(S, [['▲ верхняя точка', () => calc().tt], ['⤓ момент падения', () => calc().T], ['⟲ начало', () => 0]]);
    TC.btnReset = () => { const b = S.ct.querySelector('.ptp'); b.textContent = '⏸ Пауза'; };
    TC.set(0, calc().T);
    let last = null;
    loop(S, el => {
      const dt = last === null ? 0 : el - last; last = el; const r = calc();
      if (TC.max !== r.T) TC.set(Math.min(TC.t, r.T), r.T);
      if (TC.playing) { const nt = TC.t + dt; if (nt >= r.T) { TC.set(r.T); TC.stop(); } else TC.set(nt); }
      const t0 = TC.t;
      const W = cv.width, H = cv.height, pad = 40, X = Math.max(r.L, 10) * 1.1, Y = Math.max(r.H, 5) * 1.2, k = Math.min((W - pad - 20) / X, (H - 40) / Y);
      c.clearRect(0, 0, W, H); const x0 = pad, y0 = H - 30; axes(c, W, H, x0, y0, k, k, 'x, м', 'y, м');
      c.strokeStyle = '#E0693F'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath();
      for (let t = 0; t <= r.T + 1e-9; t += r.T / 80) { const x = r.vx * t, y = P.h + r.vy * t - g * t * t / 2; c.lineTo(x0 + x * k, y0 - y * k); } c.stroke(); c.setLineDash([]);
      // метка верхней точки
      const tx = x0 + r.vx * r.tt * k, ty = y0 - r.H * k; if (r.tt > 0) { c.fillStyle = css('--mut'); c.beginPath(); c.arc(tx, ty, 4, 0, 7); c.fill(); }
      const x = r.vx * t0, y = Math.max(0, P.h + r.vy * t0 - g * t0 * t0 / 2), vyn = r.vy - g * t0; const px = x0 + x * k, py = y0 - y * k;
      c.fillStyle = '#E0693F'; c.beginPath(); c.arc(px, py, 9, 0, 7); c.fill();
      // вектор скорости и компоненты
      const sc = 3.2; c.lineWidth = 3; c.strokeStyle = '#2F6FD0'; c.beginPath(); c.moveTo(px, py); c.lineTo(px + r.vx * sc, py - vyn * sc); c.stroke();
      c.lineWidth = 2; c.strokeStyle = '#2E8B57'; c.beginPath(); c.moveTo(px, py); c.lineTo(px + r.vx * sc, py); c.stroke(); c.strokeStyle = '#C0392B'; c.beginPath(); c.moveTo(px + r.vx * sc, py); c.lineTo(px + r.vx * sc, py - vyn * sc); c.stroke();
      c.setLineDash([3, 4]); c.strokeStyle = 'rgba(120,100,90,.5)'; c.beginPath(); c.moveTo(px, py); c.lineTo(px, y0); c.moveTo(px, py); c.lineTo(x0, py); c.stroke(); c.setLineDash([]);
      const v = Math.hypot(r.vx, vyn), ang = Math.atan2(vyn, r.vx) * 180 / Math.PI;
      S.ro.innerHTML = `<b>В момент t = ${f2(t0, 2)} с</b><br>x = ${f2(x)} м · y = ${f2(y)} м<br><span style="color:#2E8B57">vₓ = ${f2(r.vx)} м/с</span> · <span style="color:#C0392B">v<sub>y</sub> = ${f2(vyn)} м/с</span> · <span style="color:#2F6FD0"><b>v = ${f2(v)} м/с</b></span> · угол к горизонту ${f2(ang, 1)}°<br>На 1 кг: Eₖ = ${f2(v * v / 2, 1)} Дж, Eₚ = ${f2(g * y, 1)} Дж, сумма ${f2(v * v / 2 + g * y, 1)} Дж<hr><b>Весь полёт:</b> T = ${f2(r.T)} с · L = ${f2(r.L)} м · H = ${f2(r.H)} м<br><small>vₓ = v₀cosα (const), v<sub>y</sub> = v₀sinα − gt; в верхней точке v<sub>y</sub> = 0 при t = v₀sinα/g = ${f2(r.tt)} с. Энергия сохраняется.</small>`;
    });
  }

  // ---------- Колебания ----------
  function osc(root) {
    let TC;
    const S = shell(root, { extra: `<select class="psel"><option value="s">Пружинный маятник</option><option value="p">Математический маятник</option></select>`, sliders: [{ k: 'A', l: 'Амплитуда (пружина — см; маятник — ×3,4°)', min: 1, max: 10, step: 1, v: 5, u: '' }, { k: 'p1', l: 'Масса m, ×0,1 кг (пружина) / длина L, ×0,1 м (маятник)', min: 1, max: 20, step: 1, v: 5, u: '' }, { k: 'p2', l: 'Жёсткость k, Н/м (пружина)', min: 5, max: 100, step: 5, v: 20, u: '' }] });
    const { ctx: c, cv, P } = S, sel = S.ct.querySelector('select');
    const par = () => { const spring = sel.value === 's', m = P.p1 * 0.1, k = P.p2, L = P.p1 * 0.1; const T = spring ? 2 * Math.PI * Math.sqrt(m / k) : 2 * Math.PI * Math.sqrt(L / 9.8); return { spring, m, k, L, T, w: 2 * Math.PI / T }; };
    TC = timeCtl(S, [['⟲ t = 0 (макс. отклонение)', () => 0], ['T/4 (равновесие)', () => par().T / 4], ['T/2 (другой край)', () => par().T / 2], ['T (период)', () => par().T]]);
    TC.set(0, par().T * 3);
    let last = null;
    loop(S, el => {
      const dt = last === null ? 0 : el - last; last = el; const q = par(), { spring, m, k, L, T, w } = q;
      if (Math.abs(TC.max - T * 3) > 1e-6) TC.set(Math.min(TC.t, T * 3), T * 3);
      if (TC.playing) { let nt = TC.t + dt; if (nt > TC.max) nt -= TC.max; TC.set(nt); }
      const t = TC.t, W = cv.width, H = cv.height; c.clearRect(0, 0, W, H);
      const rel = Math.cos(w * t); // от −1 до 1
      c.strokeStyle = css('--ink'); c.fillStyle = '#E0693F'; c.lineWidth = 3;
      let x, v, a, info;
      if (spring) {
        const A = P.A / 100; x = A * rel; v = -A * w * Math.sin(w * t); a = -A * w * w * rel; const cx = 220 + rel * 130;
        c.beginPath(); c.moveTo(20, 80); c.lineTo(20, 140); c.stroke(); c.beginPath(); c.moveTo(20, 110); for (let i = 0; i <= 24; i++) c.lineTo(20 + (cx - 45) * i / 24, 110 + (i % 2 ? 14 : -14) * (i > 0 && i < 24)); c.lineTo(cx - 25, 110); c.stroke(); c.fillRect(cx - 25, 85, 50, 50);
        c.setLineDash([4, 4]); c.beginPath(); c.moveTo(220, 70); c.lineTo(220, 150); c.stroke(); c.setLineDash([]);
        const Ek = m * v * v / 2, Ep = k * x * x / 2; info = `x = ${f2(x * 100)} см · v = ${f2(v * 100)} см/с · a = ${f2(a)} м/с²<br>Eₖ = ${f2(Ek * 1000, 1)} мДж · Eₚ = ${f2(Ep * 1000, 1)} мДж · E = ${f2((Ek + Ep) * 1000, 1)} мДж`;
      } else {
        const ph0 = P.A * 0.06, ph = ph0 * rel, om = -ph0 * w * Math.sin(w * t), px = 220, py = 20, len = 130, bx = px + Math.sin(ph) * len, by = py + Math.cos(ph) * len;
        c.beginPath(); c.moveTo(px, py); c.lineTo(bx, by); c.stroke(); c.beginPath(); c.arc(bx, by, 16, 0, 7); c.fill(); c.setLineDash([4, 4]); c.beginPath(); c.moveTo(px, py); c.lineTo(px, py + len + 20); c.stroke(); c.setLineDash([]);
        x = ph; v = L * om; a = -9.8 * Math.sin(ph); const Ek = (v * v) / 2, Ep = 9.8 * L * (1 - Math.cos(ph)); info = `φ = ${f2(ph * 180 / Math.PI, 1)}° · v = ${f2(v)} м/с<br>На 1 кг: Eₖ = ${f2(Ek, 2)} Дж, Eₚ = ${f2(Ep, 2)} Дж, сумма ${f2(Ek + Ep, 2)} Дж`;
      }
      // график x(t) на 3 периода + маркер
      const gx = 20, gy = 340, gw = W - 40, ymid = gy - 50; c.strokeStyle = 'rgba(120,100,90,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(gx, ymid); c.lineTo(gx + gw, ymid); c.stroke();
      c.strokeStyle = '#2F6FD0'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 240; i++) { const tt = i / 240 * T * 3; c.lineTo(gx + i / 240 * gw, ymid - Math.cos(w * tt) * 45); } c.stroke();
      const mx = gx + t / (T * 3) * gw; c.strokeStyle = '#E0693F'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(mx, ymid - 55); c.lineTo(mx, ymid + 55); c.stroke(); c.setLineDash([]); c.fillStyle = '#E0693F'; c.beginPath(); c.arc(mx, ymid - rel * 45, 7, 0, 7); c.fill();
      c.fillStyle = css('--mut'); c.font = '20px sans-serif'; c.fillText('T', gx + gw / 3 - 6, gy + 18); c.fillText('2T', gx + gw * 2 / 3 - 12, gy + 18);
      S.ro.innerHTML = `<b>В момент t = ${f2(t, 2)} с (${f2(t / T, 2)} периода)</b><br>${info}<hr><b>T</b> = ${f2(T)} с · <b>ν</b> = ${f2(1 / T)} Гц · <b>ω</b> = ${f2(w)} рад/с<br><small>${spring ? 'T = 2π√(m/k). В положении равновесия v максимальна, a = 0; на краях v = 0, a максимально. Eₖ + Eₚ = const.' : 'T = 2π√(L/g): не зависит от массы и амплитуды (малые углы).'}</small>`;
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
