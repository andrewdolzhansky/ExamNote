/* ExamNote — логика приложения (Vanilla JS, без внешних библиотек). */
(function () {
  'use strict';
  const EXN = (window.EXN = window.EXN || { subjects: [] });

  /* ---------- форматирование формул ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const RE = [
    [/\^\{frac\{([^{}]*)\}\{([^{}]*)\}\}/g, '<sup class="sf">$1⁄$2</sup>'],
    [/root\{([^{}]*)\}\{([^{}]*)\}/g, '<span class="rt"><sup>$1</sup>√<span class="ov">$2</span></span>'],
    [/frac\{([^{}]*)\}\{([^{}]*)\}/g, '<span class="fr"><span>$1</span><span>$2</span></span>'],
    [/sqrt\{([^{}]*)\}/g, '<span class="rt">√<span class="ov">$1</span></span>'],
    [/\^\{([^{}]*)\}/g, '<sup>$1</sup>'],
    [/_\{([^{}]*)\}/g, '<sub>$1</sub>']
  ];
  function fmt(s) {
    let o = esc(s), prev;
    for (let i = 0; i < 14; i++) {
      prev = o;
      for (const [r, t] of RE) o = o.replace(r, t);
      if (o === prev) break;
    }
    return o.replace(/\^(-?\d+|[A-Za-z])/g, '<sup>$1</sup>').replace(/_(\d|[A-Za-z])/g, '<sub>$1</sub>');
  }
  function toPlain(s) {
    let o = String(s), prev;
    for (let i = 0; i < 14; i++) {
      prev = o;
      o = o.replace(/root\{([^{}]*)\}\{([^{}]*)\}/g, '$1√($2)')
        .replace(/frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)')
        .replace(/sqrt\{([^{}]*)\}/g, '√($1)')
        .replace(/\^\{([^{}]*)\}/g, '^($1)')
        .replace(/_\{([^{}]*)\}/g, '_$1');
      if (o === prev) break;
    }
    return o.replace(/\^2(?![\d])/g, '²').replace(/\^3(?![\d])/g, '³');
  }
  const textOf = b => (b.t === 'l' ? b.x.join('; ') : b.t === 'x' ? b.x + ': ' + b.steps.join('; ') : b.t === 'q' ? b.q : b.x);

  /* ---------- алгоритмическое сокращение ---------- */
  const MARK = /(—|называ|это |равн|если|то есть|всегда|никогда|нельзя|необходим|следует|важно|правил|определ|должн|только|исключ|\d)/i;
  function condenseP(x) {
    const ss = x.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [x];
    if (ss.length <= 1) return x;
    const sc = ss.map((s, i) => ({ i, s: s.trim(), v: (i === 0 ? 2 : 0) + (MARK.test(s) ? 2 : 0) + (/[=<>≤≥]/.test(s) ? 1 : 0) - (s.length > 220 ? 1 : 0) }));
    let keep = sc.filter(o => o.v >= 2).slice(0, 2);
    if (!keep.length) keep = [sc[0]];
    keep.sort((a, b) => a.i - b.i);
    return keep.map(o => o.s).join(' ');
  }
  /* Кратко: заголовки, определения, правила, формулы, списки и код. Примеры, разборы, ловушки и вопросы скрываются. */
  const KEEP = { h: 1, d: 1, r: 1, f: 1, l: 1, c: 1 };
  function shorten(blocks) {
    let total = 0, kept = 0;
    const out = [];
    blocks.forEach(b => {
      if (b.t === 'q') return;
      const n = toPlain(textOf(b)).length;
      total += n;
      if (KEEP[b.t]) { out.push(b); kept += n; }
      else if (b.t === 'p') { const x = condenseP(b.x); out.push({ t: 'p', x }); kept += toPlain(x).length; }
    });
    return { blocks: out, pct: total ? Math.round(kept / total * 100) : 100 };
  }
  EXN.util = { fmt, toPlain, textOf, shorten };

  if (typeof document === 'undefined' || !document.getElementById('view')) return;

  /* ---------- состояние ---------- */
  const KEY = 'examnote.v3';
  const DEF = {
    theme: 'warm', fs: 17, favs: [], status: {}, notes: {}, defShort: false, last: '', quiz: {}, plan: { dates: {} }, tstat: {}, act: {}, wrong: {}, today: null
  };
  const st = JSON.parse(JSON.stringify(DEF));
  try {
    const v3 = localStorage.getItem(KEY);
    if (v3) {
      const o = JSON.parse(v3);
      Object.assign(st, o);
      delete st.pomo;
    } else {
      const v2 = localStorage.getItem('examnote.v2');
      if (v2) {
        const o = JSON.parse(v2);
        ['theme', 'fs', 'favs', 'notes', 'defShort', 'last'].forEach(k => { if (o[k] != null) st[k] = o[k]; });
        (o.done || []).forEach(k => { st.status[k] = 'done'; });
      }
    }
  } catch (e) { /* ignore */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
  const $ = (s, r = document) => r.querySelector(s);
  const view = $('#view');

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', st.theme);
    document.documentElement.style.setProperty('--fs', st.fs + 'px');
    const m = document.querySelector('meta[name=theme-color]');
    if (m) m.setAttribute('content', st.theme === 'dark' ? '#1B1613' : st.theme === 'light' ? '#F5F6F8' : '#F2845C');
  }
  applyTheme();

  /* ---------- индекс ---------- */
  const norm = s => String(s).toLowerCase().replace(/ё/g, 'е');
  const idx = [], byKey = {};
  EXN.subjects.forEach(s => {
    s._all = [];
    s.sections.forEach(sec => { sec._all = []; sec.topics.forEach(t => {
      const o = { key: s.id + '/' + t.id, s, sec, t };
      o.body = t.blocks.filter(b => b.t !== 'q' && b.t !== 'w' && b.t !== 's');
      o.qs = t.blocks.filter(b => b.t === 'q');
      o.parts = [{ id: '', title: '', body: [], qs: [] }];
      t.blocks.forEach(b => {
        if (b.t === 's') o.parts.push({ id: b.id, title: b.x, body: [], qs: [] });
        else { const cp = o.parts[o.parts.length - 1]; if (b.t === 'q') cp.qs.push(b); else if (b.t !== 'w') cp.body.push(b); }
      });
      o.subs = o.parts.filter(x => x.id);
      o.nb = o.body.map(b => { const raw = toPlain(textOf(b) + (b.c ? ' ' + b.c : '')); return { t: b.t, raw, n: norm(raw) }; });
      o.nt = norm(t.title + ' ' + (t.tags || '') + ' ' + o.subs.map(x => x.title).join(' '));
      o.all = o.nt + ' ' + o.nb.map(b => b.n).join(' ');
      idx.push(o); byKey[o.key] = o; s._all.push(o); sec._all.push(o);
    }); });
  });
  const subjById = id => EXN.subjects.find(s => s.id === id);
  const stOf = k => st.status[k] || '';
  const progress = list => {
    const d = list.filter(o => stOf(o.key) === 'done').length, r = list.filter(o => stOf(o.key) === 'review').length;
    return { d, r, n: list.length, p: list.length ? Math.round(d / list.length * 100) : 0 };
  };
  const toggle = (arr, k) => { const i = arr.indexOf(k); if (i < 0) arr.push(k); else arr.splice(i, 1); };
  const STL = { '': 'Не начато', review: 'Повторить', done: 'Изучено' };

  /* ---------- утилиты ---------- */
  let toastT;
  function toast(m) {
    const t = $('#toast'); t.textContent = m; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1600);
  }
  function fallbackCopy(t, cb) {
    const a = document.createElement('textarea');
    a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select();
    try { document.execCommand('copy'); cb(); } catch (e) { toast('Не удалось скопировать'); }
    a.remove();
  }
  function copy(t) {
    const ok = () => toast('Скопировано');
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(ok, () => fallbackCopy(t, ok));
    else fallbackCopy(t, ok);
  }

  /* ---------- блоки конспекта ---------- */
  function blockHTML(b) {
    switch (b.t) {
      case 'h': return `<h3>${fmt(b.x)}</h3>`;
      case 'p': return `<p>${fmt(b.x)}</p>`;
      case 'd': return `<div class="box"><b>Определение</b><span>${fmt(b.x)}</span></div>`;
      case 'r': return `<div class="box rule"><b>Правило</b><span>${fmt(b.x)}</span></div>`;
      case 'e': return `<div class="box ex"><b>Пример</b><span>${fmt(b.x)}</span></div>`;
      case 'w': return '';
      case 'm': return `<figure class="m3" data-m="${esc(b.id)}"></figure>${b.x ? `<p class="m3cap">${fmt(b.x)}</p>` : ''}`;
      case 'x': return `<div class="box steps"><b>Разбор: ${fmt(b.x)}</b><ol>${b.steps.map(s => `<li>${fmt(s)}</li>`).join('')}</ol></div>`;
      case 'l': return `<ul>${b.x.map(i => `<li>${fmt(i)}</li>`).join('')}</ul>`;
      case 'f': return `<div class="fm"><div class="fx"><span class="ft">${fmt(b.x)}</span>${b.c ? `<small>${fmt(b.c)}</small>` : ''}</div><button class="cp" data-act="copy" data-t="${esc(toPlain(b.x))}" aria-label="Копировать формулу">⧉</button></div>`;
      case 'c': { const cx = b.x.replace(/^\s*#\s*noexec[^\n]*\n?/, ''); return `<div class="code"><button class="cp" data-act="copy" data-t="${esc(cx)}" aria-label="Копировать код">⧉</button><pre><code>${esc(cx)}</code></pre></div>`; }
    }
    return '';
  }

  /* ---------- маршруты ---------- */
  let shortMode = false, curKey = '', hlTerms = null, lastQ = '', searchMode = 'all', cheatMode = 'all', searchSubj = '';
  function parse() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, q] = raw.split('?');
    return { p: path.split('/').map(decodeURIComponent), from: (q || '').replace('f=', '') };
  }
  const go = h => { location.hash = h; };

  function vHome() {
    const all = progress(idx);
    const last = byKey[st.last];
    const rev = idx.filter(o => stOf(o.key) === 'review');
    return `<div class="fade">
      <section class="hero"><div><h2>Подготовка к ЕГЭ</h2><p>${EXN.subjects.length} предметов · ${idx.length} тем · ${idx.reduce((n, o) => n + o.qs.length, 0)} вопросов</p></div>
        <div class="ring" style="--p:${all.p}"><span>${all.p}%</span></div></section>
      ${homeTiles()}
      ${last ? `<a class="cont" href="#/t/${last.s.id}/${last.t.id}"><div style="flex:1"><small>Продолжить</small><b>${esc(last.t.title)}</b></div><i>›</i></a>` : ''}
      ${rev.length ? `<a class="cont" href="#/fav"><div style="flex:1"><small>На повторение</small><b>${rev.length} ${rev.length === 1 ? 'тема' : 'тем'} ждут повторения</b></div><i>›</i></a>` : ''}
      <div class="grid">${EXN.subjects.map(s => {
        const pr = progress(s._all);
        return `<a class="card" style="--h:${s.hue}" href="#/s/${s.id}"><span class="ic">${s.icon}</span><b>${esc(s.name)}</b><small>${pr.n} тем · изучено ${pr.d}${pr.r ? ' · повторить ' + pr.r : ''}</small><i class="bar"><u style="width:${pr.p}%"></u></i></a>`;
      }).join('')}</div>
      <p class="note">Номера заданий, объёмы и баллы сверяйте со спецификацией ФИПИ (fipi.ru) на текущий год.</p></div>`;
  }

  function rowHTML(o, from, showSec) {
    const s = stOf(o.key), fv = st.favs.includes(o.key), qz = st.quiz[o.key];
    const sub = [from ? o.s.name + ' · ' + o.sec.name : showSec ? o.sec.name : '', o.subs.length ? o.subs.length + ' подтем' + (o.subs.length === 1 ? 'а' : o.subs.length < 5 ? 'ы' : '') : '', qz ? 'тест ' + qz.s + '/' + qz.n : ''].filter(Boolean).join(' · ');
    return `<div class="row"><button class="stt s-${s || 'none'}" data-act="cycle" data-k="${o.key}" aria-label="Статус: ${STL[s]}" title="${STL[s]}">${s === 'done' ? '✓' : s === 'review' ? '↻' : ''}</button>
      <a href="#/t/${o.s.id}/${o.t.id}${from ? '?f=' + from : ''}">${esc(o.t.title)}${sub ? `<small>${esc(sub)}</small>` : ''}</a>
      <button class="st ${fv ? 'on' : ''}" data-act="fav" data-k="${o.key}" aria-label="В избранное">${fv ? '★' : '☆'}</button></div>`;
  }

  function vSubject(s, secId) {
    const sec = s.sections.find(x => x.id === secId) || s.sections[0];
    const pr = progress(s._all), sp = progress(sec._all);
    return `<div class="fade"><div class="pagehead"><span class="ic">${s.icon}</span><div style="flex:1"><h2>${esc(s.name)}</h2><small>изучено ${pr.d} из ${pr.n}${pr.r ? ' · повторить ' + pr.r : ''} · ${pr.p}%</small></div></div>
      <i class="bar big"><u style="width:${pr.p}%"></u></i>
      <div class="sbox sbig"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
        <input id="ssq" type="search" data-s="${s.id}" placeholder="Поиск по предмету…" autocomplete="off"></div>
      <div id="sres" hidden></div>
      <div id="schap">
      <div class="tlabel">Инструменты</div>
      <div class="chips">${toolsFor(s)}</div>
      <div class="tlabel">Разделы</div>
      <div class="chips">${s.sections.map(x => { const p = progress(x._all); return `<button class="chip ${x.id === sec.id ? 'on' : ''}" data-act="sec" data-s="${s.id}" data-sec="${x.id}">${esc(x.name)} · ${p.d}/${p.n}</button>`; }).join('')}</div>
      <div class="secmeta">Раздел: изучено ${sp.d} из ${sp.n} (${sp.p}%)</div>
      <div class="list">${sec._all.map(o => rowHTML(o)).join('')}</div></div></div>`;
  }

  /* ---------- инструменты предмета ---------- */
  const MODEL_ORDER = ['cube', 'cuboid', 'prism', 'pyramid', 'cylinder', 'cone', 'sphere', 'cubesec', 'cubenet', 'pyrnet', 'tetra'];
  let curModel = 'cube', curMap = 'oleg', curBio = 'cell';
  const BIO_ORDER = ['cell', 'nucleus', 'mito', 'chloro', 'dna', 'neuron', 'heart', 'organs'];
  function toolsFor(s) {
    const t = [`<a class="chip cheat" href="#/c/${s.id}">📋 Шпаргалка</a>`];
    if (s.id.startsWith('math')) { t.push(`<a class="chip cheat" href="#/g/${s.id}">📈 Графики</a>`); t.push(`<a class="chip cheat" href="#/m/${s.id}">🧊 3D-макеты</a>`); }
    if (s.id === 'chem') { t.push(`<a class="chip cheat" href="#/k/chem/pt">🧪 Таблица Менделеева</a>`); t.push(`<a class="chip cheat" href="#/k/chem/sol">💧 Растворимость</a>`); t.push(`<a class="chip cheat" href="#/k/chem/ser">⚡ Ряд напряжений</a>`); t.push(`<a class="chip cheat" href="#/k/chem/qual">🔍 Кач. реакции</a>`); }
    if (s.id === 'eng') { t.push(`<a class="chip cheat" href="#/e/eng/tenses">📊 Времена и грамматика</a>`); t.push(`<a class="chip cheat" href="#/e/eng/irreg">📝 Неправильные глаголы</a>`); t.push(`<a class="chip cheat" href="#/e/eng/drill">🎯 Тренажёр</a>`); }
    if (s.id === 'geo') { t.push(`<a class="chip cheat" href="#/w/geo/pol">🌍 Политическая карта</a>`); t.push(`<a class="chip cheat" href="#/w/geo/phys">⛰ Физическая карта</a>`); }
    if (s.id === 'phys') t.push(`<a class="chip cheat" href="#/p/phys/proj">⚛️ Модели и симуляции</a>`);
    if (s.id === 'inf') t.push(`<a class="chip cheat" href="#/i/inf/py">🐍 Python и инструменты</a>`);
    if (s.id === 'rus') t.push(`<a class="chip cheat" href="#/r/rus/ud">🔊 Ударения и паронимы</a>`);
    if (s.id === 'lit') t.push(`<a class="chip cheat" href="#/l/lit/tl">🕰 Хронология и тренажёр</a>`);
    if (s.id === 'soc') t.push(`<a class="chip cheat" href="#/o/soc/tb">📊 Таблицы и тренажёр</a>`);
    if (s.id === 'bio') t.push(`<a class="chip cheat" href="#/m/bio">🧬 3D-модели</a>`);
    if (s.id === 'hist') t.push(`<a class="chip cheat" href="#/m/hist">🗺 Карты</a>`);
    return t.join('');
  }
  function mountModel(el, id) { if (EXN.maps && EXN.maps.has(id)) EXN.maps.mount(el, id); else if (EXN.m3d) EXN.m3d.mount(el, id); }
  function vModels(s) {
    if (s.id === 'bio') {
      const M = EXN.m3d.MODELS;
      return `<div class="fade"><div class="pagehead"><span class="ic">🧬</span><div><h2>3D-модели</h2><small>вращайте, разрезайте, включайте слои и подсветку</small></div></div>
      <div class="chips">${BIO_ORDER.filter(k => M[k]).map(k => `<button class="chip ${k === curBio ? 'on' : ''}" data-act="mdl" data-id="${k}">${esc(M[k].title.split(':')[0])}</button>`).join('')}</div>
      <figure class="m3" id="mview" data-m="${curBio}"></figure></div>`;
    }
    if (s.id === 'hist') {
      const O = EXN.maps.ORDER, SH = EXN.maps.SHORT; if (!EXN.maps.has(curMap)) curMap = O[0];
      return `<div class="fade"><div class="pagehead"><span class="ic">🗺</span><div><h2>Карты</h2><small>кто, куда и на кого шёл: листайте шаги или нажмите Play</small></div></div>
      <div class="chips">${O.map(k => `<button class="chip ${k === curMap ? 'on' : ''}" data-act="mdl" data-id="${k}">${esc(SH[k])}</button>`).join('')}</div>
      <figure class="m3" id="mview" data-m="${curMap}"></figure></div>`;
    }
    const M = (EXN.m3d && EXN.m3d.MODELS) || {};
    return `<div class="fade"><div class="pagehead"><span class="ic">🧊</span><div><h2>3D-макеты</h2><small>вращайте пальцем, меняйте параметры, смотрите сечения и развёртки</small></div></div>
      <div class="chips">${MODEL_ORDER.filter(k => M[k]).map(k => `<button class="chip ${k === curModel ? 'on' : ''}" data-act="mdl" data-id="${k}">${esc(M[k].title.split(':')[0])}</button>`).join('')}</div>
      <figure class="m3" id="mview" data-m="${curModel}"></figure></div>`;
  }

  function vCheat(s) {
    const types = { all: null, f: ['f'], r: ['r'], d: ['d'] };
    const want = types[cheatMode];
    let total = 0;
    const body = s.sections.map(sec => {
      const items = sec._all.map(o => {
        const bl = o.body.filter(b => (want ? want.includes(b.t) : (b.t === 'f' || b.t === 'r' || b.t === 'd')));
        total += bl.length;
        return bl.length ? `<div class="chtopic"><a href="#/t/${s.id}/${o.t.id}?f=c-${s.id}">${esc(o.t.title)}</a>${bl.map(blockHTML).join('')}</div>` : '';
      }).join('');
      return items ? `<div class="sec">${esc(sec.name)}</div>${items}` : '';
    }).join('');
    return `<div class="fade"><div class="pagehead"><span class="ic">📋</span><div><h2>Шпаргалка: ${esc(s.name)}</h2><small>только формулы, правила и определения · ${total}</small></div></div>
      <div class="chips">${[['all', 'Всё'], ['f', 'Формулы'], ['r', 'Правила'], ['d', 'Определения']].map(a => `<button class="chip ${cheatMode === a[0] ? 'on' : ''}" data-act="cmode" data-m="${a[0]}">${a[1]}</button>`).join('')}</div>
      ${body || '<div class="empty">В этом предмете нет блоков выбранного типа.</div>'}</div>`;
  }

  const noteBox = (k, ph) => `<textarea class="nt" data-k="${k}" placeholder="${ph}">${esc(st.notes[k] || '')}</textarea>
      <div class="phbar"><label class="tb">📷 Прикрепить фото<input class="phin" type="file" accept="image/*" multiple hidden data-k="${k}"></label></div>
      <div class="ph" data-k="${k}"></div>`;
  function vTopic(o, from) {
    if (curKey !== o.key) { curKey = o.key; shortMode = !!st.defShort; }
    st.last = o.key; save();
    const sh = b => shortMode ? shorten(b).blocks : b;
    const pct = shortMode ? shorten(o.body).pct : 100;
    const s = stOf(o.key), fv = st.favs.includes(o.key);
    const list = o.s._all, i = list.indexOf(o);
    const prev = list[i - 1], next = list[i + 1];
    const f = from ? '?f=' + from : '';
    const hasSubs = o.subs.length > 0;
    let body = '';
    if (!hasSubs) body = sh(o.body).map(blockHTML).join('');
    else {
      const intro = o.parts[0];
      body = sh(intro.body).map(blockHTML).join('') + o.subs.map((u, n) => `<section class="subt" id="sub-${u.id}"><h2><i>${n + 1}</i>${fmt(u.title)}</h2>${sh(u.body).map(blockHTML).join('')}
        <details class="subn"><summary>✎ Заметки к подтеме${st.notes[o.key + '#' + u.id] ? ' ●' : ''}</summary>${noteBox(o.key + '#' + u.id, 'Заметка к подтеме «' + esc(u.title) + '»…')}</details></section>`).join('');
    }
    return `<article class="fade"><div class="crumbs">${esc(o.s.name)} › ${esc(o.sec.name)}</div><h1>${esc(o.t.title)}</h1>
      <div class="tools"><button class="tb pri" data-act="short">${shortMode ? '⇱ Полный текст' : '✂ Сократить'}</button>
        <button class="tb fav ${fv ? 'on' : ''}" data-act="fav" data-k="${o.key}" aria-label="В избранное">${fv ? '★' : '☆'}</button></div>
      ${hasSubs ? `<div class="chips subnav">${o.subs.map((u, n) => `<button class="chip" data-act="jump" data-id="sub-${u.id}">${n + 1}. ${esc(u.title)}</button>`).join('')}</div>` : ''}
      <div class="seg">${['', 'review', 'done'].map(v => `<button class="${s === v ? 'on s-' + (v || 'none') : ''}" data-act="status" data-k="${o.key}" data-v="${v}">${STL[v]}</button>`).join('')}</div>
      ${shortMode ? `<div class="meter">Режим «Кратко»: сохранено ${pct}% текста (определения, правила, формулы, списки)<i class="bar"><u style="width:${pct}%"></u></i></div>` : ''}
      <div class="body">${body}</div>
      <button class="tb" style="margin-top:12px" data-act="copyall">⧉ Скопировать тезисы</button>
      <div class="sec">${hasSubs ? 'Общая заметка по теме' : 'Моя заметка'}</div>
      ${noteBox(o.key, 'Запишите, что нужно повторить…')}
      <div class="pn">${prev ? `<a href="#/t/${prev.s.id}/${prev.t.id}${f}"><small>← Назад</small>${esc(prev.t.title)}</a>` : '<span style="flex:1"></span>'}${next ? `<a href="#/t/${next.s.id}/${next.t.id}${f}"><small>Далее →</small>${esc(next.t.title)}</a>` : '<span style="flex:1"></span>'}</div></article>`;
  }

  function vSearch() {
    return `<div class="fade"><div class="sbox"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
      <input id="q" type="search" placeholder="Тема, формула, термин…" value="${esc(lastQ)}" autocomplete="off"></div>
      <div class="chips"><button class="chip ${searchMode === 'all' ? 'on' : ''}" data-act="smode" data-m="all">Везде</button><button class="chip ${searchMode === 'f' ? 'on' : ''}" data-act="smode" data-m="f">Только формулы</button></div>
      <div class="chips"><button class="chip ${!searchSubj ? 'on' : ''}" data-act="sscope" data-s="">Все предметы</button>${EXN.subjects.map(s => `<button class="chip ${searchSubj === s.id ? 'on' : ''}" data-act="sscope" data-s="${s.id}">${esc(s.name)}</button>`).join('')}</div>
      <div id="res"></div></div>`;
  }
  const hlRe = terms => new RegExp('(' + terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/е/g, '[её]')).join('|') + ')', 'gi');
  function runSearch() {
    const res = $('#res'); if (!res) return;
    const terms = norm(lastQ).split(/\s+/).filter(Boolean);
    if (!terms.length) { res.innerHTML = '<div class="empty">Ищите по темам, формулам и определениям. Выберите предмет выше, чтобы искать только в нём. Горячая клавиша — «/».</div>'; return; }
    const out = [];
    for (const o of idx) {
      if (searchSubj && o.s.id !== searchSubj) continue;
      const pool = searchMode === 'f' ? o.nb.filter(b => b.t === 'f') : o.nb;
      if (searchMode === 'f') { if (!terms.every(w => pool.some(b => b.n.includes(w)))) continue; }
      else if (!terms.every(w => o.all.includes(w))) continue;
      let sc = 0;
      terms.forEach(w => { if (o.nt.includes(w)) sc += 5; if (o.nb.some(b => b.t === 'f' && b.n.includes(w))) sc += 3; sc += 1; });
      const hit = pool.find(b => b.n.includes(terms[0])) || pool[0];
      let snip = '';
      if (hit) { const at = Math.max(0, hit.n.indexOf(terms[0]) - 40); snip = hit.raw.slice(at, at + 130); }
      out.push({ o, sc, snip });
    }
    out.sort((a, b) => b.sc - a.sc);
    const re = hlRe(terms);
    res.innerHTML = out.length ? out.slice(0, 40).map(r => `<a class="res" data-act="hit" href="#/t/${r.o.s.id}/${r.o.t.id}?f=search"><small>${esc(r.o.s.name)} · ${esc(r.o.sec.name)}</small><b>${esc(r.o.t.title).replace(re, '<mark>$1</mark>')}</b>${r.snip ? `<p>${esc(r.snip).replace(re, '<mark>$1</mark>')}</p>` : ''}</a>`).join('') : '<div class="empty">Ничего не найдено. Попробуйте другое слово.</div>';
  }

  function vFav() {
    const favs = st.favs.map(k => byKey[k]).filter(Boolean);
    const rev = idx.filter(o => stOf(o.key) === 'review');
    const noted = [...new Set(Object.keys(st.notes).filter(k => st.notes[k]).map(k => k.split('#')[0]))].filter(k => byKey[k]).map(k => byKey[k]);
    return `<div class="fade"><div class="pagehead"><span class="ic">⭐</span><div><h2>Избранное и повторение</h2><small>сложные темы, заметки, что повторить</small></div></div>
      <div class="sec">Избранное</div>
      ${favs.length ? `<div class="list">${favs.map(o => rowHTML(o, 'fav')).join('')}</div>` : '<div class="empty">Нажмите ☆ у темы, чтобы сохранить её здесь.</div>'}
      <div class="sec">На повторение</div>
      ${rev.length ? `<div class="list">${rev.map(o => rowHTML(o, 'fav')).join('')}</div>` : '<div class="empty">Темы со статусом «Повторить» появятся здесь.</div>'}
      ${noted.length ? `<div class="sec">Темы с заметками</div><div class="list">${noted.map(o => `<a class="res" href="#/t/${o.s.id}/${o.t.id}?f=fav"><small>${esc(o.s.name)}</small><b>${esc(o.t.title)}</b><p>${esc((st.notes[o.key] || Object.keys(st.notes).filter(k => k.startsWith(o.key + '#') && st.notes[k]).map(k => st.notes[k])[0] || '').slice(0, 90))}</p></a>`).join('')}</div>` : ''}</div>`;
  }

  /* ---------- вкладка «Тесты» ---------- */
  let TS = null; // текущий тест
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const qCount = list => list.reduce((n, o) => n + o.qs.length, 0);
  function vTests(sid, mode) {
    if (!sid) {
      return `<div class="fade"><div class="pagehead"><span class="ic">📝</span><div><h2>Тесты</h2><small>выберите предмет, затем тему или подтему</small></div></div>
        <div class="tbtn"><a class="tb pri" href="#/err">🔁 Работа над ошибками (${errList('all').length})</a></div>
        <div class="grid">${EXN.subjects.map(s => `<a class="card" style="--h:${s.hue}" href="#/tests/${s.id}"><span class="ic">${s.icon}</span><b>${esc(s.name)}</b><small>${qCount(s._all)} вопросов · ${s._all.length} тем</small></a>`).join('')}</div></div>`;
    }
    if (sid === 'all' && mode === 'run') return vTestRun({ id: 'all' });
    const s = subjById(sid); if (!s) return vTests();
    if (mode === 'run') return vTestRun(s);
    return `<div class="fade"><div class="pagehead"><span class="ic">${s.icon}</span><div style="flex:1"><h2>Тесты: ${esc(s.name)}</h2><small>${qCount(s._all)} вопросов</small></div></div>
      <div class="tbtn"><button class="tb pri" data-act="tstart" data-s="${s.id}" data-sc="all">Весь предмет · 15 случайных</button></div>
      ${s.sections.map(sec => `<div class="sec">${esc(sec.name)}</div>
        <div class="list"><div class="row"><span class="stt s-none"></span><a href="#" data-act="tstart" data-s="${s.id}" data-sc="sec:${sec.id}"><b>Весь раздел</b><small>${qCount(sec._all)} вопросов</small></a></div>
        ${sec._all.filter(o => o.qs.length).map(o => { const q = st.quiz[o.key]; return `<div class="row"><span class="stt s-none"></span><a href="#" data-act="tstart" data-s="${s.id}" data-sc="t:${o.t.id}">${esc(o.t.title)}<small>${o.qs.length} вопр.${q ? ' · лучший ' + q.s + '/' + q.n : ''}</small></a></div>` + o.subs.filter(u => u.qs.length).map(u => `<div class="row subrow"><span class="stt s-none"></span><a href="#" data-act="tstart" data-s="${s.id}" data-sc="u:${o.t.id}#${u.id}">↳ ${esc(u.title)}<small>${u.qs.length} вопр.</small></a></div>`).join(''); }).join('')}</div>`).join('')}</div>`;
  }
  function startTest(sid, sc) {
    if (sc === 'err') { const qs0 = shuffle(errList(sid).map(x => ({ o: x.o, b: x.b }))).slice(0, 20); if (!qs0.length) { toast('Ошибок нет — отлично!'); return; } TS = { sid, sc, qs: qs0, i: 0, ans: [], pick: null }; go('#/tests/' + sid + '/run'); return; }
    const s = subjById(sid); let pool;
    if (sc === 'all') pool = s._all;
    else if (sc.startsWith('sec:')) pool = (s.sections.find(x => x.id === sc.slice(4)) || { _all: [] })._all;
    else if (sc.startsWith('u:')) { const [tid, uid] = sc.slice(2).split('#'); const o = s._all.find(x => x.t.id === tid); pool = o ? [{ ...o, qs: (o.subs.find(u => u.id === uid) || { qs: [] }).qs, __o: o }] : []; }
    else pool = s._all.filter(o => o.t.id === sc.slice(2));
    let qs = []; pool.forEach(o => o.qs.forEach(b => qs.push({ o: o.__o || o, b })));
    if (sc === 'all' || sc.startsWith('sec:')) qs = shuffle(qs).slice(0, sc === 'all' ? 15 : 20);
    if (!qs.length) { toast('В этой теме пока нет вопросов'); return; }
    TS = { sid, sc, qs, i: 0, ans: [], pick: null };
    go('#/tests/' + sid + '/run');
  }
  function vTestRun(s) {
    if (!TS || TS.sid !== s.id) return vTests(s.id);
    const n = TS.qs.length;
    if (TS.i >= n) {
      const wrong = TS.qs.map((q, i) => ({ q, a: TS.ans[i] })).filter(x => x.a !== x.q.b.a);
      const sc = n - wrong.length;
      return `<div class="fade"><div class="pagehead"><span class="ic">🏁</span><div><h2>Результат: ${sc} из ${n}</h2><small>${Math.round(sc / n * 100)}% верно</small></div></div>
        <i class="bar big"><u style="width:${Math.round(sc / n * 100)}%"></u></i>
        ${wrong.length ? `<div class="sec">Разбор ошибок</div>` + wrong.map(x => `<div class="qq"><div class="qt">${fmt(x.q.b.q)}</div><div class="qe b"><b>Ваш ответ:</b> ${fmt(x.q.b.o[x.a])}</div><div class="qe g"><b>Верно:</b> ${fmt(x.q.b.o[x.q.b.a])}. ${fmt(x.q.b.why)}</div><a class="tl" href="#/t/${x.q.o.s.id}/${x.q.o.t.id}?f=tests">Повторить тему «${esc(x.q.o.t.title)}»</a></div>`).join('') : '<div class="empty">Без ошибок. Отличная работа!</div>'}
        <div class="tbtn"><button class="tb pri" data-act="tstart" data-s="${s.id}" data-sc="${TS.sc}">Пройти заново</button><button class="tb" data-act="tback" data-s="${s.id}">К темам</button></div></div>`;
    }
    const cur = TS.qs[TS.i], b = cur.b, ch = TS.pick;
    return `<div class="fade"><div class="tprog">Вопрос ${TS.i + 1} из ${n}<i class="bar"><u style="width:${Math.round(TS.i / n * 100)}%"></u></i></div>
      <div class="qq"><small class="qth">${esc(cur.o.t.title)}</small><div class="qt">${fmt(b.q)}</div>
      ${b.o.map((t, j) => { let c = 'qo'; if (ch != null) c += j === b.a ? ' ok' : j === ch ? ' bad' : ' dim'; return `<button class="${c}" data-act="tans" data-o="${j}"${ch != null ? ' disabled' : ''}>${fmt(t)}</button>`; }).join('')}
      ${ch != null ? `<div class="qe ${ch === b.a ? 'g' : 'b'}"><b>${ch === b.a ? 'Верно.' : 'Неверно.'}</b> ${fmt(b.why)}</div>` : ''}</div>
      ${ch != null ? `<div class="tbtn"><button class="tb pri" data-act="tnext">${TS.i + 1 < n ? 'Дальше' : 'Результат'}</button></div>` : ''}</div>`;
  }
  function finishTest() {
    const n = TS.qs.length, sc = TS.qs.filter((q, i) => TS.ans[i] === q.b.a).length;
    if (TS.sc.startsWith('t:')) {
      const o = TS.qs[0].o, best = st.quiz[o.key];
      if (!best || sc >= best.s) { st.quiz[o.key] = { s: sc, n }; save(); }
    }
  }

  /* ---------- план до ЕГЭ, ошибки, статистика ---------- */
  const pad2 = n => String(n).padStart(2, '0');
  const dstr = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  const todayS = () => dstr(new Date());
  const dayNum = x => { const [y, m, d] = x.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
  const daysTo = x => dayNum(x) - dayNum(todayS());
  const plural = (n, a, b, c) => { const m = n % 100, k = n % 10; return (m > 10 && m < 20) ? c : k === 1 ? a : (k > 1 && k < 5) ? b : c; };
  const bumpAct = k => { const d = todayS(); const a = st.act[d] || (st.act[d] = { n: 0, r: 0, s: 0 }); a[k] = (a[k] || 0) + 1; };
  const qid = (o, b) => o.key + '#' + o.qs.indexOf(b);
  function logAns(o, b, ok) {
    const ts = st.tstat[o.key] || (st.tstat[o.key] = { n: 0, r: 0 }); ts.n++; if (ok) ts.r++;
    bumpAct('n'); if (ok) bumpAct('r');
    const id = qid(o, b);
    if (ok) delete st.wrong[id]; else { const w = st.wrong[id] || { c: 0 }; w.c++; w.t = Date.now(); st.wrong[id] = w; }
    save();
  }
  function errList(sid) {
    const r = [];
    Object.keys(st.wrong).forEach(id => {
      const [k, i] = id.split('#'), o = byKey[k]; if (!o) return; const b = o.qs[Number(i)]; if (!b) return;
      if (sid && sid !== 'all' && o.s.id !== sid) return;
      r.push({ id, o, b, c: st.wrong[id].c, t: st.wrong[id].t });
    });
    return r.sort((a, b) => b.t - a.t);
  }
  const actOn = d => { const a = st.act[d]; return a && ((a.n || 0) + (a.s || 0)) > 0; };
  function streak() { const d = new Date(); let n = 0; if (!actOn(dstr(d))) d.setDate(d.getDate() - 1); while (actOn(dstr(d))) { n++; d.setDate(d.getDate() - 1); } return n; }
  function accTotal() { let n = 0, r = 0; Object.values(st.tstat).forEach(x => { n += x.n; r += x.r; }); return { n, r, p: n ? Math.round(r / n * 100) : 0 }; }

  function planInfo(s) {
    const dt = st.plan.dates[s.id]; if (!dt) return null;
    const days = daysTo(dt), rem = s._all.filter(o => stOf(o.key) !== 'done');
    const reserve = days >= 14 ? 4 : days >= 7 ? 2 : 0, studyDays = days > reserve ? days - reserve : Math.max(1, days);
    const per = days > 0 && rem.length ? Math.ceil(rem.length / studyDays) : 0;
    return { s, dt, days, rem, reserve, studyDays, per, final: days > 0 && reserve > 0 && days <= reserve };
  }
  const planSubjects = () => EXN.subjects.map(planInfo).filter(x => x && x.days >= 0);
  function ensureToday() {
    const sig = JSON.stringify(st.plan.dates), t = todayS();
    if (st.today && st.today.d === t && st.today.sig === sig) return st.today;
    const items = [], infos = planSubjects().filter(x => x.days > 0);
    infos.forEach(x => x.rem.slice(0, x.per).forEach(o => items.push({ k: o.key, kind: 'new' })));
    const ids = new Set(infos.map(x => x.s.id));
    idx.filter(o => ids.has(o.s.id) && stOf(o.key) === 'review').slice(0, 3).forEach(o => items.push({ k: o.key, kind: 'rev' }));
    st.today = { d: t, sig, items }; save(); return st.today;
  }
  function homeTiles() {
    const inf = planSubjects().filter(x => x.days > 0).sort((a, b) => a.days - b.days)[0];
    const err = errList('all').length, acc = accTotal(), sk = streak();
    return `<div class="mtiles">
      <a class="mt" href="#/plan"><b>📅</b><span>План до ЕГЭ</span><small>${inf ? esc(inf.s.name) + ': ' + inf.days + ' ' + plural(inf.days, 'день', 'дня', 'дней') : 'задать даты экзаменов'}</small></a>
      <a class="mt" href="#/err"><b>🔁</b><span>Ошибки</span><small>${err ? err + ' ' + plural(err, 'вопрос', 'вопроса', 'вопросов') : 'пока нет'}</small></a>
      <a class="mt" href="#/stats"><b>📈</b><span>Статистика</span><small>${acc.n ? 'точность ' + acc.p + '%' : 'пока пусто'}${sk > 1 ? ' · 🔥' + sk : ''}</small></a></div>`;
  }
  function vPlan() {
    const infos = planSubjects(), any = infos.length;
    const dates = `<div class="sec">Даты экзаменов</div><div class="list">${EXN.subjects.map(s => { const dt = st.plan.dates[s.id], dd = dt ? daysTo(dt) : null; return `<div class="row prow"><span class="pic">${s.icon}</span><div style="flex:1"><b>${esc(s.name)}</b><small>${dt ? (dd > 0 ? 'через ' + dd + ' ' + plural(dd, 'день', 'дня', 'дней') : dd === 0 ? 'экзамен сегодня' : 'дата прошла') : 'не готовлюсь / дата не выбрана'}</small></div><input class="pdate" type="date" data-plan="${s.id}" value="${dt || ''}" aria-label="Дата экзамена: ${esc(s.name)}">${dt ? `<button class="st" data-act="plandel" data-s="${s.id}" aria-label="Убрать">✕</button>` : ''}</div>`; }).join('')}</div>`;
    let today = '';
    if (any) {
      const T = ensureToday(), done = T.items.filter(i => stOf(i.k) === 'done').length;
      const sums = infos.map(x => x.days === 0 ? `<div class="psum"><b>${esc(x.s.name)}</b>: экзамен сегодня — удачи!</div>` : `<div class="psum"><b>${esc(x.s.name)}</b>: ${x.final ? 'финальное повторение · ' : ''}осталось ${x.rem.length} ${plural(x.rem.length, 'тема', 'темы', 'тем')}, ${x.days} ${plural(x.days, 'день', 'дня', 'дней')} → ${x.per ? 'по ' + x.per + ' в день' : 'всё изучено — повторяйте и решайте тесты'}${x.per > 4 ? '<span class="pwarn"> · много в день: отметьте уже знакомые темы «Изучено» или сдвиньте дату</span>' : ''}</div>`).join('');
      today = `<div class="sec">Сегодня · ${done} из ${T.items.length}</div>
        ${T.items.length ? `<i class="bar big"><u style="width:${Math.round(done / T.items.length * 100)}%"></u></i><div class="list">${T.items.map(i => { const o = byKey[i.k]; if (!o) return ''; const dn = stOf(i.k) === 'done'; return `<div class="row"><button class="stt s-${dn ? 'done' : 'none'}" data-act="pdone" data-k="${i.k}" aria-label="Отметить изученной">${dn ? '✓' : ''}</button><a href="#/t/${o.s.id}/${o.t.id}?f=plan">${esc(o.t.title)}<small>${esc(o.s.name)} · ${i.kind === 'new' ? 'новая тема' : 'повторить'}</small></a></div>`; }).join('')}</div>` : '<p class="about">На сегодня тем нет: всё изучено или экзамены уже прошли.</p>'}
        <div class="tbtn"><button class="tb" data-act="plangen">Пересобрать план на сегодня</button></div>
        <div class="sec">Расчёт по предметам</div>${sums}`;
    }
    const ne = errList('all').length;
    return `<div class="fade"><div class="pagehead"><span class="ic">📅</span><div><h2>План до ЕГЭ</h2><small>укажите даты экзаменов — получите план на каждый день</small></div></div>
      ${any ? '' : '<p class="about">Выберите дату экзамена хотя бы по одному предмету. Приложение разделит ещё не изученные темы по дням, оставит запас на повторение и покажет задачи на сегодня.</p>'}
      ${today}${dates}
      ${ne ? `<div class="tbtn"><a class="tb" href="#/err">🔁 Работа над ошибками (${ne})</a></div>` : ''}
      <p class="note">Темы, которые вы отметили «Изучено», в план не попадают. Даты и расписание сверяйте с официальным расписанием ЕГЭ.</p></div>`;
  }
  function vErr() {
    const all = errList('all');
    const head = `<div class="pagehead"><span class="ic">🔁</span><div><h2>Работа над ошибками</h2><small>вопросы, на которые вы отвечали неверно</small></div></div>`;
    if (!all.length) return `<div class="fade">${head}<p class="about">Пока ошибок нет. Если вы ошибётесь в тесте, вопрос появится здесь, а после верного ответа исчезнет из списка.</p></div>`;
    const by = {}; all.forEach(x => (by[x.o.s.id] = by[x.o.s.id] || []).push(x));
    return `<div class="fade">${head}<div class="tbtn"><button class="tb pri" data-act="tstart" data-s="all" data-sc="err">Повторить все ошибки (${Math.min(all.length, 20)} из ${all.length})</button></div>
      ${EXN.subjects.filter(s => by[s.id]).map(s => `<div class="sec">${s.icon} ${esc(s.name)} · ${by[s.id].length}</div><div class="tbtn"><button class="tb" data-act="tstart" data-s="${s.id}" data-sc="err">Повторить: ${esc(s.name)}</button></div>
        ${by[s.id].slice(0, 12).map(x => `<div class="qq"><small class="qth">${esc(x.o.t.title)} · ошибок: ${x.c}</small><div class="qt">${fmt(x.b.q)}</div><div class="qe g"><b>Верно:</b> ${fmt(x.b.o[x.b.a])}</div><div class="qe">${fmt(x.b.why)}</div>
        <div class="fsr"><a class="tb" href="#/t/${x.o.s.id}/${x.o.t.id}?f=err">Открыть тему</a><button class="tb" data-act="errdel" data-id="${esc(x.id)}">Убрать</button></div></div>`).join('')}${by[s.id].length > 12 ? `<p class="about">…и ещё ${by[s.id].length - 12}. Они появятся в тесте на повторение.</p>` : ''}`).join('')}</div>`;
  }
  function vStats() {
    const all = progress(idx), acc = accTotal(), sk = streak();
    const days = []; for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = dstr(d), a = st.act[k] || {}; days.push({ k, d: d.getDate(), v: (a.n || 0) + (a.s || 0), n: a.n || 0, s: a.s || 0 }); }
    const mx = Math.max(5, ...days.map(x => x.v)), week = days.slice(7).reduce((n, x) => n + x.v, 0);
    const bySub = {}; Object.keys(st.tstat).forEach(k => { const o = byKey[k]; if (!o) return; const b = bySub[o.s.id] || (bySub[o.s.id] = { n: 0, r: 0 }); b.n += st.tstat[k].n; b.r += st.tstat[k].r; });
    const weak = Object.keys(st.tstat).map(k => ({ k, o: byKey[k], n: st.tstat[k].n, r: st.tstat[k].r })).filter(x => x.o && x.n >= 3 && x.r / x.n < 0.8).sort((a, b) => a.r / a.n - b.r / b.n).slice(0, 8);
    const ne = errList('all').length;
    return `<div class="fade"><div class="pagehead"><span class="ic">📈</span><div><h2>Статистика</h2><small>ваш прогресс на этом устройстве</small></div></div>
      <div class="sgrid"><div class="sc"><b>${all.p}%</b><small>тем изучено (${all.d} из ${all.n})</small></div><div class="sc"><b>${acc.n ? acc.p + '%' : '—'}</b><small>верных ответов (${acc.r} из ${acc.n})</small></div><div class="sc"><b>${sk}</b><small>${plural(sk, 'день', 'дня', 'дней')} подряд</small></div><div class="sc"><b>${week}</b><small>действий за 7 дней</small></div></div>
      <div class="sec">Активность за 14 дней</div><div class="sbars">${days.map((x, i) => `<div class="sb${i === 13 ? ' now' : ''}" title="${x.k}: ответов ${x.n}, тем отмечено ${x.s}"><u style="height:${Math.round(x.v / mx * 100)}%"></u><span>${x.d}</span></div>`).join('')}</div><small class="about">Действие — ответ на вопрос или отметка темы «Изучено».</small>
      <div class="sec">По предметам</div><div class="list">${EXN.subjects.map(s => { const pr = progress(s._all), b = bySub[s.id], ap = b ? Math.round(b.r / b.n * 100) : null; return `<a class="row srow" href="#/s/${s.id}"><span class="pic">${s.icon}</span><div style="flex:1"><b>${esc(s.name)}</b><small>изучено ${pr.d} из ${pr.n}${pr.r ? ' · повторить ' + pr.r : ''}${b ? ' · ответов ' + b.n + ', верно ' + ap + '%' : ' · тестов не было'}</small><i class="bar"><u style="width:${pr.p}%"></u></i></div></a>`; }).join('')}</div>
      <div class="sec">Слабые темы</div>${weak.length ? `<div class="list">${weak.map(x => `<div class="row"><span class="stt s-none"></span><a href="#/t/${x.o.s.id}/${x.o.t.id}?f=stats">${esc(x.o.t.title)}<small>${esc(x.o.s.name)} · верно ${Math.round(x.r / x.n * 100)}% (${x.r} из ${x.n})</small></a></div>`).join('')}</div>` : '<p class="about">Слабых тем пока не видно: нужно хотя бы 3 ответа по теме и точность ниже 80%.</p>'}
      ${ne ? `<div class="tbtn"><a class="tb pri" href="#/err">🔁 Работа над ошибками (${ne})</a></div>` : ''}</div>`;
  }
  document.addEventListener('change', e => {
    const t = e.target; if (!t || !t.dataset || !t.dataset.plan) return;
    if (t.value) st.plan.dates[t.dataset.plan] = t.value; else delete st.plan.dates[t.dataset.plan];
    st.today = null; save(); render(true);
  });

  /* ---------- фотографии к заметкам (IndexedDB) ---------- */
  const IDB = {
    db: null,
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((res, rej) => {
        if (!window.indexedDB) return rej(new Error('no idb'));
        const r = indexedDB.open('examnote', 1);
        r.onupgradeneeded = () => { const d = r.result; const os = d.createObjectStore('photos', { keyPath: 'id', autoIncrement: true }); os.createIndex('k', 'k'); };
        r.onsuccess = () => { this.db = r.result; res(this.db); };
        r.onerror = () => rej(r.error);
      });
    },
    tx(mode, fn) { return this.open().then(d => new Promise((res, rej) => { const t = d.transaction('photos', mode); const out = fn(t.objectStore('photos')); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); })); },
    add(k, blob) { return this.tx('readwrite', os => os.add({ k, blob, at: Date.now() })); },
    list(k) { return this.open().then(d => new Promise((res, rej) => { const q = d.transaction('photos').objectStore('photos').index('k').getAll(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); })); },
    del(id) { return this.tx('readwrite', os => os.delete(id)); }
  };
  function shrink(file) {
    return new Promise((res, rej) => {
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => {
        const m = 1280, k = Math.min(1, m / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(b => b ? res(b) : rej(new Error('blob')), 'image/jpeg', 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); };
      img.src = u;
    });
  }
  let phUrls = [];
  function loadPhotos() {
    phUrls.forEach(u => URL.revokeObjectURL(u)); phUrls = [];
    document.querySelectorAll('.ph[data-k]').forEach(box => {
      const k = box.dataset.k;
      IDB.list(k).then(list => {
        if (!box.isConnected) return;
        box.innerHTML = list.map(o => { const u = URL.createObjectURL(o.blob); phUrls.push(u); return `<div class="phi"><img src="${u}" alt="Фото к заметке" data-act="phview"><button data-act="phdel" data-id="${o.id}" aria-label="Удалить фото">×</button></div>`; }).join('');
      }).catch(() => { box.innerHTML = '<small class="about">Фото недоступны в этом браузере.</small>'; });
    });
  }

  /* ---------- настройки и установка ---------- */
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (parse().p[0] === 'set') render(true); });
  window.addEventListener('appinstalled', () => { installEvt = null; toast('Приложение установлено'); });
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;

  function vSet() {
    const th = [['warm', 'Тёплая', '#FFE3C2'], ['light', 'Светлая', '#F5F6F8'], ['dark', 'Тёмная', '#262019']];
    const all = progress(idx);
    return `<div class="fade"><div class="pagehead"><span class="ic">⚙️</span><div><h2>Настройки</h2><small>всё хранится на этом устройстве</small></div></div>
      <div class="set"><h3>Тема</h3><div class="themes">${th.map(t => `<button class="th ${st.theme === t[0] ? 'on' : ''}" data-act="theme" data-v="${t[0]}"><i style="background:${t[2]}"></i>${t[1]}</button>`).join('')}</div></div>
      <div class="set"><h3>Размер текста: ${st.fs}px</h3><div class="fsr"><button class="tb" data-act="fs" data-v="-1">A−</button><button class="tb" data-act="fs" data-v="1">A+</button></div></div>
      <div class="set"><div class="sw"><span>Открывать конспекты сразу в кратком виде</span><button class="${st.defShort ? 'on' : ''}" data-act="defshort" aria-label="Переключить"></button></div></div>
      <div class="set"><h3>Установка на телефон</h3>
        ${standalone() ? '<p class="about">Приложение запущено как установленное: адресной строки нет, офлайн-режим работает.</p>' : installEvt ? '<button class="tb pri" data-act="install">⬇ Установить приложение</button><p class="about">Появится значок на главном экране, откроется без адресной строки и будет работать офлайн.</p>' : '<p class="about">Chrome и Яндекс Браузер: меню ⋮ → «Установить приложение» или «Добавить на главный экран». Safari на iPhone: «Поделиться» → «На экран Домой».</p>'}</div>
      <div class="set"><h3>Прогресс</h3><p class="about">Изучено ${all.d} из ${all.n} тем (${all.p}%), на повторении ${all.r}. В избранном: ${st.favs.length}.</p>
        <div class="fsr"><button class="tb" data-act="export">Копировать резервную копию</button><button class="tb" data-act="import">Восстановить</button></div>
        <div class="fsr" style="margin-top:8px"><button class="tb danger" data-act="reset">Сбросить прогресс</button></div></div>
      <p class="about" style="text-align:center">ExamNote · версия 3</p></div>`;
  }

  /* ---------- отрисовка ---------- */
  function hlWalk(root, terms) {
    const re = hlRe(terms);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentNode.closest('button,textarea,script') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(n => {
      re.lastIndex = 0;
      if (!re.test(n.nodeValue)) return;
      const sp = document.createElement('span');
      sp.innerHTML = esc(n.nodeValue).replace(re, '<mark>$1</mark>');
      n.parentNode.replaceChild(sp, n);
    });
    const m = root.querySelector('mark'); if (m) m.scrollIntoView({ block: 'center' });
  }

  function render(keep) {
    const { p, from } = parse(), r = p[0];
    let html, title = 'ExamNote', tab = 'subj', back = '';
    const s = subjById(p[1]);
    if (r === 'search') { tab = 'search'; title = 'Поиск'; html = vSearch(); }
    else if (r === 'fav') { tab = 'fav'; title = 'Избранное'; html = vFav(); }
    else if (r === 'm' && s) { title = s.id === 'hist' ? 'Карты' : s.id === 'bio' ? '3D-модели' : '3D-макеты'; back = '#/s/' + s.id; html = vModels(s); }
    else if (r === 'k' && s) { title = 'Химия: таблицы'; back = '#/s/' + s.id; html = '<div class="fade"><div class="pagehead"><span class="ic">🧪</span><div><h2>Химия: таблицы</h2><small>Менделеев, растворимость, ряд напряжений, качественные реакции</small></div></div><div id="kview"></div></div>'; }
    else if (r === 'e' && s) { title = 'Английский: таблицы'; back = '#/s/' + s.id; html = '<div class="fade"><div class="pagehead"><span class="ic">📊</span><div><h2>Английский: таблицы</h2><small>времена, пассив, условные, косвенная речь, глаголы</small></div></div><div id="eview"></div></div>'; }
    else if (r === 'p' && s) { title = 'Физика: модели'; back = '#/s/' + s.id; html = '<div class="fade"><div class="pagehead"><span class="ic">⚛️</span><div><h2>Модели и симуляции</h2><small>меняйте параметры — формулы и ответ пересчитываются</small></div></div><div id="pview"></div></div>'; }
    else if (r === 'i' && s) { title = 'Информатика: инструменты'; back = '#/s/' + s.id; html = '<div class="fade"><div class="pagehead"><span class="ic">💻</span><div><h2>Информатика: инструменты</h2><small>Python-редактор, системы счисления, таблицы истинности</small></div></div><div id="iview"></div></div>'; }
    else if (r === 'r' && s) { title = 'Русский: тренажёры'; back = '#/s/' + s.id; html = '<div class="fade"><div class="pagehead"><span class="ic">📖</span><div><h2>Русский: тренажёры</h2><small>ударения (задание 4), паронимы (задание 5), словарь</small></div></div><div id="rview"></div></div>'; }
    else if (r === 'l' && s) { title = 'Литература: инструменты'; back = '#/s/' + s.id; html = '<div class="fade"><div class="pagehead"><span class="ic">📚</span><div><h2>Литература</h2><small>хронология произведений и тренажёр «автор — книга — герой — эпоха»</small></div></div><div id="lview"></div></div>'; }
    else if (r === 'o' && s) { title = 'Обществознание: таблицы'; back = '#/s/' + s.id; html = '<div class="fade"><div class="pagehead"><span class="ic">⚖️</span><div><h2>Обществознание</h2><small>сравнительные таблицы и тренажёр на классификацию понятий</small></div></div><div id="oview"></div></div>'; }
    else if (r === 'w' && s) { title = p[2] === 'phys' ? 'Физическая карта' : 'Политическая карта'; back = '#/s/' + s.id; html = `<div class="fade"><div class="pagehead"><span class="ic">${p[2] === 'phys' ? '⛰' : '🌍'}</span><div><h2>${title}</h2><small>${p[2] === 'phys' ? 'горы, реки, моря, озёра: нажмите или найдите' : 'страны и города: нажмите или найдите'}</small></div></div><div id="wview"></div></div>`; }
    else if (r === 'g' && s) { title = 'Графики'; back = '#/s/' + s.id; html = '<div id="gview"></div>'; }
    else if (r === 'plan') { title = 'План до ЕГЭ'; back = '#/'; html = vPlan(); }
    else if (r === 'err') { title = 'Работа над ошибками'; back = '#/'; html = vErr(); }
    else if (r === 'stats') { title = 'Статистика'; back = '#/'; html = vStats(); }
    else if (r === 'tests') { tab = 'tests'; title = 'Тесты'; back = p[1] ? (p[2] === 'run' ? '#/tests/' + p[1] : '#/tests') : ''; html = vTests(p[1], p[2]); }
    else if (r === 'set') { tab = 'set'; title = 'Настройки'; html = vSet(); }
    else if (r === 's' && s) { title = s.name; back = '#/'; html = vSubject(s, p[2]); }
    else if (r === 'c' && s) { title = 'Шпаргалка'; back = '#/s/' + s.id; html = vCheat(s); }
    else if (r === 't' && s && byKey[p[1] + '/' + p[2]]) {
      const o = byKey[p[1] + '/' + p[2]];
      title = s.name; tab = from === 'search' ? 'search' : from === 'fav' ? 'fav' : from === 'tests' ? 'tests' : 'subj';
      back = from === 'search' || from === 'fav' || from === 'tests' || from === 'plan' || from === 'err' || from === 'stats' ? '#/' + from : from.startsWith('c-') ? '#/c/' + from.slice(2) : `#/s/${s.id}/${o.sec.id}`;
      html = vTopic(o, from);
    } else { html = vHome(); }
    if (r !== 't') { curKey = ''; if (r !== 'search') hlTerms = null; }
    const y = window.scrollY;
    view.innerHTML = html;
    $('#ttl').textContent = title;
    const b = $('#back'); b.hidden = !back; b.dataset.to = back;
    document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
    if (r === 'm' && $('#mview')) mountModel($('#mview'), $('#mview').dataset.m);
    if (r === 'p' && EXN.phys && $('#pview')) EXN.phys.mount($('#pview'), p[2] === 'phys' ? p[3] : p[2]);
    if (r === 'i' && EXN.inf && $('#iview')) EXN.inf.mount($('#iview'), p[2]);
    if (r === 'r' && EXN.rus && $('#rview')) EXN.rus.mount($('#rview'), p[2]);
    if (r === 'l' && EXN.lit && $('#lview')) EXN.lit.mount($('#lview'), p[2]);
    if (r === 'o' && EXN.soc && $('#oview')) EXN.soc.mount($('#oview'), p[2]);
    if (r === 'k' && EXN.chem && $('#kview')) EXN.chem.mount($('#kview'), p[2]);
    if (r === 'e' && EXN.eng && $('#eview')) EXN.eng.mount($('#eview'), p[2]);
    if (r === 'w' && EXN.world && $('#wview')) EXN.world.mount($('#wview'), p[2]);
    if (r === 'g' && EXN.graphs && $('#gview')) EXN.graphs.mount($('#gview'));
    if (r === 'search') {
      const q = $('#q'); runSearch();
      q.addEventListener('input', () => { lastQ = q.value; runSearch(); });
    }
    if (r === 't') loadPhotos();
    if (r === 't') document.querySelectorAll('.m3[data-m]').forEach(el => mountModel(el, el.dataset.m));
    if (r === 't' && hlTerms) { hlWalk(view.querySelector('.body'), hlTerms); hlTerms = null; }
    else window.scrollTo(0, keep ? y : 0);
  }

  /* ---------- события ---------- */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    if (el.tagName === 'A' && el.getAttribute('href') === '#') e.preventDefault();
    const a = el.dataset.act, d = el.dataset;
    if (a === 'hit') { hlTerms = norm(lastQ).split(/\s+/).filter(Boolean); return; }
    if (a === 'back') { go(d.to || '#/'); return; }
    if (a === 'mdl') { if (EXN.maps && EXN.maps.has(d.id)) curMap = d.id; else if (BIO_ORDER.includes(d.id)) curBio = d.id; else curModel = d.id; render(true); return; }
    if (a === 'jump') { const t = document.getElementById(d.id); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (a === 'ssubj') { searchSubj = d.s; lastQ = ''; go('#/search'); return; }
    if (a === 'sscope') { searchSubj = d.s; render(true); return; }
    if (a === 'tstart') { startTest(d.s, d.sc); return; }
    if (a === 'tback') { go('#/tests/' + d.s); return; }
    if (a === 'tans') { if (TS && TS.pick == null) { TS.pick = Number(d.o); TS.ans[TS.i] = TS.pick; const q0 = TS.qs[TS.i]; logAns(q0.o, q0.b, TS.pick === q0.b.a); render(true); } return; }
    if (a === 'tnext') { TS.i++; TS.pick = null; if (TS.i >= TS.qs.length) finishTest(); render(false); return; }
    if (a === 'phdel') { if (confirm('Удалить фото?')) IDB.del(Number(d.id)).then(() => loadPhotos()); return; }
    if (a === 'phview') {
      const o = document.createElement('div'); o.className = 'lb'; o.innerHTML = '<img src="' + el.src + '" alt="">';
      o.addEventListener('click', () => o.remove()); document.body.appendChild(o); return;
    }
    if (a === 'sec') { go(`#/s/${d.s}/${d.sec}`); return; }
    if (a === 'copy') { copy(d.t); return; }
    if (a === 'smode') { searchMode = d.m; render(true); return; }
    if (a === 'cmode') { cheatMode = d.m; render(true); return; }
    if (a === 'short') { shortMode = !shortMode; render(true); return; }
    if (a === 'fav') { toggle(st.favs, d.k); save(); toast(st.favs.includes(d.k) ? 'Добавлено в избранное' : 'Убрано из избранного'); render(true); return; }
    if (a === 'status') { if (d.v) st.status[d.k] = d.v; else delete st.status[d.k]; if (d.v === 'done') bumpAct('s'); save(); render(true); return; }
    if (a === 'pdone') { if (stOf(d.k) === 'done') delete st.status[d.k]; else { st.status[d.k] = 'done'; bumpAct('s'); } save(); render(true); return; }
    if (a === 'plandel') { delete st.plan.dates[d.s]; st.today = null; save(); render(true); return; }
    if (a === 'plangen') { st.today = null; save(); toast('План на сегодня пересобран'); render(true); return; }
    if (a === 'errdel') { delete st.wrong[d.id]; save(); render(true); return; }
    if (a === 'cycle') { const n = { '': 'review', review: 'done', done: '' }[stOf(d.k)]; if (n) st.status[d.k] = n; else delete st.status[d.k]; if (n === 'done') bumpAct('s'); save(); toast(STL[n]); render(true); return; }
    if (a === 'copyall') {
      const o = byKey[curKey]; if (!o) return;
      const lines = [o.t.title];
      shorten(o.body).blocks.forEach(b => lines.push(b.t === 'l' ? b.x.map(i => '• ' + toPlain(i)).join('\n') : (b.t === 'f' ? toPlain(b.x) + (b.c ? ' (' + b.c + ')' : '') : toPlain(b.x))));
      copy(lines.join('\n')); return;
    }
    if (a === 'theme') { st.theme = d.v; save(); applyTheme(); render(true); return; }
    if (a === 'hdrtheme') { const o = ['warm', 'light', 'dark']; st.theme = o[(o.indexOf(st.theme) + 1) % 3]; save(); applyTheme(); render(true); return; }
    if (a === 'fs') { st.fs = Math.max(14, Math.min(24, st.fs + Number(d.v))); save(); applyTheme(); render(true); return; }
    if (a === 'defshort') { st.defShort = !st.defShort; save(); render(true); return; }
    if (a === 'install') { if (installEvt) { installEvt.prompt(); installEvt.userChoice.finally(() => { installEvt = null; render(true); }); } return; }
    if (a === 'export') { copy(JSON.stringify({ favs: st.favs, status: st.status, notes: st.notes, quiz: st.quiz, plan: st.plan, tstat: st.tstat, act: st.act, wrong: st.wrong })); return; }
    if (a === 'import') {
      const t = prompt('Вставьте резервную копию, скопированную ранее:');
      if (!t) return;
      try {
        const o = JSON.parse(t);
        ['favs', 'status', 'notes', 'quiz', 'plan', 'tstat', 'act', 'wrong'].forEach(k => { if (o[k]) st[k] = o[k]; });
        save(); toast('Прогресс восстановлен'); render(true);
      } catch (err) { toast('Не удалось прочитать копию'); }
      return;
    }
    if (a === 'reset') { if (confirm('Сбросить статусы тем, результаты тестов, статистику и список ошибок?')) { st.status = {}; st.quiz = {}; st.tstat = {}; st.act = {}; st.wrong = {}; st.today = null; save(); render(true); } }
  });
  view.addEventListener('change', e => {
    if (!e.target.classList.contains('phin')) return;
    const k = e.target.dataset.k, files = Array.from(e.target.files || []);
    Promise.all(files.map(f => shrink(f).then(b => IDB.add(k, b)))).then(() => { toast('Фото добавлено'); loadPhotos(); }).catch(() => toast('Не удалось сохранить фото'));
    e.target.value = '';
  });
  view.addEventListener('input', e => {
    if (e.target.id === 'ssq') {
      const sj = subjById(e.target.dataset.s), terms = norm(e.target.value).split(' ').filter(Boolean), box = $('#sres'), chap = $('#schap');
      if (!sj || !box || !chap) return;
      if (!terms.length) { box.hidden = true; chap.hidden = false; return; }
      const hits = sj._all.filter(o => terms.every(w => o.all.includes(w)))
        .map(o => ({ o, sc: terms.reduce((n, w) => n + (o.nt.includes(w) ? 5 : 0), 0) })).sort((a, b) => b.sc - a.sc).slice(0, 40);
      box.hidden = false; chap.hidden = true;
      box.innerHTML = hits.length ? `<div class="secmeta">Найдено тем: ${hits.length}</div><div class="list">${hits.map(x => rowHTML(x.o, '', true)).join('')}</div>` : '<div class="empty">В этом предмете ничего не найдено.</div>';
      return;
    }
    if (e.target.classList.contains('nt')) { st.notes[e.target.dataset.k] = e.target.value; save(); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); go('#/search'); setTimeout(() => { const q = $('#q'); if (q) q.focus(); }, 60); }
  });
  window.addEventListener('hashchange', () => render(false));

  /* ---------- заставка ---------- */
  const sp = $('#splash'); let spDone = false;
  function hideSplash() { if (spDone || !sp) return; spDone = true; sp.classList.add('hide'); setTimeout(() => sp.remove(), 600); }
  if (sp) {
    sp.addEventListener('click', hideSplash);
    setTimeout(hideSplash, window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 500 : 1700);
  }

  render(false);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('service-worker.js').catch(() => {});
})();
