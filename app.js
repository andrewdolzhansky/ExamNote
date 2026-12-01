/* ЕГЭ-конспекты. Vanilla JS, без ИИ и внешних зависимостей.
   Всё работает детерминированно в браузере: рендер формул, поиск и сокращение конспекта. */
(function () {
  'use strict';

  var SUBJECTS = (window.EGE && window.EGE.subjects) || [];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var view = $('#view'), side = $('#side'), qInput = $('#q');

  /* ---------- Хранилище настроек ---------- */
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('ege.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('ege.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var state = {
    theme: store.get('theme', 'auto'),
    size: store.get('size', 100),
    mode: store.get('mode', 'full'),
    done: store.get('done', {}),
    q: '', hl: []
  };

  var THEMES = [
    { id: 'auto', name: 'Как в системе', sw: ['#f5f7fb', '#10131b', '#2f5bea'] },
    { id: 'light', name: 'Светлая', sw: ['#f5f7fb', '#fff', '#2f5bea'] },
    { id: 'dark', name: 'Тёмная', sw: ['#10131b', '#181c27', '#6c8cff'] },
    { id: 'study', name: 'Учебная (бумага)', sw: ['#f4efe2', '#fbf8ef', '#0f766e'] },
    { id: 'contrast', name: 'Контрастная', sw: ['#000', '#fff', '#ffe600'] }
  ];
  function applyTheme() {
    var t = state.theme;
    if (t === 'auto') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = t;
    document.documentElement.style.fontSize = state.size + '%';
  }
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener && matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (state.theme === 'auto') applyTheme(); });

  /* ---------- Утилиты ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function norm(s) { return String(s).toLowerCase().replace(/ё/g, 'е'); }

  /* ---------- Рендер формул (мини-язык, без библиотек) ---------- */
  var FN = ['arcsin', 'arccos', 'arctg', 'arcctg', 'sin', 'cos', 'ctg', 'tg', 'log', 'lg', 'ln', 'lim', 'max', 'min', 'mod', 'const'];
  function fx(s) {
    var i = 0, out = '';
    function group() {
      while (s[i] === ' ') i++;
      if (s[i] === '{') {
        var d = 1, j = i + 1;
        while (j < s.length && d) { if (s[j] === '{') d++; else if (s[j] === '}') d--; j++; }
        var g = s.slice(i + 1, j - 1); i = j; return g;
      }
      var c = s[i] || ''; i++; return c;
    }
    while (i < s.length) {
      var c = s[i];
      if (c === '^' || c === '_') {
        i++; var g = group(), tag = c === '^' ? 'sup' : 'sub';
        out += '<' + tag + '>' + fx(g) + '</' + tag + '>'; continue;
      }
      if (/[A-Za-z]/.test(c)) {
        var rest = s.slice(i);
        var kw = /^(frac|sqrt|root|vec)\{/.exec(rest);
        if (kw) {
          i += kw[1].length;
          if (kw[1] === 'frac') { var a = group(), b = group(); out += '<span class="frac"><span class="num">' + fx(a) + '</span><span class="den">' + fx(b) + '</span></span>'; }
          else if (kw[1] === 'sqrt') { var r = group(); out += '<span class="rad">√<span class="rad-in">' + fx(r) + '</span></span>'; }
          else if (kw[1] === 'root') { var n = group(), r2 = group(); out += '<span class="rad"><sup class="rt">' + fx(n) + '</sup>√<span class="rad-in">' + fx(r2) + '</span></span>'; }
          else { var v = group(); out += '<span class="vec">' + fx(v) + '</span>'; }
          continue;
        }
        var f = null;
        for (var k = 0; k < FN.length; k++) if (rest.indexOf(FN[k]) === 0) { f = FN[k]; break; }
        if (f) { out += '<span class="fn">' + f + '</span>'; i += f.length; continue; }
        out += '<i>' + c + '</i>'; i++; continue;
      }
      out += esc(c); i++;
    }
    return out;
  }
  // Текстовая версия формулы (для поиска и сокращения)
  function fxText(s) {
    for (var k = 0; k < 4; k++) {
      s = s.replace(/frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)')
        .replace(/sqrt\{([^{}]*)\}/g, '√($1)')
        .replace(/root\{([^{}]*)\}\{([^{}]*)\}/g, '$1√($2)')
        .replace(/vec\{([^{}]*)\}/g, '$1→');
    }
    return s.replace(/[{}]/g, '');
  }
  // Богатый текст: $формула$, `код`, **жирный**, *курсив*
  function rich(t) {
    return String(t).split(/(\$[^$]+\$|`[^`]+`)/).map(function (p) {
      if (p.length > 2 && p[0] === '$' && p[p.length - 1] === '$') return '<span class="m">' + fx(p.slice(1, -1)) + '</span>';
      if (p.length > 2 && p[0] === '`' && p[p.length - 1] === '`') return '<code>' + esc(p.slice(1, -1)) + '</code>';
      return esc(p).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
    }).join('');
  }
  function plain(t) {
    return String(t).replace(/\$([^$]+)\$/g, function (m, g) { return fxText(g); }).replace(/\*\*/g, '').replace(/[`*]/g, '');
  }

  /* ---------- Блоки конспекта ---------- */
  function blockTexts(b) {
    switch (b[0]) {
      case 'list': return b[1];
      case 'algo': return [b[1]].concat(b[2]);
      case 'ex': return [b[1], b[2]];
      case 'f': return ['$' + b[1] + '$', b[2] || ''];
      case 'rule': return [b[1], b[2] || ''];
      default: return [b[1]];
    }
  }
  function topicParts(t) {
    var out = [];
    t.b.forEach(function (b) { blockTexts(b).forEach(function (x) { if (x) out.push(x); }); });
    return out;
  }
  function blocksLen(blocks) {
    var n = 0;
    blocks.forEach(function (b) { blockTexts(b).forEach(function (x) { n += plain(x).length; }); });
    return n;
  }
  function box(cls, label, inner) { return '<div class="box ' + cls + '"><span class="lbl">' + esc(label) + '</span>' + inner + '</div>'; }
  function renderBlock(b) {
    switch (b[0]) {
      case 'p': return '<p>' + rich(b[1]) + '</p>';
      case 'h': return '<h3>' + rich(b[1]) + '</h3>';
      case 'def': return box('def', 'Определение', '<p>' + rich(b[1]) + '</p>');
      case 'rule': return box('rule', b[2] || 'Правило', '<p>' + rich(b[1]) + '</p>');
      case 'f': return '<div class="formula"><div class="m">' + fx(b[1]) + '</div>' + (b[2] ? '<div class="cap">' + rich(b[2]) + '</div>' : '') + '</div>';
      case 'list': return '<ul>' + b[1].map(function (x) { return '<li>' + rich(x) + '</li>'; }).join('') + '</ul>';
      case 'algo': return box('algo', b[1], '<ol>' + b[2].map(function (x) { return '<li>' + rich(x) + '</li>'; }).join('') + '</ol>');
      case 'ex': return box('ex', 'Пример', '<p>' + rich(b[1]) + '</p><p class="sol"><b>Решение.</b> ' + rich(b[2]) + '</p>');
      case 'trap': return box('trap', 'Частая ошибка', '<p>' + rich(b[1]) + '</p>');
    }
    return '';
  }

  /* ---------- Алгоритмическое сокращение (без ИИ) ---------- */
  // Идея: формулы, определения, правила, шаги алгоритмов сохраняются; обычный текст
  // оценивается по весам слов (частота по теме, слова темы, маркеры «называется/равен/всегда…»,
  // наличие формулы, позиция в абзаце) и отбираются лучшие предложения в исходном порядке.
  var KEY = /называ|определ|равн|всегда|никогда|нельзя|необходим|должн|если|тогда|только|важно|запомн|формул|теорем|свойств|признак|услови|следует|значит|то есть/i;
  function splitSent(t) {
    var out = [], cur = '';
    for (var i = 0; i < t.length; i++) {
      cur += t[i];
      if ('.!?…'.indexOf(t[i]) > -1) {
        var n = t[i + 1];
        if (n !== undefined && /\s/.test(n)) {
          var j = i + 1; while (j < t.length && /\s/.test(t[j])) j++;
          var nx = t[j];
          if (nx === undefined || /[А-ЯЁA-Z$«(\d*]/.test(nx)) { out.push(cur.trim()); cur = ''; i = j - 1; }
        }
      }
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  function stem(w) { return norm(w).slice(0, 5); }
  function wordsOf(t) { return plain(t).match(/[а-яёa-z]{4,}/gi) || []; }
  function topicTF(t) {
    if (t._tf) return t._tf;
    var tf = {};
    topicParts(t).forEach(function (x) { wordsOf(x).forEach(function (w) { var k = stem(w); tf[k] = (tf[k] || 0) + 1; }); });
    wordsOf(t.title).forEach(function (w) { var k = stem(w); tf[k] = (tf[k] || 0) + 4; });
    (t.tags || []).forEach(function (g) { wordsOf(g).forEach(function (w) { var k = stem(w); tf[k] = (tf[k] || 0) + 2; }); });
    t._tf = tf; return tf;
  }
  function scoreS(s, i, tf) {
    var ws = wordsOf(s), sc = 0;
    ws.forEach(function (w) { sc += tf[stem(w)] || 0; });
    sc = sc / Math.sqrt(ws.length + 1);
    if (KEY.test(s)) sc += 3;
    if (s.indexOf('$') > -1) sc += 2;
    if (i === 0) sc += 100;
    return sc;
  }
  function keep(text, ratio, tf, min) {
    var ss = splitSent(text);
    if (ss.length < 2) return text;
    var k = Math.max(min || 1, Math.round(ss.length * ratio));
    if (k >= ss.length) return text;
    var idx = ss.map(function (s, i) { return [i, scoreS(s, i, tf)]; })
      .sort(function (a, b) { return b[1] - a[1]; }).slice(0, k)
      .map(function (x) { return x[0]; }).sort(function (a, b) { return a - b; });
    return idx.map(function (i) { return ss[i]; }).join(' ');
  }
  // Мягкое усечение длинных пунктов в режиме выжимки (формулы не режем)
  function clip(t, n) {
    if (t.length <= n || t.indexOf('$') > -1 || t.indexOf('**') > -1) return t;
    var c = t.slice(0, n), sp = c.lastIndexOf(' ');
    return (sp > n * 0.6 ? c.slice(0, sp) : c).replace(/[,;:\s]+$/, '') + ' …';
  }
  var summCache = {};
  function summarize(t, mode, key) {
    var ck = key + '|' + mode;
    if (summCache[ck]) return summCache[ck];
    var full = blocksLen(t.b) || 1, res;
    if (mode === 'full') res = { blocks: t.b, pct: 100 };
    else {
      var tf = topicTF(t), dig = mode === 'digest', out = [], exSeen = 0, pSeen = 0;
      t.b.forEach(function (b) {
        var k = b[0];
        if (k === 'f' || k === 'h') { out.push(b); return; }
        if (k === 'p') { pSeen++; if (!dig) out.push(['p', keep(b[1], 0.6, tf, 1)]); else if (pSeen === 1 || KEY.test(b[1]) || b[1].indexOf('$') > -1) out.push(['p', keep(b[1], 0, tf, 1)]); return; }
        if (k === 'def') { out.push(dig ? ['def', keep(b[1], 0.4, tf, 1)] : b); return; }
        if (k === 'rule') { out.push(['rule', keep(b[1], dig ? 0.4 : 0.7, tf, 1), b[2]]); return; }
        if (k === 'trap') { out.push(dig ? ['trap', keep(b[1], 0.4, tf, 1)] : b); return; }
        if (k === 'list') { out.push(dig ? ['list', b[1].slice(0, 5).map(function (x) { return clip(keep(x, 0.3, tf, 1), 110); })] : b); return; }
        if (k === 'algo') { out.push(dig ? ['algo', b[1], b[2].map(function (x) { return clip(keep(x, 0.3, tf, 1), 110); })] : b); return; }
        if (k === 'ex') { exSeen++; if (!dig && exSeen === 1) out.push(b); return; }
        out.push(b);
      });
      // убрать «осиротевшие» подзаголовки
      var clean = out.filter(function (b, i) { return !(b[0] === 'h' && (!out[i + 1] || out[i + 1][0] === 'h')); });
      res = { blocks: clean, pct: Math.min(100, Math.max(1, Math.round(blocksLen(clean) / full * 100))) };
    }
    summCache[ck] = res; return res;
  }

  /* ---------- Поисковый индекс ---------- */
  var INDEX = [];
  SUBJECTS.forEach(function (s) {
    s.sections.forEach(function (sec) {
      sec.topics.forEach(function (t) {
        var text = topicParts(t).map(plain).join(' · ');
        var tags = (t.tags || []).join(' ');
        INDEX.push({ s: s, sec: sec, t: t, text: text, tags: tags, ltitle: norm(t.title), ltags: norm(tags), low: norm(t.title + ' ' + tags + ' ' + sec.title + ' ' + text) });
      });
    });
  });
  function tokenRe(tokens) {
    return new RegExp(tokens.map(function (t) { return escRe(t).replace(/[её]/g, '[её]'); }).join('|'), 'gi');
  }
  function markHTML(escaped, tokens) {
    if (!tokens.length) return escaped;
    return escaped.replace(tokenRe(tokens.map(esc)), function (m) { return '<mark>' + m + '</mark>'; });
  }
  function search(q) {
    var tokens = norm(q).split(/\s+/).filter(Boolean), res = [];
    if (!tokens.length) return { tokens: tokens, res: res };
    INDEX.forEach(function (it) {
      var ok = tokens.every(function (t) { return it.low.indexOf(t) > -1; });
      if (!ok) return;
      var sc = 0;
      tokens.forEach(function (t) {
        if (it.ltitle.indexOf(t) > -1) sc += 20;
        if (it.ltags.indexOf(t) > -1) sc += 8;
        var c = it.low.split(t).length - 1; sc += Math.min(c, 10);
      });
      res.push({ it: it, sc: sc });
    });
    res.sort(function (a, b) { return b.sc - a.sc; });
    return { tokens: tokens, res: res };
  }
  function snippet(text, tokens) {
    var re = tokenRe(tokens), m = re.exec(text), idx = m ? m.index : 0;
    var a = Math.max(0, idx - 70), b = Math.min(text.length, idx + 150);
    return (a > 0 ? '… ' : '') + text.slice(a, b) + (b < text.length ? ' …' : '');
  }
  function highlightDom(root, tokens) {
    if (!tokens.length) return;
    var re = tokenRe(tokens), w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), nodes = [];
    while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(function (n) {
      var txt = n.nodeValue; re.lastIndex = 0;
      if (!re.test(txt)) return;
      re.lastIndex = 0;
      var frag = document.createDocumentFragment(), last = 0, m;
      while ((m = re.exec(txt))) {
        if (!m[0].length) { re.lastIndex++; continue; }
        if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
        var mk = document.createElement('mark'); mk.textContent = m[0]; frag.appendChild(mk);
        last = m.index + m[0].length;
      }
      if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
      n.parentNode.replaceChild(frag, n);
    });
  }

  /* ---------- Данные ---------- */
  function getSub(id) { return SUBJECTS.filter(function (s) { return s.id === id; })[0]; }
  function getSec(s, id) { return s && s.sections.filter(function (x) { return x.id === id; })[0]; }
  function getTopic(sec, id) { return sec && sec.topics.filter(function (x) { return x.id === id; })[0]; }
  function tkey(s, sec, t) { return s.id + '/' + sec.id + '/' + t.id; }
  function countTopics(s) { return s.sections.reduce(function (n, x) { return n + x.topics.length; }, 0); }
  function countDone(s) { var n = 0; s.sections.forEach(function (sec) { sec.topics.forEach(function (t) { if (state.done[tkey(s, sec, t)]) n++; }); }); return n; }
  function plural(n, a, b, c) { var m = n % 100, k = n % 10; if (m > 10 && m < 20) return c; if (k === 1) return a; if (k > 1 && k < 5) return b; return c; }
  function crumbs(items) {
    return '<nav class="crumbs">' + items.map(function (x) { return x.href ? '<a href="' + x.href + '">' + esc(x.t) + '</a>' : '<span>' + esc(x.t) + '</span>'; }).join('<i>›</i>') + '</nav>';
  }
  function progress(done, total) { return '<div class="bar"><i style="width:' + (total ? Math.round(done / total * 100) : 0) + '%"></i></div>'; }

  /* ---------- Боковое меню ---------- */
  function renderSide(h) {
    var cur = h[0] === 's' || h[0] === 't' ? h[1] : null, curSec = h[2];
    var html = '<a class="nav-link' + (!h.length ? ' active' : '') + '" href="#/"><span class="nav-ico" style="background:var(--accent)">⌂</span>Главная</a><div class="nav-sep"></div>';
    SUBJECTS.forEach(function (s) {
      html += '<a class="nav-link' + (cur === s.id ? ' active' : '') + '" href="#/s/' + s.id + '"><span class="nav-ico" style="background:' + s.color + '">' + esc(s.icon) + '</span>' + esc(s.title) + '</a>';
      if (cur === s.id) {
        html += '<div class="nav-sub">' + s.sections.map(function (sec) { return '<a class="' + (curSec === sec.id ? 'active' : '') + '" href="#/s/' + s.id + '/' + sec.id + '">' + esc(sec.title) + '</a>'; }).join('') + '</div>';
      }
    });
    html += '<div class="nav-sep"></div><a class="nav-link' + (h[0] === 'settings' ? ' active' : '') + '" href="#/settings"><span class="nav-ico" style="background:#64748b">⚙</span>Настройки</a>';
    side.innerHTML = html;
  }

  /* ---------- Страницы ---------- */
  function pageHome() {
    var total = INDEX.length, done = Object.keys(state.done).filter(function (k) { return state.done[k]; }).length;
    var html = '<h1>Подготовка к ЕГЭ</h1><p class="lead">Конспекты, формулы и алгоритмы решения. Без ИИ и без интернета: поиск, сокращение конспекта и формулы работают прямо в браузере.</p>' +
      '<div class="stats"><span class="chip">Предметов: ' + SUBJECTS.length + '</span><span class="chip">Тем: ' + total + '</span><span class="chip">Изучено: ' + done + '</span></div><div class="grid">';
    SUBJECTS.forEach(function (s) {
      var n = countTopics(s), d = countDone(s);
      html += '<a class="card" href="#/s/' + s.id + '"><div class="ico" style="background:' + s.color + '">' + esc(s.icon) + '</div><h3>' + esc(s.title) + '</h3><p>' + esc(s.desc) + '</p><div class="meta">' + s.sections.length + ' ' + plural(s.sections.length, 'раздел', 'раздела', 'разделов') + ' · ' + n + ' ' + plural(n, 'тема', 'темы', 'тем') + ' · изучено ' + d + '</div>' + progress(d, n) + '</a>';
    });
    view.innerHTML = html + '</div>';
    document.title = 'ЕГЭ-конспекты — подготовка без ИИ';
  }
  function pageSubject(s) {
    var html = crumbs([{ t: 'Главная', href: '#/' }, { t: s.title }]) + '<h1>' + esc(s.title) + '</h1><p class="lead">' + esc(s.desc) + '</p><div class="grid">';
    s.sections.forEach(function (sec) {
      var d = sec.topics.filter(function (t) { return state.done[tkey(s, sec, t)]; }).length;
      html += '<a class="card" href="#/s/' + s.id + '/' + sec.id + '"><h3>' + esc(sec.title) + '</h3><p>' + esc(sec.desc || '') + '</p><div class="meta">' + sec.topics.length + ' ' + plural(sec.topics.length, 'тема', 'темы', 'тем') + ' · изучено ' + d + '</div>' + progress(d, sec.topics.length) + '</a>';
    });
    view.innerHTML = html + '</div>';
    document.title = s.title + ' — ЕГЭ-конспекты';
  }
  function pageSection(s, sec) {
    var html = crumbs([{ t: 'Главная', href: '#/' }, { t: s.title, href: '#/s/' + s.id }, { t: sec.title }]) + '<h1>' + esc(sec.title) + '</h1><p class="lead">' + esc(sec.desc || '') + '</p><div class="list">';
    sec.topics.forEach(function (t) {
      var on = state.done[tkey(s, sec, t)];
      html += '<a class="row" href="#/t/' + s.id + '/' + sec.id + '/' + t.id + '"><span class="check' + (on ? ' on' : '') + '">' + (on ? '✓' : '') + '</span><span class="t"><b>' + esc(t.title) + '</b><span class="tags">' + (t.stub ? '<span class="chip warn">заготовка</span>' : '') + (t.tags || []).slice(0, 4).map(function (g) { return '<span class="chip">' + esc(g) + '</span>'; }).join('') + '</span></span></a>';
    });
    view.innerHTML = html + '</div>';
    document.title = sec.title + ' — ' + s.title;
  }
  function modeLabel(m) { return m === 'full' ? 'Полный конспект' : m === 'short' ? 'Кратко' : 'Выжимка'; }
  function pageTopic(s, sec, t, keepScroll) {
    var key = tkey(s, sec, t), mode = state.mode, sm = summarize(t, mode, key);
    var idx = sec.topics.indexOf(t), prev = sec.topics[idx - 1], next = sec.topics[idx + 1];
    var btn = mode === 'full' ? 'Сократить' : mode === 'short' ? 'Сократить ещё' : 'Полный конспект';
    var on = state.done[key];
    var html = crumbs([{ t: 'Главная', href: '#/' }, { t: s.title, href: '#/s/' + s.id }, { t: sec.title, href: '#/s/' + s.id + '/' + sec.id }, { t: t.title }]) +
      '<h1>' + esc(t.title) + '</h1><div class="tags">' + (t.tags || []).map(function (g) { return '<span class="chip">' + esc(g) + '</span>'; }).join(' ') + (t.stub ? ' <span class="chip warn">заготовка</span>' : '') + '</div>' +
      '<div class="toolbar"><button class="btn" data-act="shrink">' + btn + '</button>' +
      '<div class="seg" role="group" aria-label="Режим">' + ['full', 'short', 'digest'].map(function (m) { return '<button data-mode="' + m + '" class="' + (m === mode ? 'on' : '') + '">' + modeLabel(m) + '</button>'; }).join('') + '</div>' +
      '<div class="indicator" title="Доля сохранённого текста"><span>' + (mode === 'full' ? 'Весь текст · 100%' : (mode === 'digest' ? 'Режим выжимки · ' : 'Кратко · ') + 'оставлено ' + sm.pct + '%') + '</span><div class="bar"><i style="width:' + sm.pct + '%"></i></div></div></div>' +
      (t.stub ? '<div class="stub-note">Эта тема — заготовка для расширения. Дополните её в файле data/' + esc(s.id) + '.js.</div>' : '') +
      '<article class="article">' + sm.blocks.map(renderBlock).join('') + '</article>' +
      '<div style="margin-top:1.4rem"><button class="btn' + (on ? ' ghost' : '') + '" data-act="done">' + (on ? '✓ Изучено (снять отметку)' : 'Отметить как изученное') + '</button>' +
      (state.hl.length ? ' <button class="btn ghost" data-act="nohl">Убрать подсветку</button>' : '') + '</div>' +
      '<div class="pager">' + (prev ? '<a class="btn ghost" href="#/t/' + s.id + '/' + sec.id + '/' + prev.id + '">← ' + esc(prev.title) + '</a>' : '<span></span>') + (next ? '<a class="btn ghost" href="#/t/' + s.id + '/' + sec.id + '/' + next.id + '">' + esc(next.title) + ' →</a>' : '') + '</div>';
    view.innerHTML = html;
    if (state.hl.length) highlightDom($('.article', view), state.hl);
    document.title = t.title + ' — ' + s.title;
    if (!keepScroll) window.scrollTo(0, 0);
    view._topic = [s, sec, t];
  }
  function pageSettings() {
    var html = '<h1>Настройки</h1>' + crumbs([{ t: 'Главная', href: '#/' }, { t: 'Настройки' }]) +
      '<h2>Тема оформления</h2><div class="opts">' + THEMES.map(function (t) {
        return '<button class="opt' + (state.theme === t.id ? ' on' : '') + '" data-theme="' + t.id + '"><b>' + t.name + '</b><div class="swatch">' + t.sw.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</div></button>';
      }).join('') + '</div>' +
      '<h2>Размер текста: <span id="sz">' + state.size + '%</span></h2><input type="range" id="size" min="85" max="140" step="5" value="' + state.size + '">' +
      '<h2>Режим конспекта по умолчанию</h2><div class="seg">' + ['full', 'short', 'digest'].map(function (m) { return '<button data-defmode="' + m + '" class="' + (state.mode === m ? 'on' : '') + '">' + modeLabel(m) + '</button>'; }).join('') + '</div>' +
      '<h2>Данные</h2><p class="lead">Настройки и отметки «изучено» хранятся только в вашем браузере (localStorage).</p><button class="btn ghost" data-act="reset">Сбросить прогресс</button>';
    view.innerHTML = html; document.title = 'Настройки — ЕГЭ-конспекты';
  }
  function pageNotFound() { view.innerHTML = '<div class="empty"><h1>Страница не найдена</h1><a class="btn" href="#/">На главную</a></div>'; }

  /* ---------- Результаты поиска ---------- */
  function pageSearch() {
    var r = search(state.q), shown = r.res.slice(0, 60);
    var html = '<h1>Поиск: «' + esc(state.q) + '»</h1><p class="lead">' + (r.res.length ? 'Найдено ' + r.res.length + ' ' + plural(r.res.length, 'тема', 'темы', 'тем') + (r.res.length > 60 ? ' (показаны первые 60)' : '') : 'Ничего не найдено. Попробуйте другое слово или часть слова.') + '</p>';
    shown.forEach(function (x) {
      var it = x.it;
      html += '<a class="res" href="#/t/' + it.s.id + '/' + it.sec.id + '/' + it.t.id + '" data-hl="1"><div class="path">' + esc(it.s.title) + ' › ' + esc(it.sec.title) + '</div><b>' + markHTML(esc(it.t.title), r.tokens) + '</b><div class="snip">' + markHTML(esc(snippet(it.text, r.tokens)), r.tokens) + '</div></a>';
    });
    view.innerHTML = html;
  }

  /* ---------- Маршрутизация ---------- */
  function route(keepScroll) {
    var h = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    renderSide(h);
    document.body.classList.remove('nav-open');
    if (!h.length) pageHome();
    else if (h[0] === 'settings') pageSettings();
    else if (h[0] === 's' || h[0] === 't') {
      var s = getSub(h[1]), sec = getSec(s, h[2]);
      if (!s) return pageNotFound();
      if (h[0] === 's' && !h[2]) pageSubject(s);
      else if (h[0] === 's') sec ? pageSection(s, sec) : pageNotFound();
      else { var t = getTopic(sec, h[3]); t ? pageTopic(s, sec, t, keepScroll) : pageNotFound(); }
    } else pageNotFound();
    if (!keepScroll && h[0] !== 't') window.scrollTo(0, 0);
  }
  function clearSearch() { state.q = ''; qInput.value = ''; }

  window.addEventListener('hashchange', function () { if (state.q) clearSearch(); route(); });

  qInput.addEventListener('input', function () {
    state.q = qInput.value;
    state.hl = norm(state.q).split(/\s+/).filter(Boolean);
    if (state.q.trim()) { pageSearch(); document.body.classList.remove('nav-open'); }
    else { state.hl = []; route(true); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== qInput && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); qInput.focus(); }
    else if (e.key === 'Escape' && state.q) { clearSearch(); state.hl = []; route(true); qInput.blur(); }
  });

  /* ---------- События интерфейса ---------- */
  $('#burger').addEventListener('click', function () { document.body.classList.toggle('nav-open'); });
  $('#backdrop').addEventListener('click', function () { document.body.classList.remove('nav-open'); });
  side.addEventListener('click', function (e) { if (e.target.closest('a')) document.body.classList.remove('nav-open'); });

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (a && state.q) {
      var keepHl = a.hasAttribute('data-hl');
      var same = a.getAttribute('href') === location.hash;
      if (!keepHl) state.hl = [];
      clearSearch();
      if (same) route();
    } else if (a && !a.hasAttribute('data-hl') && !a.classList.contains('btn')) {
      // переход по обычным ссылкам сбрасывает подсветку
      if (a.closest('#side') || a.closest('.card') || a.closest('.crumbs')) state.hl = [];
    }
  });

  view.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act],[data-mode],[data-theme],[data-defmode]');
    if (!el) return;
    var tp = view._topic;
    if (el.dataset.mode) { state.mode = el.dataset.mode; store.set('mode', state.mode); pageTopic(tp[0], tp[1], tp[2], true); return; }
    if (el.dataset.theme) { state.theme = el.dataset.theme; store.set('theme', state.theme); applyTheme(); pageSettings(); return; }
    if (el.dataset.defmode) { state.mode = el.dataset.defmode; store.set('mode', state.mode); pageSettings(); return; }
    var act = el.dataset.act;
    if (act === 'shrink') { state.mode = state.mode === 'full' ? 'short' : state.mode === 'short' ? 'digest' : 'full'; store.set('mode', state.mode); pageTopic(tp[0], tp[1], tp[2], true); }
    else if (act === 'done') { var k = tkey(tp[0], tp[1], tp[2]); state.done[k] = !state.done[k]; store.set('done', state.done); pageTopic(tp[0], tp[1], tp[2], true); }
    else if (act === 'nohl') { state.hl = []; pageTopic(tp[0], tp[1], tp[2], true); }
    else if (act === 'reset') { if (confirm('Сбросить все отметки «изучено»?')) { state.done = {}; store.set('done', {}); pageSettings(); } }
  });
  view.addEventListener('input', function (e) {
    if (e.target.id === 'size') { state.size = +e.target.value; store.set('size', state.size); $('#sz').textContent = state.size + '%'; applyTheme(); }
  });

  /* ---------- Старт ---------- */
  applyTheme();
  route();
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  window.__ege = { fx: fx, rich: rich, plain: plain, summarize: summarize, search: search, subjects: SUBJECTS }; // для отладки/тестов
})();
