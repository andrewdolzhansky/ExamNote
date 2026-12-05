/* ExamNote — английский: таблица времён, пассив, условные, косвенная речь, неправильные глаголы, тренажёры. */
(function () {
  'use strict';
  const EXN = window.EXN = window.EXN || {};
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const TABS = [['tenses', 'Времена'], ['passive', 'Пассив'], ['cond', 'Условные'], ['reported', 'Косв. речь'], ['irreg', 'Глаголы'], ['drill', 'Тренажёр']];
  // [код, название, ру, +, −, ?, маркеры, употребление, пример, перевод]
  const T = [
    ['ps', 'Present Simple', 'Настоящее простое', 'V1 / V1+s (he, she, it)', 'do not / does not + V1', 'Do / Does + S + V1?', 'always, usually, often, sometimes, never, every day, on Mondays', 'Регулярные действия, факты, расписания, состояния', 'She works every day.', 'Она работает каждый день.'],
    ['pc', 'Present Continuous', 'Настоящее длительное', 'am / is / are + V-ing', 'am / is / are not + V-ing', 'Am / Is / Are + S + V-ing?', 'now, at the moment, at present, today, Look!, Listen!', 'Действие в момент речи; запланированное будущее; раздражающая привычка (always)', 'I am reading now.', 'Я читаю сейчас.'],
    ['pp', 'Present Perfect', 'Настоящее совершённое', 'have / has + V3', 'have / has not + V3', 'Have / Has + S + V3?', 'already, yet, just, ever, never, so far, recently, lately, today, this week, since, for', 'Результат к настоящему моменту; опыт; действие, начатое в прошлом и связанное с настоящим', 'I have just finished.', 'Я только что закончил.'],
    ['ppc', 'Present Perfect Continuous', 'Настоящее совершённое длительное', 'have / has been + V-ing', 'have / has not been + V-ing', 'Have / Has + S + been + V-ing?', 'for, since, all day, lately, recently, how long', 'Действие длилось и продолжается или только что закончилось (виден результат)', 'I have been waiting for an hour.', 'Я жду уже час.'],
    ['pa', 'Past Simple', 'Прошедшее простое', 'V2 / V+ed', 'did not + V1', 'Did + S + V1?', 'yesterday, ago, last week, in 1990, then, when, the other day', 'Завершённое действие в прошлом, последовательность событий', 'He visited Rome last year.', 'Он посетил Рим в прошлом году.'],
    ['pac', 'Past Continuous', 'Прошедшее длительное', 'was / were + V-ing', 'was / were not + V-ing', 'Was / Were + S + V-ing?', 'at 5 o’clock yesterday, while, when, all day yesterday, from 2 till 4', 'Процесс в конкретный момент прошлого; фон для другого действия', 'I was sleeping at 10.', 'Я спал в 10.'],
    ['pap', 'Past Perfect', 'Прошедшее совершённое', 'had + V3', 'had not + V3', 'Had + S + V3?', 'by the time, before, after, already, by 5 o’clock yesterday, when', 'Действие, произошедшее раньше другого действия в прошлом', 'When I came, she had left.', 'Когда я пришёл, она уже ушла.'],
    ['papc', 'Past Perfect Continuous', 'Прошедшее совершённое длительное', 'had been + V-ing', 'had not been + V-ing', 'Had + S + been + V-ing?', 'for, since, before, by the time (+ длительность)', 'Длительное действие, предшествовавшее моменту/действию в прошлом', 'He had been working for 2 hours when I called.', 'Он работал уже 2 часа, когда я позвонил.'],
    ['fs', 'Future Simple', 'Будущее простое', 'will + V1', 'will not (won’t) + V1', 'Will + S + V1?', 'tomorrow, next week, soon, in a year, probably, I think, perhaps', 'Спонтанное решение, обещание, предсказание, факт о будущем', 'I will call you tomorrow.', 'Я позвоню тебе завтра.'],
    ['fc', 'Future Continuous', 'Будущее длительное', 'will be + V-ing', 'will not be + V-ing', 'Will + S + be + V-ing?', 'at 5 tomorrow, this time tomorrow, all day tomorrow', 'Процесс в конкретный момент будущего', 'This time tomorrow I will be flying.', 'Завтра в это время я буду лететь.'],
    ['fp', 'Future Perfect', 'Будущее совершённое', 'will have + V3', 'will not have + V3', 'Will + S + have + V3?', 'by 5 tomorrow, by the end of the year, by next week, by then', 'Действие завершится к определённому моменту в будущем', 'I will have finished by Friday.', 'Я закончу к пятнице.'],
    ['fpc', 'Future Perfect Continuous', 'Будущее совершённое длительное', 'will have been + V-ing', 'will not have been + V-ing', 'Will + S + have been + V-ing?', 'by … for (by next May I will have been working for 5 years)', 'Длительность действия к моменту в будущем (в ЕГЭ редко)', 'By June she will have been teaching for 10 years.', 'К июню она будет преподавать уже 10 лет.']
  ];
  const ROWS = ['Simple', 'Continuous', 'Perfect', 'Perfect Continuous'], COLS = ['Present', 'Past', 'Future'];
  const cell = (r, c) => T[c === 0 ? r : c === 1 ? 4 + r : 8 + r];
  const PASS = [
    ['Present Simple', 'am / is / are + V3', 'The letter is written every day.', 'Письмо пишется каждый день.'],
    ['Past Simple', 'was / were + V3', 'The house was built in 1990.', 'Дом построили в 1990 г.'],
    ['Future Simple', 'will be + V3', 'The work will be done tomorrow.', 'Работа будет сделана завтра.'],
    ['Present Continuous', 'am / is / are being + V3', 'The road is being repaired now.', 'Дорогу сейчас ремонтируют.'],
    ['Past Continuous', 'was / were being + V3', 'The bridge was being built then.', 'Мост тогда строился.'],
    ['Present Perfect', 'have / has been + V3', 'The task has been solved.', 'Задача решена.'],
    ['Past Perfect', 'had been + V3', 'The book had been read before.', 'Книга была прочитана раньше.'],
    ['Future Perfect', 'will have been + V3', 'It will have been done by 5.', 'Это будет сделано к 5.'],
    ['Модальные глаголы', 'can / must / should / may + be + V3', 'The task must be done.', 'Задачу нужно выполнить.'],
    ['Инфинитив', 'to be + V3', 'He wants to be invited.', 'Он хочет, чтобы его пригласили.']
  ];
  const COND = [
    ['Zero (0)', 'If + Present Simple, Present Simple', 'Общие факты, законы природы', 'If you heat ice, it melts.'],
    ['First (1)', 'If + Present Simple, will + V1', 'Реальное условие в будущем', 'If it rains, we will stay at home.'],
    ['Second (2)', 'If + Past Simple, would + V1', 'Нереальное/маловероятное в настоящем или будущем (were для всех лиц)', 'If I were you, I would go.'],
    ['Third (3)', 'If + Past Perfect, would have + V3', 'Нереальное условие в прошлом (сожаление)', 'If I had studied, I would have passed.'],
    ['Mixed', 'If + Past Perfect, would + V1', 'Прошлое условие — результат в настоящем', 'If I had slept, I would be fresh now.'],
    ['I wish (настоящее)', 'I wish + Past Simple', 'Сожаление о настоящем', 'I wish I knew the answer.'],
    ['I wish (прошлое)', 'I wish + Past Perfect', 'Сожаление о прошлом', 'I wish I had come earlier.'],
    ['I wish (будущее)', 'I wish + would + V1', 'Недовольство чужим действием', 'I wish he would stop talking.']
  ];
  const REP = [['Present Simple', 'Past Simple'], ['Present Continuous', 'Past Continuous'], ['Present Perfect', 'Past Perfect'], ['Past Simple', 'Past Perfect'], ['will', 'would'], ['can', 'could'], ['may', 'might'], ['must', 'had to'], ['Past Perfect', 'Past Perfect (без изменений)']];
  const REPW = [['now', 'then'], ['today', 'that day'], ['yesterday', 'the day before'], ['tomorrow', 'the next day'], ['ago', 'before'], ['here', 'there'], ['this', 'that'], ['next week', 'the following week'], ['last week', 'the week before']];
  const IRR = `be|was / were|been|быть
beat|beat|beaten|бить
become|became|become|становиться
begin|began|begun|начинать
bend|bent|bent|гнуть
bind|bound|bound|связывать
bite|bit|bitten|кусать
bleed|bled|bled|кровоточить
blow|blew|blown|дуть
break|broke|broken|ломать
breed|bred|bred|разводить
bring|brought|brought|приносить
broadcast|broadcast|broadcast|транслировать
build|built|built|строить
burn|burnt / burned|burnt / burned|гореть
burst|burst|burst|взрываться
buy|bought|bought|покупать
cast|cast|cast|бросать
catch|caught|caught|ловить
choose|chose|chosen|выбирать
cling|clung|clung|цепляться
come|came|come|приходить
cost|cost|cost|стоить
creep|crept|crept|ползти
cut|cut|cut|резать
deal|dealt|dealt|иметь дело
dig|dug|dug|копать
do|did|done|делать
draw|drew|drawn|рисовать
dream|dreamt / dreamed|dreamt / dreamed|мечтать
drink|drank|drunk|пить
drive|drove|driven|водить
eat|ate|eaten|есть
fall|fell|fallen|падать
feed|fed|fed|кормить
feel|felt|felt|чувствовать
fight|fought|fought|бороться
find|found|found|находить
flee|fled|fled|убегать
fling|flung|flung|швырять
fly|flew|flown|летать
forbid|forbade|forbidden|запрещать
forget|forgot|forgotten|забывать
forgive|forgave|forgiven|прощать
freeze|froze|frozen|замерзать
get|got|got|получать
give|gave|given|давать
go|went|gone|идти
grind|ground|ground|молоть
grow|grew|grown|расти
hang|hung|hung|вешать
have|had|had|иметь
hear|heard|heard|слышать
hide|hid|hidden|прятать
hit|hit|hit|ударять
hold|held|held|держать
hurt|hurt|hurt|ранить
keep|kept|kept|хранить
know|knew|known|знать
lay|laid|laid|класть
lead|led|led|вести
leap|leapt / leaped|leapt / leaped|прыгать
learn|learnt / learned|learnt / learned|учить
leave|left|left|покидать
lend|lent|lent|одалживать
let|let|let|позволять
lie|lay|lain|лежать
light|lit|lit|зажигать
lose|lost|lost|терять
make|made|made|делать
mean|meant|meant|означать
meet|met|met|встречать
overcome|overcame|overcome|преодолевать
pay|paid|paid|платить
put|put|put|класть
quit|quit|quit|бросать
read|read|read|читать
ride|rode|ridden|ездить
ring|rang|rung|звонить
rise|rose|risen|подниматься
run|ran|run|бежать
say|said|said|говорить
see|saw|seen|видеть
seek|sought|sought|искать
sell|sold|sold|продавать
send|sent|sent|посылать
set|set|set|устанавливать
sew|sewed|sewn|шить
shake|shook|shaken|трясти
shine|shone|shone|светить
shoot|shot|shot|стрелять
show|showed|shown|показывать
shrink|shrank|shrunk|сжиматься
shut|shut|shut|закрывать
sing|sang|sung|петь
sink|sank|sunk|тонуть
sit|sat|sat|сидеть
sleep|slept|slept|спать
slide|slid|slid|скользить
smell|smelt / smelled|smelt / smelled|пахнуть
speak|spoke|spoken|говорить
spell|spelt / spelled|spelt / spelled|писать по буквам
spend|spent|spent|тратить
spin|spun|spun|прясть
split|split|split|расщеплять
spoil|spoilt / spoiled|spoilt / spoiled|портить
spread|spread|spread|распространять
stand|stood|stood|стоять
steal|stole|stolen|красть
strike|struck|struck|ударять
swear|swore|sworn|клясться
sweep|swept|swept|мести
swim|swam|swum|плавать
swing|swung|swung|качаться
take|took|taken|брать
teach|taught|taught|учить
tear|tore|torn|рвать
tell|told|told|рассказывать
think|thought|thought|думать
throw|threw|thrown|бросать
understand|understood|understood|понимать
undertake|undertook|undertaken|предпринимать
upset|upset|upset|расстраивать
wake|woke|woken|будить
wear|wore|worn|носить
weave|wove|woven|ткать
weep|wept|wept|плакать
win|won|won|выигрывать
withdraw|withdrew|withdrawn|отзывать
write|wrote|written|писать`.split('\n').map(l => l.split('|'));
  // тренажёр времён: [предложение с ____, индекс времени T (код)]
  const DR = [
    ['She ____ (go) to school every day.', 'ps', 'goes'], ['Look! It ____ (rain).', 'pc', 'is raining'], ['I ____ (already / do) my homework.', 'pp', 'have already done'], ['They ____ (wait) for you for two hours.', 'ppc', 'have been waiting'],
    ['We ____ (visit) Paris last summer.', 'pa', 'visited'], ['At 8 o’clock yesterday he ____ (sleep).', 'pac', 'was sleeping'], ['When I arrived, the film ____ (already / start).', 'pap', 'had already started'], ['She was tired because she ____ (work) all day.', 'papc', 'had been working'],
    ['I think it ____ (rain) tomorrow.', 'fs', 'will rain'], ['This time next week I ____ (lie) on the beach.', 'fc', 'will be lying'], ['By Friday I ____ (finish) the project.', 'fp', 'will have finished'], ['By next May he ____ (work) here for 5 years.', 'fpc', 'will have been working'],
    ['Water ____ (boil) at 100 °C.', 'ps', 'boils'], ['He ____ (not / see) her since Monday.', 'pp', 'has not seen'], ['While I ____ (cook), the phone rang.', 'pac', 'was cooking'], ['Don’t worry, I ____ (help) you.', 'fs', 'will help'],
    ['I ____ (live) here since 2015.', 'pp', 'have lived'], ['He ____ (leave) the house ten minutes ago.', 'pa', 'left'], ['She ____ (read) now, don’t disturb her.', 'pc', 'is reading'], ['After he ____ (finish) work, he went home.', 'pap', 'had finished']
  ];
  const nameOf = code => T.find(t => t[0] === code)[1];

  function tenses(el) {
    let sel = [0, 0];
    const hd = ['Present', 'Past', 'Future'];
    const draw = () => {
      const o = cell(sel[0], sel[1]);
      el.querySelector('.etg').innerHTML = `<div class="etr"><b></b>${hd.map(h => `<b>${h}</b>`).join('')}</div>` + ROWS.map((r, ri) => `<div class="etr"><b>${r.replace(' ', '<br>')}</b>${COLS.map((c, ci) => { const t = cell(ri, ci); return `<button class="etc ${sel[0] === ri && sel[1] === ci ? 'on' : ''}" data-r="${ri}" data-c="${ci}">${esc(t[3])}</button>`; }).join('')}</div>`).join('');
      el.querySelector('.etd').innerHTML = `<div class="etn">${esc(o[1])}</div><div class="etru">${esc(o[2])}</div>
        <div class="etf"><span class="p">＋</span>${esc(o[3])}</div><div class="etf"><span class="m">−</span>${esc(o[4])}</div><div class="etf"><span class="q">?</span>${esc(o[5])}</div>
        <div class="etl">Маркеры</div><div>${esc(o[6])}</div><div class="etl">Когда использовать</div><div>${esc(o[7])}</div><div class="etl">Пример</div><div class="etx">${esc(o[8])}<small>${esc(o[9])}</small></div>`;
    };
    el.innerHTML = `<p class="eth">Нажмите на ячейку таблицы — ниже откроется формула, маркеры и пример.</p><div class="etg"></div><div class="etd"></div>`;
    el.querySelector('.etg').addEventListener('click', e => { const b = e.target.closest('.etc'); if (!b) return; sel = [+b.dataset.r, +b.dataset.c]; draw(); el.querySelector('.etd').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    draw();
  }
  const table = (head, rows) => `<div class="ett"><div class="etr2 h">${head.map(h => `<b>${h}</b>`).join('')}</div>${rows.map(r => `<div class="etr2">${r.map((c, i) => `<span class="${i === 1 ? 'f' : ''}">${esc(c)}</span>`).join('')}</div>`).join('')}</div>`;
  const pages = {
    passive: el => { el.innerHTML = `<p class="eth">Пассив: <b>to be + V3</b>. Дополнение активной фразы становится подлежащим, глагол — в форме be + V3, исполнитель — с by.</p>${table(['Время', 'Формула', 'Пример', 'Перевод'], PASS)}<p class="eth">Future Continuous и все Perfect Continuous в пассиве не употребляются.</p>`; },
    cond: el => { el.innerHTML = `<p class="eth">В части с if нет will/would. Для всех лиц в Second: <b>If I were…</b></p>${table(['Тип', 'Формула', 'Когда', 'Пример'], COND)}`; },
    reported: el => { el.innerHTML = `<p class="eth">Если вводный глагол в прошедшем (said, told, asked) — времена «сдвигаются назад».</p>${table(['Прямая речь', 'Косвенная речь'], REP.map(r => [r[0], r[1]]))}<p class="eth">Слова-маркеры времени и места:</p>${table(['Прямая', 'Косвенная'], REPW)}<p class="eth"><b>Вопросы</b>: общий — if / whether, порядок слов прямой (He asked if I knew). Специальный — вопросительное слово + прямой порядок. <b>Приказы</b>: told / asked + (not) to V1.</p>`; },
    irreg: el => {
      let hide = false, q = '';
      el.innerHTML = `<input class="wsi" type="search" placeholder="Поиск глагола (английский или русский)…"><label class="m3ck" style="margin:8px 0"><input type="checkbox" id="eh"> Скрыть V2 и V3 (нажмите на строку, чтобы открыть)</label><div class="ett eirr"></div>`;
      const box = el.querySelector('.eirr'), draw = () => {
        const f = IRR.filter(r => !q || (r[0] + ' ' + r[3]).toLowerCase().includes(q));
        box.innerHTML = `<div class="etr2 h irr"><b>V1</b><b>V2</b><b>V3</b><b>Перевод</b></div>` + f.map(r => `<div class="etr2 irr ${hide ? 'hid' : ''}"><span class="f">${r[0]}</span><span class="v">${r[1]}</span><span class="v">${r[2]}</span><span>${r[3]}</span></div>`).join('') + (f.length ? '' : '<div class="eth" style="padding:10px">Не найдено</div>');
      };
      el.querySelector('input[type=search]').addEventListener('input', e => { q = e.target.value.toLowerCase().trim(); draw(); });
      el.querySelector('#eh').addEventListener('change', e => { hide = e.target.checked; draw(); });
      box.addEventListener('click', e => { const r = e.target.closest('.etr2.hid'); if (r) r.classList.toggle('open'); });
      draw();
    },
    drill: el => {
      let mode = 'tense', i = 0, score = 0, order = [], ans = false, IR = [];
      const sh = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      const start = m => { mode = m; i = 0; score = 0; ans = false; order = m === 'tense' ? sh(DR).slice(0, 12) : sh(IRR).slice(0, 10); draw(); };
      const draw = () => {
        if (i >= order.length) { el.innerHTML = `<div class="etd"><div class="etn">Результат: ${score} из ${order.length}</div><button class="tb" id="dr1">Времена ещё раз</button> <button class="tb" id="dr2">Глаголы ещё раз</button></div>`; el.querySelector('#dr1').onclick = () => start('tense'); el.querySelector('#dr2').onclick = () => start('irr'); return; }
        const o = order[i], head = `<div class="chips"><button class="chip ${mode === 'tense' ? 'on' : ''}" data-m="tense">Времена</button><button class="chip ${mode === 'irr' ? 'on' : ''}" data-m="irr">Неправильные глаголы</button></div><div class="eth">${i + 1} / ${order.length} · верно ${score}</div>`;
        if (mode === 'tense') {
          const wrong = sh(T.filter(t => t[0] !== o[1])).slice(0, 3).map(t => t[0]), opts = sh([o[1], ...wrong]);
          el.innerHTML = head + `<div class="etd"><div class="etn" style="font-size:1.05rem">${esc(o[0])}</div><div class="eth">Какое время нужно?</div>${opts.map(c => `<button class="tb eopt" data-c="${c}">${nameOf(c)}</button>`).join('')}<div class="eres"></div></div>`;
          el.querySelectorAll('.eopt').forEach(b => b.onclick = () => { if (ans) return; ans = true; const ok = b.dataset.c === o[1]; if (ok) score++; b.classList.add(ok ? 'ok' : 'bad'); el.querySelectorAll('.eopt').forEach(x => { if (x.dataset.c === o[1]) x.classList.add('ok'); }); el.querySelector('.eres').innerHTML = `<b>${esc(o[2])}</b> — ${nameOf(o[1])}<br><button class="tb" id="nx">Дальше</button>`; el.querySelector('#nx').onclick = () => { i++; ans = false; draw(); }; });
        } else {
          el.innerHTML = head + `<div class="etd"><div class="etn">${o[0]} — ${o[3]}</div><div class="eth">Введите V2 и V3</div><input class="wsi" id="v2" placeholder="V2 (Past Simple)" autocapitalize="none" autocomplete="off"><input class="wsi" id="v3" placeholder="V3 (Participle II)" style="margin-top:8px" autocapitalize="none" autocomplete="off"><div style="margin-top:8px"><button class="tb" id="ck">Проверить</button></div><div class="eres"></div></div>`;
          el.querySelector('#ck').onclick = () => { if (ans) { i++; ans = false; draw(); return; } ans = true; const ok = (v, r) => r.toLowerCase().split(' / ').includes(v.trim().toLowerCase()) || v.trim().toLowerCase() === r.toLowerCase(); const a = ok(el.querySelector('#v2').value, o[1]), b = ok(el.querySelector('#v3').value, o[2]); if (a && b) score++; el.querySelector('.eres').innerHTML = `${a && b ? '<b style="color:#2E8B57">Верно!</b>' : '<b style="color:#C0392B">Не совсем.</b>'} ${o[0]} — ${o[1]} — ${o[2]}`; el.querySelector('#ck').textContent = 'Дальше'; };
        }
        el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => start(b.dataset.m));
      };
      start('tense');
    }
  };
  EXN.eng = {
    TABS,
    mount(el, tab) {
      tab = tab || 'tenses'; if (!TABS.some(t => t[0] === tab)) tab = 'tenses';
      el.innerHTML = `<div class="chips etabs">${TABS.map(t => `<a class="chip ${t[0] === tab ? 'on' : ''}" href="#/e/eng/${t[0]}">${t[1]}</a>`).join('')}</div><div class="ebody"></div>`;
      const body = el.querySelector('.ebody'); (tab === 'tenses' ? tenses : pages[tab])(body);
    }
  };
})();
