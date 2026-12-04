/* ExamNote — английский язык: усиление коротких тем и старых разделов. */
(function () {
  'use strict';
  const EXN = window.EXN;
  const { L, R, W, X, Q } = EXN.h;
  const add = (id, items, rule) => EXN.addB('eng', id, [L(...items), R(rule)]);

  add('cond', [`Союзы условия: if, unless (= if not), as long as, provided that, in case.`, `Unless не сочетается с отрицанием: Unless you hurry, you will be late.`, `Смешанный тип: If I had studied, I would be a doctor now.`], `Тип условного предложения определяется по времени глагола в придаточной части.`);
  add('passive', [`Примеры времён: is made, was made, has been made, will be made, is being made, can be made, must be done.`, `Пассив с двумя дополнениями: He was given a book (= A book was given to him).`, `Конструкции: It is said that…, He is said to be…, She is known to have…`], `В пассиве важно, что произошло с объектом, а не кто это сделал.`);
  add('numerals', [`Дроби: 1/2 — a half, 1/4 — a quarter, 3/4 — three quarters, 0.5 — nought point five.`, `Деньги: £5 — five pounds; $2.50 — two dollars fifty.`, `Время: 7:15 — a quarter past seven; 7:45 — a quarter to eight; 7:30 — half past seven.`], `Числительные требуют точности: в письменном ответе допускаются цифры, в устной речи — слова.`);
  add('future', [`Future Continuous: will be doing (в определённый момент в будущем).`, `Future Perfect: will have done (к определённому моменту): By 2030 I will have graduated.`, `Be about to + V — вот-вот собираться что-то сделать.`], `Выбор формы будущего зависит от того, план это, предсказание или расписание.`);
  add('participle', [`Перфектное причастие: Having done the work, he went out.`, `Причастие в роли определения: a sleeping baby (спящий), a broken heart (разбитое).`, `Absolute participle: The weather being fine, we went out.`], `Причастие I может выражать одновременность, а перфектное — предшествование.`);
  add('conditionals2', [`Смешанные: If I had taken the job, I would be rich now (прошлое → настоящее). If I were you, I would have called (настоящее → прошлое).`, `Союзы условия: unless, provided, as long as, in case.`, `Инверсия: Had I known, I would have come (= If I had known).`], `Выбор типа условного определяется реальностью ситуации и её временем.`);
  add('wish', [`If only + те же формы, что после wish — сильнее: If only I had more time!`, `Wish + Past Simple с be: допускается were для всех лиц: I wish he were here.`, `It’s time + Past Simple: It’s time we left (пора уже).`], `Сожаление выражается сдвигом времени на шаг назад.`);
  add('relative', [`Предлог в придаточном: The man to whom I spoke / The man (whom) I spoke to.`, `Which может относиться ко всему предложению: He passed the exam, which surprised everyone.`, `That после превосходной степени, all, only.`], `Союз whom используется как дополнение и в формальной речи.`);
  add('prepos', [`By — к сроку, автором, способом: by Friday, written by, by car.`, `In time — вовремя, on time — по расписанию.`, `At the end — в конце, in the end — в итоге.`], `Предлоги часто различаются тонкими оттенками значения.`);
  add('questions', [`Альтернативный вопрос: Do you want tea or coffee?`, `Косвенный вопрос: Could you tell me where the station is?`, `Echo-вопрос: She’s gone. — Has she?`], `В вопросе вспомогательный глагол стоит перед подлежащим, кроме вопроса к подлежащему.`);
  add('inversion', [`Not until + инверсия: Not until midnight did he come back.`, `Seldom, little, scarcely + инверсия: Little did she know…`, `Условная инверсия: Should you need help, call me. Were I you, I would stay.`], `Инверсия используется для эмфазы и в формальном письме.`);
  add('linking', [`Пример: Although he was ill, he came. He was ill; nevertheless, he came. Despite his illness, he came.`, `Цель: in order to, so that, so as to.`, `Уступка: even though, nevertheless, still, yet.`], `Связки делают текст логичным и обязательны в эссе.`);
  add('wordorderq', [`Enough после прилагательного: good enough; перед существительным: enough money.`, `Too much / too many — слишком много (с неисчисляемым / исчисляемым).`, `Neither … nor требует единственного числа глагола, если ближайшее подлежащее — единственное.`], `Конструкции с so/such/enough/too часто встречаются в заданиях на трансформацию.`);
  add('phrasal', [`Cheer up — подбодриться; come across — случайно встретить; get over — оправиться; make up — придумать/помириться.`, `Phrasal-prepositional: put up with — терпеть; run out of; look down on.`, `Следите за разделяемостью: turn off the light / turn it off.`], `Фразовые глаголы часто встречаются в чтении и аудировании.`);
  add('causative', [`Get + дополнение + V3 — разговорный вариант: get the car washed.`, `Have + дополнение + V (без to): I had him repair my car (заставил/поручил).`, `Make + дополнение + V (без to): She made me laugh.`], `Каузатив показывает, что исполнитель — другое лицо.`);
  add('wf', [`Конверсия: переход слова в другую часть речи без изменения формы (water — to water, to help — help).`, `Сложные слова: brother-in-law, well-known, self-confident.`, `Чередование: advise (глагол) — advice (сущ.); believe — belief; choose — choice.`], `Словообразование в ЕГЭ проверяет умение изменить часть речи слова.`);
  add('letter', [`Структура письма-ответа: обращение, благодарность за письмо, ответы на 3 вопроса (по 2–3 предложения), 3 вопроса автору, завершение.`, `Объём — 100–140 слов (допуск ±10%).`, `Фразы: Thanks for your letter. I was glad to hear from you. Write back soon. Give my love to…`], `Письмо должно содержать ответы на все вопросы и три вопроса к адресату.`);
  add('essay2', [`Структура: вступление, 2 аргумента «за» (или два мнения), аргумент «против» с опровержением, заключение; 200–250 слов.`, `Фразы: In my opinion…, On the other hand…, I disagree with the opinion that…`, `Контрольный лист: 5 абзацев, связки, не менее 200 слов.`], `Эссе оценивается по содержанию, организации, лексике, грамматике и орфографии.`);
  EXN.addB('eng', 'essay2', [
    W(`Не нарушайте объём и структуру: меньше 180 слов — снижение баллов; обязательно должно быть заключение.`),
    X(`Оформить заключение`, `Нужно подвести итог и повторить мнение.`, `Использовать Finally/To conclude.`, `To conclude, I believe that…`),
    Q(`Минимальное число слов в эссе по ЕГЭ:`, [`100`, `200`, `300`, `50`], 1, `Около 200–250.`),
    Q(`Заключение вводится словом:`, [`To conclude`, `However`, `Besides`, `Firstly`], 0, `Подведение итога.`),
    Q(`В эссе нужно:`, [`Привести аргументы и контраргумент`, `Только согласиться`, `Описать себя`, `Рассказать историю`], 0, `Структура.`)
  ]);
  EXN.addB('eng', 'letter', [
    W(`Не забывайте три вопроса к другу: без них теряется балл за содержание. Не используйте формальные фразы.`),
    X(`Составить вопрос`, `Хочу узнать о планах друга на лето.`, `Do you…`, `What are you going to do this summer?`),
    Q(`Сколько вопросов задаёт автор письма?`, [`1`, `2`, `3`, `4`], 2, `Три вопроса к адресату.`),
    Q(`Начало личного письма:`, [`Dear Sir`, `Hi Tom`, `To whom`, `Respected`], 1, `Неформальный стиль.`),
    Q(`Завершение:`, [`Write soon`, `Yours faithfully`, `Regards sir`, `Goodbye madam`], 0, `Дружеское.`)
  ]);
  EXN.addB('eng', 'wf', [
    W(`Не добавляйте суффикс без проверки части речи. «Careful» ≠ «carefully»: прилагательное и наречие.`),
    X(`Образовать слово`, `Её ___ (happy) была видна всем.`, `Нужно существительное.`, `happiness.`),
    Q(`Существительное от «happy»:`, [`happiness`, `happyness`, `happily`, `happier`], 0, `y → i.`),
    Q(`Наречие от «quick»:`, [`quickly`, `quicker`, `quickness`, `quickful`], 0, `-ly.`),
    Q(`Отрицательная приставка к «regular»:`, [`ir-`, `un-`, `in-`, `dis-`], 0, `Irregular.`)
  ]);
  EXN.addB('eng', 'tenses', [
    W(`Не используйте Continuous с глаголами состояния: know, like, love, want, believe.`),
    X(`Выбрать время`, `Каждое утро он ___ (пить) кофе.`, `Привычка.`, `drinks.`),
    Q(`Привычка выражается в:`, [`Present Simple`, `Past Perfect`, `Future Perfect`, `Past Continuous`], 0, `Регулярность.`),
    Q(`Маркер Past Simple:`, [`yesterday`, `already`, `since`, `just`], 0, `Конкретное время.`),
    Q(`Образование Present Perfect:`, [`have/has + V3`, `was + Ving`, `will + V`, `had + V3`], 0, `Формула.`)
  ]);
  EXN.addB('eng', 'passive', [
    W(`Не употребляйте пассив с непереходными глаголами (arrive, happen, die).`),
    X(`Перевести в пассив`, `They will finish the work.`, `Will + be + V3.`, `The work will be finished.`),
    Q(`Образование Present Perfect Passive:`, [`has been done`, `was done`, `is done`, `will be done`], 0, `Has been + V3.`),
    Q(`Перевод: «Дом строится»:`, [`The house is being built`, `The house builds`, `The house is built`, `The house was build`], 0, `Continuous passive.`),
    Q(`By в пассиве вводит:`, [`Исполнителя`, `Время`, `Место`, `Причину`], 0, `Агенс.`)
  ]);
  EXN.addB('eng', 'cond', [
    W(`Не ставьте will/would после if: «If I will go» — ошибка.`),
    X(`Выбрать тип`, `If I were you, I would apologize.`, `Нереальное условие в настоящем.`, `Second conditional.`),
    Q(`Нереальное прошлое:`, [`Third`, `First`, `Zero`, `Second`], 0, `Past Perfect + would have V3.`),
    Q(`If + Present Simple, will V — тип:`, [`First`, `Second`, `Third`, `Zero`], 0, `Реальное условие.`),
    Q(`Unless означает:`, [`If not`, `Because`, `Although`, `Until`], 0, `Если не.`)
  ]);
})();
