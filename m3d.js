/* ExamNote — лёгкий 3D-движок на canvas и интерактивные модели для тем. Без внешних библиотек. */
(function () {
  'use strict';
  const EXN = (window.EXN = window.EXN || { subjects: [] });

  /* ---------- векторная алгебра ---------- */
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const lerp = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const ACC = hex('#E0693F'), BODY = hex('#E8B28A'), BLUE = hex('#5B8DD9'), GREEN = hex('#5BAA6E'), GREY = hex('#B8A99A');
  const fmt = v => String(Math.round(v * 100) / 100).replace('.', ',');

  /* ---------- сцена ---------- */
  const scene = () => ({ polys: [], lines: [], pts: [] });
  const poly = (s, pts, col, a, edge) => s.polys.push({ pts, col, a: a == null ? 0.92 : a, edge: edge !== false });
  const seg = (s, a, b, col, w, dash) => s.lines.push({ a, b, col: col || [60, 40, 30], w: w || 1.6, dash });
  const label = (s, p, t, col) => s.pts.push({ p, t, col });
  const ring = (n, r, y) => Array.from({ length: n }, (_, i) => [r * Math.cos(2 * Math.PI * i / n), y, r * Math.sin(2 * Math.PI * i / n)]);

  function renderScene(ctx, W, H, sc, cam, theme) {
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const D = 6, f = cam.zoom * H * 1.3;
    const rot = v => { const x1 = v[0] * cy + v[2] * sy, z1 = -v[0] * sy + v[2] * cy, y2 = v[1] * cp - z1 * sp, z2 = v[1] * sp + z1 * cp; return [x1, y2, z2]; };
    const proj = r => [W / 2 + f * r[0] / (r[2] + D), H / 2 - f * r[1] / (r[2] + D)];
    const L = norm([-0.4, 0.6, -0.7]);
    const faces = sc.polys.map(p => {
      const r = p.pts.map(rot); let z = 0; r.forEach(q => { z += q[2]; });
      const n = norm(cross(sub(r[1], r[0]), sub(r[2], r[0])));
      return { p, r, z: z / r.length, b: 0.55 + 0.45 * Math.abs(dot(n, L)) };
    }).sort((a, b) => b.z - a.z);
    ctx.lineJoin = 'round'; sc._hit = [];
    faces.forEach(o => {
      const { p } = o; ctx.beginPath(); if (p.id) { o.s = o.r.map(proj); sc._hit.push(o); }
      o.r.forEach((q, i) => { const s = proj(q); if (i) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]); });
      ctx.closePath();
      ctx.fillStyle = `rgba(${Math.round(p.col[0] * o.b)},${Math.round(p.col[1] * o.b)},${Math.round(p.col[2] * o.b)},${p.a})`; ctx.fill();
      if (p.edge) { ctx.strokeStyle = theme.dark ? 'rgba(255,240,225,.35)' : 'rgba(60,40,30,.42)'; ctx.lineWidth = 1; ctx.stroke(); }
    });
    sc.lines.forEach(l => {
      const a = proj(rot(l.a)), b = proj(rot(l.b));
      ctx.strokeStyle = `rgb(${l.col[0]},${l.col[1]},${l.col[2]})`; ctx.lineWidth = l.w; ctx.setLineDash(l.dash ? [6, 5] : []);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.font = '600 13px -apple-system,Segoe UI,Roboto,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    sc.pts.forEach(q => {
      const s = proj(rot(q.p));
      ctx.lineWidth = 3.5; ctx.strokeStyle = theme.dark ? 'rgba(30,22,18,.9)' : 'rgba(255,252,247,.92)'; ctx.strokeText(q.t, s[0], s[1] - 9);
      ctx.fillStyle = q.col ? `rgb(${q.col[0]},${q.col[1]},${q.col[2]})` : (theme.dark ? '#F4E8DC' : '#3A2A22'); ctx.fillText(q.t, s[0], s[1] - 9);
    });
  }

  /* ---------- построение тел ---------- */
  function prismScene(n, h, withAxes) {
    const s = scene(), top = ring(n, 1, h / 2), bot = ring(n, 1, -h / 2);
    poly(s, bot.slice().reverse(), BODY); poly(s, top, BODY);
    for (let i = 0; i < n; i++) poly(s, [bot[i], bot[(i + 1) % n], top[(i + 1) % n], top[i]], BODY, 0.9);
    if (withAxes) seg(s, [0, -h / 2, 0], [0, h / 2, 0], ACC, 2, true);
    return s;
  }
  function pyramidScene(n, h, marks) {
    const s = scene(), b = ring(n, 1, -h / 2), ap = [0, h / 2, 0];
    poly(s, b.slice().reverse(), BODY, 0.9);
    for (let i = 0; i < n; i++) poly(s, [b[i], b[(i + 1) % n], ap], BODY, 0.92);
    if (marks) {
      seg(s, ap, [0, -h / 2, 0], ACC, 2.2, true); label(s, [0, 0, 0], 'h', ACC);
      const mid = lerp(b[0], b[1], 0.5); seg(s, ap, mid, BLUE, 2.2); label(s, lerp(ap, mid, 0.5), 'l', BLUE);
      seg(s, [0, -h / 2, 0], mid, GREEN, 1.8, true);
    }
    return s;
  }
  function meshSphere(R, nlat, nlon, col, a) {
    const s = scene();
    for (let i = 0; i < nlat; i++) for (let j = 0; j < nlon; j++) {
      const t0 = Math.PI * i / nlat, t1 = Math.PI * (i + 1) / nlat, p0 = 2 * Math.PI * j / nlon, p1 = 2 * Math.PI * (j + 1) / nlon;
      const P = (t, p) => [R * Math.sin(t) * Math.cos(p), R * Math.cos(t), R * Math.sin(t) * Math.sin(p)];
      poly(s, [P(t0, p0), P(t0, p1), P(t1, p1), P(t1, p0)], col, a, false);
    }
    return s;
  }
  /* отсечение многоугольника полупространством n·x ≤ d (Сазерленд — Ходжман) */
  function clipPoly(pts, n, d) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const A = pts[i], B = pts[(i + 1) % pts.length], fa = dot(n, A) - d, fb = dot(n, B) - d;
      if (fa <= 1e-9) out.push(A);
      if ((fa < -1e-9 && fb > 1e-9) || (fa > 1e-9 && fb < -1e-9)) out.push(lerp(A, B, fa / (fa - fb)));
    }
    return out;
  }
  const CV = [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]];
  const CF = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
  const CE = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  const CN = ['A', 'B', 'C', 'D', 'A₁', 'B₁', 'C₁', 'D₁'];
  function sectionPoly(n, d) {
    const pts = [];
    const push = p => { if (!pts.some(q => len(sub(q, p)) < 1e-6)) pts.push(p); };
    CE.forEach(([i, j]) => {
      const P = CV[i], Q = CV[j], fp = dot(n, P) - d, fq = dot(n, Q) - d;
      if (Math.abs(fp) < 1e-9) push(P);
      if (Math.abs(fq) < 1e-9) push(Q);
      if (fp * fq < -1e-12) push(lerp(P, Q, fp / (fp - fq)));
    });
    if (pts.length < 3) return [];
    const c = mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length), nn = norm(n);
    let u = norm(cross(nn, Math.abs(nn[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); const v = cross(nn, u);
    return pts.slice().sort((a, b) => Math.atan2(dot(sub(a, c), v), dot(sub(a, c), u)) - Math.atan2(dot(sub(b, c), v), dot(sub(b, c), u)));
  }
  const area3 = p => { let s = [0, 0, 0]; for (let i = 0; i < p.length; i++) s = add(s, cross(p[i], p[(i + 1) % p.length])); return len(s) / 2; };
  function shapeName(p) {
    const k = p.length, e = p.map((q, i) => sub(p[(i + 1) % k], q)), l = e.map(len), eq = (a, b) => Math.abs(a - b) < 1e-6;
    const par = (a, b) => len(cross(a, b)) < 1e-6;
    if (k === 3) return l.every(x => eq(x, l[0])) ? 'правильный треугольник' : (eq(l[0], l[1]) || eq(l[1], l[2]) || eq(l[0], l[2]) ? 'равнобедренный треугольник' : 'треугольник');
    if (k === 4) {
      const p1 = par(e[0], e[2]), p2 = par(e[1], e[3]);
      if (p1 && p2) { if (Math.abs(dot(e[0], e[1])) < 1e-6) return eq(l[0], l[1]) ? 'квадрат' : 'прямоугольник'; return eq(l[0], l[1]) ? 'ромб' : 'параллелограмм'; }
      if (p1 || p2) return 'трапеция';
      return 'четырёхугольник';
    }
    if (k === 5) return 'пятиугольник';
    if (k === 6) return l.every(x => eq(x, l[0])) ? 'правильный шестиугольник' : 'шестиугольник';
    return k + '-угольник';
  }

  /* ---------- модели ---------- */
  const MODELS = {
    cube: {
      title: 'Куб: рёбра и диагонали', view: { yaw: 0.7, pitch: 0.45, zoom: 1 },
      controls: [{ k: 'dc', label: 'Диагональ куба', type: 'check', val: true }, { k: 'df', label: 'Диагональ грани', type: 'check', val: true }, { k: 'lb', label: 'Вершины', type: 'check', val: true }],
      build(p) {
        const s = scene(); CF.forEach(f => poly(s, f.map(i => CV[i]), BODY, 0.55));
        if (p.dc) { seg(s, CV[0], CV[6], ACC, 3); label(s, [0, 0, 0], 'd', ACC); }
        if (p.df) { seg(s, CV[0], CV[2], BLUE, 2.6); label(s, lerp(CV[0], CV[2], 0.5), 'd₁', BLUE); }
        if (p.lb) CV.forEach((v, i) => label(s, v, CN[i]));
        return s;
      },
      info: () => 'Ребро a. Диагональ грани d₁ = a√2, диагональ куба d = a√3. Все четыре диагонали куба пересекаются в центре.'
    },
    cuboid: {
      title: 'Прямоугольный параллелепипед', view: { yaw: 0.7, pitch: 0.45, zoom: 1 },
      controls: [{ k: 'a', label: 'a', min: 0.6, max: 2.2, step: 0.1, val: 1.6 }, { k: 'b', label: 'b', min: 0.6, max: 2.2, step: 0.1, val: 1 }, { k: 'c', label: 'c', min: 0.6, max: 2.2, step: 0.1, val: 1.2 }],
      build(p) {
        const s = scene(), x = p.a / 2, y = p.c / 2, z = p.b / 2;
        const V = [[-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z], [-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]];
        CF.forEach(f => poly(s, f.map(i => V[i]), BODY, 0.55));
        seg(s, V[0], V[6], ACC, 3); label(s, [0, 0, 0], 'd', ACC);
        label(s, lerp(V[0], V[1], 0.5), 'a'); label(s, lerp(V[1], V[2], 0.5), 'b'); label(s, lerp(V[2], V[6], 0.5), 'c');
        return s;
      },
      info: p => `a=${fmt(p.a)}, b=${fmt(p.b)}, c=${fmt(p.c)}. d = √(a²+b²+c²) = ${fmt(Math.sqrt(p.a * p.a + p.b * p.b + p.c * p.c))}; V = abc = ${fmt(p.a * p.b * p.c)}; S = ${fmt(2 * (p.a * p.b + p.b * p.c + p.a * p.c))}.`
    },
    prism: {
      title: 'Правильная призма', view: { yaw: 0.6, pitch: 0.4, zoom: 1 },
      controls: [{ k: 'n', label: 'Сторон в основании', min: 3, max: 8, step: 1, val: 4 }, { k: 'h', label: 'Высота', min: 0.8, max: 3, step: 0.1, val: 2 }],
      build: p => prismScene(p.n, p.h, true),
      info: p => `В основании правильный ${p.n}-угольник, граней ${p.n + 2}, рёбер ${3 * p.n}, вершин ${2 * p.n}. Боковые грани — прямоугольники.`
    },
    pyramid: {
      title: 'Правильная пирамида: высота и апофема', view: { yaw: 0.6, pitch: 0.4, zoom: 1 },
      controls: [{ k: 'n', label: 'Сторон в основании', min: 3, max: 8, step: 1, val: 4 }, { k: 'h', label: 'Высота', min: 0.8, max: 3, step: 0.1, val: 2 }],
      build: p => pyramidScene(p.n, p.h, true),
      info: p => `Высота h падает в центр основания; апофема l — высота боковой грани. Граней ${p.n + 1}, рёбер ${2 * p.n}, вершин ${p.n + 1}.`
    },
    cylinder: {
      title: 'Цилиндр и осевое сечение', view: { yaw: 0.6, pitch: 0.35, zoom: 1 },
      controls: [{ k: 'r', label: 'Радиус r', min: 0.5, max: 1.5, step: 0.1, val: 1 }, { k: 'h', label: 'Высота h', min: 0.6, max: 3, step: 0.1, val: 2 }, { k: 'ax', label: 'Осевое сечение', type: 'check', val: true }],
      build(p) {
        const s = scene(), n = 40, t = ring(n, p.r, p.h / 2), b = ring(n, p.r, -p.h / 2);
        poly(s, b.slice().reverse(), BODY, 0.5, false); poly(s, t, BODY, 0.5, false);
        for (let i = 0; i < n; i++) poly(s, [b[i], b[(i + 1) % n], t[(i + 1) % n], t[i]], BODY, 0.5, false);
        if (p.ax) { poly(s, [[-p.r, -p.h / 2, 0], [p.r, -p.h / 2, 0], [p.r, p.h / 2, 0], [-p.r, p.h / 2, 0]], ACC, 0.8); }
        seg(s, [0, -p.h / 2, 0], [0, p.h / 2, 0], [60, 40, 30], 1.6, true); label(s, [0, 0, 0], 'h', [60, 40, 30]);
        seg(s, [0, p.h / 2, 0], [p.r, p.h / 2, 0], BLUE, 2.4); label(s, [p.r / 2, p.h / 2, 0], 'r', BLUE);
        return s;
      },
      info: p => `V = πr²h = ${fmt(Math.PI * p.r * p.r * p.h)}; S бок = 2πrh = ${fmt(2 * Math.PI * p.r * p.h)}. Осевое сечение — прямоугольник 2r × h.`
    },
    cone: {
      title: 'Конус: образующая, высота, радиус', view: { yaw: 0.6, pitch: 0.35, zoom: 1 },
      controls: [{ k: 'r', label: 'Радиус r', min: 0.5, max: 1.6, step: 0.1, val: 1 }, { k: 'h', label: 'Высота h', min: 0.6, max: 3, step: 0.1, val: 2 }, { k: 'ax', label: 'Осевое сечение', type: 'check', val: true }],
      build(p) {
        const s = scene(), n = 40, b = ring(n, p.r, -p.h / 2), ap = [0, p.h / 2, 0];
        poly(s, b.slice().reverse(), BODY, 0.5, false);
        for (let i = 0; i < n; i++) poly(s, [b[i], b[(i + 1) % n], ap], BODY, 0.5, false);
        if (p.ax) poly(s, [[-p.r, -p.h / 2, 0], [p.r, -p.h / 2, 0], ap], ACC, 0.8);
        seg(s, ap, [0, -p.h / 2, 0], [60, 40, 30], 1.6, true); label(s, [0, 0, 0], 'h', [60, 40, 30]);
        seg(s, [0, -p.h / 2, 0], [p.r, -p.h / 2, 0], BLUE, 2.4); label(s, [p.r / 2, -p.h / 2, 0], 'r', BLUE);
        seg(s, ap, [p.r, -p.h / 2, 0], GREEN, 2.6); label(s, [p.r / 2, 0, 0], 'l', GREEN);
        return s;
      },
      info: p => { const l = Math.hypot(p.r, p.h); return `l = √(r²+h²) = ${fmt(l)}; V = πr²h/3 = ${fmt(Math.PI * p.r * p.r * p.h / 3)}; S бок = πrl = ${fmt(Math.PI * p.r * l)}.`; }
    },
    sphere: {
      title: 'Шар и сечение плоскостью', view: { yaw: 0.5, pitch: 0.3, zoom: 1 },
      controls: [{ k: 'd', label: 'Расстояние d до центра', min: -1.2, max: 1.2, step: 0.05, val: 0.6 }],
      build(p) {
        const s = scene(), R = 1;
        if (Math.abs(p.d) < R) {
          const r = Math.sqrt(R * R - p.d * p.d), c = ring(48, r, p.d);
          poly(s, c, ACC, 0.9);
          seg(s, [0, 0, 0], [0, p.d, 0], BLUE, 2.4); label(s, [0, p.d / 2, 0], 'd', BLUE);
          seg(s, [0, p.d, 0], c[0], GREEN, 2.4); label(s, [r / 2, p.d, 0], 'r', GREEN);
          seg(s, [0, 0, 0], c[0], [60, 40, 30], 2.2); label(s, lerp([0, 0, 0], c[0], 0.5), 'R', [60, 40, 30]);
        } else { const c = ring(48, 0.03, p.d); poly(s, c, ACC, 1); }
        meshSphere(R, 14, 28, BODY, 0.28).polys.forEach(q => s.polys.push(q));
        return s;
      },
      info: p => Math.abs(p.d) < 1 ? `R = 1, d = ${fmt(p.d)}: радиус сечения r = √(R²−d²) = ${fmt(Math.sqrt(1 - p.d * p.d))}. При d = 0 сечение — большой круг.` : `При |d| ≥ R плоскость не пересекает шар (при |d| = R она касается).`
    },
    cubesec: {
      title: 'Сечения куба плоскостью', view: { yaw: 0.7, pitch: 0.45, zoom: 1 },
      controls: [
        { k: 'pl', label: 'Плоскость', type: 'select', opts: [['diag', 'Перпендикулярно диагонали'], ['edge', 'Параллельно ребру'], ['face', 'Параллельно грани'], ['gen', 'Общего вида']], val: 'diag' },
        { k: 'd', label: 'Сдвиг плоскости', min: -1, max: 1, step: 0.02, val: 0 },
        { k: 'cut', label: 'Показать отсечённую часть', type: 'check', val: true }
      ],
      normals: { diag: [[1, 1, 1], 3], edge: [[1, 1, 0], 2], face: [[0, 1, 0], 1], gen: [[1, 2, 3], 6] },
      geom(p) { const [n, m] = this.normals[p.pl]; const d = p.d * m; return { n, d, sec: sectionPoly(n, d) }; },
      build(p) {
        const s = scene(), { n, d, sec } = this.geom(p);
        CF.forEach(f => {
          const pts = f.map(i => CV[i]);
          const kept = p.cut ? clipPoly(pts, n, d) : pts;
          if (kept.length >= 3) poly(s, kept, BODY, 0.8);
        });
        if (!p.cut) CE.forEach(([i, j]) => seg(s, CV[i], CV[j], [60, 40, 30], 1.2));
        if (sec.length >= 3) {
          poly(s, sec, ACC, 0.92);
          for (let i = 0; i < sec.length; i++) seg(s, sec[i], sec[(i + 1) % sec.length], [150, 50, 20], 3);
        }
        CV.forEach((v, i) => { if (!p.cut || dot(n, v) - d <= 1e-9) label(s, v, CN[i]); });
        return s;
      },
      info(p) {
        const { sec } = this.geom(p);
        if (sec.length < 3) return 'Плоскость не пересекает куб (или касается его в вершине или ребре).';
        return `Сечение — ${shapeName(sec)} (${sec.length} сторон), площадь ≈ ${fmt(area3(sec) / 4)}·a², где a — ребро куба.`;
      }
    },
    cubenet: {
      title: 'Развёртка куба', view: { yaw: 0.35, pitch: 1.0, zoom: 0.5 },
      controls: [{ k: 't', label: 'Развернуть', min: 0, max: 1, step: 0.01, val: 0.6 }],
      build(p) {
        const s = scene(), th = (1 - p.t) * Math.PI / 2, up = [0, 1, 0], Y = -1;
        poly(s, [[-1, Y, -1], [1, Y, -1], [1, Y, 1], [-1, Y, 1]], BODY);
        const dirs = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]];
        const faceDir = (d, a) => add(mul(d, Math.cos(a)), mul(up, Math.sin(a)));
        dirs.forEach((d, k) => {
          const side = [-d[2], 0, d[0]], hinge = add([0, Y, 0], d), u = faceDir(d, th);
          const pt = (sd, t) => add(add(hinge, mul(side, sd)), mul(u, t));
          poly(s, [pt(-1, 0), pt(1, 0), pt(1, 2), pt(-1, 2)], k === 0 ? GREEN : BODY);
          if (k === 0) {
            const u2 = faceDir(d, 2 * th), top = (sd, t) => add(add(add(hinge, mul(side, sd)), mul(u, 2)), mul(u2, t));
            poly(s, [top(-1, 0), top(1, 0), top(1, 2), top(-1, 2)], ACC);
          }
        });
        return s;
      },
      info: () => 'Куб состоит из 6 равных квадратов, S = 6a². Это одна из 11 развёрток куба. Подвигайте ползунок — грани сложатся в куб.'
    },
    pyrnet: {
      title: 'Развёртка правильной четырёхугольной пирамиды', view: { yaw: 0.4, pitch: 0.95, zoom: 0.62 },
      controls: [{ k: 't', label: 'Развернуть', min: 0, max: 1, step: 0.01, val: 0.5 }],
      build(p) {
        const s = scene(), h = 1.6, l = Math.hypot(h, 1), alpha = Math.atan2(h, 1), th = (1 - p.t) * alpha, up = [0, 1, 0], Y = -0.5;
        poly(s, [[-1, Y, -1], [1, Y, -1], [1, Y, 1], [-1, Y, 1]], BODY);
        [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]].forEach((d, k) => {
          const side = [-d[2], 0, d[0]], hinge = add([0, Y, 0], d), u = add(mul(d, Math.cos(th)), mul(up, Math.sin(th)));
          poly(s, [add(hinge, side), add(hinge, mul(side, -1)), add(hinge, mul(u, l))], k === 0 ? ACC : BODY);
        });
        return s;
      },
      info: () => 'Развёртка: квадрат основания и 4 равнобедренных треугольника. S полн = S осн + ½·P·l, где l — апофема.'
    },
    tetra: {
      title: 'Правильный тетраэдр: вписанный и описанный шары', view: { yaw: 0.6, pitch: 0.35, zoom: 1 },
      controls: [{ k: 'ci', label: 'Описанный шар', type: 'check', val: true }, { k: 'in', label: 'Вписанный шар', type: 'check', val: true }],
      build(p) {
        const s = scene(), V = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
        [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]].forEach(f => poly(s, f.map(i => V[i]), BODY, 0.6));
        if (p.ci) meshSphere(Math.sqrt(3), 12, 24, BLUE, 0.14).polys.forEach(q => s.polys.push(q));
        if (p.in) meshSphere(Math.sqrt(3) / 3, 10, 18, GREEN, 0.45).polys.forEach(q => s.polys.push(q));
        return s;
      },
      info: () => 'Для ребра a: R = a√6/4, r = a√6/12, поэтому R = 3r. Центр шаров лежит на высоте и делит её в отношении 3 : 1.'
    }
  };

  /* ---------- виджет ---------- */
  function mount(el, id) {
    const M = MODELS[id]; if (!M) { el.textContent = ''; return; }
    const P = {}; M.controls.forEach(c => { P[c.k] = c.val; });
    const cam = Object.assign({}, M.view), cam0 = Object.assign({}, M.view);
    el.innerHTML = `<div class="m3t">${M.title}</div><div class="m3w"><canvas class="m3c"></canvas><div class="m3b"><button class="tb" data-m="spin" aria-label="Вращение">⟳</button><button class="tb" data-m="reset" aria-label="Сбросить вид">⌂</button></div></div>
      <div class="m3i"></div><div class="m3k"></div>`;
    const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), info = el.querySelector('.m3i'), box = el.querySelector('.m3k');
    box.innerHTML = M.controls.map(c => {
      if (c.type === 'check') return `<label class="m3ck"><input type="checkbox" data-k="${c.k}"${c.val ? ' checked' : ''}> ${c.label}</label>`;
      if (c.type === 'select') return `<label class="m3sel"><span>${c.label}</span><select data-k="${c.k}">${c.opts.map(o => `<option value="${o[0]}"${o[0] === c.val ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></label>`;
      return `<label class="m3rg"><span>${c.label}</span><input type="range" data-k="${c.k}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.val}"><output>${fmt(c.val)}</output></label>`;
    }).join('');
    let W = 0, H = 0, dpr = 1, dirty = true, spin = false, raf = 0, sc = M.build(P);
    function resize() { const r = cv.getBoundingClientRect(); dpr = window.devicePixelRatio || 1; W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); dirty = true; }
    function frame() {
      if (!cv.isConnected) { window.removeEventListener('resize', resize); return; }
      if (spin) { cam.yaw += 0.012; dirty = true; }
      if (dirty && W > 10) {
        dirty = false; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
        const dark = document.documentElement.getAttribute('data-theme') === 'dark';
        renderScene(ctx, W, H, sc, cam, { dark });
      }
      raf = requestAnimationFrame(frame);
    }
    const upd = () => { sc = M.build(P); info.textContent = M.info(P); dirty = true; };
    box.addEventListener('input', e => {
      const t = e.target, k = t.dataset.k; if (!k) return;
      if (t.type === 'checkbox') P[k] = t.checked; else if (t.tagName === 'SELECT') P[k] = t.value;
      else { P[k] = parseFloat(t.value); const o = t.parentNode.querySelector('output'); if (o) o.textContent = fmt(P[k]); }
      upd();
    });
    el.querySelector('.m3b').addEventListener('click', e => {
      const b = e.target.closest('[data-m]'); if (!b) return;
      if (b.dataset.m === 'spin') { spin = !spin; b.classList.toggle('on', spin); } else { Object.assign(cam, cam0); dirty = true; }
    });
    const ptrs = new Map(); let pinch = null, moved = 0;
    const inPoly = (g, x, y) => { let c = false; for (let i = 0, j = g.length - 1; i < g.length; j = i++) { const a = g[i], b = g[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    cv.addEventListener('pointerdown', e => { moved = 0; cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: cam.zoom }; } });
    cv.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return; const p = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 1) { moved += Math.abs(e.clientX - p[0]) + Math.abs(e.clientY - p[1]); cam.yaw -= (e.clientX - p[0]) * 0.011; cam.pitch = Math.max(-1.45, Math.min(1.45, cam.pitch - (e.clientY - p[1]) * 0.011)); dirty = true; }
      else if (pinch) { const [a, b] = [...ptrs.values()]; cam.zoom = Math.max(0.3, Math.min(2.6, pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d)); dirty = true; }
    });
    const end = e => {
      const was = ptrs.size; ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null;
      if (was === 1 && moved < 8 && M.pick && sc._hit) {
        const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let hit = null;
        for (let i = sc._hit.length - 1; i >= 0; i--) { const o = sc._hit[i]; if (inPoly(o.s, x, y)) { hit = o.p.id; break; } }
        P.sel = hit === P.sel ? null : hit; upd();
      }
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', e => { e.preventDefault(); cam.zoom = Math.max(0.3, Math.min(2.6, cam.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1))); dirty = true; }, { passive: false });
    window.addEventListener('resize', resize);
    info.textContent = M.info(P);
    requestAnimationFrame(() => { resize(); frame(); });
    el._m3 = { P, cam };
  }
  EXN.m3d = { mount, MODELS, sectionPoly, shapeName, area3 };
})();
