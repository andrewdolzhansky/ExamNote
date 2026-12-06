/* ExamNote — интерактивные исторические карты: упрощённая основа, стрелки походов по шагам, ползунок, воспроизведение. */
(function () {
  'use strict';
  const EXN = (window.EXN = window.EXN || { subjects: [] });

  /* ---------- упрощённая географическая основа (долгота, широта) ---------- */
  const EUR = [[-9.5, 36.9], [-9.5, 38.7], [-9, 41.5], [-9.3, 43], [-8, 43.7], [-4, 43.5], [-1.8, 43.4], [-1.3, 44.7], [-1.2, 46], [-2.3, 47.2], [-4.7, 48], [-4.5, 48.7], [-1.6, 48.7], [-1.5, 49.7], [0.2, 49.4], [1.5, 50.1], [2.6, 51], [3.8, 51.5], [4.5, 52.4], [4.8, 53], [6.8, 53.5], [8.5, 53.6], [8.6, 54.8], [8.1, 56], [8.2, 57], [7, 58], [5.5, 58.8], [5, 60], [5, 62], [7, 63], [10, 64], [12.5, 66], [14, 67.5], [16, 69], [19, 70], [24, 71], [28, 71], [31, 70.2], [34, 69.5], [37, 68.3], [41, 67.5], [44, 66.6], [44, 68.2], [46, 68.3], [50, 68], [53, 68.3], [57, 68.5], [60, 69.5], [66, 69], [67.5, 71.5], [73, 72.8], [80, 73.5], [86, 74], [97, 76.5], [105, 77.5], [113, 74], [120, 73], [129, 71.5], [140, 72.5], [140, 28], [34, 28], [-5.6, 35.9], [-6.2, 36.4], [-6.9, 37.2], [-7.5, 37.2], [-9, 37]];
  const MED = [[-5.6, 36], [-4.5, 36.7], [-2.2, 36.8], [-0.7, 37.6], [0.1, 38.8], [-0.3, 39.5], [0.5, 40.5], [3, 41.8], [3.2, 43], [4.5, 43.4], [6, 43.1], [7.4, 43.7], [8.8, 44.4], [9.8, 44.1], [10.3, 43.5], [11.1, 42.4], [12.3, 41.7], [13, 41.2], [14.2, 40.8], [15.3, 40], [16, 38.8], [15.7, 37.9], [16.5, 38.4], [17.1, 39], [16.6, 39.7], [17.2, 40.4], [18, 40.2], [18.5, 39.9], [17.8, 40.7], [16.8, 41.2], [16, 41.9], [15, 42.1], [14, 42.6], [13.6, 43.6], [12.6, 44.2], [12.3, 45], [13, 45.5], [13.7, 45.2], [14.4, 44.8], [15.2, 44.2], [16.5, 43.5], [17.5, 43], [18.5, 42.4], [19.4, 41.9], [19.4, 40.5], [20, 39.8], [20.7, 38.9], [21.2, 38.2], [21.7, 37], [22.4, 36.5], [22.9, 36.7], [23.2, 37], [23, 37.9], [24, 37.7], [23.6, 38.5], [22.9, 39], [23.5, 40.3], [24.5, 40.9], [26, 40.8], [26.7, 40.4], [26.2, 40.1], [26.2, 39.4], [26.8, 38.5], [27.3, 37.6], [28, 36.8], [29, 36.5], [30.5, 36.2], [30.6, 36.8], [32, 36.1], [34, 36.2], [35.5, 36.6], [36, 36], [35.9, 35], [35.5, 33.9], [35, 32.8], [34.3, 31.5], [32.3, 31.2], [30.5, 31.5], [29, 30.9], [27, 31.3], [25, 31.6], [23.5, 32.5], [22, 32.9], [20.2, 32.2], [19.5, 30.5], [19, 30], [5, 33], [-5.6, 33]];
  const AFR = [[-17, 21], [-17, 28], [-13, 28], [-10, 30], [-9.5, 32.5], [-6.8, 34], [-5.9, 35.8], [-2, 35.1], [1, 36.5], [5, 36.8], [8, 37], [10, 37.3], [11, 36.8], [10.5, 35.5], [10.2, 34], [11.5, 33], [15.3, 32.3], [18, 30.7], [19.5, 30.3], [20.2, 31.5], [20.5, 32.4], [23, 32.7], [25, 31.7], [29, 30.9], [31, 31.5], [32.3, 31.2], [34.2, 31.3], [34.5, 28], [36, 22], [38, 20], [-17, 20]];
  const BALTIC = [[10, 54.4], [11, 54], [13.8, 54.1], [14.4, 53.9], [16.5, 54.6], [18.5, 54.8], [19.5, 54.4], [21, 55.2], [21, 56.6], [21.1, 57.5], [22.5, 57.7], [23.3, 57.1], [24.4, 57.4], [24.4, 58.3], [23.6, 58.9], [23.5, 59.2], [24.5, 59.5], [26.5, 59.6], [28, 59.5], [29, 59.8], [30.2, 59.95], [29, 60.3], [27, 60.5], [25, 60.2], [23, 59.9], [21.5, 60.3], [21.3, 61.5], [21.5, 63], [23, 63.9], [24.8, 64.8], [25.4, 65.4], [24, 65.8], [22, 65.7], [21, 64.5], [19, 63.2], [17.3, 62], [17.4, 60.6], [18.8, 60], [18.9, 59.2], [17.8, 58.7], [16.7, 57.5], [16.4, 56.3], [14.7, 56.1], [14.3, 55.5], [13, 55.4], [12.8, 56], [12.3, 56.6], [11.8, 57.7], [11.5, 58.7], [10, 59], [8.5, 58.2], [9.5, 57.9], [10.6, 57.75], [10.3, 56.9], [10.5, 56.2], [9.7, 55.5], [9.9, 54.9]];
  const BLACK = [[28, 41.9], [29, 41.2], [31, 41.1], [33, 42], [35, 42], [37, 41], [39.5, 41], [41.5, 41.5], [41.6, 42.6], [40, 43.4], [39, 44.3], [37.5, 44.9], [36.6, 45.3], [35.3, 45], [34.4, 44.5], [33.5, 44.4], [33, 44.9], [32.5, 45.4], [33, 46], [32.2, 46.4], [31, 46.6], [30.2, 45.8], [29.8, 45.2], [28.7, 44], [28, 42.9]];
  const AZOV = [[35.2, 45.4], [36.5, 45.4], [37.5, 45.9], [38.4, 46.3], [39.2, 47.1], [38.3, 47.2], [37, 46.7], [35.8, 46.3], [35, 46]];
  const CASPIAN = [[47, 45], [48.5, 46.5], [49, 46.5], [51, 47], [53, 46.8], [53.2, 45.5], [51.2, 44.8], [50.5, 44.3], [51.2, 43.2], [52, 42.7], [53, 41.5], [53, 40], [53.9, 38.8], [53.8, 37.3], [51.5, 36.8], [49.5, 37.4], [49, 38.4], [49.6, 40.4], [50.3, 40.5], [49, 41], [48.4, 41.9], [47.5, 43], [47.4, 44.3]];
  const WHITE = [[34, 66.4], [35, 65], [37, 64.2], [38.5, 64], [40.5, 64.5], [41, 65.2], [43, 66], [44.2, 66.4], [41.5, 66.9], [40, 66.4], [37.5, 66.2]];
  const ISLES = [
    [[-5.7, 50.1], [-3.5, 50.3], [-1, 50.7], [1.4, 51.2], [1.7, 52.6], [0.2, 53], [0, 53.6], [-0.5, 54.5], [-1.6, 55.5], [-2, 56.3], [-1.8, 57.5], [-3.5, 57.7], [-3.3, 58.6], [-5, 58.6], [-5.7, 57.5], [-5.6, 56], [-4.8, 55], [-3.2, 54.8], [-3, 53.5], [-4.5, 53.3], [-4.2, 52.3], [-5.3, 51.8], [-3.2, 51.4], [-4.5, 51.2], [-5, 50.2]],
    [[-10, 51.6], [-8, 51.8], [-6.2, 52.2], [-6, 53.5], [-5.5, 54.5], [-6.5, 55.2], [-8, 55.2], [-10, 54.2], [-9.8, 52.8]],
    [[12.5, 38], [13.5, 38.2], [15.6, 38.3], [15.2, 37.2], [15, 36.7], [12.5, 37.6]],
    [[8.2, 41.1], [9.2, 41.2], [9.7, 40.8], [9.6, 39.2], [8.5, 38.9], [8.4, 40]],
    [[8.6, 42.4], [9.4, 43], [9.5, 41.4], [8.8, 41.6]],
    [[23.5, 35.4], [25, 35.4], [26.3, 35.3], [26, 35], [24, 35]],
    [[32.3, 35], [33.5, 35.4], [34.6, 35.7], [33.9, 34.9], [32.8, 34.6]]
  ];
  const RIVERS = [
    [[34, 57], [36, 57.1], [38, 57.7], [40, 57.6], [43, 56.3], [44, 56.3], [46, 55], [48, 55.8], [49.5, 55.3], [49.1, 53.6], [48, 52.5], [46.5, 50], [46, 48.5], [47.5, 45.7]],
    [[32, 56], [31, 54], [31, 52], [30.5, 50.4], [31.5, 49], [34, 48.5], [35.1, 47.8], [33.3, 46.7], [32.3, 46.5]],
    [[39, 54], [39, 52], [40, 50], [42, 49.5], [44, 48.7], [40.5, 47.3], [39, 47.2]],
    [[8.5, 48], [12, 48.9], [16.5, 48.1], [19, 47.5], [19, 46], [21, 44.8], [23, 44], [26, 44], [28.3, 44.7], [29.7, 45.2]],
    [[37, 54.9], [38.5, 55], [40, 54.7], [41.5, 54.9], [43, 55.9]],
    [[28, 55.5], [26, 56.4], [24.5, 57.1]],
    [[24.7, 50.3], [24.3, 52.2], [23, 54.4], [21.2, 55.3]],
    [[19.5, 49.8], [21, 52.2], [19, 54.3]],
    [[14.4, 50], [14.3, 52.5], [14.2, 53.9]],
    [[10, 54], [12, 51.5], [13.5, 50.5], [14.5, 52.3]],
    [[51, 55], [55, 54.5], [58, 52], [54, 47.2]],
    [[63, 60], [65, 58], [68, 57.5], [72, 55], [74, 51.5]]
  ];
  const SEAS = [['Балтийское м.', 19.5, 57.2], ['Чёрное м.', 34, 43.2], ['Каспийское м.', 51.2, 41.3], ['Средиземное м.', 17, 34.7], ['Белое м.', 38, 65.3], ['Баренцево м.', 40, 70.5], ['Северное м.', 3.5, 56], ['Азовское м.', 37.1, 46.3]];

  const K = 0.62;
  const px = (lon) => lon * K, py = (lat) => -lat;
  const hex = h => h;

  function wrap(text, n) {
    const w = String(text).split(' '), out = []; let cur = '';
    w.forEach(x => { if ((cur + ' ' + x).trim().length > n && cur) { out.push(cur); cur = x; } else cur = (cur + ' ' + x).trim(); });
    if (cur) out.push(cur); return out;
  }

  function mount(el, id) {
    const MAPS = EXN.maps.data || {}, S = MAPS[id]; if (!S) { el.textContent = ''; return; }
    const steps = S.steps, N = steps.length;
    let cur = 0, animStart = performance.now(), playing = false, playTimer = 0;
    const view = { cx: 0, cy: 0, z: 1 };
    el.innerHTML = `<div class="m3t">${S.title}</div><div class="m3w"><canvas class="m3c mkc"></canvas><div class="m3b"><button class="tb" data-k="in" aria-label="Приблизить">+</button><button class="tb" data-k="out" aria-label="Отдалить">−</button><button class="tb" data-k="reset" aria-label="Сбросить вид">⌂</button></div></div>
      <div class="mkr"><button class="tb" data-k="prev" aria-label="Назад">◀</button><input type="range" min="0" max="${N - 1}" step="1" value="0" class="mks"><button class="tb" data-k="next" aria-label="Вперёд">▶</button><button class="tb" data-k="play" aria-label="Воспроизвести">▷ Play</button></div>
      <div class="mkd"></div>`;
    const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), desc = el.querySelector('.mkd'), range = el.querySelector('.mks');
    let W = 0, H = 0, dpr = 1, dirty = true;
    const [lon0, lon1, lat0, lat1] = S.view;
    const base = () => { const w = (lon1 - lon0) * K, h = lat1 - lat0; return { w, h, cx: px((lon0 + lon1) / 2), cy: py((lat0 + lat1) / 2), s: Math.min(W / w, H / h) * 0.96 }; };
    const T = () => { const b = base(), s = b.s * view.z; return { s, X: lon => W / 2 + (px(lon) - b.cx - view.cx) * s, Y: lat => H / 2 + (py(lat) - b.cy - view.cy) * s, inv: (x, y) => [((x - W / 2) / s + b.cx + view.cx) / K, -((y - H / 2) / s + b.cy + view.cy)] }; };
    function resize() { const r = cv.getBoundingClientRect(); dpr = window.devicePixelRatio || 1; W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); dirty = true; }
    const dark = () => document.documentElement.getAttribute('data-theme') === 'dark';

    function setStep(i, anim) {
      cur = Math.max(0, Math.min(N - 1, i)); range.value = cur; animStart = anim === false ? -1e9 : performance.now();
      const st = steps[cur];
      desc.innerHTML = `<div class="mky">${st.y}</div><div class="mkt">${st.t}</div><p>${st.d}</p>${(st.a || []).filter(a => a.l).length ? `<div class="mkl">${(st.a || []).filter(a => a.l).map(a => `<span><i style="background:${a.c}"></i>${a.l}</span>`).join('')}</div>` : ''}`;
      dirty = true;
    }
    function poly(t, pts, fill, stroke) {
      ctx.beginPath(); pts.forEach((p, i) => { const x = t.X(p[0]), y = t.Y(p[1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
    }
    function pathLen(P) { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; }
    function partial(P, f) {
      const L = pathLen(P) * f, out = [P[0]]; let acc = 0;
      for (let i = 1; i < P.length; i++) {
        const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
        if (acc + d >= L) { const k = d ? (L - acc) / d : 0; out.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k]); return out; }
        acc += d; out.push(P[i]);
      }
      return out;
    }
    function arrow(t, a, f, alpha) {
      const P = f < 1 ? partial(a.p, f) : a.p; if (P.length < 2) return;
      const pts = P.map(p => [t.X(p[0]), t.Y(p[1])]);
      ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = a.c; ctx.fillStyle = a.c; ctx.lineWidth = Math.max(2.4, Math.min(5, t.s * 0.09)); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.setLineDash(a.dash ? [8, 6] : []); ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); }
      ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); ctx.stroke(); ctx.setLineDash([]);
      const e = pts[pts.length - 1], q = pts[pts.length - 2], ang = Math.atan2(e[1] - q[1], e[0] - q[0]), hs = Math.max(8, Math.min(14, t.s * 0.22));
      ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.lineTo(e[0] - hs * Math.cos(ang - 0.45), e[1] - hs * Math.sin(ang - 0.45)); ctx.lineTo(e[0] - hs * Math.cos(ang + 0.45), e[1] - hs * Math.sin(ang + 0.45)); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    function text(x, y, s, col, size, bold, halo) {
      ctx.font = `${bold ? '700' : '500'} ${size}px -apple-system,Segoe UI,Roboto,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5; ctx.strokeStyle = halo; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y);
    }
    function draw(now) {
      const t = T(), dk = dark();
      const water = dk ? '#1F2D36' : '#D6E6EE', land = dk ? '#3A342B' : '#F2E7D3', coast = dk ? '#6B5F4E' : '#B79F7C', ink = dk ? '#F1E5D8' : '#33261E', halo = dk ? 'rgba(25,20,16,.9)' : 'rgba(255,251,244,.92)';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = water; ctx.fillRect(0, 0, W, H);
      const WP = S.world && EXN.world && EXN.world.P;
      if (WP) {
        [WP.ANT, WP.EA, WP.NA, WP.SA, WP.AU].forEach(p => poly(t, p, land, coast)); WP.ISL.forEach(p => poly(t, p, land, coast));
        [WP.MED, WP.BLACK, WP.AZOV, WP.CASP, WP.BALT, WP.WHITE].forEach(p => poly(t, p, water, coast)); poly(t, WP.AF, land, coast); WP.ISL.slice(10, 14).forEach(p => poly(t, p, land, coast));
      } else {
        poly(t, EUR, land, coast); ISLES.forEach(p => poly(t, p, land, coast));
        [MED, BLACK, AZOV, CASPIAN, BALTIC, WHITE].forEach(p => poly(t, p, water, coast));
        poly(t, AFR, land, coast); ISLES.slice(2).forEach(p => poly(t, p, land, coast));
      }
      ctx.strokeStyle = dk ? '#4C7A92' : '#8EB6CC'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round';
      RIVERS.forEach(r => { ctx.beginPath(); r.forEach((p, i) => { const x = t.X(p[0]), y = t.Y(p[1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke(); });
      SEAS.forEach(s => { if (s[1] < lon0 - 3 || s[1] > lon1 + 3 || s[2] < lat0 - 2 || s[2] > lat1 + 2) return; text(t.X(s[1]), t.Y(s[2]), s[0], dk ? '#7FA6BB' : '#5D8AA3', 10.5, false, 'rgba(0,0,0,0)'); });
      // города
      const mk = []; steps.forEach((st, i) => { if (i <= cur) (st.m || []).forEach(m => mk.push(m.p)); });
      (S.cities || []).forEach(c => { if (mk.some(q => Math.hypot(q[0] - c[1], (q[1] - c[2]) * 1.4) < 1.2)) return; const x = t.X(c[1]), y = t.Y(c[2]); ctx.fillStyle = dk ? '#C9B79F' : '#8A7258'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); text(x, y - 9, c[0], ink, 11, false, halo); });
      // стрелки: прошлые шаги бледнее
      const fAnim = Math.min(1, (now - animStart) / 1500);
      steps.forEach((st, i) => {
        if (i > cur) return;
        (st.a || []).forEach(a => arrow(t, a, i === cur ? fAnim : 1, i === cur ? 0.95 : 0.4));
      });
      // отметки текущего и прошлых шагов
      steps.forEach((st, i) => {
        if (i > cur) return;
        (st.m || []).forEach(m => {
          const x = t.X(m.p[0]), y = t.Y(m.p[1]), a = i === cur ? 1 : 0.55; ctx.save(); ctx.globalAlpha = a;
          if (m.k === 'battle') { ctx.strokeStyle = '#B3261E'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 6, y - 6); ctx.lineTo(x + 6, y + 6); ctx.moveTo(x + 6, y - 6); ctx.lineTo(x - 6, y + 6); ctx.stroke(); }
          else if (m.k === 'cap') { ctx.fillStyle = '#E0693F'; ctx.fillRect(x - 5, y - 5, 10, 10); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(x - 5, y - 5, 10, 10); }
          else { ctx.fillStyle = '#E0693F'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); }
          text(x, y + 14, m.l, ink, 11.5, true, halo); ctx.restore();
        });
      });
      return fAnim < 1;
    }
    function frame(now) {
      if (!cv.isConnected) { clearInterval(playTimer); window.removeEventListener('resize', resize); return; }
      if (W > 10 && (dirty || now - animStart < 1600)) { dirty = false; draw(now); }
      requestAnimationFrame(frame);
    }
    el.querySelector('.mkr').addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      if (b.dataset.k === 'prev') setStep(cur - 1);
      else if (b.dataset.k === 'next') setStep(cur + 1);
      else if (b.dataset.k === 'play') {
        playing = !playing; b.textContent = playing ? '❚❚ Пауза' : '▷ Play'; clearInterval(playTimer);
        if (playing) { if (cur >= N - 1) setStep(0); playTimer = setInterval(() => { if (!cv.isConnected) return clearInterval(playTimer); if (cur >= N - 1) { playing = false; b.textContent = '▷ Play'; clearInterval(playTimer); } else setStep(cur + 1); }, 3600); }
      }
    });
    range.addEventListener('input', () => setStep(Number(range.value)));
    el.querySelector('.m3b').addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      if (b.dataset.k === 'in') view.z = Math.min(8, view.z * 1.4); else if (b.dataset.k === 'out') view.z = Math.max(0.6, view.z / 1.4); else { view.cx = 0; view.cy = 0; view.z = 1; }
      dirty = true;
    });
    const ptrs = new Map(); let pinch = null;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: view.z }; } });
    cv.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return; const p = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 1) { const t = T(); view.cx -= (e.clientX - p[0]) / t.s; view.cy -= (e.clientY - p[1]) / t.s; dirty = true; }
      else if (pinch) { const [a, b] = [...ptrs.values()]; view.z = Math.max(0.6, Math.min(8, pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d)); dirty = true; }
    });
    const end = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', e => { e.preventDefault(); view.z = Math.max(0.6, Math.min(8, view.z * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); dirty = true; }, { passive: false });
    window.addEventListener('resize', resize);
    setStep(0);
    requestAnimationFrame(() => { resize(); requestAnimationFrame(frame); });
    el._map = { setStep, get cur() { return cur; } };
  }
  EXN.maps = Object.assign(EXN.maps || {}, { mount, has: id => !!(EXN.maps.data && EXN.maps.data[id]), data: (EXN.maps && EXN.maps.data) || {} });
})();
