/* ExamNote — мини-интерпретатор Python (без внешних библиотек): запуск кода и понятные пояснения ошибок. */
(function () {
  'use strict';
  const EXN = window.EXN = window.EXN || {};
  class PyErr extends Error { constructor(t, m, line) { super(m); this.pt = t; this.pm = m; this.line = line; } }
  class Tup extends Array { static get [Symbol.species]() { return Array; } }
  const mkT = a => { const t = new Tup(); for (const x of a) t.push(x); return t; };
  class PyDict { constructor() { this.m = new Map(); } }
  class PySet { constructor() { this.m = new Map(); } }
  class PyRange { constructor(a, b, s) { this.a = a; this.b = b; this.s = s; } get len() { const { a, b, s } = this; const n = s > 0n ? (b - a + s - 1n) / s : (a - b - s - 1n) / -s; return n > 0n ? n : 0n; } }
  class PyFunc { constructor(name, params, body, clo, expr) { this.name = name; this.params = params; this.body = body; this.clo = clo; this.expr = expr; } }
  class PyExc { constructor(t, m) { this.t = t; this.m = m; } }
  class Scope { constructor(parent) { this.v = Object.create(null); this.parent = parent || null; this.glob = null; this.nonl = null; } }

  /* ---------- лексер ---------- */
  const KW = new Set(['False', 'None', 'True', 'and', 'as', 'assert', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield']);
  const OPS3 = ['**=', '//=', '>>=', '<<=', '...'], OPS2 = ['**', '//', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '->', '<<', '>>', ':='];
  const NUM = /(0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/y;
  const STR = /([rRfFbBuU]{0,2})('''|"""|'|")/y;
  const NAME = /[A-Za-z_Ѐ-ӿ][\wЀ-ӿ]*/y;
  const ESC = { n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'", '"': '"', '0': '\0' };
  const unesc = s => s.replace(/\\(x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|.)/g, (m, c) => c[0] === 'x' || c[0] === 'u' ? String.fromCharCode(parseInt(c.slice(1), 16)) : (c in ESC ? ESC[c] : m));
  function lex(src) {
    const toks = [], n = src.length; let i = 0, line = 1, depth = 0, bol = true; const ind = [0], brk = [];
    const push = (t, v, ln) => toks.push({ t, v, line: ln || line });
    while (i < n) {
      if (bol && depth === 0) {
        let sp = 0, j = i;
        while (j < n && (src[j] === ' ' || src[j] === '\t')) { sp += src[j] === '\t' ? 8 - sp % 8 : 1; j++; }
        if (j >= n) { i = j; break; }
        if (src[j] === '\n') { i = j + 1; line++; continue; }
        if (src[j] === '#') { while (j < n && src[j] !== '\n') j++; i = j; continue; }
        bol = false; i = j;
        if (sp > ind[ind.length - 1]) { ind.push(sp); push('indent'); }
        else { while (sp < ind[ind.length - 1]) { ind.pop(); push('dedent'); } if (sp !== ind[ind.length - 1]) throw new PyErr('IndentationError', 'unindent does not match any outer indentation level', line); }
        continue;
      }
      const c = src[i];
      if (c === '\n') { if (depth === 0) { push('nl', null, line); bol = true; } line++; i++; continue; }
      if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
      if (c === '#') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '\\' && src[i + 1] === '\n') { i += 2; line++; continue; }
      NUM.lastIndex = i;
      if (/[\d.]/.test(c) && (c !== '.' || /\d/.test(src[i + 1] || ''))) {
        const m = NUM.exec(src); if (m && m.index === i) { const s = m[1].replace(/_/g, ''); const isF = !/^0[xXbBoO]/.test(s) && /[.eE]/.test(s); push('num', isF ? parseFloat(s) : BigInt(s)); i += m[1].length; continue; }
      }
      STR.lastIndex = i; let sm = STR.exec(src);
      if (sm && sm.index === i && /^[rRfFbBuU]*$/.test(sm[1])) {
        const pre = sm[1].toLowerCase(), q = sm[2], raw = pre.includes('r'); let j = i + sm[0].length, buf = ''; const startLine = line; let closed = false;
        while (j < n) {
          if (src.startsWith(q, j)) { closed = true; j += q.length; break; }
          if (src[j] === '\\' && j + 1 < n) { buf += src[j] + src[j + 1]; if (src[j + 1] === '\n') line++; j += 2; continue; }
          if (src[j] === '\n') { if (q.length === 1) break; line++; }
          buf += src[j++];
        }
        if (!closed) throw new PyErr('SyntaxError', 'unterminated string literal (detected at line ' + startLine + ')', startLine);
        if (pre.includes('f')) push('fstr', { raw: buf, rawMode: raw }, startLine); else push('str', raw ? buf : unesc(buf), startLine);
        i = j; continue;
      }
      NAME.lastIndex = i; const nm = NAME.exec(src);
      if (nm && nm.index === i) { push(KW.has(nm[0]) ? 'kw' : 'name', nm[0]); i += nm[0].length; continue; }
      let op = null; for (const o of OPS3) if (src.startsWith(o, i)) { op = o; break; }
      if (!op) for (const o of OPS2) if (src.startsWith(o, i)) { op = o; break; }
      if (!op && '+-*/%<>=()[]{},:.;@&|^~'.includes(c)) op = c;
      if (!op) throw new PyErr('SyntaxError', "invalid character '" + c + "'", line);
      if ('([{'.includes(op)) { depth++; brk.push([op, line]); } else if (')]}'.includes(op)) {
        const o = brk.pop(); if (!o || '([{'.indexOf(o[0]) !== ')]}'.indexOf(op)) throw new PyErr('SyntaxError', o ? "closing parenthesis '" + op + "' does not match opening parenthesis '" + o[0] + "'" : "unmatched '" + op + "'", line); depth--;
      }
      push('op', op); i += op.length;
    }
    if (brk.length) { const o = brk[brk.length - 1]; throw new PyErr('SyntaxError', "'" + o[0] + "' was never closed", o[1]); }
    if (toks.length && toks[toks.length - 1].t !== 'nl') push('nl');
    while (ind.length > 1) { ind.pop(); push('dedent'); }
    push('end'); return toks;
  }

  /* ---------- парсер ---------- */
  const AUG = new Set(['+=', '-=', '*=', '/=', '//=', '%=', '**=', '&=', '|=', '^=', '>>=', '<<=']);
  function parse(toks) {
    let p = 0; const pk = () => toks[p], nx = () => toks[p++];
    const isOp = v => toks[p].t === 'op' && toks[p].v === v, isKw = v => toks[p].t === 'kw' && toks[p].v === v;
    const tokText = t => t.t === 'nl' ? 'конец строки' : t.t === 'end' ? 'конец программы' : t.t === 'indent' ? 'лишний отступ' : t.t === 'dedent' ? 'конец блока' : (t.t === 'str' ? '"' + t.v + '"' : String(t.v));
    const synErr = (m, t) => new PyErr('SyntaxError', m, (t || pk()).line);
    const unexp = () => { const t = pk(); return t.t === 'indent' ? new PyErr('IndentationError', 'unexpected indent', t.line) : synErr('invalid syntax (неожиданно: ' + tokText(t) + ')'); };
    const eatOp = (v, hint) => { if (isOp(v)) return nx(); const t = pk(); throw synErr("expected '" + v + "'" + (hint ? ' ' + hint : '') + ' (найдено: ' + tokText(t) + ')'); };
    const eatKw = v => { if (isKw(v)) return nx(); throw synErr("expected '" + v + "'"); };
    const name = () => { const t = pk(); if (t.t !== 'name') throw synErr('invalid syntax: ожидалось имя (найдено: ' + tokText(t) + ')'); p++; return t.v; };

    function block(what) {
      eatOp(':', 'после ' + what);
      if (pk().t === 'nl') {
        nx(); if (pk().t !== 'indent') throw new PyErr('IndentationError', "expected an indented block after '" + what + "'", pk().line);
        nx(); const b = []; while (pk().t !== 'dedent' && pk().t !== 'end') b.push(...stmt()); if (pk().t === 'dedent') nx(); return b;
      }
      return simple();
    }
    function stmt() {
      const t = pk();
      if (t.t === 'kw') {
        switch (t.v) {
          case 'if': return [ifStmt()];
          case 'while': { nx(); const test = cond(); const body = block('while'); let orelse = null; if (isKw('else')) { nx(); orelse = block('else'); } return [{ k: 'while', line: t.line, test, body, orelse }]; }
          case 'for': { nx(); const target = targets(); eatKw('in'); const it = testlist(); const body = block('for'); let orelse = null; if (isKw('else')) { nx(); orelse = block('else'); } return [{ k: 'for', line: t.line, target, it, body, orelse }]; }
          case 'def': return [def([])];
          case 'try': return [tryStmt()];
          case 'class': throw new PyErr('NotImplementedError', 'классы (class) в этом редакторе не поддерживаются', t.line);
          case 'with': throw new PyErr('NotImplementedError', 'оператор with в этом редакторе не поддерживается', t.line);
          case 'elif': case 'else': case 'except': case 'finally': throw synErr("invalid syntax: '" + t.v + "' без соответствующего if/try");
        }
      }
      if (t.t === 'op' && t.v === '@') { const decs = []; while (isOp('@')) { nx(); decs.push(test()); if (pk().t === 'nl') nx(); } if (!isKw('def')) throw synErr('после декоратора ожидалась функция def'); return [def(decs)]; }
      if (t.t === 'nl') { nx(); return []; }
      if (t.t === 'indent') throw unexp();
      return simple();
    }
    function cond() { const e = test(); if (isOp('=')) throw synErr("invalid syntax. Maybe you meant '==' or ':=' instead of '='?"); return e; }
    function ifStmt() { const t = nx(); const test_ = cond(); const body = block(t.v); let orelse = null; if (isKw('elif')) orelse = [ifStmt()]; else if (isKw('else')) { nx(); orelse = block('else'); } return { k: 'if', line: t.line, test: test_, body, orelse }; }
    function params(end) {
      const ps = []; while (!isOp(end)) {
        if (isOp('*')) { nx(); ps.push({ n: name(), star: 1 }); } else if (isOp('**')) { nx(); ps.push({ n: name(), star: 2 }); } else { const n = name(); let d = null; if (isOp('=')) { nx(); d = test(); } ps.push({ n, d }); }
        if (isOp(',')) nx(); else break;
      } return ps;
    }
    function def(decs) { const t = nx(); const n = name(); eatOp('('); const ps = params(')'); eatOp(')'); if (isOp('->')) { nx(); test(); } const body = block('def'); return { k: 'def', line: t.line, n, ps, body, decs }; }
    function tryStmt() {
      const t = nx(); const body = block('try'), hs = []; let orelse = null, fin = null;
      while (isKw('except')) { const h = nx(); let ty = null, as = null; if (!isOp(':')) { ty = test(); if (isKw('as')) { nx(); as = name(); } } hs.push({ ty, as, body: block('except'), line: h.line }); }
      if (isKw('else')) { nx(); orelse = block('else'); } if (isKw('finally')) { nx(); fin = block('finally'); }
      if (!hs.length && !fin) throw synErr("expected 'except' or 'finally' block"); return { k: 'try', line: t.line, body, hs, orelse, fin };
    }
    function simple() {
      const r = []; for (;;) { r.push(small()); if (isOp(';')) { nx(); if (pk().t === 'nl') break; continue; } break; }
      if (pk().t !== 'nl' && pk().t !== 'end') throw synErr('invalid syntax (неожиданно: ' + tokText(pk()) + ')'); if (pk().t === 'nl') nx(); return r;
    }
    function small() {
      const t = pk(), line = t.line;
      if (t.t === 'kw') switch (t.v) {
        case 'pass': nx(); return { k: 'pass', line };
        case 'break': nx(); return { k: 'break', line };
        case 'continue': nx(); return { k: 'continue', line };
        case 'return': { nx(); let v = null; if (pk().t !== 'nl' && !isOp(';') && pk().t !== 'end') v = testlist(); return { k: 'return', line, v }; }
        case 'global': case 'nonlocal': { nx(); const ns = [name()]; while (isOp(',')) { nx(); ns.push(name()); } return { k: t.v, line, ns }; }
        case 'import': { nx(); const items = []; do { if (isOp(',')) nx(); const n = name(); let as = n; while (isOp('.')) { nx(); name(); } if (isKw('as')) { nx(); as = name(); } items.push([n, as]); } while (isOp(',')); return { k: 'import', line, items }; }
        case 'from': { nx(); const m = name(); eatKw('import'); const items = []; if (isOp('*')) { nx(); items.push(['*', '*']); } else { const par = isOp('('); if (par) nx(); do { if (isOp(',')) nx(); const n = name(); let as = n; if (isKw('as')) { nx(); as = name(); } items.push([n, as]); } while (isOp(',')); if (par) eatOp(')'); } return { k: 'from', line, m, items }; }
        case 'assert': { nx(); const c = test(); let m = null; if (isOp(',')) { nx(); m = test(); } return { k: 'assert', line, c, m }; }
        case 'del': { nx(); const ts = [test()]; while (isOp(',')) { nx(); ts.push(test()); } return { k: 'del', line, ts }; }
        case 'raise': { nx(); let e = null; if (pk().t !== 'nl') e = test(); return { k: 'raise', line, e }; }
        case 'yield': throw new PyErr('NotImplementedError', 'yield в этом редакторе не поддерживается', line);
      }
      const e = testlist();
      if (isOp('=')) { const targets_ = [e]; let v; while (isOp('=')) { nx(); v = testlist(); if (isOp('=')) targets_.push(v); } targets_.forEach(chk); return { k: 'assign', line, targets: targets_, v }; }
      if (pk().t === 'op' && AUG.has(pk().v)) { const op = nx().v.slice(0, -1); chk(e, true); return { k: 'aug', line, op, t: e, v: testlist() }; }
      return { k: 'expr', line, e };
    }
    function chk(t, aug) { if (t.k === 'name' || t.k === 'sub') return; if (!aug && (t.k === 'tuple' || t.k === 'list')) { t.items.forEach(x => chk(x)); return; } throw new PyErr('SyntaxError', 'cannot assign to ' + (t.k === 'call' ? 'function call' : t.k === 'num' || t.k === 'str' ? 'literal' : 'expression') + " here. Maybe you meant '==' instead of '='?", t.line); }
    function targets() { const a = [bitor()]; let tup = false; while (isOp(',')) { nx(); tup = true; if (isKw('in')) break; a.push(bitor()); } const t = tup ? { k: 'tuple', items: a, line: a[0].line } : a[0]; chk(t); return t; }
    function testlist() { const l = pk().line; const a = [test()]; if (!isOp(',')) return a[0]; while (isOp(',')) { nx(); if (/^(nl|end)$/.test(pk().t) || isOp('=') || isOp(')') || (pk().t === 'op' && AUG.has(pk().v))) break; a.push(test()); } return { k: 'tuple', items: a, line: l }; }
    function test() {
      if (isKw('lambda')) { const t = nx(); const ps = params(':'); eatOp(':'); const b = test(); return { k: 'lambda', line: t.line, ps, b }; }
      const e = orT(); if (isKw('if')) { const t = nx(); const c = orT(); eatKw('else'); const o = test(); return { k: 'ifx', line: t.line, c, a: e, b: o }; } return e;
    }
    const bin = (sub, ops, kind) => function () { let l = sub(); while (pk().t === 'op' && ops.includes(pk().v)) { const t = nx(); l = { k: kind || 'bin', op: t.v, l, r: sub(), line: t.line }; } return l; };
    function orT() { let l = andT(); while (isKw('or')) { const t = nx(); l = { k: 'or', l, r: andT(), line: t.line }; } return l; }
    function andT() { let l = notT(); while (isKw('and')) { const t = nx(); l = { k: 'and', l, r: notT(), line: t.line }; } return l; }
    function notT() { if (isKw('not')) { const t = nx(); return { k: 'not', e: notT(), line: t.line }; } return cmp(); }
    function cmp() {
      const l = bitor(); const ops = [], rs = [];
      for (;;) {
        const t = pk(); let op = null;
        if (t.t === 'op' && ['<', '>', '==', '!=', '<=', '>='].includes(t.v)) { nx(); op = t.v; }
        else if (isKw('in')) { nx(); op = 'in'; } else if (isKw('not') && toks[p + 1].t === 'kw' && toks[p + 1].v === 'in') { nx(); nx(); op = 'not in'; }
        else if (isKw('is')) { nx(); op = 'is'; if (isKw('not')) { nx(); op = 'is not'; } } else break;
        ops.push(op); rs.push(bitor());
      }
      return ops.length ? { k: 'cmp', l, ops, rs, line: l.line } : l;
    }
    const arith = bin(function term() { return term2(); }, ['+', '-']);
    const term2 = bin(() => factor(), ['*', '/', '//', '%', '@']);
    const shift = bin(arith, ['<<', '>>']), band = bin(shift, ['&']), bxor = bin(band, ['^']), bor = bin(bxor, ['|']);
    function bitor() { return bor(); }
    function factor() { if (pk().t === 'op' && ['+', '-', '~'].includes(pk().v)) { const t = nx(); return { k: 'un', op: t.v, e: factor(), line: t.line }; } return power(); }
    function power() { const b = trailers(); if (isOp('**')) { const t = nx(); return { k: 'bin', op: '**', l: b, r: factor(), line: t.line }; } return b; }
    function trailers() {
      let e = atom();
      for (;;) {
        if (isOp('(')) { const t = nx(); const args = [], kws = []; while (!isOp(')')) { if (isOp('*')) { nx(); args.push({ k: 'star', e: test(), line: t.line }); } else if (isOp('**')) { nx(); kws.push([null, test()]); } else if (pk().t === 'name' && toks[p + 1].t === 'op' && toks[p + 1].v === '=') { const n = nx().v; nx(); kws.push([n, test()]); } else { const a = test(); if (isKw('for')) args.push(comp('gen', a, null)); else args.push(a); } if (isOp(',')) nx(); else break; } eatOp(')', 'или запятая между аргументами'); e = { k: 'call', f: e, args, kws, line: t.line }; }
        else if (isOp('[')) { const t = nx(); const ix = subs(); eatOp(']'); e = { k: 'sub', o: e, i: ix, line: t.line }; }
        else if (isOp('.')) { const t = nx(); const n = pk().t === 'name' || pk().t === 'kw' ? nx().v : name(); e = { k: 'attr', o: e, n, line: t.line }; }
        else return e;
      }
    }
    function subs() {
      const part = () => { if (isOp(':') || isOp(']') || isOp(',')) return null; return test(); };
      let a = part(); if (!isOp(':')) { if (isOp(',')) { const it = [a]; while (isOp(',')) { nx(); if (isOp(']')) break; it.push(test()); } return { k: 'tuple', items: it, line: a.line }; } return a; }
      nx(); const b = part(); let c = null; if (isOp(':')) { nx(); c = part(); } return { k: 'slice', a, b, c };
    }
    function comp(kind, elt, val) {
      const gens = []; while (isKw('for')) { nx(); const target = targets(); eatKw('in'); const it = orT(); const ifs = []; while (isKw('if')) { nx(); ifs.push(orT()); } gens.push({ target, it, ifs }); }
      return { k: 'comp', kind, elt, val, gens, line: elt.line };
    }
    function atom() {
      const t = nx();
      switch (t.t) {
        case 'num': return { k: 'const', v: t.v, line: t.line };
        case 'str': { let s = t.v; while (pk().t === 'str') s += nx().v; if (pk().t === 'fstr') { const parts = [{ k: 'const', v: s }]; while (pk().t === 'str' || pk().t === 'fstr') { const u = nx(); parts.push(u.t === 'str' ? { k: 'const', v: u.v } : fstr(u)); } return { k: 'fs', parts, line: t.line }; } return { k: 'const', v: s, line: t.line }; }
        case 'fstr': { const parts = [fstr(t)]; while (pk().t === 'str' || pk().t === 'fstr') { const u = nx(); parts.push(u.t === 'str' ? { k: 'const', v: u.v } : fstr(u)); } return { k: 'fs', parts, line: t.line }; }
        case 'name': return { k: 'name', n: t.v, line: t.line };
        case 'kw':
          if (t.v === 'True') return { k: 'const', v: true, line: t.line }; if (t.v === 'False') return { k: 'const', v: false, line: t.line }; if (t.v === 'None') return { k: 'const', v: null, line: t.line };
          p--; throw unexp();
        case 'op':
          if (t.v === '(') {
            if (isOp(')')) { nx(); return { k: 'tuple', items: [], line: t.line }; }
            const e = test(); if (isKw('for')) { const c = comp('gen', e, null); eatOp(')'); return c; }
            if (isOp(',')) { const it = [e]; while (isOp(',')) { nx(); if (isOp(')')) break; it.push(test()); } eatOp(')'); return { k: 'tuple', items: it, line: t.line }; }
            eatOp(')', 'или запятая между значениями'); return e;
          }
          if (t.v === '[') { if (isOp(']')) { nx(); return { k: 'list', items: [], line: t.line }; } const e = test(); if (isKw('for')) { const c = comp('list', e, null); eatOp(']'); return c; } const it = [e]; while (isOp(',')) { nx(); if (isOp(']')) break; it.push(test()); } eatOp(']', 'или запятая между элементами'); return { k: 'list', items: it, line: t.line }; }
          if (t.v === '{') {
            if (isOp('}')) { nx(); return { k: 'dict', items: [], line: t.line }; }
            const e = test();
            if (isOp(':')) { nx(); const v = test(); if (isKw('for')) { const c = comp('dict', e, v); eatOp('}'); return c; } const it = [[e, v]]; while (isOp(',')) { nx(); if (isOp('}')) break; const k = test(); eatOp(':'); it.push([k, test()]); } eatOp('}'); return { k: 'dict', items: it, line: t.line }; }
            if (isKw('for')) { const c = comp('set', e, null); eatOp('}'); return c; } const it = [e]; while (isOp(',')) { nx(); if (isOp('}')) break; it.push(test()); } eatOp('}'); return { k: 'setl', items: it, line: t.line };
          }
        // fallthrough
        default: p--; throw unexp();
      }
    }
    function fstr(tk) {
      const s = tk.v.raw, parts = [], line = tk.line; let lit = '', i = 0;
      const flush = () => { if (lit) { parts.push({ k: 'const', v: tk.v.rawMode ? lit : unesc(lit) }); lit = ''; } };
      while (i < s.length) {
        const c = s[i];
        if (c === '{' && s[i + 1] === '{') { lit += '{'; i += 2; continue; } if (c === '}' && s[i + 1] === '}') { lit += '}'; i += 2; continue; }
        if (c === '{') {
          flush(); let d = 0, j = i + 1, spec = null, expEnd = -1, q = null;
          for (; j < s.length; j++) { const ch = s[j]; if (q) { if (ch === q) q = null; continue; } if (ch === "'" || ch === '"') { q = ch; continue; } if ('([{'.includes(ch)) d++; else if (')]'.includes(ch)) d--; else if (ch === '}') { if (d === 0) break; d--; } else if (ch === ':' && d === 0 && expEnd < 0) { expEnd = j; } }
          if (j >= s.length) throw new PyErr('SyntaxError', "f-string: expecting '}'", line);
          let ex = s.slice(i + 1, expEnd >= 0 ? expEnd : j); if (expEnd >= 0) spec = s.slice(expEnd + 1, j);
          let conv = null; const cm = /!([rsa])$/.exec(ex); if (cm) { conv = cm[1]; ex = ex.slice(0, -2); }
          let eq = false; if (/=\s*$/.test(ex) && !/[=!<>]=\s*$/.test(ex)) { eq = true; ex = ex.replace(/=\s*$/, ''); }
          if (!ex.trim()) throw new PyErr('SyntaxError', 'f-string: empty expression not allowed', line);
          let sub; try { const tt = lex(ex.trim()); tt.forEach(x => x.line = line); const pr = parse(tt); if (pr.length !== 1 || pr[0].k !== 'expr') throw new PyErr('SyntaxError', 'invalid syntax in f-string', line); sub = pr[0].e; } catch (e) { if (e instanceof PyErr) throw new PyErr('SyntaxError', 'f-string: ' + e.pm, line); throw e; }
          let specNode = null; if (spec !== null) { if (spec.includes('{')) { const tk2 = { v: { raw: spec, rawMode: true }, line }; specNode = fstr(tk2); } else specNode = { k: 'const', v: spec }; }
          if (eq) parts.push({ k: 'const', v: ex.trim() + '=' });
          parts.push({ k: 'fv', e: sub, spec: specNode, conv: conv || (eq && !spec ? 'r' : null), line }); i = j + 1; continue;
        }
        lit += c; i++;
      }
      flush(); return { k: 'fs', parts, line };
    }
    const body = []; while (pk().t !== 'end') body.push(...stmt());
    return body;
  }
  function parseExprOnly(toks) { return parse(toks); }

  /* ---------- вспомогательное ---------- */
  const tname = v => v === null ? 'NoneType' : typeof v === 'boolean' ? 'bool' : typeof v === 'bigint' ? 'int' : typeof v === 'number' ? 'float' : typeof v === 'string' ? 'str' : v instanceof Tup ? 'tuple' : Array.isArray(v) ? 'list' : v instanceof PyDict ? 'dict' : v instanceof PySet ? 'set' : v instanceof PyRange ? 'range' : (v instanceof PyFunc || typeof v === 'function') ? 'function' : v instanceof PyExc ? v.t : 'object';
  const isInt = v => typeof v === 'bigint' || typeof v === 'boolean', isNumL = v => isInt(v) || typeof v === 'number';
  const toNum = v => typeof v === 'boolean' ? (v ? 1n : 0n) : v;
  function fnum(x) {
    if (Number.isNaN(x)) return 'nan'; if (!Number.isFinite(x)) return x > 0 ? 'inf' : '-inf';
    if (Number.isInteger(x)) { if (Math.abs(x) >= 1e16) return x.toExponential().replace(/e([+-])(\d)$/, 'e$10$2'); return (Object.is(x, -0) ? '-0' : String(x)) + '.0'; }
    let s = String(x); if (/e/.test(s)) s = s.replace(/e([+-])(\d)$/, 'e$10$2'); return s;
  }
  function hk(v) {
    if (v === null) return 'N'; const t = typeof v;
    if (t === 'string') return 's' + v; if (t === 'bigint') return 'n' + v; if (t === 'boolean') return 'n' + (v ? 1 : 0);
    if (t === 'number') return Number.isInteger(v) ? 'n' + BigInt(v) : 'f' + v;
    if (v instanceof Tup) return 't(' + v.map(hk).join(',') + ')';
    throw new PyErr('TypeError', "unhashable type: '" + tname(v) + "'");
  }
  function repr(v, seen) {
    if (typeof v === 'string') { const q = v.includes("'") && !v.includes('"') ? '"' : "'"; return q + v.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replace(new RegExp(q, 'g'), '\\' + q) + q; }
    return str(v, true);
  }
  function str(v, inner) {
    if (v === null) return 'None'; if (typeof v === 'boolean') return v ? 'True' : 'False'; if (typeof v === 'bigint') return v.toString(); if (typeof v === 'number') return fnum(v);
    if (typeof v === 'string') return inner ? repr(v) : v;
    if (v instanceof Tup) return '(' + v.map(x => repr(x)).join(', ') + (v.length === 1 ? ',' : '') + ')';
    if (Array.isArray(v)) return '[' + v.map(x => repr(x)).join(', ') + ']';
    if (v instanceof PyDict) return '{' + [...v.m.values()].map(([k, x]) => repr(k) + ': ' + repr(x)).join(', ') + '}';
    if (v instanceof PySet) return v.m.size ? '{' + [...v.m.values()].map(x => repr(x)).join(', ') + '}' : 'set()';
    if (v instanceof PyRange) return 'range(' + v.a + ', ' + v.b + (v.s !== 1n ? ', ' + v.s : '') + ')';
    if (v instanceof PyFunc) return '<function ' + v.name + '>'; if (typeof v === 'function') return '<built-in function ' + (v.pyname || '?') + '>';
    if (v instanceof PyExc) return v.m; return String(v);
  }
  function eq(a, b) {
    if (isNumL(a) && isNumL(b)) { a = toNum(a); b = toNum(b); return typeof a === 'bigint' && typeof b === 'bigint' ? a === b : Number(a) === Number(b); }
    if (typeof a === 'string' || typeof b === 'string' || a === null || b === null) return a === b;
    if (Array.isArray(a) && Array.isArray(b)) { if ((a instanceof Tup) !== (b instanceof Tup) || a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (!eq(a[i], b[i])) return false; return true; }
    if (a instanceof PySet && b instanceof PySet) { if (a.m.size !== b.m.size) return false; for (const k of a.m.keys()) if (!b.m.has(k)) return false; return true; }
    if (a instanceof PyDict && b instanceof PyDict) { if (a.m.size !== b.m.size) return false; for (const [k, [, v]] of a.m) { const o = b.m.get(k); if (!o || !eq(v, o[1])) return false; } return true; }
    return a === b;
  }
  function cmpv(a, b, op) {
    if (isNumL(a) && isNumL(b)) { a = toNum(a); b = toNum(b); if (typeof a === 'bigint' && typeof b === 'bigint') return a < b ? -1 : a > b ? 1 : 0; a = Number(a); b = Number(b); return a < b ? -1 : a > b ? 1 : 0; }
    if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
    if (Array.isArray(a) && Array.isArray(b) && (a instanceof Tup) === (b instanceof Tup)) { for (let i = 0; i < Math.min(a.length, b.length); i++) { if (!eq(a[i], b[i])) return cmpv(a[i], b[i], op); } return a.length - b.length < 0 ? -1 : a.length > b.length ? 1 : 0; }
    throw new PyErr('TypeError', "'" + (op || '<') + "' not supported between instances of '" + tname(a) + "' and '" + tname(b) + "'");
  }
  const truthy = v => v === null ? false : typeof v === 'boolean' ? v : typeof v === 'bigint' ? v !== 0n : typeof v === 'number' ? v !== 0 : typeof v === 'string' || Array.isArray(v) ? v.length > 0 : v instanceof PyDict || v instanceof PySet ? v.m.size > 0 : v instanceof PyRange ? v.len > 0n : true;
  function* iter(v) {
    if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) yield v[i]; return; }
    if (typeof v === 'string') { yield* Array.from(v); return; }
    if (v instanceof PyRange) { const { a, b, s } = v; if (s > 0n) for (let x = a; x < b; x += s) yield x; else for (let x = a; x > b; x += s) yield x; return; }
    if (v instanceof PyDict) { for (const [k] of [...v.m.values()]) yield k; return; }
    if (v instanceof PySet) { yield* [...v.m.values()]; return; }
    throw new PyErr('TypeError', "'" + tname(v) + "' object is not iterable");
  }
  const toList = v => Array.isArray(v) && !(v instanceof Tup) ? v : [...iter(v)];
  const toInt = v => { if (typeof v === 'bigint') return v; if (typeof v === 'boolean') return v ? 1n : 0n; throw new PyErr('TypeError', "'" + tname(v) + "' object cannot be interpreted as an integer"); };
  function fmtSpec(v, spec) {
    if (!spec) return str(v);
    const m = /^(?:(.)?([<>^=]))?([+\- ])?(#)?(0)?(\d+)?([,_])?(?:\.(\d+))?([bcdeEfFgGnosxX%])?$/.exec(spec);
    if (!m) throw new PyErr('ValueError', "Invalid format specifier '" + spec + "'");
    let [, fill, align, sign, alt, zero, width, grp, prec, ty] = m; width = width ? +width : 0;
    let s, num = isNumL(v);
    if (ty === 's' || (!ty && !num)) { s = str(v); if (prec !== undefined) s = s.slice(0, +prec); align = align || '<'; }
    else {
      if (!num) throw new PyErr('ValueError', "Unknown format code '" + ty + "' for object of type '" + tname(v) + "'");
      let x = toNum(v), neg = x < 0;
      if (!ty && prec === undefined) s = str(typeof x === 'bigint' ? (neg ? -x : x) : Math.abs(x));
      else if ('bodxXnc'.includes(ty || 'z')) { if (typeof x !== 'bigint') throw new PyErr('ValueError', "Unknown format code '" + ty + "' for object of type 'float'"); const ax = neg ? -x : x; s = ty === 'b' ? ax.toString(2) : ty === 'o' ? ax.toString(8) : ty === 'x' ? ax.toString(16) : ty === 'X' ? ax.toString(16).toUpperCase() : ty === 'c' ? String.fromCharCode(Number(ax)) : ax.toString(); if (alt && 'box'.includes(ty)) s = '0' + ty + s; }
      else { const f = Math.abs(Number(x)), pr = prec === undefined ? 6 : +prec; if (ty === 'f' || ty === 'F' || (!ty)) s = ty ? f.toFixed(pr) : String(f); else if (ty === '%') s = (f * 100).toFixed(pr) + '%'; else if (ty === 'e' || ty === 'E') { s = f.toExponential(pr).replace(/e([+-])(\d)$/, 'e$10$2'); if (ty === 'E') s = s.toUpperCase(); } else { s = String(+f.toPrecision(pr || 1)); } }
      if (grp) { const [ip, fp] = s.split('.'); s = ip.replace(/\B(?=(\d{3})+(?!\d))/g, grp) + (fp !== undefined ? '.' + fp : ''); }
      const sg = neg ? '-' : sign === '+' ? '+' : sign === ' ' ? ' ' : '';
      if (zero && !align) { fill = '0'; align = '='; } align = align || '>';
      if (align === '=') { s = sg + '\0' + s; } else s = sg + s;
    }
    fill = fill || ' '; align = align || '<';
    const len = s.replace('\0', '').length;
    if (len < width) { const pad = width - len; if (align === '<') s += fill.repeat(pad); else if (align === '>') s = fill.repeat(pad) + s; else if (align === '^') s = fill.repeat(Math.floor(pad / 2)) + s + fill.repeat(pad - Math.floor(pad / 2)); else if (align === '=') s = s.replace('\0', fill.repeat(pad)); }
    return s.replace('\0', '');
  }
  function pctFmt(f, args) {
    const a = args instanceof Tup ? [...args] : [args]; let i = 0;
    return f.replace(/%([-+0 ]*)(\d+)?(?:\.(\d+))?([sdifrx%])/g, (m, fl, w, pr, t) => {
      if (t === '%') return '%'; if (i >= a.length) throw new PyErr('TypeError', 'not enough arguments for format string'); const v = a[i++]; let s;
      if (t === 's') s = str(v); else if (t === 'r') s = repr(v); else if (t === 'd' || t === 'i') s = toNum(typeof v === 'number' ? BigInt(Math.trunc(v)) : v).toString(); else if (t === 'x') s = toNum(v).toString(16); else s = Number(toNum(v)).toFixed(pr === undefined ? 6 : +pr);
      if (w && s.length < +w) s = fl.includes('-') ? s.padEnd(+w) : (fl.includes('0') && t !== 's' ? s.padStart(+w, '0') : s.padStart(+w)); return s;
    });
  }

  /* ---------- интерпретатор ---------- */
  const EXC_PARENT = { ZeroDivisionError: 'ArithmeticError', OverflowError: 'ArithmeticError', IndexError: 'LookupError', KeyError: 'LookupError', IndentationError: 'SyntaxError' };
  function run(src, stdin) {
    const out = []; let steps = 0, depth = 0, CUR = 1; const inp = String(stdin || '').split('\n'); if (inp.length && inp[inp.length - 1] === '') inp.pop(); let ip = 0;
    const E = (t, m) => new PyErr(t, m, CUR); const tick = () => { if (++steps > 4000000) throw new PyErr('TimeoutError', 'программа выполняется слишком долго (возможен бесконечный цикл)', CUR); };
    const G = new Scope(null); const B = Object.create(null); const MODS = Object.create(null);
    const def = (n, f) => { f.pyname = n; B[n] = f; return f; };
    const idx = (v, n, what) => { v = Number(toInt(v)); if (v < 0) v += n; if (v < 0 || v >= n) throw E('IndexError', what + ' index out of range'); return v; };
    const callable = f => f instanceof PyFunc || typeof f === 'function';

    function lookup(n, sc) { for (let s = sc; s; s = s.parent) if (n in s.v) return s.v[n]; if (n in B) return B[n]; throw E('NameError', "name '" + n + "' is not defined"); }
    function assignName(n, v, sc) {
      if (sc.glob && sc.glob.has(n)) { G.v[n] = v; return; }
      if (sc.nonl && sc.nonl.has(n)) { for (let s = sc.parent; s; s = s.parent) if (n in s.v) { s.v[n] = v; return; } }
      sc.v[n] = v;
    }
    function arith(op, a, b) {
      if (op === '+') { if (typeof a === 'string' && typeof b === 'string') return a + b; if (Array.isArray(a) && Array.isArray(b) && (a instanceof Tup) === (b instanceof Tup)) return a instanceof Tup ? mkT([...a, ...b]) : [...a, ...b]; }
      if (op === '*') { let s = null, n = null; if ((typeof a === 'string' || Array.isArray(a)) && isInt(b)) { s = a; n = b; } else if ((typeof b === 'string' || Array.isArray(b)) && isInt(a)) { s = b; n = a; } if (s !== null) { const k = Number(toNum(n)); if (k <= 0) return typeof s === 'string' ? '' : s instanceof Tup ? mkT([]) : []; if (typeof s === 'string') return s.repeat(k); let r = []; for (let i = 0; i < k; i++) r = r.concat(s); return s instanceof Tup ? mkT(r) : r; } }
      if (op === '%' && typeof a === 'string') return pctFmt(a, b);
      if (a instanceof PySet && b instanceof PySet && '|&-^'.includes(op)) { const r = new PySet(); if (op === '|') { for (const [k, v] of a.m) r.m.set(k, v); for (const [k, v] of b.m) r.m.set(k, v); } else if (op === '&') { for (const [k, v] of a.m) if (b.m.has(k)) r.m.set(k, v); } else if (op === '-') { for (const [k, v] of a.m) if (!b.m.has(k)) r.m.set(k, v); } else { for (const [k, v] of a.m) if (!b.m.has(k)) r.m.set(k, v); for (const [k, v] of b.m) if (!a.m.has(k)) r.m.set(k, v); } return r; }
      if (!isNumL(a) || !isNumL(b)) throw E('TypeError', "unsupported operand type(s) for " + op + ": '" + tname(a) + "' and '" + tname(b) + "'");
      a = toNum(a); b = toNum(b); const bi = typeof a === 'bigint' && typeof b === 'bigint';
      switch (op) {
        case '+': return bi ? a + b : Number(a) + Number(b); case '-': return bi ? a - b : Number(a) - Number(b); case '*': return bi ? a * b : Number(a) * Number(b);
        case '/': if (Number(b) === 0) throw E('ZeroDivisionError', 'division by zero'); return Number(a) / Number(b);
        case '//': if (Number(b) === 0) throw E('ZeroDivisionError', 'integer division or modulo by zero'); if (bi) { let q = a / b; if (a % b !== 0n && ((a < 0n) !== (b < 0n))) q -= 1n; return q; } return Math.floor(Number(a) / Number(b));
        case '%': if (Number(b) === 0) throw E('ZeroDivisionError', 'integer modulo by zero'); if (bi) { let r = a % b; if (r !== 0n && ((r < 0n) !== (b < 0n))) r += b; return r; } { const x = Number(a), y = Number(b); return x - Math.floor(x / y) * y; }
        case '**': if (bi && b >= 0n) { if (b > 100000n && a !== 0n && a !== 1n && a !== -1n) throw E('OverflowError', 'слишком большая степень'); return a ** b; } if (Number(a) === 0 && Number(b) < 0) throw E('ZeroDivisionError', '0.0 cannot be raised to a negative power'); return Math.pow(Number(a), Number(b));
        case '&': case '|': case '^': case '<<': case '>>': if (!bi) throw E('TypeError', "unsupported operand type(s) for " + op + ": '" + tname(a) + "' and '" + tname(b) + "'"); if (op === '&') return a & b; if (op === '|') return a | b; if (op === '^') return a ^ b; if (b < 0n) throw E('ValueError', 'negative shift count'); return op === '<<' ? a << b : a >> b;
      }
      throw E('TypeError', 'неподдерживаемая операция ' + op);
    }
    function contains(c, x) {
      if (typeof c === 'string') { if (typeof x !== 'string') throw E('TypeError', "'in <string>' requires string as left operand, not " + tname(x)); return c.includes(x); }
      if (Array.isArray(c)) return c.some(y => eq(x, y)); if (c instanceof PyDict) return c.m.has(hk(x)); if (c instanceof PySet) return c.m.has(hk(x));
      if (c instanceof PyRange) { if (!isInt(x)) return false; x = toNum(x); const { a, b, s } = c; return (s > 0n ? x >= a && x < b : x <= a && x > b) && (x - a) % s === 0n; }
      throw E('TypeError', "argument of type '" + tname(c) + "' is not iterable");
    }
    function slice(o, sl) {
      const n = typeof o === 'string' ? o.length : o.length; let st = sl.c === null || sl.c === undefined ? 1 : Number(toInt(sl.c)); if (st === 0) throw E('ValueError', 'slice step cannot be zero');
      let a = sl.a === null ? (st > 0 ? 0 : n - 1) : Number(toInt(sl.a)), b = sl.b === null ? (st > 0 ? n : -n - 1) : Number(toInt(sl.b));
      if (sl.a !== null) { if (a < 0) a += n; a = st > 0 ? Math.min(Math.max(a, 0), n) : Math.min(Math.max(a, -1), n - 1); }
      if (sl.b !== null) { if (b < 0) b += n; b = st > 0 ? Math.min(Math.max(b, 0), n) : Math.min(Math.max(b, -1), n - 1); } else if (st < 0) b = -1;
      const r = []; if (st > 0) for (let i = a; i < b; i += st) r.push(o[i]); else for (let i = a; i > b; i += st) r.push(o[i]);
      return typeof o === 'string' ? r.join('') : o instanceof Tup ? mkT(r) : r;
    }
    function getitem(o, i) {
      if (i && i.sl) { if (typeof o === 'string' || Array.isArray(o)) return slice(o, i); if (o instanceof PyRange) return slice([...iter(o)], i); }
      if (typeof o === 'string') { if (!isInt(i)) throw E('TypeError', 'string indices must be integers, not ' + "'" + tname(i) + "'"); return o[idx(i, o.length, 'string')]; }
      if (Array.isArray(o)) { if (!isInt(i)) throw E('TypeError', (o instanceof Tup ? 'tuple' : 'list') + ' indices must be integers or slices, not ' + tname(i)); return o[idx(i, o.length, o instanceof Tup ? 'tuple' : 'list')]; }
      if (o instanceof PyDict) { const e = o.m.get(hk(i)); if (!e) throw E('KeyError', repr(i)); return e[1]; }
      if (o instanceof PyRange) return toNum(o.a) + BigInt(idx(i, Number(o.len), 'range object')) * o.s;
      throw E('TypeError', "'" + tname(o) + "' object is not subscriptable");
    }
    function setitem(o, i, v) {
      if (Array.isArray(o) && !(o instanceof Tup)) { if (i && i.sl) { const r = toList(v); const n = o.length; let a = i.a === null ? 0 : Number(toInt(i.a)), b = i.b === null ? n : Number(toInt(i.b)); if (a < 0) a += n; if (b < 0) b += n; a = Math.max(0, Math.min(a, n)); b = Math.max(a, Math.min(b, n)); o.splice(a, b - a, ...r); return; } if (!isInt(i)) throw E('TypeError', 'list indices must be integers or slices, not ' + tname(i)); o[idx(i, o.length, 'list assignment')] = v; return; }
      if (o instanceof PyDict) { o.m.set(hk(i), [i, v]); return; }
      throw E('TypeError', "'" + tname(o) + "' object does not support item assignment");
    }
    function assignTo(t, v, sc) {
      if (t.k === 'name') assignName(t.n, v, sc);
      else if (t.k === 'sub') setitem(ev(t.o, sc), ev(t.i, sc), v);
      else { const vals = [...iter(v)]; if (vals.length !== t.items.length) throw E('ValueError', vals.length < t.items.length ? 'not enough values to unpack (expected ' + t.items.length + ', got ' + vals.length + ')' : 'too many values to unpack (expected ' + t.items.length + ')'); t.items.forEach((x, i) => assignTo(x, vals[i], sc)); }
    }
    function getattr(o, n) {
      if (o && o.__mod) { if (n in o) return o[n]; throw E('AttributeError', "module has no attribute '" + n + "'"); }
      let T = null; if (typeof o === 'string') T = SM; else if (o instanceof Tup) T = TM; else if (Array.isArray(o)) T = LM; else if (o instanceof PyDict) T = DM; else if (o instanceof PySet) T = XM;
      if (T && n in T) return (a, k) => T[n](o, a || [], k || {});
      throw E('AttributeError', "'" + tname(o) + "' object has no attribute '" + n + "'");
    }
    function call(f, args, kw) {
      tick();
      if (typeof f === 'function') return f(args, kw || {});
      if (!(f instanceof PyFunc)) throw E('TypeError', "'" + tname(f) + "' object is not callable");
      if (++depth > 600) { depth--; throw E('RecursionError', 'maximum recursion depth exceeded'); }
      const sc = new Scope(f.clo), saved = CUR; let ai = 0; const ps = f.params; kw = kw || {};
      try {
        for (const p of ps) {
          if (p.star === 1) { sc.v[p.n] = mkT(args.slice(ai)); ai = args.length; }
          else if (p.star === 2) { const d = new PyDict(); for (const k in kw) if (!ps.some(q => q.n === k)) d.m.set('s' + k, [k, kw[k]]); sc.v[p.n] = d; }
          else if (ai < args.length) { if (p.n in kw) throw E('TypeError', f.name + "() got multiple values for argument '" + p.n + "'"); sc.v[p.n] = args[ai++]; }
          else if (p.n in kw) sc.v[p.n] = kw[p.n]; else if (p.dv !== undefined) sc.v[p.n] = p.dv;
          else { const miss = ps.filter(q => !q.star && !(q.n in sc.v) && !(q.n in kw) && q.dv === undefined).map(q => "'" + q.n + "'"); throw E('TypeError', f.name + '() missing ' + miss.length + ' required positional argument' + (miss.length > 1 ? 's' : '') + ': ' + miss.join(', ')); }
        }
        if (ai < args.length) throw E('TypeError', f.name + '() takes ' + ps.filter(q => !q.star).length + ' positional argument' + (ps.length === 1 ? '' : 's') + ' but ' + args.length + ' ' + (args.length === 1 ? 'was' : 'were') + ' given');
        for (const k in kw) if (!ps.some(q => q.n === k || q.star === 2)) throw E('TypeError', f.name + "() got an unexpected keyword argument '" + k + "'");
        if (f.expr) return ev(f.body, sc);
        const r = block(f.body, sc); return r && r.s === 3 ? r.v : null;
      } finally { depth--; CUR = saved; }
    }
    function mkFunc(n, ps, body, sc, expr) { return new PyFunc(n, ps.map(p => ({ n: p.n, star: p.star, dv: p.d ? ev(p.d, sc) : undefined })), body, sc, expr); }
    function ev(n, sc) {
      switch (n.k) {
        case 'const': return n.v;
        case 'name': return lookup(n.n, sc);
        case 'bin': { const a = ev(n.l, sc), b = ev(n.r, sc); CUR = n.line; return arith(n.op, a, b); }
        case 'un': { const v = ev(n.e, sc); CUR = n.line; if (n.op === 'not') return !truthy(v); if (!isNumL(v)) throw E('TypeError', "bad operand type for unary " + n.op + ": '" + tname(v) + "'"); const x = toNum(v); return n.op === '-' ? -x : n.op === '~' ? (typeof x === 'bigint' ? ~x : (() => { throw E('TypeError', "bad operand type for unary ~: 'float'"); })()) : x; }
        case 'not': return !truthy(ev(n.e, sc));
        case 'and': { const a = ev(n.l, sc); return truthy(a) ? ev(n.r, sc) : a; }
        case 'or': { const a = ev(n.l, sc); return truthy(a) ? a : ev(n.r, sc); }
        case 'ifx': return truthy(ev(n.c, sc)) ? ev(n.a, sc) : ev(n.b, sc);
        case 'cmp': {
          let a = ev(n.l, sc); CUR = n.line;
          for (let i = 0; i < n.ops.length; i++) {
            const b = ev(n.rs[i], sc), op = n.ops[i]; CUR = n.line; let r;
            switch (op) { case '==': r = eq(a, b); break; case '!=': r = !eq(a, b); break; case '<': r = cmpv(a, b, op) < 0; break; case '>': r = cmpv(a, b, op) > 0; break; case '<=': r = cmpv(a, b, op) <= 0; break; case '>=': r = cmpv(a, b, op) >= 0; break; case 'in': r = contains(b, a); break; case 'not in': r = !contains(b, a); break; case 'is': r = a === b || (isNumL(a) && isNumL(b) && eq(a, b) && typeof a === typeof b && a !== a + 0); break; case 'is not': r = !(a === b); break; }
            if (!r) return false; a = b;
          } return true;
        }
        case 'tuple': return mkT(n.items.map(x => ev(x, sc)));
        case 'list': return n.items.map(x => ev(x, sc));
        case 'setl': { const s = new PySet(); n.items.forEach(x => { const v = ev(x, sc); s.m.set(hk(v), v); }); return s; }
        case 'dict': { const d = new PyDict(); n.items.forEach(([k, v]) => { const kk = ev(k, sc); d.m.set(hk(kk), [kk, ev(v, sc)]); }); return d; }
        case 'slice': return { sl: true, a: n.a ? ev(n.a, sc) : null, b: n.b ? ev(n.b, sc) : null, c: n.c ? ev(n.c, sc) : null };
        case 'sub': { const o = ev(n.o, sc), i = ev(n.i, sc); CUR = n.line; return getitem(o, i); }
        case 'attr': { const o = ev(n.o, sc); CUR = n.line; return getattr(o, n.n); }
        case 'call': {
          const f = ev(n.f, sc), args = []; for (const a of n.args) { if (a.k === 'star') args.push(...iter(ev(a.e, sc))); else args.push(ev(a, sc)); }
          const kw = {}; for (const [k, v] of n.kws) { if (k === null) { const d = ev(v, sc); for (const [kk, vv] of d.m.values()) kw[kk] = vv; } else kw[k] = ev(v, sc); }
          CUR = n.line; return call(f, args, kw);
        }
        case 'lambda': return mkFunc('<lambda>', n.ps, n.b, sc, true);
        case 'fs': return n.parts.map(x => ev(x, sc)).join('');
        case 'fv': { let v = ev(n.e, sc); CUR = n.line; if (n.conv === 'r') v = repr(v); else if (n.conv === 's') v = str(v); return fmtSpec(v, n.spec ? ev(n.spec, sc) : ''); }
        case 'comp': {
          const s2 = new Scope(sc), res = n.kind === 'dict' ? new PyDict() : n.kind === 'set' ? new PySet() : [];
          const go = gi => {
            if (gi === n.gens.length) {
              if (n.kind === 'dict') { const k = ev(n.elt, s2); res.m.set(hk(k), [k, ev(n.val, s2)]); } else if (n.kind === 'set') { const v = ev(n.elt, s2); res.m.set(hk(v), v); } else res.push(ev(n.elt, s2)); return;
            }
            const g = n.gens[gi]; for (const x of iter(ev(g.it, s2))) { tick(); assignTo(g.target, x, s2); if (g.ifs.every(c => truthy(ev(c, s2)))) go(gi + 1); }
          };
          go(0); return res;
        }
      }
      throw E('SyntaxError', 'неизвестное выражение ' + n.k);
    }
    function block(list, sc) { for (let i = 0; i < list.length; i++) { const r = exec(list[i], sc); if (r) return r; } }
    const BRK = { s: 1 }, CNT = { s: 2 };
    function excMatch(err, ty, sc) {
      if (!ty) return true; const v = ev(ty, sc); const names = (v instanceof Tup ? [...v] : [v]).map(x => x && x.excName);
      let t = err.pt; for (;;) { if (names.includes(t) || names.includes('Exception') || names.includes('BaseException')) return true; if (!EXC_PARENT[t]) return false; t = EXC_PARENT[t]; }
    }
    function exec(n, sc) {
      CUR = n.line; tick();
      switch (n.k) {
        case 'expr': ev(n.e, sc); return;
        case 'assign': { const v = ev(n.v, sc); CUR = n.line; for (const t of n.targets) assignTo(t, v, sc); return; }
        case 'aug': {
          if (n.t.k === 'name') { const a = lookup(n.t.n, sc), b = ev(n.v, sc); CUR = n.line; if (n.op === '+' && Array.isArray(a) && !(a instanceof Tup)) { a.push(...iter(b)); assignName(n.t.n, a, sc); } else assignName(n.t.n, arith(n.op, a, b), sc); }
          else { const o = ev(n.t.o, sc), i = ev(n.t.i, sc), b = ev(n.v, sc); CUR = n.line; setitem(o, i, arith(n.op, getitem(o, i), b)); } return;
        }
        case 'if': if (truthy(ev(n.test, sc))) return block(n.body, sc); else if (n.orelse) return block(n.orelse, sc); return;
        case 'while': { let broke = false; while (truthy(ev(n.test, sc))) { tick(); const r = block(n.body, sc); if (r) { if (r.s === 1) { broke = true; break; } if (r.s === 2) continue; return r; } CUR = n.line; } if (!broke && n.orelse) return block(n.orelse, sc); return; }
        case 'for': { let broke = false; const it = ev(n.it, sc); CUR = n.line; for (const x of iter(it)) { tick(); assignTo(n.target, x, sc); const r = block(n.body, sc); if (r) { if (r.s === 1) { broke = true; break; } if (r.s === 2) continue; return r; } } if (!broke && n.orelse) return block(n.orelse, sc); return; }
        case 'def': { let f = mkFunc(n.n, n.ps, n.body, sc, false); for (let i = n.decs.length - 1; i >= 0; i--) f = call(ev(n.decs[i], sc), [f], {}); assignName(n.n, f, sc); return; }
        case 'return': return { s: 3, v: n.v ? ev(n.v, sc) : null };
        case 'break': return BRK; case 'continue': return CNT; case 'pass': return;
        case 'global': sc.glob = sc.glob || new Set(); n.ns.forEach(x => sc.glob.add(x)); return;
        case 'nonlocal': sc.nonl = sc.nonl || new Set(); n.ns.forEach(x => sc.nonl.add(x)); return;
        case 'import': for (const [m, as] of n.items) { if (!MODS[m]) throw E('ModuleNotFoundError', "No module named '" + m + "'"); assignName(as, MODS[m], sc); } return;
        case 'from': { const M = MODS[n.m]; if (!M) throw E('ModuleNotFoundError', "No module named '" + n.m + "'"); for (const [a, as] of n.items) { if (a === '*') { for (const k in M) if (k !== '__mod') assignName(k, M[k], sc); } else { if (!(a in M)) throw E('ImportError', "cannot import name '" + a + "' from '" + n.m + "'"); assignName(as, M[a], sc); } } return; }
        case 'assert': if (!truthy(ev(n.c, sc))) throw E('AssertionError', n.m ? str(ev(n.m, sc)) : ''); return;
        case 'del': for (const t of n.ts) { if (t.k === 'sub') { const o = ev(t.o, sc), i = ev(t.i, sc); if (o instanceof PyDict) { if (!o.m.delete(hk(i))) throw E('KeyError', repr(i)); } else if (Array.isArray(o)) o.splice(idx(i, o.length, 'list assignment'), 1); } else if (t.k === 'name') { delete sc.v[t.n]; } } return;
        case 'raise': { if (!n.e) throw E('RuntimeError', 'No active exception to reraise'); const v = ev(n.e, sc); if (v instanceof PyExc) throw new PyErr(v.t, v.m, n.line); if (v && v.excName) throw new PyErr(v.excName, '', n.line); throw E('TypeError', 'exceptions must derive from BaseException'); }
        case 'try': {
          let res;
          try {
            try { res = block(n.body, sc); }
            catch (e) {
              let err = e; if (e instanceof RangeError) err = new PyErr('RecursionError', 'maximum recursion depth exceeded', CUR); if (!(err instanceof PyErr) || err.pt === 'TimeoutError') throw e;
              const h = n.hs.find(h => excMatch(err, h.ty, sc)); if (!h) throw err; if (h.as) assignName(h.as, new PyExc(err.pt, err.pm), sc); res = block(h.body, sc); return res;
            }
            if (!res && n.orelse) res = block(n.orelse, sc); return res;
          } finally { if (n.fin) { const r = block(n.fin, sc); if (r) return r; } }
        }
      }
      throw E('SyntaxError', 'неизвестный оператор ' + n.k);
    }

    /* --- встроенные --- */
    const kwi = (kw, k, d) => (k in kw ? kw[k] : d);
    def('print', (a, kw) => { const sep = kwi(kw, 'sep', ' '), end = kwi(kw, 'end', '\n'); out.push(a.map(x => str(x)).join(sep === null ? ' ' : sep) + (end === null ? '\n' : end)); return null; });
    def('input', a => { if (a.length) out.push(str(a[0])); if (ip >= inp.length) throw E('EOFError', 'EOF when reading a line'); const s = inp[ip++]; out.push(s + '\n'); return s; });
    def('len', a => { const v = a[0]; if (typeof v === 'string' || Array.isArray(v)) return BigInt(v.length); if (v instanceof PyDict || v instanceof PySet) return BigInt(v.m.size); if (v instanceof PyRange) return v.len; throw E('TypeError', "object of type '" + tname(v) + "' has no len()"); });
    def('range', a => { const x = a.map(toInt); if (!x.length || x.length > 3) throw E('TypeError', 'range expected 1 to 3 arguments, got ' + x.length); const r = x.length === 1 ? new PyRange(0n, x[0], 1n) : new PyRange(x[0], x[1], x[2] === undefined ? 1n : x[2]); if (r.s === 0n) throw E('ValueError', 'range() arg 3 must not be zero'); return r; });
    const mkType = (n, f) => { const g = def(n, f); g.typeName = n; return g; };
    mkType('int', (a, kw) => {
      if (!a.length) return 0n; const v = a[0], base = a[1] !== undefined ? Number(a[1]) : kw.base !== undefined ? Number(kw.base) : null;
      if (typeof v === 'string') { const s = v.trim().replace(/_/g, ''); const b = base || 10; const digs = '0123456789abcdefghijklmnopqrstuvwxyz'.slice(0, b); const re = new RegExp('^[+-]?[' + digs + ']+$', 'i'); let t = s; if (b === 16) t = t.replace(/^([+-]?)0x/i, '$1'); if (b === 2) t = t.replace(/^([+-]?)0b/i, '$1'); if (b === 8) t = t.replace(/^([+-]?)0o/i, '$1'); if (!re.test(t)) throw E('ValueError', 'invalid literal for int() with base ' + b + ': ' + repr(v)); let neg = false; if (t[0] === '-' || t[0] === '+') { neg = t[0] === '-'; t = t.slice(1); } let r = 0n; const B_ = BigInt(b); for (const ch of t.toLowerCase()) r = r * B_ + BigInt(digs.indexOf(ch)); return neg ? -r : r; }
      if (base !== null) throw E('TypeError', "int() can't convert non-string with explicit base");
      if (typeof v === 'number') { if (!Number.isFinite(v)) throw E(Number.isNaN(v) ? 'ValueError' : 'OverflowError', 'cannot convert float ' + fnum(v) + ' to integer'); return BigInt(Math.trunc(v)); }
      if (isInt(v)) return toNum(v); throw E('TypeError', "int() argument must be a string or a real number, not '" + tname(v) + "'");
    });
    mkType('float', a => { if (!a.length) return 0; const v = a[0]; if (typeof v === 'string') { const s = v.trim().replace(/_/g, ''); if (/^[+-]?(inf|infinity)$/i.test(s)) return s[0] === '-' ? -Infinity : Infinity; if (/^nan$/i.test(s)) return NaN; if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) throw E('ValueError', 'could not convert string to float: ' + repr(v)); return parseFloat(s); } if (isNumL(v)) return Number(toNum(v)); throw E('TypeError', "float() argument must be a string or a real number, not '" + tname(v) + "'"); });
    mkType('str', a => a.length ? str(a[0]) : ''); mkType('bool', a => a.length ? truthy(a[0]) : false);
    mkType('list', a => a.length ? [...iter(a[0])] : []); mkType('tuple', a => a.length ? mkT(iter(a[0])) : mkT([]));
    mkType('set', a => { const s = new PySet(); if (a.length) for (const x of iter(a[0])) s.m.set(hk(x), x); return s; });
    mkType('dict', (a, kw) => { const d = new PyDict(); if (a.length) { if (a[0] instanceof PyDict) for (const [k, v] of a[0].m.values()) d.m.set(hk(k), [k, v]); else for (const p of iter(a[0])) { const q = [...iter(p)]; d.m.set(hk(q[0]), [q[0], q[1]]); } } for (const k in kw) d.m.set('s' + k, [k, kw[k]]); return d; });
    def('abs', a => { if (!isNumL(a[0])) throw E('TypeError', "bad operand type for abs(): '" + tname(a[0]) + "'"); const x = toNum(a[0]); return x < 0 ? -x : x; });
    const sortKey = (kw, ) => kw.key ? (x => call(kw.key, [x], {})) : (x => x);
    const mm = (name, sgn) => def(name, (a, kw) => { let L = a.length === 1 ? [...iter(a[0])] : a; if (!L.length) { if ('default' in kw) return kw.default; throw E('ValueError', name + '() arg is an empty sequence'); } const kf = sortKey(kw); let best = L[0], bk = kf(best); for (let i = 1; i < L.length; i++) { const k = kf(L[i]); if (cmpv(k, bk) * sgn > 0) { best = L[i]; bk = k; } } return best; });
    mm('min', -1); mm('max', 1);
    def('sum', (a, kw) => { let s = a.length > 1 ? a[1] : 0n; for (const x of iter(a[0])) s = arith('+', s, x); return s; });
    def('sorted', (a, kw) => { const L = [...iter(a[0])], kf = sortKey(kw), K = L.map(x => [kf(x), x]); K.sort((p, q) => cmpv(p[0], q[0])); let r = K.map(x => x[1]); if (truthy(kwi(kw, 'reverse', false))) { const K2 = L.map(x => [kf(x), x]); K2.sort((p, q) => -cmpv(p[0], q[0])); r = K2.map(x => x[1]); } return r; });
    def('reversed', a => [...iter(a[0])].reverse());
    def('enumerate', (a, kw) => { let i = a[1] !== undefined ? toNum(a[1]) : kw.start !== undefined ? toNum(kw.start) : 0n; return [...iter(a[0])].map(x => mkT([i++, x])); });
    def('zip', a => { const L = a.map(x => [...iter(x)]); const n = L.length ? Math.min(...L.map(x => x.length)) : 0; const r = []; for (let i = 0; i < n; i++) r.push(mkT(L.map(x => x[i]))); return r; });
    def('map', a => { const r = []; if (a.length === 2) { for (const x of iter(a[1])) r.push(call(a[0], [x], {})); } else { const L = a.slice(1).map(x => [...iter(x)]); const n = Math.min(...L.map(x => x.length)); for (let i = 0; i < n; i++) r.push(call(a[0], L.map(x => x[i]), {})); } return r; });
    def('filter', a => [...iter(a[1])].filter(x => a[0] === null ? truthy(x) : truthy(call(a[0], [x], {}))));
    def('any', a => { for (const x of iter(a[0])) if (truthy(x)) return true; return false; }); def('all', a => { for (const x of iter(a[0])) if (!truthy(x)) return false; return true; });
    def('ord', a => { if (typeof a[0] !== 'string' || [...a[0]].length !== 1) throw E('TypeError', 'ord() expected a character, but string of length ' + (typeof a[0] === 'string' ? a[0].length : '?') + ' found'); return BigInt(a[0].codePointAt(0)); });
    def('chr', a => String.fromCodePoint(Number(toInt(a[0]))));
    const baseStr = (pre, b) => a => { const x = toInt(a[0]); return (x < 0n ? '-' : '') + pre + (x < 0n ? -x : x).toString(b); };
    def('bin', baseStr('0b', 2)); def('oct', baseStr('0o', 8)); def('hex', baseStr('0x', 16));
    def('round', a => { const v = a[0]; if (!isNumL(v)) throw E('TypeError', "type " + tname(v) + " doesn't define __round__ method"); const he = x => { const f = Math.floor(x), d = x - f; return d === 0.5 ? (f % 2 === 0 ? f : f + 1) : Math.round(x); }; if (a.length < 2 || a[1] === null) return isInt(v) ? toNum(v) : BigInt(he(v)); const nd = Number(a[1]); if (isInt(v)) return toNum(v); const k = Math.pow(10, nd); return he(v * k) / k; });
    def('pow', a => a.length === 3 ? (() => { let r = 1n, b = toInt(a[0]) % toInt(a[2]), e = toInt(a[1]); const m = toInt(a[2]); while (e > 0n) { if (e & 1n) r = r * b % m; b = b * b % m; e >>= 1n; } return r; })() : arith('**', a[0], a[1]));
    def('divmod', a => mkT([arith('//', a[0], a[1]), arith('%', a[0], a[1])]));
    def('isinstance', a => { const ts = a[1] instanceof Tup ? [...a[1]] : [a[1]]; const tn = tname(a[0]); return ts.some(t => t.typeName === tn || (t.typeName === 'int' && tn === 'bool')); });
    def('type', a => { const n = tname(a[0]); return B[n] || n; });
    def('callable', a => callable(a[0])); def('id', a => 0n); def('repr', a => repr(a[0])); def('hash', a => BigInt([...hk(a[0])].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)));
    def('next', a => { throw E('TypeError', 'next() не поддерживается'); }); def('iter', a => a[0]);
    def('exit', a => { throw new PyErr('SystemExit', '', CUR); }); B.quit = B.exit;
    const exnames = ['Exception', 'BaseException', 'ValueError', 'TypeError', 'ZeroDivisionError', 'IndexError', 'KeyError', 'NameError', 'AttributeError', 'RuntimeError', 'ArithmeticError', 'LookupError', 'AssertionError', 'OverflowError', 'RecursionError', 'StopIteration', 'EOFError', 'NotImplementedError', 'ImportError', 'ModuleNotFoundError'];
    exnames.forEach(x => { const f = def(x, a => new PyExc(x, a.length ? str(a[0]) : '')); f.excName = x; });
    /* модули */
    const fl = x => Number(toNum(x)); const mfn = (n, f) => { f.pyname = n; return f; };
    const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
    const wrapF = f => a => f(...a.map(fl));
    MODS.math = { __mod: 1, pi: Math.PI, e: Math.E, inf: Infinity, nan: NaN, sqrt: mfn('sqrt', a => { if (fl(a[0]) < 0) throw E('ValueError', 'math domain error'); return Math.sqrt(fl(a[0])); }), floor: mfn('floor', a => isInt(a[0]) ? toNum(a[0]) : BigInt(Math.floor(a[0]))), ceil: mfn('ceil', a => isInt(a[0]) ? toNum(a[0]) : BigInt(Math.ceil(a[0]))), sin: wrapF(Math.sin), cos: wrapF(Math.cos), tan: wrapF(Math.tan), atan: wrapF(Math.atan), exp: wrapF(Math.exp), fabs: wrapF(Math.abs), log: mfn('log', a => { const x = fl(a[0]); if (x <= 0) throw E('ValueError', 'math domain error'); return a.length > 1 ? Math.log(x) / Math.log(fl(a[1])) : Math.log(x); }), log2: mfn('log2', a => { if (fl(a[0]) <= 0) throw E('ValueError', 'math domain error'); return Math.log2(fl(a[0])); }), log10: wrapF(Math.log10), hypot: wrapF(Math.hypot), gcd: mfn('gcd', a => a.map(toInt).reduce(gcd, 0n)), lcm: mfn('lcm', a => a.map(toInt).reduce((x, y) => x === 0n || y === 0n ? 0n : x * y / gcd(x, y), 1n)), factorial: mfn('factorial', a => { let r = 1n; for (let i = 2n; i <= toInt(a[0]); i++) r *= i; return r; }), isqrt: mfn('isqrt', a => { const n = toInt(a[0]); if (n < 0n) throw E('ValueError', 'isqrt() argument must be nonnegative'); if (n < 2n) return n; let x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x; }), comb: mfn('comb', a => { const n = toInt(a[0]), k = toInt(a[1]); let r = 1n; for (let i = 1n; i <= k; i++) r = r * (n - k + i) / i; return r; }), isclose: mfn('isclose', a => Math.abs(fl(a[0]) - fl(a[1])) <= 1e-9 * Math.max(Math.abs(fl(a[0])), Math.abs(fl(a[1])))) };
    const combos = (L, k, ord) => { const r = [], rec = (st, cur, used) => { if (cur.length === k) { r.push(mkT(cur)); return; } for (let i = ord ? 0 : st; i < L.length; i++) { if (ord && used[i]) continue; used[i] = 1; rec(i + 1, [...cur, L[i]], used); used[i] = 0; } }; rec(0, [], []); return r; };
    MODS.itertools = { __mod: 1, permutations: mfn('permutations', a => { const L = [...iter(a[0])]; return combos(L, a[1] === undefined ? L.length : Number(a[1]), true); }), combinations: mfn('combinations', a => combos([...iter(a[0])], Number(a[1]), false)), product: mfn('product', (a, kw) => { let L = a.map(x => [...iter(x)]); const rp = kw.repeat ? Number(kw.repeat) : 1; let LL = []; for (let i = 0; i < rp; i++) LL = LL.concat(L); let r = [[]]; for (const l of LL) { const nr = []; for (const p of r) for (const x of l) nr.push([...p, x]); r = nr; } return r.map(mkT); }) };
    const lru = a => { const mk = f => { const cache = new Map(); const w = (args, kw) => { const key = args.map(x => hk(x)).join('|') + JSON.stringify(Object.keys(kw || {})); if (cache.has(key)) return cache.get(key); const r = call(f, args, kw); cache.set(key, r); return r; }; w.pyname = f.name; return w; }; return a.length === 1 && (a[0] instanceof PyFunc) ? mk(a[0]) : (b => mk(b[0])); };
    MODS.functools = { __mod: 1, lru_cache: mfn('lru_cache', lru), cache: mfn('cache', a => lru([a[0]])), reduce: mfn('reduce', a => { const L = [...iter(a[1])]; let acc = a.length > 2 ? a[2] : L.shift(); for (const x of L) acc = call(a[0], [acc, x], {}); return acc; }) };
    MODS.sys = { __mod: 1, setrecursionlimit: mfn('setrecursionlimit', () => null), maxsize: 2n ** 63n - 1n };
    MODS.random = { __mod: 1, randint: mfn('randint', a => toInt(a[0]) + BigInt(Math.floor(Math.random() * Number(toInt(a[1]) - toInt(a[0]) + 1n))), 0), random: mfn('random', () => Math.random()), choice: mfn('choice', a => { const L = [...iter(a[0])]; return L[Math.floor(Math.random() * L.length)]; }), shuffle: mfn('shuffle', a => { const L = a[0]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return null; }) };
    MODS.string = { __mod: 1, ascii_lowercase: 'abcdefghijklmnopqrstuvwxyz', ascii_uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digits: '0123456789' };

    /* методы */
    const needStr = (v, m) => { if (typeof v !== 'string') throw E('TypeError', m + ' arg must be str, not ' + tname(v)); return v; };
    const pyWs = /^[\s]+|[\s]+$/g;
    const SM = {
      upper: s => s.toUpperCase(), lower: s => s.toLowerCase(), title: s => s.toLowerCase().replace(/(^|[^\wа-яё])([\wа-яё])/g, (m, a, b) => a + b.toUpperCase()), capitalize: s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(), swapcase: s => [...s].map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join(''),
      strip: (s, a) => a.length ? s.replace(new RegExp('^[' + a[0].replace(/[\]\\^-]/g, '\\$&') + ']+|[' + a[0].replace(/[\]\\^-]/g, '\\$&') + ']+$', 'g'), '') : s.replace(pyWs, ''), lstrip: (s, a) => a.length ? s.replace(new RegExp('^[' + a[0].replace(/[\]\\^-]/g, '\\$&') + ']+'), '') : s.replace(/^\s+/, ''), rstrip: (s, a) => a.length ? s.replace(new RegExp('[' + a[0].replace(/[\]\\^-]/g, '\\$&') + ']+$'), '') : s.replace(/\s+$/, ''),
      split: (s, a, kw) => { const sep = a.length ? a[0] : kw.sep === undefined ? null : kw.sep; const mx = a[1] !== undefined ? Number(a[1]) : -1; if (sep === null) return s.trim() ? s.trim().split(/\s+/) : []; if (sep === '') throw E('ValueError', 'empty separator'); if (mx < 0) return s.split(sep); const p = s.split(sep); return p.length > mx + 1 ? [...p.slice(0, mx), p.slice(mx).join(sep)] : p; },
      join: (s, a) => { const L = [...iter(a[0])]; L.forEach((x, i) => { if (typeof x !== 'string') throw E('TypeError', 'sequence item ' + i + ': expected str instance, ' + tname(x) + ' found'); }); return L.join(s); },
      replace: (s, a) => s.split(needStr(a[0], 'replace()')).join(needStr(a[1], 'replace()')), find: (s, a) => BigInt(s.indexOf(a[0], a[1] !== undefined ? Number(a[1]) : 0)), rfind: (s, a) => BigInt(s.lastIndexOf(a[0])),
      index: (s, a) => { const i = s.indexOf(a[0]); if (i < 0) throw E('ValueError', 'substring not found'); return BigInt(i); }, count: (s, a) => { if (!a[0]) return BigInt(s.length + 1); return BigInt(s.split(a[0]).length - 1); },
      startswith: (s, a) => (a[0] instanceof Tup ? [...a[0]] : [a[0]]).some(p => s.startsWith(p)), endswith: (s, a) => (a[0] instanceof Tup ? [...a[0]] : [a[0]]).some(p => s.endsWith(p)),
      isdigit: s => /^\d+$/.test(s), isnumeric: s => /^\d+$/.test(s), isalpha: s => /^[A-Za-zЀ-ӿ]+$/.test(s), isalnum: s => /^[A-Za-z0-9Ѐ-ӿ]+$/.test(s), isupper: s => s !== s.toLowerCase() && s === s.toUpperCase(), islower: s => s !== s.toUpperCase() && s === s.toLowerCase(), isspace: s => /^\s+$/.test(s),
      zfill: (s, a) => { const w = Number(a[0]); const sg = /^[+-]/.test(s) ? s[0] : ''; return sg + s.slice(sg.length).padStart(w - sg.length, '0'); }, ljust: (s, a) => s.padEnd(Number(a[0]), a[1] || ' '), rjust: (s, a) => s.padStart(Number(a[0]), a[1] || ' '), center: (s, a) => { const w = Number(a[0]), p = w - s.length; if (p <= 0) return s; const l = Math.floor(p / 2) + (p % 2 && w % 2 ? 1 : 0); return (a[1] || ' ').repeat(l) + s + (a[1] || ' ').repeat(p - l); },
      format: (s, a, kw) => { let i = 0; return s.replace(/\{\{|\}\}|\{([^{}:!]*)(?:!([rs]))?(?::([^{}]*))?\}/g, (m, k, cv, sp) => { if (m === '{{') return '{'; if (m === '}}') return '}'; let v; if (k === '') v = a[i++]; else if (/^\d+$/.test(k)) v = a[+k]; else v = kw[k]; if (v === undefined) throw E('IndexError', 'Replacement index ' + (k === '' ? i - 1 : k) + ' out of range for positional args tuple'); if (cv === 'r') v = repr(v); return fmtSpec(v, sp || ''); }); },
      partition: (s, a) => { const i = s.indexOf(a[0]); return i < 0 ? mkT([s, '', '']) : mkT([s.slice(0, i), a[0], s.slice(i + a[0].length)]); }, splitlines: s => s.split(/\r?\n/), encode: s => s
    };
    const LM = {
      append: (l, a) => { l.push(a[0]); return null; }, extend: (l, a) => { l.push(...iter(a[0])); return null; }, pop: (l, a) => { if (!l.length) throw E('IndexError', 'pop from empty list'); return a.length ? l.splice(idx(a[0], l.length, 'pop'), 1)[0] : l.pop(); },
      insert: (l, a) => { let i = Number(toInt(a[0])); if (i < 0) i = Math.max(0, i + l.length); l.splice(Math.min(i, l.length), 0, a[1]); return null; }, remove: (l, a) => { const i = l.findIndex(x => eq(x, a[0])); if (i < 0) throw E('ValueError', 'list.remove(x): x not in list'); l.splice(i, 1); return null; },
      index: (l, a) => { const i = l.findIndex(x => eq(x, a[0])); if (i < 0) throw E('ValueError', str(a[0], true) + ' is not in list'); return BigInt(i); }, count: (l, a) => BigInt(l.filter(x => eq(x, a[0])).length),
      sort: (l, a, kw) => { const kf = sortKey(kw), rev = truthy(kwi(kw, 'reverse', false)); const K = l.map(x => [kf(x), x]); K.sort((p, q) => rev ? -cmpv(p[0], q[0]) : cmpv(p[0], q[0])); K.forEach((x, i) => l[i] = x[1]); return null; }, reverse: l => { l.reverse(); return null; }, copy: l => [...l], clear: l => { l.length = 0; return null; }
    };
    const TM = { count: LM.count, index: LM.index };
    const DM = {
      get: (d, a) => { const e = d.m.get(hk(a[0])); return e ? e[1] : a.length > 1 ? a[1] : null; }, keys: d => [...d.m.values()].map(x => x[0]), values: d => [...d.m.values()].map(x => x[1]), items: d => [...d.m.values()].map(x => mkT(x)),
      pop: (d, a) => { const k = hk(a[0]), e = d.m.get(k); if (!e) { if (a.length > 1) return a[1]; throw E('KeyError', repr(a[0])); } d.m.delete(k); return e[1]; }, setdefault: (d, a) => { const k = hk(a[0]); if (!d.m.has(k)) d.m.set(k, [a[0], a.length > 1 ? a[1] : null]); return d.m.get(k)[1]; },
      update: (d, a) => { for (const [k, v] of a[0].m.values()) d.m.set(hk(k), [k, v]); return null; }, copy: d => { const r = new PyDict(); for (const [k, v] of d.m) r.m.set(k, [...v]); return r; }, clear: d => { d.m.clear(); return null; }
    };
    const XM = {
      add: (s, a) => { s.m.set(hk(a[0]), a[0]); return null; }, remove: (s, a) => { if (!s.m.delete(hk(a[0]))) throw E('KeyError', repr(a[0])); return null; }, discard: (s, a) => { s.m.delete(hk(a[0])); return null; }, pop: s => { const k = s.m.keys().next().value; const v = s.m.get(k); s.m.delete(k); return v; },
      union: (s, a) => arith('|', s, B.set([a[0]], {})), intersection: (s, a) => arith('&', s, B.set([a[0]], {})), difference: (s, a) => arith('-', s, B.set([a[0]], {})), copy: s => { const r = new PySet(); for (const [k, v] of s.m) r.m.set(k, v); return r; }, clear: s => { s.m.clear(); return null; }, update: (s, a) => { for (const x of iter(a[0])) s.m.set(hk(x), x); return null; }
    };

    let err = null;
    try { const ast = parse(lex(src)); block(ast, G); }
    catch (e) {
      if (e instanceof PyErr) err = { type: e.pt, msg: e.pm, line: e.line || CUR };
      else if (e instanceof RangeError) err = { type: 'RecursionError', msg: 'maximum recursion depth exceeded', line: CUR };
      else err = { type: 'InternalError', msg: String(e && e.message || e), line: CUR };
      if (err.type === 'SystemExit') err = null;
    }
    return { out: out.join(''), err };
  }

  /* ---------- пояснения ошибок ---------- */
  function explain(e, src) {
    const m = e.msg, t = e.type; let h = '';
    const q = /'([^']*)'/.exec(m);
    switch (t) {
      case 'NameError': h = `Имя «${q ? q[1] : '?'}» не определено. Причины: опечатка в имени (Python различает большие и маленькие буквы), переменную ещё не создали выше по коду, либо забыли кавычки у строки (например, print(привет) вместо print("привет")).`; break;
      case 'ZeroDivisionError': h = 'Делить на ноль нельзя. Проверьте значение делителя (оно оказалось равным 0) — например, добавьте условие if b != 0.'; break;
      case 'IndexError': h = /pop from empty/.test(m) ? 'Метод pop() вызван у пустого списка — убирать нечего.' : 'Индекс вышел за границы. В последовательности из n элементов допустимы индексы от 0 до n−1 (и от −n до −1). Частая причина: цикл идёт до len(a) включительно (range(len(a)+1)) или список пуст.'; break;
      case 'KeyError': h = 'В словаре нет такого ключа. Проверьте ключ или используйте d.get(ключ, значение_по_умолчанию), либо условие if ключ in d.'; break;
      case 'ValueError': h = /invalid literal for int/.test(m) ? 'Строка не является записью целого числа в этой системе счисления (в ней есть лишние символы, пробелы, точка или буквы). Для вещественных чисел используйте float(), для ввода — int(input()).' : /could not convert string to float/.test(m) ? 'Строку нельзя превратить в вещественное число: проверьте символы (десятичный разделитель — точка, не запятая).' : /unpack/.test(m) ? 'Число переменных слева не совпадает с числом значений справа при распаковке (a, b = ...).' : /domain/.test(m) ? 'Значение вне области определения функции (например, корень из отрицательного числа или логарифм от неположительного).' : 'Значение подходящего типа, но недопустимое для этой операции.'; break;
      case 'TypeError':
        if (/unsupported operand|not supported between/.test(m)) h = 'Операция применена к значениям несовместимых типов. Например, число и строку нельзя сложить (5 + "a") или сравнить. Приведите типы: int("5"), str(5). Частая причина — забыли int() после input().';
        else if (/not callable/.test(m)) h = 'Вы пытаетесь «вызвать» как функцию то, что функцией не является: возможно, пропущен знак операции перед скобкой (a(b) вместо a*(b)) или имя переменной совпало с именем функции (sum = 0, затем sum(...)).';
        else if (/not subscriptable/.test(m)) h = 'У этого значения нет индексов: квадратные скобки [] применимы к спискам, строкам, кортежам, словарям, но не к числам.';
        else if (/not iterable/.test(m)) h = 'По этому значению нельзя «пройтись» циклом. Например, for i in 10 — нужно for i in range(10).';
        else if (/missing|positional argument|unexpected keyword/.test(m)) h = 'Число аргументов при вызове функции не совпадает с её определением (def). Проверьте, сколько параметров объявлено и сколько передано.';
        else if (/has no len/.test(m)) h = 'len() работает для строк, списков, словарей, множеств — но не для чисел.';
        else if (/indices must be integers/.test(m)) h = 'Индекс должен быть целым числом. Если получилось вещественное (после /), используйте целочисленное деление //.';
        else if (/item assignment/.test(m)) h = 'Строки и кортежи неизменяемы — присвоить a[i] = ... нельзя. Преобразуйте в список: a = list(a).';
        else h = 'Значение имеет неподходящий тип для этой операции. Проверьте типы переменных (int, float, str, list).'; break;
      case 'AttributeError': h = 'У этого объекта нет такого метода или свойства. Проверьте название метода (регистр!) и тип объекта: например, append есть у списка, но не у строки.'; break;
      case 'EOFError': h = 'Программа вызвала input(), но во входных данных строки закончились. Впишите нужные строки в поле «Ввод» (по одной на каждый input()).'; break;
      case 'RecursionError': h = 'Рекурсия слишком глубокая: у функции нет условия выхода (базового случая) или оно никогда не выполняется. Проверьте условие остановки.'; break;
      case 'TimeoutError': h = 'Программа работает слишком долго: возможно, бесконечный цикл (условие while всегда истинно, забыли изменить переменную) либо перебор слишком велик. Здесь лимит на число операций.'; break;
      case 'IndentationError': h = /unexpected indent/.test(m) ? 'Лишний отступ: строка сдвинута вправо, хотя блока (if, for, def…) выше нет.' : /expected an indented block/.test(m) ? 'После двоеточия (if, for, while, def, else…) должна идти строка с отступом (обычно 4 пробела). Блок не может быть пустым — используйте pass.' : 'Отступы не согласованы: все строки одного блока должны быть сдвинуты на одинаковое число пробелов.'; break;
      case 'AssertionError': h = 'Проверка assert не выполнилась: условие оказалось ложным.'; break;
      case 'OverflowError': h = 'Число слишком велико для этой операции.'; break;
      case 'NotImplementedError': h = 'Эта возможность Python в данном редакторе не поддерживается. Для задач ЕГЭ достаточно функций, циклов, списков, словарей, строк, math, itertools.'; break;
      case 'ModuleNotFoundError': case 'ImportError': h = 'Такого модуля здесь нет. Доступны: math, itertools, functools, random, sys, string.'; break;
      case 'SyntaxError':
        if (/never closed/.test(m)) h = 'Скобка открыта, но не закрыта. Проверьте парность () [] {} — ошибка обычно в указанной строке или в тех, что ниже.';
        else if (/unterminated string/.test(m)) h = 'Не закрыта кавычка у строки: открывающая и закрывающая кавычки должны быть одного вида.';
        else if (/expected ':'/.test(m)) h = 'Пропущено двоеточие «:» в конце строки с if / elif / else / for / while / def.';
        else if (/'==' or ':='/.test(m)) h = 'Внутри условия нужно сравнение «==», а одиночное «=» — это присваивание.';
        else if (/cannot assign/.test(m)) h = 'Слева от «=» стоит то, чему нельзя присвоить значение (число, вызов функции, выражение). Для сравнения используйте «==».';
        else if (/does not match|unmatched/.test(m)) h = 'Скобки расставлены неправильно: закрывающая скобка не того вида или лишняя.';
        else if (/expected '\)'|expected '\]'|expected '\}'/.test(m)) h = 'Не хватает закрывающей скобки или запятой между элементами. Проверьте строку целиком.';
        else if (/invalid character/.test(m)) h = 'В коде встретился недопустимый символ (например, типографские кавычки «» “” или длинное тире). Используйте обычные " и \'.';
        else h = 'Нарушены правила записи кода. Посмотрите на выделенную строку и на строку перед ней: чаще всего не хватает двоеточия, скобки, оператора или стоит лишний символ.'; break;
      default: h = 'Неожиданная ошибка выполнения.';
    }
    const L = src.split('\n')[e.line - 1];
    return { head: `${t}: ${m}`, line: e.line, code: L, hint: h };
  }


  /* ---------- автоисправление ---------- */
  const BUILTIN_NAMES = ['print', 'input', 'len', 'range', 'int', 'float', 'str', 'list', 'sum', 'max', 'min', 'abs', 'sorted', 'round', 'bin', 'hex', 'oct', 'set', 'dict', 'tuple', 'enumerate', 'zip', 'map', 'filter', 'ord', 'chr', 'any', 'all', 'reversed', 'bool', 'True', 'False', 'None', 'math'];
  function lev(a, b) { const d = []; for (let i = 0; i <= a.length; i++) { d[i] = [i]; } for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
  function suggest0(e, src) {
    const lines = src.split('\n'), L = e.line - 1, m = e.msg, t = e.type;
    const ln = i => lines[i] === undefined ? '' : lines[i], indOf = s => /^[ \t]*/.exec(s)[0], blank = s => !s.trim() || /^\s*#/.test(s);
    const prevNB = i => { for (let k = i - 1; k >= 0; k--) if (!blank(lines[k])) return k; return -1; };
    const one = (i, text, why) => ({ start: i, del: 1, ins: [text], why, at: e.line - 1 });
    const trimR = s => s.replace(/\s+$/, '');
    const q = /'([^']*)'/.exec(m);
    const wrapInput = text => { const re = /(?<!\bint\()(?<!\bfloat\()\binput\(/g; const mt = re.exec(text); if (!mt) return null; let d = 0, i = mt.index + mt[0].length - 1; for (; i < text.length; i++) { if (text[i] === '(') d++; else if (text[i] === ')') { d--; if (!d) break; } } if (d) return null; return text.slice(0, mt.index) + 'int(' + text.slice(mt.index, i + 1) + ')' + text.slice(i + 1); };
    if (t === 'SyntaxError') {
      if (/expected ':'/.test(m)) return one(L, trimR(ln(L)) + ':', 'Добавлено двоеточие в конце строки.');
      if (/'==' or ':='/.test(m)) { const s = ln(L); for (let i = 0; i < s.length; i++) if (s[i] === '=' && !'=!<>'.includes(s[i - 1] || ' ') && s[i + 1] !== '=') return one(L, s.slice(0, i) + '==' + s.slice(i + 1), 'В условии «=» заменено на «==» (сравнение).'); }
      if (/never closed/.test(m)) { const s = ln(L), st = []; let qq = null; for (const c of s) { if (qq) { if (c === qq) qq = null; continue; } if (c === '"' || c === "'") qq = c; else if ('([{'.includes(c)) st.push(c); else if (')]}'.includes(c)) st.pop(); } if (st.length) { const cl = st.reverse().map(c => ({ '(': ')', '[': ']', '{': '}' }[c])).join(''), tr = trimR(ln(L)); return one(L, /:$/.test(tr) ? tr.slice(0, -1) + cl + ':' : tr + cl, 'Закрыта открытая скобка.'); } }
      if (/unterminated string/.test(m)) { const s = ln(L); let qq = null; for (const c of s) { if (qq) { if (c === qq) qq = null; continue; } if (c === '"' || c === "'") qq = c; } if (qq) { const tm = /[)\]}]*\s*$/.exec(s); return one(L, s.slice(0, tm.index) + qq + s.slice(tm.index), 'Закрыта кавычка.'); } }
      if (/invalid character/.test(m)) { const s = ln(L).replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/[—–−]/g, '-'); if (s !== ln(L)) return one(L, s, 'Типографские символы заменены на обычные.'); }
    }
    if (t === 'IndentationError') {
      if (/expected an indented block/.test(m)) { let lastNB = -1; for (let k = lines.length - 1; k >= 0; k--) if (!blank(lines[k])) { lastNB = k; break; } const h = (L >= lastNB && /:\s*$/.test(ln(L))) ? L : prevNB(L > lines.length ? lines.length : L); const hi = indOf(ln(h)); if (h < 0) return null; if (h === L || blank(ln(L)) || L >= lines.length) return { start: h + 1, del: 0, ins: [hi + '    pass'], why: 'Блок не может быть пустым — добавлено pass (или впишите тело блока).', at: h }; return one(L, hi + '    ' + ln(L).trim(), 'Тело блока сдвинуто вправо на 4 пробела.'); }
      if (/unexpected indent/.test(m)) { const h = prevNB(L); return one(L, (h >= 0 ? indOf(ln(h)) : '') + ln(L).trim(), 'Лишний отступ убран — строка выровнена по предыдущей.'); }
      if (/unindent does not match/.test(m)) { const cur = indOf(ln(L)).length; let best = ''; for (let k = 0; k < L; k++) { if (blank(lines[k])) continue; const i = indOf(lines[k]); if (i.length < cur && i.length >= best.length) best = i; } return one(L, best + ln(L).trim(), 'Отступ выровнен по ближайшему внешнему блоку.'); }
    }
    if (t === 'NameError' && q) {
      const name = q[1]; const def = new Set(BUILTIN_NAMES);
      let mt; const re1 = /^[ \t]*([A-Za-z_Ѐ-ӿ]\w*)[ \t]*(?:[-+*\/%]|\/\/|\*\*)?=(?!=)/gm; while ((mt = re1.exec(src))) def.add(mt[1]);
      const re2 = /\bfor\s+([\wЀ-ӿ, ]+?)\s+in\b/g; while ((mt = re2.exec(src))) mt[1].split(',').forEach(x => def.add(x.trim()));
      const re3 = /\bdef\s+([\wЀ-ӿ]+)\s*\(([^)]*)\)/g; while ((mt = re3.exec(src))) { def.add(mt[1]); mt[2].split(',').forEach(x => def.add(x.split('=')[0].trim())); }
      let best = null, bd = 99; def.forEach(c => { if (!c || c === name) return; const d = lev(name.toLowerCase(), c.toLowerCase()); if (d < bd && d <= (name.length <= 3 ? 1 : 2)) { bd = d; best = c; } });
      const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), re = new RegExp('(?<![\\w\\u0400-\\u04FF])' + esc + '(?![\\w\\u0400-\\u04FF])', 'g');
      if (best) return one(L, ln(L).replace(re, best), 'Имя «' + name + '» заменено на похожее существующее «' + best + '».');
      const pm = new RegExp('^(\\s*print\\(\\s*)' + esc + '(\\s*\\))').exec(ln(L)); if (pm) return one(L, ln(L).replace(new RegExp('print\\(\\s*' + esc + '\\s*\\)'), 'print("' + name + '")'), 'Текст нужно заключать в кавычки.');
    }
    if (t === 'IndexError') { for (let k = L; k >= 0; k--) { const r = /(range\(\s*(?:[^,()]*,\s*)?len\([^)]*\))\s*\+\s*1\s*\)/; if (r.test(lines[k])) return Object.assign(one(k, lines[k].replace(r, '$1)'), 'В range убрано «+ 1»: индексы заканчиваются на len(a) − 1.'), { at: L }); } }
    if (t === 'TypeError' && /'str'/.test(m)) {
      let w = wrapInput(ln(L)); if (w !== null) return one(L, w, 'Ввод преобразован в число: int(input()).');
      const names = (ln(L).match(/[A-Za-z_Ѐ-ӿ]\w*/g) || []);
      for (const n of names) for (let k = L - 1; k >= 0; k--) { if (new RegExp('^\\s*' + n + '\\s*=\\s*input\\(').test(lines[k])) { w = wrapInput(lines[k]); if (w !== null) return Object.assign(one(k, w, 'Значение переменной «' + n + '» получено из input() как строка — преобразовано в число: int(input()).'), { at: L }); } }
    }
    if (t === 'ValueError' && /invalid literal for int/.test(m) && /'[^']*\.[^']*'/.test(m) && /int\(/.test(ln(L))) return one(L, ln(L).replace(/int\(/, 'float('), 'Строка содержит дробное число — использован float().');
    if (t === 'ZeroDivisionError' && !/:\s*$/.test(ln(L)) && !blank(ln(L))) {
      const s = ln(L); let d = /(?:\/\/|\/|%)\s*([A-Za-z_Ѐ-ӿ]\w*)/.exec(s); let dv = d && d[1]; if (!dv) { d = /(?:\/\/|\/|%)\s*\(([^()]*)\)/.exec(s); dv = d && '(' + d[1] + ')'; }
      if (dv) { const ind = indOf(s); return { start: L, del: 1, ins: [ind + 'if ' + dv + ' != 0:', ind + '    ' + s.trim(), ind + 'else:', ind + '    print("Делить на ноль нельзя")'], why: 'Добавлена проверка делителя перед делением.', at: L }; }
    }
    return null;
  }
  function suggest(e, src) {
    let f = null; try { f = suggest0(e, src); } catch (x) { f = null; }
    if (!f) return null;
    try {
      const r = run(applyFix(src, f), '');
      if (r.err && r.err.type === e.type && (/Syntax|Indent/.test(e.type) || r.err.line === e.line || r.err.msg === e.msg)) return null;
      if (r.err && /Syntax|Indent/.test(r.err.type)) return null;
    } catch (x) { return null; }
    return f;
  }
  function applyFix(src, f) { const l = src.split('\n'); l.splice(f.start, f.del, ...f.ins); return l.join('\n'); }

  EXN.py = { run, explain, suggest, applyFix };
})();
