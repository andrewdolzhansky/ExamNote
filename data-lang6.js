/* ExamNote — английский язык, часть 1: грамматика. */
(function () {
  'use strict';
  const EXN = window.EXN;
  const { L, R, W, X, Q, T } = EXN.h;
  const tp = (id, name, kw, items, rule, err, xs, qs) =>
    T(id, name, kw, [L(...items), R(rule), W(err), X(...xs), ...qs.map(q => Q(...q))]);

  EXN.ext(`eng`, `gram`, `Грамматика`, [
    tp(`articles`, `Артикли a / an / the / нулевой`, `артикль a an the нулевой определённый неопределённый`, [
      `A / an — неопределённый: один из многих, впервые упоминается: «I saw a dog». An — перед гласным звуком: an apple, an hour.`,
      `The — определённый: предмет известен, единственный в своём роде (the sun, the Moon), с превосходной степенью (the best), порядковыми числительными (the first), с названиями рек, морей, горных цепей (the Volga, the Alps).`,
      `Нулевой артикль: с неисчисляемыми в общем смысле (love, water), с названиями языков, большинства стран, городов, с названиями приёмов пищи (have breakfast), с именами людей.`,
      `С названиями стран во множественном числе и с «государство» в названии — the: the USA, the Netherlands, the United Kingdom.`
    ], `Выбор артикля зависит от того, знает ли собеседник, о каком предмете идёт речь.`, `Не ставьте a/an перед неисчисляемыми существительными (a information — ошибка). Выбор a/an определяется звуком, а не буквой: a university, an MBA.`, [`Выбрать артикль`, `She is ___ best student in ___ class.`, `Превосходная степень — the best; класс известен.`, `the best, the class.`], [
      [`___ sun rises in the east.`, [`A`, `The`, `An`, `—`], 1, `Единственное в своём роде.`],
      [`He is ___ honest man.`, [`a`, `an`, `the`, `—`], 1, `Honest начинается с гласного звука.`],
      [`We have ___ breakfast at 8.`, [`a`, `the`, `—`, `an`], 2, `Приём пищи — нулевой артикль.`]
    ]),
    tp(`nouns`, `Существительные: число, исчисляемые и неисчисляемые`, `множественное число исключения неисчисляемые much many information advice news`, [
      `Исключения: man — men, woman — women, child — children, foot — feet, tooth — teeth, mouse — mice, person — people.`,
      `Неисчисляемые (всегда единственное число): information, advice, news, knowledge, money, furniture, luggage, weather, progress, hair (в общем смысле).`,
      `Much / little / a little — с неисчисляемыми; many / few / a few — с исчисляемыми во множественном числе.`,
      `Всегда множественное: trousers, scissors, glasses, clothes, police.`
    ], `Неисчисляемое существительное не имеет формы множественного числа и согласуется с глаголом в единственном числе: The news is good.`, `Не говорите «informations», «advices», «a luggage». Не путайте few (почти нет) и a few (несколько).`, [`Исправить ошибку`, `He gave me some advices.`, `Advice — неисчисляемое.`, `He gave me some advice.`], [
      [`There ___ much information on the site.`, [`are`, `is`, `were`, `be`], 1, `Information — неисчисляемое.`],
      [`Множественное число слова child:`, [`childs`, `children`, `childes`, `childrens`], 1, `Исключение.`],
      [`I have ___ friends here, so I am not alone.`, [`a few`, `a little`, `much`, `little`], 0, `A few — несколько, с исчисляемыми.`]
    ]),
    tp(`pronouns`, `Местоимения и сложные формы`, `местоимения личные притяжательные возвратные some any no every someone anybody`, [
      `Личные: I, you, he, she, it, we, they (подлежащее) — me, you, him, her, it, us, them (дополнение).`,
      `Притяжательные: my, your, his, her, its, our, their (перед существительным) — mine, yours, his, hers, ours, theirs (самостоятельная форма).`,
      `Возвратные: myself, yourself, himself, herself, itself, ourselves, yourselves, themselves.`,
      `Some — в утверждении и в просьбе/предложении; any — в вопросе и отрицании; no = not any; every- производные (everyone, everything) требуют глагола в единственном числе.`
    ], `После предлога — дополнительная форма местоимения: with me, for them; после «to be» в разговорной речи тоже: It’s me.`, `Не пишите «it’s» вместо «its»: it’s = it is/has; its — притяжательное. Двойное отрицание в английском недопустимо: I don’t know nothing — ошибка.`, [`Выбрать форму`, `This book is ___ (я).`, `Самостоятельная форма притяжательного.`, `mine.`], [
      [`Is this book yours? — No, it is ___.`, [`my`, `me`, `mine`, `myself`], 2, `Самостоятельная форма.`],
      [`The cat licked ___.`, [`itself`, `its`, `it’s`, `themselves`], 0, `Возвратное.`],
      [`Would you like ___ tea?`, [`any`, `some`, `no`, `none`], 1, `Some в предложении.`]
    ]),
    tp(`adjadv`, `Прилагательные и наречия, степени сравнения`, `прилагательное наречие сравнительная превосходная good better best than as as`, [
      `Односложные: +er / +est (tall — taller — the tallest); многосложные: more / the most (more interesting).`,
      `Исключения: good — better — the best; bad — worse — the worst; far — farther/further — the farthest/furthest; little — less — the least; many/much — more — the most.`,
      `Конструкции: as … as (такой же), not so/as … as, than (чем), the + comparative … the + comparative (чем … тем).`,
      `Наречия образуются с -ly (quick — quickly); исключения: fast, hard, late (hardly — «едва ли»), well — наречие от good.`
    ], `Сравнительная степень требует than; превосходная — определённого артикля the.`, `Нельзя употреблять двойное сравнение: «more better» — ошибка. Не путайте hard (усердно) и hardly (едва).`, [`Образовать форму`, `This task is ___ (difficult) than that one.`, `Многосложное — more.`, `more difficult.`], [
      [`She speaks English ___ than me.`, [`good`, `better`, `best`, `more good`], 1, `Сравнительная степень well.`],
      [`He is the ___ student in the group.`, [`more clever`, `cleverest`, `cleverer`, `most clever than`], 1, `Превосходная.`],
      [`He worked ___ and passed the exam.`, [`hardly`, `hard`, `harder`, `hardness`], 1, `Hard — наречие «усердно».`]
    ]),
    tp(`numerals`, `Числительные, даты, время`, `числительные даты время порядковые количественные года`, [
      `Порядковые: first, second, third, fourth … fifth, twelfth, twentieth, twenty-first (с артиклем the).`,
      `Годы: 1999 — nineteen ninety-nine; 2005 — two thousand five; 1905 — nineteen oh five.`,
      `Даты: on May 5th (читается the fifth of May), in 2020, in May, at 5 o’clock, on Monday.`,
      `Hundred, thousand, million в числе не принимают -s: two hundred people; но hundreds of people (множества).`
    ], `Предлоги времени: in — месяцы, годы, времена года; on — дни и даты; at — точное время.`, `Не добавляйте -s к hundred/thousand после числительного. Вместо «five hundreds» нужно «five hundred».`, [`Выбрать форму`, `Читается: 13th.`, `Порядковое числительное.`, `thirteenth.`], [
      [`Предлог для даты 5 May:`, [`in`, `at`, `on`, `by`], 2, `On.`],
      [`Верно:`, [`two hundred books`, `two hundreds books`, `two hundred of books`, `hundred two books`], 0, `Без -s.`],
      [`Год 1905 читается:`, [`nineteen oh five`, `one thousand five`, `nineteen hundred fifty`, `ninety five`], 0, `Читают парами.`]
    ]),
    tp(`present`, `Present Simple, Continuous, Perfect: сравнение`, `present simple continuous perfect for since already yet just always usually now`, [
      `Present Simple: факты, привычки: He works every day. Вспомогательный do/does в вопросе и отрицании; -s у he/she/it.`,
      `Present Continuous: действие сейчас или временное, планы: I am reading now. Маркеры: now, at the moment, today.`,
      `Present Perfect: связь прошлого с настоящим: I have lost my key. Маркеры: just, already, yet, ever, never, for, since.`,
      `For + период (for three years), since + точка отсчёта (since 2010).`
    ], `Present Perfect используется, когда важен результат, а не время действия; с конкретным временем в прошлом (yesterday) — Past Simple.`, `Нельзя использовать Present Perfect с yesterday, last year, in 2010, ago. Глаголы состояния (know, like, want) не используются в Continuous.`, [`Выбрать время`, `I ___ here since 2015.`, `Since — Present Perfect.`, `have lived.`], [
      [`She ___ to Paris three times.`, [`was`, `has been`, `is`, `goes`], 1, `Опыт — Present Perfect.`],
      [`Look! It ___ .`, [`snows`, `is snowing`, `snowed`, `has snowed`], 1, `Действие сейчас.`],
      [`I ___ him since last week.`, [`didn’t see`, `haven’t seen`, `don’t see`, `am not seeing`], 1, `Since.`]
    ]),
    tp(`pastp`, `Past Simple, Continuous, Perfect`, `past simple continuous perfect used to would when while by the time had been`, [
      `Past Simple: законченное действие в прошлом: He visited Rome in 2019. Правильные глаголы + ed; неправильные — вторая форма.`,
      `Past Continuous: процесс в момент в прошлом (was/were + Ving): I was reading at 5 o’clock; с while — параллельные действия.`,
      `Past Perfect: had + V3: действие, которое произошло ранее другого прошлого: When I came, the film had started.`,
      `Used to + V — повторяющиеся действия в прошлом (больше не происходят): I used to smoke.`
    ], `Past Perfect нужен, если нужно показать «до»: действие раньше другого действия в прошлом.`, `Не используйте Past Perfect, когда действия идут последовательно и порядок ясен из рассказа. After he had finished, he left — допустимо, но After he finished, he left — тоже.`, [`Выбрать время`, `When I arrived, she ___ (уже ушла).`, `Раньше другого прошлого действия.`, `had already left.`], [
      [`While I ___ , the phone rang.`, [`slept`, `was sleeping`, `had slept`, `sleep`], 1, `Процесс.`],
      [`She said she ___ the book before.`, [`has read`, `had read`, `reads`, `will read`], 1, `Согласование времён.`],
      [`He ___ play football when he was a child.`, [`used to`, `uses to`, `is used to`, `use to`], 0, `Привычка в прошлом.`]
    ]),
    tp(`future`, `Способы выражения будущего`, `future will going to present continuous простое будущее shall`, [
      `Will + V — спонтанные решения, предсказания, обещания: I’ll help you.`,
      `Be going to + V — заранее принятое решение, предсказание по признакам: Look at the clouds! It is going to rain.`,
      `Present Continuous — договорённости: I am meeting him tomorrow.`,
      `Present Simple — расписания: The train leaves at 5. В придаточных времени и условия после if, when, as soon as, before, until, after — Present Simple вместо будущего.`
    ], `Нельзя ставить will в придаточных времени и условия.`, `Ошибка: If it will rain, we will stay home. Правильно: If it rains, we will stay home.`, [`Выбрать форму`, `I will call you when I ___ home.`, `Придаточное времени.`, `get.`], [
      [`If it ___ tomorrow, we’ll stay at home.`, [`rains`, `will rain`, `rained`, `is raining`], 0, `Условие — Present Simple.`],
      [`Look at those clouds! It ___ .`, [`will rain`, `is going to rain`, `rains`, `rained`], 1, `Есть признаки.`],
      [`The train ___ at 8:45.`, [`leaves`, `will leave`, `is leaving`, `left`], 0, `Расписание.`]
    ]),
    tp(`passive2`, `Страдательный залог: все времена`, `passive voice страдательный залог be + V3 by agent`, [
      `Образование: be в нужном времени + V3 (Past Participle): The house is built (Present Simple), was built (Past Simple), has been built (Present Perfect), will be built (Future Simple).`,
      `Continuous в пассиве: is being built, was being built; Perfect Continuous в пассив не переводится.`,
      `Агенс вводится by: The book was written by Tolstoy. С инструментом — with.`,
      `Глаголы, не используемые в пассиве: happen, appear, seem, arrive, die, sleep (непереходные).`
    ], `В пассиве подлежащее — тот, на кого направлено действие.`, `Не используйте пассив с непереходными глаголами: «The accident was happened» — ошибка.`, [`Перевести в пассив`, `They built this bridge in 1990.`, `Past Simple → was/were + V3.`, `This bridge was built in 1990.`], [
      [`The letter ___ yesterday.`, [`wrote`, `was written`, `is written`, `has written`], 1, `Past Simple Passive.`],
      [`The work ___ by tomorrow.`, [`will be finished`, `will finish`, `finished`, `is finishing`], 0, `Future Passive.`],
      [`The accident ___ last night.`, [`was happened`, `happened`, `has been happened`, `is happening`], 1, `Непереходный.`]
    ]),
    tp(`modals`, `Модальные глаголы`, `can could may might must have to should ought need modal`, [
      `Can — умение/возможность; could — прошедшее и вежливая просьба; may/might — разрешение, предположение; must — долженствование (внутреннее), логический вывод.`,
      `Have to — необходимость (внешняя): I have to wear a uniform. Should/ought to — совет. Need — необходимость.`,
      `Модальные + V без to (кроме have to, ought to, be able to).`,
      `Модальные в прошлом: must have + V3 (уверенность), could have + V3 (упущенная возможность), should have + V3 (упрёк).`
    ], `Модальный глагол не принимает -s в 3-м лице и не требует do/does в вопросах: Can he swim?`, `Не добавляйте to после can, must, should. «He can to swim» — ошибка. Mustn’t — «нельзя», don’t have to — «не нужно».`, [`Выбрать значение`, `You mustn’t smoke here.`, `Запрет.`, `Здесь нельзя курить.`], [
      [`He ___ be at home — his light is on.`, [`must`, `can’t`, `needn’t`, `shouldn’t`], 0, `Вывод.`],
      [`You ___ wear a uniform at school. It’s the rule.`, [`have to`, `may`, `can`, `need`], 0, `Внешняя необходимость.`],
      [`You ___ have told me the truth.`, [`should`, `can`, `must`, `might to`], 0, `Упрёк.`]
    ]),
    tp(`ingto`, `Герундий и инфинитив`, `gerund infinitive enjoy avoid want decide stop remember try verbing`, [
      `Герундий (Ving) после: enjoy, avoid, finish, keep, mind, suggest, deny, consider, give up, can’t help.`,
      `Инфинитив (to V) после: want, decide, hope, plan, manage, refuse, promise, agree, afford.`,
      `Разный смысл: stop doing (прекратить) — stop to do (остановиться, чтобы); remember doing (помнить, что сделал) — remember to do (не забыть сделать); try doing (попробовать) — try to do (пытаться).`,
      `После предлогов — только герундий: interested in learning, thank you for coming.`
    ], `После предлога используется герундий; после модального — инфинитив без to.`, `Ошибка: «I enjoy to read». Правильно: I enjoy reading. «I decided going» — ошибка, нужно to go.`, [`Выбрать форму`, `He avoided ___ (speak) to me.`, `После avoid — герундий.`, `speaking.`], [
      [`She finished ___ the report.`, [`to write`, `writing`, `write`, `wrote`], 1, `Finish + Ving.`],
      [`I want ___ a new phone.`, [`buying`, `to buy`, `buy`, `bought`], 1, `Want + to V.`],
      [`He stopped ___ when he saw her.`, [`to smoke`, `smoking`, `smoke`, `to smoking`], 1, `Stop doing — прекратил.`]
    ]),
    tp(`participle`, `Причастия I, II и их функции`, `participle причастие interesting interested boring bored written broken`, [
      `Причастие I (Ving) — действие или признак, вызывающий что-то: an interesting book, a boring film.`,
      `Причастие II (V3) — состояние лица: I am interested, bored, tired, surprised; результат: a broken window, written letters.`,
      `Participle clauses: Seeing the dog, she screamed. Having finished work, he went home.`,
      `Пары: exciting/excited, annoying/annoyed, shocking/shocked, amazing/amazed.`
    ], `-ing описывает то, что вызывает эмоцию; -ed — того, кто её испытывает.`, `Ошибка: «I am boring» (я скучный) вместо «I am bored» (мне скучно).`, [`Выбрать форму`, `The film was ___ (интересный).`, `Свойство предмета.`, `interesting.`], [
      [`I was very ___ by the news.`, [`surprising`, `surprised`, `surprise`, `surprises`], 1, `Эмоция лица.`],
      [`It is a very ___ story.`, [`bored`, `boring`, `bore`, `bores`], 1, `Свойство предмета.`],
      [`___ the door, she went in.`, [`Opened`, `Opening`, `Open`, `Opens`], 1, `Причастный оборот.`]
    ]),
    tp(`reported`, `Косвенная речь`, `reported speech косвенная согласование времён said told asked`, [
      `Сдвиг времён: Present Simple → Past Simple; Present Continuous → Past Continuous; Present Perfect → Past Perfect; will → would; can → could; Past Simple → Past Perfect.`,
      `Изменения слов: now → then; today → that day; tomorrow → the next day; yesterday → the day before; here → there; this → that.`,
      `Общие вопросы: ask if/whether + прямой порядок слов: He asked if I liked tea. Специальные вопросы: ask + wh-word + прямой порядок.`,
      `Приказы: tell/ask + object + to V; запрет — not to V.`
    ], `В косвенных вопросах порядок слов прямой, вспомогательный do не используется, знак вопроса не ставится.`, `Ошибка: He asked me where did I live. Правильно: He asked me where I lived.`, [`Перевести в косвенную`, `«I like music,» she said.`, `Present Simple → Past Simple.`, `She said (that) she liked music.`], [
      [`He said, “I am tired.” → He said he ___ tired.`, [`is`, `was`, `has been`, `will be`], 1, `Сдвиг времён.`],
      [`She asked, “Where do you live?” → She asked me where I ___ .`, [`live`, `lived`, `do live`, `did live`], 1, `Прямой порядок.`],
      [`“Close the window,” he said to me. → He told me ___ the window.`, [`close`, `to close`, `closing`, `closed`], 1, `Приказ.`]
    ]),
    tp(`conditionals2`, `Условные предложения 0–3 и смешанные`, `conditional if would zero first second third mixed wish`, [
      `Zero: If + Present, Present — общие истины: If you heat ice, it melts.`,
      `First: If + Present, will V — реальные условия.`,
      `Second: If + Past Simple, would V — нереальное или маловероятное настоящее/будущее: If I were you, I would apologize. (В 1-м и 3-м лице допускается were.)`,
      `Third: If + Past Perfect, would have V3 — нереальное прошлое: If I had studied, I would have passed.`
    ], `Would не используется в придаточной части if (обычно); используется в главной.`, `Ошибка: If I would know, I would tell. Правильно: If I knew, I would tell.`, [`Определить тип`, `If I had known, I would have come.`, `Past Perfect + would have V3.`, `Third conditional.`], [
      [`If I ___ rich, I would travel a lot.`, [`am`, `were`, `will be`, `would be`], 1, `Second conditional.`],
      [`If she ___ harder, she would have passed.`, [`worked`, `had worked`, `works`, `would work`], 1, `Third conditional.`],
      [`If you ___ water to 100°C, it boils.`, [`heat`, `will heat`, `heated`, `would heat`], 0, `Zero conditional.`]
    ]),
    tp(`wish`, `Wish, if only, would rather`, `wish if only would rather пожелание сожаление`, [
      `I wish + Past Simple — сожаление о настоящем: I wish I knew French.`,
      `I wish + Past Perfect — сожаление о прошлом: I wish I had studied more.`,
      `I wish + would — недовольство чужим поведением: I wish you would stop talking.`,
      `Would rather + V (без to) — предпочтение: I would rather stay at home; would rather + Past Simple — если действие относится к другому лицу.`
    ], `После wish используется форма на один шаг «назад» по времени.`, `Ошибка: I wish I have more time. Правильно: I wish I had more time.`, [`Выбрать форму`, `I wish I ___ (знал) the answer.`, `Сожаление о настоящем.`, `knew.`], [
      [`I wish I ___ a car.`, [`have`, `had`, `would have`, `will have`], 1, `Сожаление о настоящем.`],
      [`I wish I ___ to the party yesterday.`, [`went`, `had gone`, `go`, `would go`], 1, `О прошлом.`],
      [`I’d rather you ___ here.`, [`stay`, `stayed`, `to stay`, `staying`], 1, `Would rather + Past.`]
    ]),
    tp(`relative`, `Относительные придаточные`, `who which that whose where defining non-defining relative clause`, [
      `Who — люди, which — предметы, that — и люди, и предметы (только в ограничительных), whose — принадлежность, where — место, when — время.`,
      `Defining (ограничительное): без запятых; that можно использовать; союзное слово можно опустить, если оно — дополнение.`,
      `Non-defining (описательное): с запятыми, that нельзя: My brother, who lives in Paris, is a doctor.`,
      `После all, everything, something, nothing, the only, the first, the best — обычно that.`
    ], `В описательных придаточных that не используется, нужны запятые.`, `Ошибка: The man who he lives next door… (лишнее he). Не дублируйте подлежащее.`, [`Выбрать слово`, `The woman ___ car is red lives here.`, `Принадлежность.`, `whose.`], [
      [`The book ___ I bought is good.`, [`who`, `which`, `whose`, `where`], 1, `Предмет.`],
      [`My friend, ___ lives in London, is a teacher.`, [`that`, `who`, `which`, `whom that`], 1, `Описательное придаточное.`],
      [`This is the best film ___ I have ever seen.`, [`which`, `that`, `who`, `what`], 1, `После превосходной степени.`]
    ]),
    tp(`prepos`, `Предлоги места, времени, направления`, `preposition in on at by to for from of with предлоги`, [
      `Время: at 5 o’clock, at night, on Monday, on May 1st, in May, in 2020, in the morning, for 2 hours, during the lesson, by Friday (не позже).`,
      `Место: in a room/city/country, on the table/wall, at home/school/work/the station; between (двух), among (многих).`,
      `Направление: to school, into the room, out of, from; go by bus (на автобусе), on foot.`,
      `Устойчивые: depend on, believe in, afraid of, good at, interested in, listen to, wait for, look for, pay for, different from.`
    ], `Предлоги времени и места не переводятся дословно: нужно запоминать устойчивые сочетания.`, `Ошибка: «depend of», «interested on». Правильно: depend on, interested in.`, [`Выбрать предлог`, `I am afraid ___ spiders.`, `Устойчивое сочетание.`, `of.`], [
      [`He is good ___ maths.`, [`in`, `at`, `on`, `for`], 1, `Good at.`],
      [`We arrived ___ the station at 5.`, [`in`, `to`, `at`, `on`], 2, `Arrive at the station.`],
      [`Wait ___ me, please.`, [`to`, `for`, `at`, `on`], 1, `Wait for.`]
    ]),
    tp(`questions`, `Вопросительные предложения и разделительные вопросы`, `question tag general special who whom wh вопросы подлежащее`, [
      `Общий вопрос: вспомогательный + подлежащее + глагол: Do you like tea?`,
      `Специальный: вопросительное слово + вспомогательный + подлежащее: Where do you live?`,
      `Вопрос к подлежащему: прямой порядок: Who lives here? Без do/does.`,
      `Разделительный: утверждение — отрицательный tag; отрицание — утвердительный: You like tea, don’t you? He isn’t here, is he?`
    ], `В вопросе к подлежащему вспомогательный глагол не используется: Who called? (не Who did call?).`, `Ошибка: «Where you live?» (нет do). С I am — aren’t I?`, [`Добавить tag`, `She can swim, ___?`, `Модальный can → can’t she?`, `can’t she.`], [
      [`He doesn’t like fish, ___?`, [`doesn’t he`, `does he`, `is he`, `isn’t he`], 1, `Отрицание → утвердительный.`],
      [`___ you live?`, [`Where do`, `Where`, `Where are`, `Where does`], 0, `Специальный вопрос.`],
      [`Who ___ the window?`, [`did break`, `broke`, `does break`, `breaks`], 1, `Вопрос к подлежащему.`]
    ]),
    tp(`inversion`, `Порядок слов и инверсия`, `inversion never rarely hardly no sooner only порядок слов`, [
      `Прямой порядок слов: подлежащее — сказуемое — дополнение — обстоятельство (место — время).`,
      `Инверсия после отрицательных наречий в начале: Never have I seen…, Rarely do we…, Hardly had he arrived when…, No sooner had she left than…, Not only … but also.`,
      `Only after / only then / only when + инверсия: Only then did I understand.`,
      `Так: So + прилагательное: So beautiful was the view that…; there + be: There is a book on the table.`
    ], `При инверсии вспомогательный глагол выносится перед подлежащим.`, `Ошибка: «Never I have seen» — нужно Never have I seen. В косвенном вопросе инверсии нет.`, [`Преобразовать`, `I have never seen such a thing.`, `Never в начале → инверсия.`, `Never have I seen such a thing.`], [
      [`Rarely ___ such beauty.`, [`we see`, `do we see`, `we do see`, `see we`], 1, `Инверсия.`],
      [`No sooner ___ than it began to rain.`, [`he left`, `had he left`, `he had left`, `did he left`], 1, `No sooner had.`],
      [`Только после «Only then» идёт:`, [`инверсия`, `прямой порядок`, `герундий`, `причастие`], 0, `Only then did I…`]
    ]),
    tp(`linking`, `Союзы и слова-связки`, `however although despite because therefore moreover linking words`, [
      `Контраст: but, however, although/though, despite/in spite of (+ существительное или Ving), while, whereas.`,
      `Причина: because, since, as, due to, because of; следствие: so, therefore, as a result, consequently.`,
      `Добавление: and, moreover, furthermore, besides, in addition.`,
      `Последовательность: firstly, secondly, finally, to begin with, in conclusion, to sum up.`
    ], `Despite/in spite of — только с существительным или герундием (не с целым предложением); although — с предложением.`, `Ошибка: «Despite it was raining» — нужно Although it was raining или Despite the rain.`, [`Выбрать связку`, `___ the rain, we went out.`, `Существительное → despite.`, `Despite.`], [
      [`___ he was tired, he continued working.`, [`Despite`, `Although`, `Because of`, `So`], 1, `С предложением.`],
      [`We stayed home ___ the rain.`, [`because`, `because of`, `although`, `so`], 1, `+ существительное.`],
      [`I was late; ___, I missed the start.`, [`therefore`, `however`, `although`, `despite`], 0, `Следствие.`]
    ]),
    tp(`wordorderq`, `Конструкции so / such / enough / too, both / either / neither`, `so such enough too neither either both nor`, [
      `So + прилагательное/наречие: so tired. Such + (a/an) + прилагательное + существительное: such a nice day.`,
      `Enough — после прилагательного (tall enough), перед существительным (enough time). Too + прилагательное — слишком: too hot to drink.`,
      `Both … and (оба); either … or (или … или); neither … nor (ни … ни). Neither + положительный глагол: Neither of them was ready.`,
      `Так же: So do I (я тоже, после утверждения), Neither do I (я тоже нет, после отрицания).`
    ], `Such требует существительного, so — прилагательного или наречия.`, `Ошибка: «so nice day» (нужно such a nice day). После neither/nor глагол не имеет отрицания.`, [`Выбрать слово`, `It was ___ a good film!`, `Существительное → such.`, `such.`], [
      [`He is ___ tall to reach the shelf.`, [`so`, `too`, `enough`, `such`], 1, `Слишком.`],
      [`I like pizza. — So ___ I.`, [`do`, `am`, `did`, `have`], 0, `Согласие с утверждением.`],
      [`She is old ___ to vote.`, [`enough`, `too`, `so`, `such`], 0, `После прилагательного.`]
    ]),
    tp(`phrasal`, `Фразовые глаголы`, `phrasal verbs give up look after take off turn down put off run out`, [
      `Give up — бросать; look after — присматривать; look for — искать; look forward to + Ving — ждать с нетерпением.`,
      `Take off — взлетать/снимать; put off — откладывать; turn down — отклонять, убавлять; set off — отправиться.`,
      `Run out of — закончиться; break down — сломаться; carry on — продолжать; find out — выяснить; get on with — ладить.`,
      `Разделяемые: put the lamp on / put on the lamp; с местоимением — только между: put it on.`
    ], `Значение фразового глагола часто отличается от значений его частей, поэтому учить нужно целиком.`, `Ошибка: «I look forward to see you». После to здесь — герундий: look forward to seeing.`, [`Подобрать значение`, `The meeting was put off.`, `Put off — отложить.`, `Встречу отложили.`], [
      [`He ___ smoking last year.`, [`gave up`, `gave in`, `gave off`, `gave on`], 0, `Бросить.`],
      [`The plane ___ at 6.`, [`took off`, `took out`, `took in`, `took up`], 0, `Взлетел.`],
      [`We ran ___ of milk.`, [`out`, `off`, `up`, `in`], 0, `Run out of.`]
    ]),
    tp(`causative`, `Каузатив have/get something done и другие конструкции`, `have something done get causative need doing it takes used to be used to`, [
      `Have/get + дополнение + V3: I had my hair cut — мне подстригли волосы (кто-то другой).`,
      `Be used to + Ving — привыкнуть/привык: I am used to getting up early. Get used to — привыкать.`,
      `It takes + время + to V: It took me an hour to get there.`,
      `Need + Ving (пассивный смысл): The car needs washing.`
    ], `Каузатив показывает, что действие выполнено кем-то по вашей просьбе.`, `Ошибка: «I cut my hair» вместо «I had my hair cut», если стригли не вы. Не путайте used to + V (привычка) и be used to + Ving.`, [`Определить смысл`, `She had her car repaired.`, `Машину починил кто-то другой.`, `Каузатив.`], [
      [`I ___ my teeth checked yesterday.`, [`had`, `have`, `did`, `made`], 0, `Had + V3.`],
      [`I am used to ___ up early.`, [`get`, `getting`, `got`, `to get`], 1, `Be used to + Ving.`],
      [`The room needs ___ .`, [`cleaning`, `clean`, `to cleaning`, `cleaned`], 0, `Need + Ving.`]
    ])
  ]);
})();
