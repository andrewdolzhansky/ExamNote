/* ExamNote — ядро данных: помощники для описания тем.
   Разметка формул в тексте: frac{a}{b}, sqrt{x}, root{n}{x}, ^{...} или ^2, _{...} или _1.
   Блоки темы:
     H(текст)            заголовок подраздела
     P(текст)            абзац
     D(текст)            определение
     R(текст)            правило / ключевой тезис
     F(формула, подпись) формула (с кнопкой копирования)
     L(...пункты)        список
     C(код)              код
     E(текст)            короткий пример
     X(название, ...шаги) разбор задачи по шагам
     W(текст)            подводный камень (в приложении пока скрыт)
     M(id, подпись)      интерактивная 3D-модель (m3d.js) прямо в тексте
     S(id, название)     начало подтемы: блоки до следующего S принадлежат ей (у подтемы свои заметки и тест)
     Q(вопрос, [варианты], номерВерного, пояснение)  вопрос мини-квиза */
(function () {
  'use strict';
  const EXN = (window.EXN = window.EXN || { subjects: [] });
  const mk = t => x => ({ t, x });
  const H = mk('h'), P = mk('p'), D = mk('d'), R = mk('r'), E = mk('e'), W = mk('w');
  const F = (x, c) => ({ t: 'f', x, c });
  const L = (...x) => ({ t: 'l', x });
  const C = x => ({ t: 'c', x });
  const X = (title, ...steps) => ({ t: 'x', x: title, steps });
  /* Варианты ответа циклически сдвигаются по хэшу вопроса, чтобы верный ответ не стоял всегда на одном месте. */
  const Q = (q, o, a, why) => {
    let h = 0; for (let i = 0; i < q.length; i++) h = (h * 31 + q.charCodeAt(i)) >>> 0;
    const n = o.length, k = h % n;
    const o2 = o.map((_, i) => o[(i - k + n) % n]);
    return { t: 'q', q, o: o2, a: (a + k) % n, why };
  };
  const S = (id, x) => ({ t: 's', id, x });
  const M = (id, x) => ({ t: 'm', id, x });
  const T = (id, title, tags, blocks) => ({ id, title, tags, blocks });
  EXN.h = { H, P, D, R, F, E, W, L, C, X, Q, T, S, M };

  const find = id => EXN.subjects.find(s => s.id === id);
  /* Добавить предмет или заменить предмет с тем же id. */
  EXN.put = s => {
    const i = EXN.subjects.findIndex(x => x.id === s.id);
    if (i < 0) EXN.subjects.push(s); else EXN.subjects[i] = s;
  };
  /* Добавить темы в раздел предмета (раздел создаётся, если его нет). */
  EXN.ext = (subjectId, sectionId, sectionName, topics) => {
    const s = find(subjectId);
    if (!s) throw new Error('ext: нет предмета ' + subjectId);
    let sec = s.sections.find(x => x.id === sectionId);
    if (!sec) { sec = { id: sectionId, name: sectionName, topics: [] }; s.sections.push(sec); }
    sec.topics.push(...topics);
  };
  /* Дописать блоки (например, разбор по шагам и вопросы квиза) в уже созданную тему. */
  EXN.addB = (subjectId, topicId, blocks) => {
    const s = find(subjectId);
    if (!s) throw new Error('addB: нет предмета ' + subjectId);
    for (const sec of s.sections) {
      const t = sec.topics.find(x => x.id === topicId);
      if (t) { t.blocks.push(...blocks); return; }
    }
    throw new Error('addB: нет темы ' + subjectId + '/' + topicId);
  };
})();
