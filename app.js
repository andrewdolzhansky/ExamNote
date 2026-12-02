/* ExamNote — логика приложения (Vanilla JS, без внешних библиотек). */
(function () {
  'use strict';
  const EXN = (window.EXN = window.EXN || { subjects: [] });

  /* ---------- форматирование формул ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const RE = [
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
  const textOf = b => (b.t === 'l' ? b.x.join('; ') : b.x);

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
  const KEEP = { h: 1, d: 1, r: 1, f: 1, l: 1, c: 1 };
  function shorten(blocks) {
    let total = 0, kept = 0;
    const out = [];
    blocks.forEach(b => {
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
  const KEY = 'examnote.v2';
  const DEF = { theme: 'warm', fs: 17, favs: [], done: [], notes: {}, defShort: false, last: '' };
  const st = Object.assign({}, DEF);
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ignore */ }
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
    s.sections.forEach(sec => sec.topics.forEach(t => {
      const o = { key: s.id + '/' + t.id, s, sec, t };
      o.nb = t.blocks.map(b => { const raw = toPlain(textOf(b) + (b.c ? ' ' + b.c : '')); return { t: b.t, raw, n: norm(raw) }; });
      o.nt = norm(t.title + ' ' + (t.tags || ''));
      o.all = o.nt + ' ' + o.nb.map(b => b.n).join(' ');
      idx.push(o); byKey[o.key] = o; s._all.push(o);
    }));
  });
  const subjById = id => EXN.subjects.find(s => s.id === id);
  const progress = list => { const d = list.filter(o => st.done.includes(o.key)).length; return { d, n: list.length, p: list.length ? Math.round(d / list.length * 100) : 0 }; };
  const toggle = (arr, k) => { const i = arr.indexOf(k); if (i < 0) arr.push(k); else arr.splice(i, 1); };

  /* ---------- утилиты ---------- */
  let toastT;
  function toast(m) {
    const t = $('#toast'); t.textContent = m; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1400);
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
      case 'w': return `<div class="box err"><b>Частая ошибка</b><span>${fmt(b.x)}</span></div>`;
      case 'l': return `<ul>${b.x.map(i => `<li>${fmt(i)}</li>`).join('')}</ul>`;
      case 'f': return `<div class="fm"><div class="fx"><span class="ft">${fmt(b.x)}</span>${b.c ? `<small>${fmt(b.c)}</small>` : ''}</div><button class="cp" data-act="copy" data-t="${esc(toPlain(b.x))}" aria-label="Копировать формулу">⧉</button></div>`;
      case 'c': return `<div class="code"><button class="cp" data-act="copy" data-t="${esc(b.x)}" aria-label="Копировать код">⧉</button><pre><code>${esc(b.x)}</code></pre></div>`;
    }
    return '';
  }

  /* ---------- маршруты ---------- */
  let shortMode = false, curKey = '', hlTerms = null, lastQ = '', searchMode = 'all';
  function parse() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, q] = raw.split('?');
    return { p: path.split('/').map(decodeURIComponent), from: (q || '').replace('f=', '') };
  }
  const go = h => { location.hash = h; };

  function vHome() {
    const all = progress(idx);
    const last = byKey[st.last];
    return `<div class="fade">
      <section class="hero"><div><h2>Подготовка к ЕГЭ</h2><p>${EXN.subjects.length} предметов · ${idx.length} тем</p></div>
        <div class="ring" style="--p:${all.p}"><span>${all.p}%</span></div></section>
      ${last ? `<a class="cont" href="#/t/${last.s.id}/${last.t.id}"><div style="flex:1"><small>Продолжить</small><b>${esc(last.t.title)}</b></div><i>›</i></a>` : ''}
      <div class="grid">${EXN.subjects.map(s => {
        const pr = progress(s._all);
        return `<a class="card" style="--h:${s.hue}" href="#/s/${s.id}"><span class="ic">${s.icon}</span><b>${esc(s.name)}</b><small>${pr.n} тем · изучено ${pr.d}</small><i class="bar"><u style="width:${pr.p}%"></u></i></a>`;
      }).join('')}</div>
      <p class="note">Номера заданий, объёмы и баллы сверяйте со спецификацией ФИПИ (fipi.ru) на текущий год.</p></div>`;
  }

  function rowHTML(o, from) {
    const dn = st.done.includes(o.key), fv = st.favs.includes(o.key);
    return `<div class="row"><button class="chk ${dn ? 'on' : ''}" data-act="done" data-k="${o.key}" aria-label="Отметить изученным">✓</button>
      <a href="#/t/${o.s.id}/${o.t.id}${from ? '?f=' + from : ''}">${esc(o.t.title)}${from ? `<small>${esc(o.s.name)} · ${esc(o.sec.name)}</small>` : ''}</a>
      <button class="st ${fv ? 'on' : ''}" data-act="fav" data-k="${o.key}" aria-label="В избранное">${fv ? '★' : '☆'}</button></div>`;
  }

  function vSubject(s, secId) {
    const sec = s.sections.find(x => x.id === secId) || s.sections[0];
    const pr = progress(s._all);
    return `<div class="fade"><div class="pagehead"><span class="ic">${s.icon}</span><div><h2>${esc(s.name)}</h2><small>изучено ${pr.d} из ${pr.n}</small></div></div>
      <div class="chips">${s.sections.map(x => `<button class="chip ${x.id === sec.id ? 'on' : ''}" data-act="sec" data-s="${s.id}" data-sec="${x.id}">${esc(x.name)}</button>`).join('')}</div>
      <div class="list">${sec.topics.map(t => rowHTML(byKey[s.id + '/' + t.id])).join('')}</div></div>`;
  }

  function vTopic(o, from) {
    if (curKey !== o.key) { curKey = o.key; shortMode = !!st.defShort; }
    st.last = o.key; save();
    const blocks = shortMode ? shorten(o.t.blocks) : { blocks: o.t.blocks, pct: 100 };
    const dn = st.done.includes(o.key), fv = st.favs.includes(o.key);
    const list = o.s._all, i = list.indexOf(o);
    const prev = list[i - 1], next = list[i + 1];
    const f = from ? '?f=' + from : '';
    return `<article class="fade"><div class="crumbs">${esc(o.s.name)} › ${esc(o.sec.name)}</div><h1>${esc(o.t.title)}</h1>
      <div class="tools"><button class="tb pri" data-act="short">${shortMode ? '⇱ Полный текст' : '✂ Сократить'}</button>
        <button class="tb fav ${fv ? 'on' : ''}" data-act="fav" data-k="${o.key}" aria-label="В избранное">${fv ? '★' : '☆'}</button>
        <button class="tb ${dn ? 'on' : ''}" data-act="done" data-k="${o.key}">${dn ? '✓ Изучено' : '○ Изучено'}</button></div>
      ${shortMode ? `<div class="meter">Сохранено ${blocks.pct}% текста: определения, правила, формулы и главные тезисы<i class="bar"><u style="width:${blocks.pct}%"></u></i></div>` : ''}
      <div class="body">${blocks.blocks.map(blockHTML).join('')}</div>
      <button class="tb" style="margin-top:12px" data-act="copyall">⧉ Скопировать тезисы</button>
      <div class="sec">Моя заметка</div>
      <textarea class="nt" data-k="${o.key}" placeholder="Запишите, что нужно повторить…">${esc(st.notes[o.key] || '')}</textarea>
      <div class="pn">${prev ? `<a href="#/t/${prev.s.id}/${prev.t.id}${f}"><small>← Назад</small>${esc(prev.t.title)}</a>` : '<span style="flex:1"></span>'}${next ? `<a href="#/t/${next.s.id}/${next.t.id}${f}"><small>Далее →</small>${esc(next.t.title)}</a>` : '<span style="flex:1"></span>'}</div></article>`;
  }

  function vSearch() {
    return `<div class="fade"><div class="sbox"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
      <input id="q" type="search" placeholder="Тема, формула, термин…" value="${esc(lastQ)}" autocomplete="off"></div>
      <div class="chips"><button class="chip ${searchMode === 'all' ? 'on' : ''}" data-act="smode" data-m="all">Везде</button><button class="chip ${searchMode === 'f' ? 'on' : ''}" data-act="smode" data-m="f">Только формулы</button></div>
      <div id="res"></div></div>`;
  }
  const hlRe = terms => new RegExp('(' + terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/е/g, '[её]')).join('|') + ')', 'gi');
  function runSearch() {
    const res = $('#res'); if (!res) return;
    const terms = norm(lastQ).split(/\s+/).filter(Boolean);
    if (!terms.length) { res.innerHTML = '<div class="empty">Ищите по всем предметам: названия тем, формулы, определения. Горячая клавиша — «/».</div>'; return; }
    const out = [];
    for (const o of idx) {
      const pool = searchMode === 'f' ? o.nb.filter(b => b.t === 'f') : o.nb;
      if (searchMode === 'f') { if (!terms.every(w => pool.some(b => b.n.includes(w)))) continue; }
      else if (!terms.every(w => o.all.includes(w))) continue;
      let sc = 0;
      terms.forEach(w => { if (o.nt.includes(w)) sc += 5; if (o.nb.some(b => b.t === 'f' && b.n.includes(w))) sc += 3; sc += 1; });
      const hit = pool.find(b => b.n.includes(terms[0])) || pool[0];
      let snip = '';
      if (hit) {
        const at = Math.max(0, hit.n.indexOf(terms[0]) - 40);
        snip = hit.raw.slice(at, at + 130);
      }
      out.push({ o, sc, snip });
    }
    out.sort((a, b) => b.sc - a.sc);
    const re = hlRe(terms);
    res.innerHTML = out.length ? out.slice(0, 40).map(r => `<a class="res" data-act="hit" href="#/t/${r.o.s.id}/${r.o.t.id}?f=search"><small>${esc(r.o.s.name)} · ${esc(r.o.sec.name)}</small><b>${esc(r.o.t.title).replace(re, '<mark>$1</mark>')}</b>${r.snip ? `<p>${esc(r.snip).replace(re, '<mark>$1</mark>')}</p>` : ''}</a>`).join('') : '<div class="empty">Ничего не найдено. Попробуйте другое слово.</div>';
  }

  function vFav() {
    const favs = st.favs.map(k => byKey[k]).filter(Boolean);
    const noted = Object.keys(st.notes).filter(k => st.notes[k] && byKey[k]).map(k => byKey[k]);
    return `<div class="fade"><div class="pagehead"><span class="ic">⭐</span><div><h2>Избранное</h2><small>сложные темы и заметки</small></div></div>
      ${favs.length ? `<div class="list">${favs.map(o => rowHTML(o, 'fav')).join('')}</div>` : '<div class="empty">Нажмите ☆ у темы, чтобы сохранить её здесь.</div>'}
      ${noted.length ? `<div class="sec">Темы с заметками</div><div class="list">${noted.map(o => `<a class="res" href="#/t/${o.s.id}/${o.t.id}?f=fav"><b>${esc(o.t.title)}</b><p>${esc(st.notes[o.key].slice(0, 90))}</p></a>`).join('')}</div>` : ''}</div>`;
  }

  function vSet() {
    const th = [['warm', 'Тёплая', '#FFE3C2'], ['light', 'Светлая', '#F5F6F8'], ['dark', 'Тёмная', '#262019']];
    const all = progress(idx);
    return `<div class="fade"><div class="pagehead"><span class="ic">⚙️</span><div><h2>Настройки</h2><small>всё хранится на этом устройстве</small></div></div>
      <div class="set"><h3>Тема</h3><div class="themes">${th.map(t => `<button class="th ${st.theme === t[0] ? 'on' : ''}" data-act="theme" data-v="${t[0]}"><i style="background:${t[2]}"></i>${t[1]}</button>`).join('')}</div></div>
      <div class="set"><h3>Размер текста: ${st.fs}px</h3><div class="fsr"><button class="tb" data-act="fs" data-v="-1">A−</button><button class="tb" data-act="fs" data-v="1">A+</button></div></div>
      <div class="set"><div class="sw"><span>Открывать конспекты сразу в кратком виде</span><button class="${st.defShort ? 'on' : ''}" data-act="defshort" aria-label="Переключить"></button></div></div>
      <div class="set"><h3>Прогресс</h3><p class="about">Изучено ${all.d} из ${all.n} тем (${all.p}%). В избранном: ${st.favs.length}.</p><button class="tb danger" data-act="reset">Сбросить прогресс</button></div>
      <p class="about" style="text-align:center">ExamNote · версия 2</p></div>`;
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
    else if (r === 'set') { tab = 'set'; title = 'Настройки'; html = vSet(); }
    else if (r === 's' && s) { title = s.name; back = '#/'; html = vSubject(s, p[2]); }
    else if (r === 't' && s && byKey[p[1] + '/' + p[2]]) {
      const o = byKey[p[1] + '/' + p[2]];
      title = s.name; tab = from === 'search' ? 'search' : from === 'fav' ? 'fav' : 'subj';
      back = from ? '#/' + from : `#/s/${s.id}/${o.sec.id}`;
      html = vTopic(o, from);
    } else { html = vHome(); }
    if (r !== 't') { curKey = ''; if (r !== 'search') hlTerms = null; }
    const y = window.scrollY;
    view.innerHTML = html;
    $('#ttl').textContent = title;
    const b = $('#back'); b.hidden = !back; b.dataset.to = back;
    document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
    if (r === 'search') {
      const q = $('#q'); runSearch();
      q.addEventListener('input', () => { lastQ = q.value; runSearch(); });
    }
    if (r === 't' && hlTerms) { hlWalk(view.querySelector('.body'), hlTerms); hlTerms = null; }
    else window.scrollTo(0, keep ? y : 0);
  }

  /* ---------- события ---------- */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act, d = el.dataset;
    if (a === 'hit') { hlTerms = norm(lastQ).split(/\s+/).filter(Boolean); return; }
    if (a === 'back') { go(d.to || '#/'); return; }
    if (a === 'sec') { go(`#/s/${d.s}/${d.sec}`); return; }
    if (a === 'copy') { copy(d.t); return; }
    if (a === 'smode') { searchMode = d.m; render(true); return; }
    if (a === 'short') { shortMode = !shortMode; render(true); return; }
    if (a === 'fav') { toggle(st.favs, d.k); save(); toast(st.favs.includes(d.k) ? 'Добавлено в избранное' : 'Убрано из избранного'); render(true); return; }
    if (a === 'done') { toggle(st.done, d.k); save(); render(true); return; }
    if (a === 'copyall') {
      const o = byKey[curKey]; if (!o) return;
      const lines = [o.t.title];
      shorten(o.t.blocks).blocks.forEach(b => lines.push(b.t === 'l' ? b.x.map(i => '• ' + toPlain(i)).join('\n') : (b.t === 'f' ? toPlain(b.x) + (b.c ? ' (' + b.c + ')' : '') : toPlain(b.x))));
      copy(lines.join('\n')); return;
    }
    if (a === 'theme') { st.theme = d.v; save(); applyTheme(); render(true); return; }
    if (a === 'hdrtheme') { const o = ['warm', 'light', 'dark']; st.theme = o[(o.indexOf(st.theme) + 1) % 3]; save(); applyTheme(); render(true); return; }
    if (a === 'fs') { st.fs = Math.max(14, Math.min(24, st.fs + Number(d.v))); save(); applyTheme(); render(true); return; }
    if (a === 'defshort') { st.defShort = !st.defShort; save(); render(true); return; }
    if (a === 'reset') { if (confirm('Сбросить отметки «изучено»?')) { st.done = []; save(); render(true); } }
  });
  view.addEventListener('input', e => {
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
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
