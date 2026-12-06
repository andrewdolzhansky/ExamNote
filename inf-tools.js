/* ExamNote — информатика: Python-редактор, системы счисления, таблицы истинности. */
(function () {
  'use strict';
  const EXN = window.EXN = window.EXN || {};
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const TABS = [['py', '🐍 Python'], ['num', '🔢 Системы счисления'], ['tt', '⚖ Таблицы истинности']];
  const EX = [
    ['Привет и сумма', 'a = int(input())\nb = int(input())\nprint("Сумма:", a + b)\n', '3\n4'],
    ['Делители числа', 'n = 36\nd = [i for i in range(1, n + 1) if n % i == 0]\nprint(d)\nprint("количество:", len(d))\n', ''],
    ['Простые числа (ЕГЭ 12–25)', 'def prime(n):\n    if n < 2:\n        return False\n    for i in range(2, int(n ** 0.5) + 1):\n        if n % i == 0:\n            return False\n    return True\n\nprint([x for x in range(2, 50) if prime(x)])\n', ''],
    ['Перебор: таблица истинности (ЕГЭ 2)', 'from itertools import product\n\nfor x, y, z in product([0, 1], repeat=3):\n    f = (x <= y) and (not z or y)\n    print(x, y, z, int(f))\n', ''],
    ['Системы счисления', 'n = 2025\nprint(bin(n), oct(n), hex(n))\nprint(int("11111101001", 2), int("7E9", 16))\n\ndef to_base(n, b):\n    s = ""\n    while n > 0:\n        s = "0123456789ABCDEF"[n % b] + s\n        n //= b\n    return s\n\nprint(to_base(2025, 5))\n', ''],
    ['Рекурсия с кэшем (ЕГЭ 16)', 'from functools import lru_cache\n\n@lru_cache(None)\ndef F(n):\n    if n <= 2:\n        return 1\n    return F(n - 1) + F(n - 2) * 2\n\nprint(F(30))\n', ''],
    ['Строки и подсчёт (ЕГЭ 24)', 's = "AABBBCAAAD"\nbest = cur = 1\nfor i in range(1, len(s)):\n    if s[i] == s[i - 1]:\n        cur += 1\n    else:\n        cur = 1\n    best = max(best, cur)\nprint("самая длинная цепочка:", best)\n', ''],
    ['НОД и НОК', 'def gcd(a, b):\n    while b:\n        a, b = b, a % b\n    return a\n\na, b = 84, 36\nprint("НОД =", gcd(a, b), " НОК =", a * b // gcd(a, b))\n', ''],
    ['Пример с ошибкой', 'nums = [4, 8, 15, 16, 23]\ntotal = 0\nfor i in range(len(nums) + 1):\n    total += nums[i]\nprint(total)\n', '']
  ];

  function py(el) {
    el.innerHTML = `<div class="ipy">
      <div class="ipr"><select class="psel" id="pyex">${EX.map((e, i) => `<option value="${i}">${esc(e[0])}</option>`).join('')}</select>
      <button class="chip on" id="pyrun">▶ Запустить</button></div>
      <div class="pyed"><pre class="pyg" id="pyg">1</pre><textarea id="pycode" class="pycode" wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"></textarea></div>
      <div class="pyq"><span>Ввод (по строке на каждый input()):</span><textarea id="pyin" class="pyin" spellcheck="false" rows="2"></textarea></div>
      <div class="pyout" id="pyout"><small>Нажмите «Запустить» — здесь появится вывод программы. При ошибке покажу строку и объясню, в чём дело.</small></div>
      <div class="pynote">Поддерживается: переменные, int/float/str/list/tuple/dict/set, if/for/while, def и lambda, срезы, f-строки, генераторы списков, try/except, модули math, itertools, functools.lru_cache, random.</div></div>`;
    const code = el.querySelector('#pycode'), inp = el.querySelector('#pyin'), out = el.querySelector('#pyout');
    const gut = el.querySelector('#pyg'); let errLine = 0;
    const drawG = () => { const n = code.value.split('\n').length; let h = ''; for (let i = 1; i <= n; i++) h += (i === errLine ? '<b class="ge">' + i + '</b>' : i) + '\n'; gut.innerHTML = h; gut.scrollTop = code.scrollTop; };
    code.addEventListener('input', () => { errLine = 0; drawG(); }); code.addEventListener('scroll', () => { gut.scrollTop = code.scrollTop; });
    const load = i => { code.value = EX[i][1]; inp.value = EX[i][2]; out.innerHTML = ''; errLine = 0; drawG(); };
    load(0);
    el.querySelector('#pyex').onchange = e => load(+e.target.value);
    code.addEventListener('keydown', e => {
      if (e.key === 'Tab') { e.preventDefault(); const s = code.selectionStart; code.value = code.value.slice(0, s) + '    ' + code.value.slice(code.selectionEnd); code.selectionStart = code.selectionEnd = s + 4; drawG(); }
      else if (e.key === 'Enter') { const s = code.selectionStart, ls = code.value.lastIndexOf('\n', s - 1) + 1, line = code.value.slice(ls, s); let ind = /^ */.exec(line)[0]; if (/:\s*$/.test(line)) ind += '    '; if (ind) { e.preventDefault(); code.value = code.value.slice(0, s) + '\n' + ind + code.value.slice(code.selectionEnd); code.selectionStart = code.selectionEnd = s + 1 + ind.length; drawG(); } }
    });
    el.querySelector('#pyrun').onclick = () => {
      const src = code.value; const t0 = performance.now(); const r = EXN.py.run(src, inp.value); const ms = Math.round(performance.now() - t0);
      let h = r.out ? `<pre class="pyo">${esc(r.out)}</pre>` : '';
      errLine = r.err ? r.err.line : 0; drawG();
      if (r.err) {
        const x = EXN.py.explain(r.err, src);
        const fx = EXN.py.suggest(r.err, src), lines = src.split('\n');
        const frag = (arr, a, b, marks, cls) => `<pre class="pyfr">${arr.slice(a, b + 1).map((t, i) => `<span class="fl${marks.has(a + i) ? ' ' + cls : ''}">${String(a + i + 1).padStart(3)} │ ${esc(t)}</span>`).join('')}</pre>`;
        const rng = (s0, n) => { const m = new Set(); for (let i = 0; i < n; i++) m.add(s0 + i); return m; };
        let fixH;
        if (fx) {
          const nl = EXN.py.applyFix(src, fx).split('\n'), a = Math.max(0, fx.start - 1), b1 = Math.min(lines.length - 1, fx.del ? fx.start + fx.del : fx.start), b2 = Math.min(nl.length - 1, fx.start + fx.ins.length);
          fixH = `<div class="pyfx"><div class="pyfh">Было (неверная строка, строка выше и ниже):</div>${frag(lines, a, b1, rng(fx.start, fx.del), 'bad')}<div class="pyfh">Как должно быть:</div>${frag(nl, a, b2, rng(fx.start, fx.ins.length), 'good')}<p class="pyfw">${esc(fx.why)}${fx.at !== fx.start ? ' Ошибка проявилась в строке ' + (fx.at + 1) + ', а причина — в строке ' + (fx.start + 1) + '.' : ''}</p><button class="chip on" id="pyfix">✔ Применить исправление и запустить</button></div>`;
        } else {
          const a = Math.max(0, x.line - 2), b = Math.min(lines.length - 1, x.line);
          fixH = `<div class="pyfx"><div class="pyfh">Проблемная строка и соседние:</div>${frag(lines, a, b, new Set([x.line - 1]), 'bad')}<p class="pyfw">Автоматический вариант исправления для этой ошибки не предложен — ориентируйтесь на пояснение выше.</p></div>`;
        }
        h += `<div class="pyerr"><b>Ошибка в строке ${x.line}</b><pre>${esc(x.line + ' │ ' + (x.code || ''))}</pre><div class="pyen">${esc(x.head)}</div><p>${esc(x.hint)}</p>${fixH}</div>`;
        window.__pyfx = fx;
      } else h += `<div class="pyok">✓ Выполнено без ошибок (${ms} мс)</div>`;
      out.innerHTML = h;
      const fb = out.querySelector('#pyfix'); if (fb) fb.onclick = () => { code.value = EXN.py.applyFix(code.value, window.__pyfx); errLine = 0; drawG(); el.querySelector('#pyrun').click(); };
    };
  }

  /* ---------- системы счисления ---------- */
  const D36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function num(el) {
    el.innerHTML = `<div class="inum"><div class="psl"><span>Число:</span><input id="nv" class="nin" value="2025" inputmode="text" autocapitalize="characters"></div>
      <label class="psl"><span>Его система счисления: <b id="nbv">10</b></span><input id="nb" type="range" min="2" max="36" value="10"></label>
      <label class="psl"><span>Перевести в систему: <b id="ntv">2</b></span><input id="nt" type="range" min="2" max="36" value="2"></label>
      <div id="nres"></div></div>`;
    const $ = s => el.querySelector(s);
    function conv() {
      const b = +$('#nb').value, t = +$('#nt').value; $('#nbv').textContent = b; $('#ntv').textContent = t;
      const raw = $('#nv').value.trim().toUpperCase(); const res = $('#nres');
      if (!raw) { res.innerHTML = ''; return; }
      const neg = raw[0] === '-', s = neg ? raw.slice(1) : raw;
      const bad = [...s].find(c => D36.indexOf(c) < 0 || D36.indexOf(c) >= b);
      if (!s || bad) { res.innerHTML = `<div class="pyerr"><b>В записи есть символ «${esc(bad || '?')}», которого нет в системе с основанием ${b}</b><p>В системе по основанию ${b} допустимы цифры: ${D36.slice(0, b).split('').join(' ')}.</p></div>`; return; }
      let v = 0n; const B = BigInt(b); const steps = [];
      [...s].forEach((c, i) => { const d = BigInt(D36.indexOf(c)); v = v * B + d; });
      const n = s.length; const terms = [...s].map((c, i) => `${D36.indexOf(c)}·${b}<sup>${n - 1 - i}</sup>`).join(' + ');
      const to = x => (x === 0n ? '0' : (() => { let r = '', y = x; const T = BigInt(t); while (y > 0n) { r = D36[Number(y % T)] + r; y /= T; } return r; })());
      let divs = ''; if (v > 0n) { let y = v; const T = BigInt(t); const rows = []; while (y > 0n) { rows.push(`<tr><td>${y}</td><td>÷ ${t}</td><td>= ${y / T}</td><td>ост. <b>${D36[Number(y % T)]}</b></td></tr>`); y /= T; } divs = `<table class="idv">${rows.join('')}</table><small>Остатки читаем снизу вверх.</small>`; }
      const sg = neg ? '−' : '';
      const bin = to2(v, 2), ones = [...bin].filter(c => c === '1').length;
      res.innerHTML = `<div class="ibox"><div class="ibig">${esc(raw)}<sub>${b}</sub> = ${sg}${to(v)}<sub>${t}</sub></div>
        <div class="irow"><span>В десятичной:</span><b>${sg}${v}</b></div>
        <div class="irow"><span>В двоичной:</span><b>${sg}${bin}</b></div><div class="irow"><span>В восьмеричной:</span><b>${sg}${to2(v, 8)}</b></div><div class="irow"><span>В шестнадцатеричной:</span><b>${sg}${to2(v, 16)}</b></div>
        <div class="irow"><span>Единиц в двоичной записи:</span><b>${ones}</b></div><div class="irow"><span>Длина двоичной записи:</span><b>${bin.length} бит</b></div></div>
        <h4>Как получили десятичное</h4><p class="isum">${terms} = ${v}</p>
        <h4>Деление на ${t} (перевод ${v} → ${t}-ичную)</h4>${divs || '<p>0 в любой системе — 0.</p>'}`;
    }
    function to2(x, b) { if (x === 0n) return '0'; let r = '', y = x; const T = BigInt(b); while (y > 0n) { r = D36[Number(y % T)] + r; y /= T; } return r; }
    ['#nv', '#nb', '#nt'].forEach(s => $(s).oninput = conv); conv();
  }

  /* ---------- таблицы истинности ---------- */
  function ttParse(src) {
    const S = src.replace(/¬|!|~/g, ' not ').replace(/∧|&&|&|\*/g, ' and ').replace(/∨|\|\||\||\+/g, ' or ').replace(/<->|<=>|≡|==|↔/g, ' eqv ').replace(/->|→|⇒|=>/g, ' imp ').replace(/⊕|\^|!=/g, ' xor ').replace(/([()])/g, ' $1 ');
    const toks = S.split(/\s+/).filter(Boolean); let p = 0; const vars = new Set();
    const LOW = { and: 1, or: 1, not: 1, eqv: 1, imp: 1, xor: 1 };
    function eqv() { let l = imp(); while (toks[p] === 'eqv') { p++; const r = imp(); const a = l; l = e => (a(e) === r(e)) ? 1 : 0; } return l; }
    function imp() { const l = or(); if (toks[p] === 'imp') { p++; const r = imp(); return e => (!l(e) || r(e)) ? 1 : 0; } return l; }
    function or() { let l = xor(); while (toks[p] === 'or') { p++; const r = xor(); const a = l; l = e => (a(e) || r(e)) ? 1 : 0; } return l; }
    function xor() { let l = and(); while (toks[p] === 'xor') { p++; const r = and(); const a = l; l = e => (a(e) !== r(e)) ? 1 : 0; } return l; }
    function and() { let l = not(); while (toks[p] === 'and') { p++; const r = not(); const a = l; l = e => (a(e) && r(e)) ? 1 : 0; } return l; }
    function not() { if (toks[p] === 'not') { p++; const x = not(); return e => x(e) ? 0 : 1; } return atom(); }
    function atom() {
      const t = toks[p++]; if (t === undefined) throw new Error('Выражение оборвано: не хватает операнда');
      if (t === '(') { const x = eqv(); if (toks[p++] !== ')') throw new Error('Не хватает закрывающей скобки )'); return x; }
      if (t === '0' || t === '1') return () => +t;
      if (/^[A-Za-z]\w*$/.test(t) && !LOW[t]) { vars.add(t); return e => e[t]; }
      throw new Error('Не ожидалось «' + t + '»');
    }
    const f = eqv(); if (p < toks.length) throw new Error('Лишний фрагмент «' + toks[p] + '». Между переменными нужен знак (∧, ∨, →…)');
    return { f, vars: [...vars].sort() };
  }
  function tt(el) {
    const ops = ['¬', '∧', '∨', '→', '≡', '⊕', '(', ')'];
    el.innerHTML = `<div class="itt"><div class="psl"><span>Выражение (переменные — буквы: x, y, z, w…):</span><input id="te" class="nin" value="(x ∧ ¬y) ∨ (y ≡ z)" autocapitalize="off" spellcheck="false"></div>
      <div class="chips">${ops.map(o => `<button class="chip" data-o="${o}">${o}</button>`).join('')}<button class="chip" data-o="x">x</button><button class="chip" data-o="y">y</button><button class="chip" data-o="z">z</button><button class="chip" data-o="w">w</button></div>
      <div class="tfl"><span>Показать строки:</span><button class="chip on" data-f="all">Все</button><button class="chip" data-f="1">Только F = 1</button><button class="chip" data-f="0">Только F = 0</button></div><small>Можно писать и словами/знаками: not, and, or, -&gt;, ==, xor, !, &amp;, |, ^. Приоритет: ¬, ∧, ⊕, ∨, →, ≡.</small><div id="tres"></div></div>`;
    const inp = el.querySelector('#te'), res = el.querySelector('#tres');
    let flt = 'all';
    function go() {
      try {
        const { f, vars } = ttParse(inp.value); if (!vars.length) throw new Error('В выражении нет переменных'); if (vars.length > 6) throw new Error('Слишком много переменных (максимум 6)');
        const n = vars.length, rows = []; let ones = 0;
        for (let i = 0; i < (1 << n); i++) { const e = {}; vars.forEach((v, j) => e[v] = (i >> (n - 1 - j)) & 1); const r = f(e); ones += r; rows.push([vars.map(v => e[v]), r]); }
        const taut = ones === rows.length ? 'тождественно истинно (тавтология)' : ones === 0 ? 'тождественно ложно (противоречие)' : 'выполнимо';
        res.innerHTML = `<table class="ttb"><thead><tr>${vars.map(v => `<th>${esc(v)}</th>`).join('')}<th>F</th></tr></thead><tbody>${rows.filter(r => flt === 'all' || String(r[1]) === flt).map(r => `<tr class="${r[1] ? 'one' : ''}">${r[0].map(x => `<td>${x}</td>`).join('')}<td><b>${r[1]}</b></td></tr>`).join('')}</tbody></table>
          <div class="pyok">Единиц в столбце F: ${ones}, нулей: ${rows.length - ones} (всего строк ${rows.length}) — выражение ${taut}.${flt !== 'all' ? ' Показаны строки с F = ' + flt + '.' : ''}</div>`;
      } catch (e) { res.innerHTML = `<div class="pyerr"><b>Не удалось разобрать выражение</b><p>${esc(e.message)}</p></div>`; }
    }
    el.querySelectorAll('.tfl .chip').forEach(b => b.onclick = () => { flt = b.dataset.f; el.querySelectorAll('.tfl .chip').forEach(x => x.classList.toggle('on', x === b)); go(); });
    inp.oninput = go; el.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const s = inp.selectionStart || inp.value.length; inp.value = inp.value.slice(0, s) + b.dataset.o + inp.value.slice(inp.selectionEnd || s); inp.focus(); go(); });
    go();
  }

  const MAP = { py, num, tt };
  EXN.inf = { mount(el, tab) {
    tab = MAP[tab] ? tab : 'py';
    el.innerHTML = `<div class="chips etabs">${TABS.map(t => `<a class="chip${t[0] === tab ? ' on' : ''}" href="#/i/inf/${t[0]}">${t[1]}</a>`).join('')}</div><div class="ibody"></div>`;
    MAP[tab](el.querySelector('.ibody'));
  } };
})();
