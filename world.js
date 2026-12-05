/* ExamNote — политическая и физическая карта мира: поиск, карточки, слои. */
(function () {
  'use strict';
  const EXN = window.EXN, W = EXN.world; if (!W) return;
  const num = Number, f1 = v => String(Math.round(v * 10) / 10).replace('.', ',');
  const grp = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const norm = s => String(s).toLowerCase().replace(/ё/g, 'е').replace(/[’']/g, '');
  const flag = iso => /^[A-Z]{2}$/.test(iso) ? String.fromCodePoint(0x1F1E6 + iso.charCodeAt(0) - 65, 0x1F1E6 + iso.charCodeAt(1) - 65) : '';
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const popTxt = m => m >= 1 ? f1(m) + ' млн' : m >= 0.01 ? grp(m * 1e6) : grp(m * 1e6);
  const rows = (...r) => r.filter(Boolean).map(x => `<div class="wr"><span>${x[0]}</span><b>${x[1]}</b></div>`).join('');
  const PCOL = { E: '#4F7BD9', A: '#D9923A', F: '#C9833A', N: '#4FA36B', S: '#C2536B', O: '#8E5FC2' };

  let BRD = null;
  function borders() {
    if (BRD) return BRD; BRD = {};
    (W.BORD || '').split('\n').forEach(l => {
      const i = l.indexOf('|'); if (i < 0) return; const iso = l.slice(0, i), rings = [];
      l.slice(i + 1).split(';').forEach(r => {
        r = r.trim(); if (!r) return;
        if (r[0] === '@') rings.push(W.P.ISL[+r.slice(1)]); else if (r[0] === '#') rings.push(W.P[r.slice(1)]);
        else rings.push(r.split(' ').map(p => p.split(',').map(Number)));
      });
      if (rings.length) { const bb = rings.map(g => g.reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[0]), Math.max(a[3], p[1])], [1e9, 1e9, -1e9, -1e9])); BRD[iso] = { rings, bb }; }
    });
    return BRD;
  }
  const inRing = (g, x, y) => { let c = false; for (let i = 0, j = g.length - 1; i < g.length; j = i++) { const a = g[i], b = g[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const inCountry = (iso, x, y) => { const c = borders()[iso]; return c && c.rings.some((g, i) => x >= c.bb[i][0] && x <= c.bb[i][2] && y >= c.bb[i][1] && y <= c.bb[i][3] && inRing(g, x, y)); };
  let DB = null;
  function build() {
    if (DB) return DB;
    const byIso = {}, pol = [], phys = [], seen = {};
    W.COUNTRIES.split('\n').forEach(l => {
      const a = l.split('|'); const o = { k: 'country', iso: a[0], name: a[1], cap: a[2], lat: num(a[3]), lon: num(a[4]), pop: num(a[5]), area: num(a[6]), part: a[7] };
      byIso[o.iso] = o; pol.push(o);
    });
    W.CITIES.split('\n').forEach(l => { const a = l.split('|'); pol.push({ k: 'city', name: a[0], iso: a[1], lat: num(a[2]), lon: num(a[3]), pop: num(a[4]) }); });
    const lines = s => s.split('\n').map(l => l.split('|'));
    lines(W.PEAKS).forEach(a => phys.push({ k: a[6] === 'v' ? 'volc' : 'peak', name: a[0], h: num(a[1]), where: a[2], lat: num(a[3]), lon: num(a[4]), range: a[5] }));
    lines(W.RANGES).forEach(a => phys.push({ k: 'range', name: a[0], len: num(a[1]), top: a[2], h: num(a[3]), lat: num(a[4]), lon: num(a[5]) }));
    lines(W.RIVERS).forEach(a => { const pts = a[4].split(';').map(p => p.split(',').map(num)); const m = pts[Math.floor(pts.length / 2)]; phys.push({ k: 'river', name: a[0], len: num(a[1]), src: a[2], mouth: a[3], pts, lon: m[0], lat: m[1] }); });
    lines(W.SEAS).forEach(a => phys.push({ k: /океан/.test(a[1]) ? 'ocean' : /пролив|канал/.test(a[1]) ? 'strait' : 'sea', t: a[1], name: a[0], a1: a[2], a2: a[3], lat: num(a[4]), lon: num(a[5]) }));
    lines(W.LAKES).forEach(a => phys.push({ k: 'lake', name: a[0], area: num(a[1]), depth: a[2], lat: num(a[3]), lon: num(a[4]), where: a[5] }));
    lines(W.DESERTS).forEach(a => phys.push({ k: 'desert', name: a[0], area: num(a[1]), lat: num(a[2]), lon: num(a[3]), where: a[4] }));
    lines(W.ISLANDS).forEach(a => { if (seen[a[0]]) return; seen[a[0]] = 1; phys.push({ k: 'island', name: a[0], area: num(a[1]), lat: num(a[2]), lon: num(a[3]), where: a[4] }); });
    lines(W.FALLS).forEach(a => phys.push({ k: 'fall', name: a[0], h: num(a[1]), lat: num(a[2]), lon: num(a[3]), where: a[4] }));
    lines(W.PLAINS).forEach(a => phys.push({ k: 'plain', name: a[0], area: num(a[1]), lat: num(a[2]), lon: num(a[3]), h: a[4] }));
    pol.forEach(o => { o.nn = norm(o.name) + (o.cap ? ' ' + norm(o.cap) : ''); }); phys.forEach(o => { o.nn = norm(o.name); });
    DB = { byIso, pol, phys }; return DB;
  }

  const KIND = { country: ['Страна', '🏳️'], city: ['Город', '🏙'], peak: ['Вершина', '⛰'], volc: ['Вулкан', '🌋'], range: ['Горная система', '🏔'], river: ['Река', '〰️'], ocean: ['Океан', '🌊'], sea: ['Море / залив', '🌊'], strait: ['Пролив / канал', '↔️'], lake: ['Озеро', '💧'], desert: ['Пустыня', '🏜'], island: ['Остров', '🏝'], fall: ['Водопад', '💦'], plain: ['Равнина / плоскогорье', '🌄'] };
  function card(o, db) {
    const kind = KIND[o.k];
    if (o.k === 'country') return `<div class="wfl">${flag(o.iso)}</div><div class="wn">${esc(o.name)}</div><div class="wk">${kind[0]} · ${W.PARTS[o.part]}</div>` +
      rows(['Столица', esc(o.cap)], ['Население', '≈ ' + popTxt(o.pop)], ['Площадь', grp(o.area * 1000 >= 1000 ? o.area : o.area) + ' тыс. км²'], ['Плотность', o.area > 0 ? '≈ ' + f1(o.pop * 1000 / o.area) + ' чел./км²' : '—']);
    if (o.k === 'city') { const c = db.byIso[o.iso]; return `<div class="wfl">${flag(o.iso)}</div><div class="wn">${esc(o.name)}</div><div class="wk">${kind[0]}${c ? ' · ' + esc(c.name) : ''}</div>` + rows(['Население', '≈ ' + popTxt(o.pop)], c ? ['Страна', esc(c.name)] : null, c ? ['Столица страны', esc(c.cap)] : null); }
    const head = `<div class="wfl">${kind[1]}</div><div class="wn">${esc(o.name)}</div><div class="wk">${kind[0]}</div>`;
    if (o.k === 'peak' || o.k === 'volc') return head + rows(['Высота', grp(o.h) + ' м'], ['Где', esc(o.where)], o.range && o.range !== '—' ? ['Хребет / система', esc(o.range)] : null, o.k === 'volc' ? ['Тип', 'вулкан'] : null);
    if (o.k === 'range') return head + rows(['Длина', '≈ ' + grp(o.len) + ' км'], o.top !== '—' ? ['Высшая точка', esc(o.top) + ', ' + grp(o.h) + ' м'] : ['Макс. высота', grp(o.h) + ' м']);
    if (o.k === 'river') return head + rows(['Длина', '≈ ' + grp(o.len) + ' км'], ['Исток', esc(o.src)], ['Устье', esc(o.mouth)]);
    if (o.k === 'ocean' || o.k === 'sea') return head + rows(['Площадь', '≈ ' + f1(o.a1 || 0).replace(/^NaN$/, '—') + ' млн км²'], ['Наибольшая глубина', esc(/^\d/.test(o.a2) ? o.a2.replace(/^(\d+)/, (m) => grp(m)) + (/^\d+$/.test(o.a2) ? ' м' : '') : o.a2)]);
    if (o.k === 'strait') return head + rows(['Размер', esc(o.a1)], ['Особенность', esc(o.a2)]);
    if (o.k === 'lake') return head + rows(['Площадь', '≈ ' + grp(o.area * 1000 >= 1 ? o.area : o.area) + ' тыс. км²'], ['Наибольшая глубина', /^\d+$/.test(o.depth) ? grp(num(o.depth)) + ' м' : o.depth], ['Где', esc(o.where)]);
    if (o.k === 'desert') return head + rows(['Площадь', '≈ ' + grp(o.area) + ' тыс. км²'], ['Где', esc(o.where)]);
    if (o.k === 'island') return head + rows(['Площадь', '≈ ' + grp(o.area) + ' тыс. км²'], ['Принадлежность', esc(o.where)]);
    if (o.k === 'fall') return head + rows(['Высота падения', grp(o.h) + ' м'], ['Где', esc(o.where)]);
    return head + rows(['Площадь', '≈ ' + f1(o.area) + ' млн км²'], ['Высота', esc(o.h)]);
  }

  function mount(el, mode) {
    const db = build(), items = mode === 'phys' ? db.phys : db.pol;
    const LAY = mode === 'phys'
      ? [['mt', 'Горы', 1], ['rv', 'Реки', 1], ['sea', 'Моря', 1], ['lk', 'Озёра', 1], ['ds', 'Пустыни', 1], ['is', 'Острова', 0], ['fl', 'Водопады', 0], ['pl', 'Равнины', 0]]
      : [['ct', 'Страны', 1], ['cy', 'Города', 1]];
    const on = {}; LAY.forEach(l => { on[l[0]] = !!l[2]; });
    el.innerHTML = `<div class="wsr"><input type="search" class="wsi" placeholder="${mode === 'phys' ? 'Найти гору, реку, море, озеро…' : 'Найти страну, столицу или город…'}" autocomplete="off"><div class="wsl" hidden></div></div>
      <div class="m3w"><canvas class="m3c wcv"></canvas><div class="m3b"><button class="tb" data-k="in" aria-label="Приблизить">+</button><button class="tb" data-k="out" aria-label="Отдалить">−</button><button class="tb" data-k="reset" aria-label="Сбросить вид">⌂</button></div></div>
      <div class="chips wly">${LAY.map(l => `<button class="chip ${on[l[0]] ? 'on' : ''}" data-ly="${l[0]}">${l[1]}</button>`).join('')}</div>
      <div class="wcard"><div class="wh">${mode === 'phys' ? 'Нажмите на объект на карте или найдите его по названию — появится справка.' : 'Нажмите на точку страны или города или воспользуйтесь поиском — появится флаг и справка.'}</div></div>`;
    const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), cardEl = el.querySelector('.wcard'), si = el.querySelector('.wsi'), sl = el.querySelector('.wsl');
    let Wd = 0, Hd = 0, dpr = 1, dirty = true, sel = null; const V0 = { cx: 15, cy: 25, z: 2 }, view = Object.assign({}, V0);
    const sc = () => Wd / 360 * view.z, X = lon => Wd / 2 + (lon - view.cx) * sc(), Y = lat => Hd / 2 - (lat - view.cy) * sc();
    const dark = () => document.documentElement.getAttribute('data-theme') === 'dark';
    function resize() { const r = cv.getBoundingClientRect(); dpr = window.devicePixelRatio || 1; Wd = r.width; Hd = r.height; cv.width = Math.round(Wd * dpr); cv.height = Math.round(Hd * dpr); dirty = true; }
    const pathPoly = pts => { ctx.beginPath(); pts.forEach((p, i) => { const x = X(p[0]), y = Y(p[1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath(); };
    let placed = [];
    function label(x, y, t, col, size, bold, italic) {
      ctx.font = `${italic ? 'italic ' : ''}${bold ? 700 : 500} ${size}px -apple-system,Segoe UI,Roboto,sans-serif`;
      const w = ctx.measureText(t).width, r = [x - w / 2 - 2, y - size / 2 - 1, x + w / 2 + 2, y + size / 2 + 1];
      if (r[2] < 0 || r[0] > Wd || r[3] < 0 || r[1] > Hd) return false;
      if (placed.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) return false;
      placed.push(r); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = dark() ? 'rgba(20,16,12,.85)' : 'rgba(255,251,244,.9)'; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); return true;
    }
    const rdeg = a => Math.sqrt(a * 1000 / Math.PI) / 111;
    function draw() {
      const dk = dark(), s = sc(); placed = [];
      const water = dk ? '#1F2D36' : '#CFE2EC', land = dk ? '#3A342B' : '#F2E7D3', coast = dk ? '#6B5F4E' : '#B79F7C', ink = dk ? '#F1E5D8' : '#33261E';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = water; ctx.fillRect(0, 0, Wd, Hd);
      const P = W.P; ctx.lineJoin = 'round'; ctx.lineWidth = 1; ctx.strokeStyle = coast;
      const L = pts => { pathPoly(pts); ctx.fillStyle = land; ctx.fill(); ctx.stroke(); }, Wt = pts => { pathPoly(pts); ctx.fillStyle = water; ctx.fill(); ctx.stroke(); };
      L(P.ANT); L(P.EA); L(P.NA); L(P.SA); L(P.AU); P.ISL.forEach(L); [P.MED, P.BLACK, P.AZOV, P.CASP, P.BALT, P.WHITE].forEach(Wt); L(P.AF); P.ISL.slice(10, 14).forEach(L);
      // сетка
      ctx.strokeStyle = dk ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let lo = -180; lo <= 180; lo += 30) { ctx.moveTo(X(lo), 0); ctx.lineTo(X(lo), Hd); } for (let la = -60; la <= 80; la += 30) { ctx.moveTo(0, Y(la)); ctx.lineTo(Wd, Y(la)); } ctx.stroke();
      ctx.strokeStyle = dk ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(Wd, Y(0)); ctx.stroke();
      const halo = (o, sz) => sel === o;
      if (mode === 'phys') {
        if (on.ds) items.filter(o => o.k === 'desert').forEach(o => { ctx.fillStyle = dk ? 'rgba(220,170,80,.25)' : 'rgba(225,175,80,.38)'; ctx.beginPath(); ctx.ellipse(X(o.lon), Y(o.lat), rdeg(o.area) * s * 1.1, rdeg(o.area) * s * 0.8, 0, 0, 7); ctx.fill(); });
        if (on.lk) items.filter(o => o.k === 'lake').forEach(o => { const r = Math.max(2.5, rdeg(o.area) * s); ctx.fillStyle = dk ? '#4C86A8' : '#7DB4D6'; ctx.beginPath(); ctx.ellipse(X(o.lon), Y(o.lat), r * 1.25, r * 0.85, 0, 0, 7); ctx.fill(); });
        if (on.rv) items.filter(o => o.k === 'river').forEach(o => { ctx.strokeStyle = sel === o ? '#E0693F' : (dk ? '#5E9BC0' : '#4A8DBB'); ctx.lineWidth = sel === o ? 3.4 : 1.8; ctx.beginPath(); o.pts.forEach((p, i) => { const x = X(p[0]), y = Y(p[1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke(); });
      } else if (on.ct) {
        const B = borders(), cs = db.byIso;
        Object.keys(B).forEach(iso => {
          const c = cs[iso]; if (!c) return; const isSel = sel && sel.iso === iso && sel.k === 'country';
          ctx.fillStyle = isSel ? 'rgba(224,105,63,.62)' : PCOL[c.part] + (dk ? '55' : '66'); ctx.strokeStyle = isSel ? '#E0693F' : (dk ? 'rgba(240,225,200,.55)' : 'rgba(90,60,40,.55)'); ctx.lineWidth = isSel ? 2.6 : 0.9;
          B[iso].rings.forEach(g => { pathPoly(g); ctx.fill(); ctx.stroke(); });
        });
        if (sel && sel.k === 'country' && !B[sel.iso]) { ctx.strokeStyle = '#E0693F'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X(sel.lon), Y(sel.lat), 11, 0, 7); ctx.stroke(); }
      }
      const pt = (o, col, r, shape) => {
        const x = X(o.lon), y = Y(o.lat); if (x < -20 || x > Wd + 20 || y < -20 || y > Hd + 20) return [x, y];
        ctx.fillStyle = col; ctx.strokeStyle = sel === o ? '#E0693F' : (dk ? '#1c1612' : '#fff'); ctx.lineWidth = sel === o ? 3 : 1.4; ctx.beginPath();
        if (shape === 'tri') { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r * 0.8); ctx.lineTo(x - r, y + r * 0.8); ctx.closePath(); } else if (shape === 'sq') ctx.rect(x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6); else ctx.arc(x, y, r, 0, 7);
        ctx.fill(); ctx.stroke(); return [x, y];
      };
      const sorted = k => items.filter(o => o.k === k);
      if (mode === 'pol') {
        if (on.cy) sorted('city').sort((a, b) => b.pop - a.pop).forEach(o => { if (o.pop < 1 && s < 5) return; if (o.pop < 3 && s < 3) return; if (o.pop < 6 && s < 2) return; const p = pt(o, dk ? '#CBBBA6' : '#7A6A5A', 3, 'sq'); label(p[0], p[1] - 10, o.name, ink, 10.5, false); });
        if (on.ct) {
          const cs = sorted('country').sort((a, b) => b.area - a.area);
          const B = borders(); cs.forEach(o => { if (B[o.iso]) { if (sel === o) return; ctx.fillStyle = dk ? '#F1E5D8' : '#4A3A2E'; ctx.beginPath(); ctx.arc(X(o.lon), Y(o.lat), 2, 0, 7); ctx.fill(); } else pt(o, PCOL[o.part], 3.8); });
          cs.forEach(o => { const x = X(o.lon), y = Y(o.lat); if (s < 1.5 && o.area < 1000) return; if (s < 3 && o.area < 100) return; label(x, y - 11, o.name, ink, o.area > 1000 ? 12 : 11, true); });
        }
      } else {
        if (on.sea) items.filter(o => o.k === 'ocean' || o.k === 'sea' || o.k === 'strait').sort((a, b) => (b.k === 'ocean') - (a.k === 'ocean') || (b.a1 || 0) - (a.a1 || 0)).forEach(o => { if (o.k !== 'ocean' && s < 2) return; label(X(o.lon), Y(o.lat), o.name, sel === o ? '#E0693F' : (dk ? '#7FB0CF' : '#3D78A0'), o.k === 'ocean' ? 15 : 11, o.k === 'ocean', true); });
        if (on.is) items.filter(o => o.k === 'island').forEach(o => { const p = pt(o, '#8F7A5E', 3.2); label(p[0], p[1] - 9, o.name, ink, 10.5, false, true); });
        if (on.pl) items.filter(o => o.k === 'plain').forEach(o => label(X(o.lon), Y(o.lat), o.name, dk ? '#9AC59A' : '#4F7F4F', 10.5, false, true));
        if (on.mt) {
          items.filter(o => o.k === 'range').forEach(o => { if (s < 1.6 && o.len < 2000) return; label(X(o.lon), Y(o.lat), o.name, sel === o ? '#E0693F' : (dk ? '#D9B48C' : '#7A5236'), 11, true, true); });
          items.filter(o => o.k === 'peak' || o.k === 'volc').sort((a, b) => b.h - a.h).forEach(o => { const p = pt(o, o.k === 'volc' ? '#D9523A' : '#8B5E3C', 5, 'tri'); if (s >= 3.2 || o.h > 7000 && s >= 2) label(p[0], p[1] - 12, o.name.split(' (')[0] + ' ' + grp(o.h), ink, 10, false); });
        }
        if (on.fl) items.filter(o => o.k === 'fall').forEach(o => { const p = pt(o, '#3D8FD1', 3.8); label(p[0], p[1] - 9, o.name, ink, 10, false); });
        if (on.rv) items.filter(o => o.k === 'river').forEach(o => { if (s >= 2.2 || o.len > 4000) label(X(o.lon), Y(o.lat) + 9, o.name, dk ? '#8BC0E3' : '#2F6C9A', 10.5, false, true); });
        if (on.lk) items.filter(o => o.k === 'lake').forEach(o => { if (s >= 2.2 || o.area > 30) label(X(o.lon), Y(o.lat) + 10, o.name.replace(' (озеро)', ''), dk ? '#8BC0E3' : '#2F6C9A', 10, false, true); });
        if (on.ds) items.filter(o => o.k === 'desert').forEach(o => { if (s >= 1.6) label(X(o.lon), Y(o.lat), o.name, dk ? '#E1BE7B' : '#8C6A24', 10.5, false, true); });
      }
    }
    let raf = 0;
    function frame() { if (!cv.isConnected) { window.removeEventListener('resize', resize); return; } if (dirty && Wd > 10) { dirty = false; draw(); } raf = requestAnimationFrame(frame); }
    function select(o, fly) {
      sel = o; cardEl.innerHTML = card(o, db); if (fly) setTimeout(() => cardEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
      if (fly) { view.cx = o.lon; view.cy = o.lat; const bb = o.k === 'country' && borders()[o.iso]; if (bb) { const b = bb.bb.reduce((a, r) => [Math.min(a[0], r[0]), Math.min(a[1], r[1]), Math.max(a[2], r[2]), Math.max(a[3], r[3])], [1e9, 1e9, -1e9, -1e9]); view.cx = (b[0] + b[2]) / 2; view.cy = (b[1] + b[3]) / 2; o._need = Math.max(2.5, Math.min(20, Math.min(Wd / (b[2] - b[0] + 4), Hd / (b[3] - b[1] + 4)))); } const need = o.k === 'country' ? (o._need || 6) : o.k === 'river' || o.k === 'range' || o.k === 'ocean' ? 3 : 6; if (sc() < need) view.z = need / (Wd / 360); }
      dirty = true;
    }
    function hit(mx, my) {
      let best = null, bd = 1e9; const vis = o => (mode === 'pol' ? (o.k === 'country' ? on.ct : on.cy) : on[{ peak: 'mt', volc: 'mt', range: 'mt', river: 'rv', ocean: 'sea', sea: 'sea', strait: 'sea', lake: 'lk', desert: 'ds', island: 'is', fall: 'fl', plain: 'pl' }[o.k]]);
      items.forEach(o => {
        if (!vis(o)) return; let d;
        if (o.k === 'river') { d = 1e9; for (let i = 1; i < o.pts.length; i++) { const ax = X(o.pts[i - 1][0]), ay = Y(o.pts[i - 1][1]), bx = X(o.pts[i][0]), by = Y(o.pts[i][1]), dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((mx - ax) * dx + (my - ay) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(mx - (ax + t * dx), my - (ay + t * dy))); } d = d > 16 ? 1e9 : d + 6; }
        else { d = Math.hypot(mx - X(o.lon), my - Y(o.lat)); const lim = o.k === 'range' || o.k === 'ocean' || o.k === 'sea' ? 36 : o.k === 'desert' ? Math.max(20, rdeg(o.area) * sc() * 0.8) : 20; if (d > lim) d = 1e9; else if (o.k === 'range' || o.k === 'ocean' || o.k === 'sea' || o.k === 'desert') d += 8; }
        if (d < bd) { bd = d; best = o; }
      });
      if (mode === 'pol' && on.ct && (!best || bd > 12 || best.k === 'country' && !borders()[best.iso] === false)) {
        const lon = (mx - Wd / 2) / sc() + view.cx, lat = view.cy - (my - Hd / 2) / sc();
        const hitIso = Object.keys(borders()).find(iso => inCountry(iso, lon, lat)); if (hitIso && db.byIso[hitIso] && (!best || bd > 12)) return db.byIso[hitIso];
      }
      return best;
    }
    // поиск
    function runSearch() {
      const q = norm(si.value.trim()); if (!q) { sl.hidden = true; return; }
      const res = items.filter(o => o.nn.includes(q)).sort((a, b) => (b.nn.startsWith(q) - a.nn.startsWith(q)) || (a.nn.indexOf(q) - b.nn.indexOf(q))).slice(0, 8);
      sl.hidden = false;
      sl.innerHTML = res.length ? res.map((o, i) => `<button class="wsb" data-i="${i}"><span class="wsf">${o.iso && (o.k === 'country' || o.k === 'city') ? flag(o.iso) : KIND[o.k][1]}</span><span>${esc(o.name)}${o.k === 'country' && norm(o.cap).includes(q) && !norm(o.name).includes(q) ? ' — столица ' + esc(o.cap) : ''}<small>${KIND[o.k][0]}</small></span></button>`).join('') : '<div class="wh" style="padding:10px">Ничего не найдено</div>';
      sl._res = res;
    }
    si.addEventListener('input', runSearch);
    sl.addEventListener('click', e => { const b = e.target.closest('.wsb'); if (!b) return; const o = sl._res[+b.dataset.i]; sl.hidden = true; si.value = o.name; select(o, true); });
    el.querySelector('.wly').addEventListener('click', e => { const b = e.target.closest('[data-ly]'); if (!b) return; on[b.dataset.ly] = !on[b.dataset.ly]; b.classList.toggle('on', on[b.dataset.ly]); dirty = true; });
    el.querySelector('.m3b').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; if (b.dataset.k === 'in') view.z = Math.min(60, view.z * 1.5); else if (b.dataset.k === 'out') view.z = Math.max(1, view.z / 1.5); else Object.assign(view, V0); dirty = true; });
    const ptrs = new Map(); let pinch = null, moved = 0, down = null;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (ptrs.size === 1) { moved = 0; down = [e.clientX, e.clientY]; } if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: view.z }; moved = 99; } });
    cv.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return; const p = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 1) { const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); view.cx -= dx / sc(); view.cy += dy / sc(); dirty = true; }
      else if (pinch) { const [a, b] = [...ptrs.values()]; view.z = Math.max(1, Math.min(60, pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d)); dirty = true; }
    });
    const end = e => { const was = ptrs.size; ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (was === 1 && moved < 8 && down) { const r = cv.getBoundingClientRect(), o = hit(e.clientX - r.left, e.clientY - r.top); if (o) select(o, false); } };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); pinch = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); view.z = Math.max(1, Math.min(60, view.z * (e.deltaY < 0 ? 1.18 : 1 / 1.18))); dirty = true; }, { passive: false });
    window.addEventListener('resize', resize);
    requestAnimationFrame(() => { resize(); frame(); });
    el._w = { select: n => { const o = items.find(x => x.name === n); if (o) select(o, true); } };
  }
  W.mount = mount;
})();
