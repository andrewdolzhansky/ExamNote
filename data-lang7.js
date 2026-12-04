/* ExamNote — английский язык, часть 2: лексика, навыки ЕГЭ. */
(function () {
  'use strict';
  const EXN = window.EXN;
  const { L, R, W, X, Q, T } = EXN.h;
  const tp = (id, name, kw, items, rule, err, xs, qs) =>
    T(id, name, kw, [L(...items), R(rule), W(err), X(...xs), ...qs.map(q => Q(...q))]);

  EXN.ext(`eng`, `lex`, `Лексика и словообразование`, [
    tp(`prefsuf`, `Префиксы и суффиксы`, `префикс суффикс un im in dis re -ness -ment -ful -less словообразование`, [
      `Отрицательные приставки: un- (unhappy), in- (incorrect), im- (impossible, перед m/p), il- (illegal), ir- (irregular), dis- (disagree), mis- (misunderstand), non-.`,
      `Прочие приставки: re- (повторно: rewrite), over- (слишком), under-, pre- (до), co-, ex- (бывший), inter-.`,
      `Суффиксы существительных: -ness (happiness), -ment (development), -tion/-sion (information), -ity (reality), -er/-or (teacher), -ship (friendship), -ence/-ance (importance), -ist.`,
      `Суффиксы прилагательных: -ful (careful), -less (careless), -able/-ible (possible), -ous (famous), -al (national), -ive (active), -ic, -ant/-ent, -y; наречий: -ly.`
    ], `В задании на словообразование определите часть речи пропуска по контексту, затем выберите суффикс и проверьте необходимость отрицательной приставки.`, `Не забывайте об изменении орфографии: happy → happiness (y → i), begin → beginner (удвоение n). Не пишите «unpossible» — impossible.`, [`Образовать слово`, `He is a very ___ (care) driver.`, `Нужно прилагательное с отрицанием: careless.`, `careless.`], [
      [`Прочитайте: Her ___ (behave) was awful.`, [`behave`, `behaviour`, `behaving`, `behavioured`], 1, `Нужно существительное.`],
      [`Отрицание к слову possible:`, [`unpossible`, `impossible`, `dispossible`, `inpossible`], 1, `Перед p — im-.`],
      [`Суффикс существительного от «develop»:`, [`-ment`, `-ful`, `-ous`, `-ly`], 0, `Development.`]
    ]),
    tp(`colloc`, `Устойчивые сочетания и коллокации`, `collocation make do take have get устойчивые make a decision do homework`, [
      `Make: make a decision, make a mistake, make progress, make money, make friends, make a noise.`,
      `Do: do homework, do the dishes, do business, do exercise, do your best, do harm, do a favour.`,
      `Take: take a photo, take a risk, take part in, take place, take care of, take advantage of.`,
      `Have: have a rest, have fun, have a look, have lunch; Get: get a job, get tired, get angry, get ready, get lost.`
    ], `Коллокации заучиваются целиком: нельзя заменять глагол «похожим» по смыслу.`, `Ошибка: «do a mistake» вместо «make a mistake», «make homework» вместо «do homework», «do a photo» вместо «take a photo».`, [`Выбрать глагол`, `She ___ a mistake in the test.`, `Mistake — make.`, `made.`], [
      [`Please ___ your best.`, [`do`, `make`, `take`, `get`], 0, `Do your best.`],
      [`The accident took ___ yesterday.`, [`part`, `place`, `time`, `care`], 1, `Take place — произойти.`],
      [`We ___ a lot of fun at the party.`, [`did`, `made`, `had`, `took`], 2, `Have fun.`]
    ]),
    tp(`falsefr`, `Ложные друзья переводчика`, `ложные друзья accurate actual sympathy magazine intelligent decent`, [
      `Actual — «действительный», а не «актуальный» (relevant, topical). Accurate — «точный», а не «аккуратный» (neat, tidy).`,
      `Sympathy — «сочувствие», а не «симпатия» (liking). Magazine — «журнал», а не «магазин» (shop).`,
      `Intelligent — «умный», а не «интеллигентный» (educated, cultured). Decent — «достойный, порядочный»: a decent salary — достойная зарплата.`,
      `Fabric — «ткань», а не «фабрика» (factory); data — «данные»; family — «семья», а не «фамилия» (surname).`
    ], `Если слово похоже на русское, проверьте, не «ложный друг» ли это.`, `Ошибка: «my family is Ivanov» — нужно «my surname is Ivanov». «Accurate» нельзя использовать для описания аккуратного человека.`, [`Исправить`, `He bought a magazine to buy bread.`, `Magazine — журнал, а магазин — shop.`, `He went to a shop.`], [
      [`Магазин по-английски:`, [`magazine`, `shop`, `fabric`, `factory`], 1, `Shop.`],
      [`Фамилия:`, [`family`, `surname`, `name only`, `fabric`], 1, `Surname.`],
      [`Accurate означает:`, [`точный`, `аккуратный`, `актуальный`, `ловкий`], 0, `Точный.`]
    ]),
    tp(`idioms`, `Идиомы и клише`, `idiom piece of cake break a leg once in a blue moon идиомы`, [
      `A piece of cake — проще простого; break a leg — ни пуха ни пера; once in a blue moon — очень редко; it’s raining cats and dogs — льёт как из ведра.`,
      `Kill two birds with one stone — убить двух зайцев; under the weather — неважно себя чувствовать; hit the nail on the head — попасть в точку.`,
      `Cost an arm and a leg — стоить целое состояние; spill the beans — выдать секрет.`,
      `Клише для эссе: On the one hand… on the other hand…; It is widely believed that…; In my opinion…`
    ], `Идиомы не переводятся дословно; лучше использовать их умеренно и только если вы уверены в значении.`, `Не переводите дословно: «raining cats and dogs» — не про животных. Не меняйте слова внутри идиомы.`, [`Подобрать значение`, `It’s a piece of cake.`, `Идиома.`, `Это проще простого.`], [
      [`Once in a blue moon означает:`, [`очень редко`, `каждый день`, `ночью`, `в полнолуние`], 0, `Редко.`],
      [`Under the weather:`, [`неважно себя чувствовать`, `на улице`, `под дождём`, `в хорошем настроении`], 0, `Нездоровье.`],
      [`Spill the beans:`, [`выдать секрет`, `пролить фасоль`, `приготовить обед`, `потерять деньги`], 0, `Выдать тайну.`]
    ]),
    tp(`vocabthemes`, `Тематическая лексика: образование, работа, здоровье`, `лексика education job health environment technology тематическая`, [
      `Education: curriculum, assessment, tuition fees, graduate, degree, scholarship, attend lectures, pass/fail an exam.`,
      `Work: employer/employee, salary, career, resume (CV), interview, apply for a job, promotion, deadline.`,
      `Health: symptoms, treatment, medicine, healthy lifestyle, balanced diet, recover, catch a cold, regular exercise.`,
      `Technology/environment: device, software, social media, pollution, global warming, endangered species, renewable energy, recycle.`
    ], `К разговорной теме нужно подготовить 15–20 слов и несколько связок для рассуждения.`, `Ошибка: «to pass an exam» ≠ «to take an exam». Pass — сдать успешно, take — сдавать.`, [`Выбрать слово`, `She ___ the exam and got a certificate.`, `Pass — сдать.`, `passed.`], [
      [`Money paid for studying:`, [`salary`, `tuition fees`, `degree`, `curriculum`], 1, `Плата за обучение.`],
      [`Doctor’s way of curing:`, [`treatment`, `deadline`, `scholarship`, `promotion`], 0, `Лечение.`],
      [`Renewable energy includes:`, [`coal`, `solar power`, `oil`, `gas`], 1, `Солнечная.`]
    ])
  ]);

  EXN.ext(`eng`, `wr`, `Письмо, чтение, аудирование, говорение`, [
    tp(`formal`, `Формальный и неформальный стиль`, `formal informal register contractions dear sir regards stile`, [
      `Неформальный: сокращения (I’m, don’t), разговорные слова (kids, thanks), восклицания, фразы Hi, Hope you’re well, Write soon.`,
      `Формальный: без сокращений, пассив, безличные конструкции (It is believed that), обращения Dear Sir/Madam, Yours faithfully (если имя неизвестно) / Yours sincerely (если известно).`,
      `Вводные: Firstly, Moreover, In addition, Therefore, To sum up.`,
      `Для ЕГЭ: письмо личное — неформальное; эссе — нейтрально-формальный стиль.`
    ], `Стиль должен соответствовать адресату и жанру.`, `Ошибка: смешение стилей — разговорные фразы в эссе или Dear Sir в письме другу.`, [`Определить стиль`, `Hi Tom, thanks a lot!`, `Разговорный стиль.`, `Неформальный.`], [
      [`Завершение формального письма с неизвестным адресатом:`, [`Yours faithfully`, `Best wishes`, `See you`, `Cheers`], 0, `Faithfully.`],
      [`В эссе допустимо:`, [`Moreover`, `Hey guys`, `Gonna`, `Lots of love`], 0, `Формальная связка.`],
      [`Сокращения «don’t» уместны в:`, [`личном письме`, `формальном эссе`, `официальном письме`, `резюме`], 0, `Неформальный стиль.`]
    ]),
    tp(`reading`, `Чтение: типы заданий ЕГЭ`, `чтение задание 9 10 заголовки true false not stated пропуски`, [
      `Соответствие заголовков абзацам: прочтите заголовки, затем выделите ключевую мысль абзаца; один заголовок лишний.`,
      `True / False / Not stated: «Not stated» — в тексте нет информации; не додумывайте.`,
      `Вопросы с выбором ответа (А, B, C, D): внимательно сопоставляйте формулировки вопроса и текста, остерегайтесь «ловушек» — слов, повторяющихся в тексте, но не отвечающих на вопрос.`,
      `Приём: сначала читайте задание, затем текст; подчёркивайте имена, даты, числа.`
    ], `Ответ опирается только на текст, а не на ваши знания.`, `Ошибка: выбор ответа по совпадению слов. Если в тексте есть слово, но смысл другой — это ловушка.`, [`Определить ответ`, `Информации нет в тексте.`, `Для True/False/Not stated.`, `Not stated.`], [
      [`Если в тексте нет информации, ответ:`, [`True`, `False`, `Not stated`, `Yes`], 2, `Нет данных.`],
      [`Лишний заголовок в задании:`, [`один`, `ноль`, `два`, `три`], 0, `Обычно один.`],
      [`Правильная стратегия:`, [`Сначала читать задание`, `Сначала угадать`, `Читать только конец`, `Не читать`], 0, `Экономит время.`]
    ]),
    tp(`listening`, `Аудирование: стратегии`, `аудирование задание 1 2 3 слушать ключевые слова распознавание`, [
      `Перед прослушиванием прочитайте задание: определите, что нужно услышать (имена, числа, факты).`,
      `Звучит дважды: при первом прослушивании отмечайте ответы, при втором — проверяйте.`,
      `Остерегайтесь дистракторов: говорящий упоминает несколько вариантов, но одобряет один.`,
      `Ключевые слова: but, however, actually, in fact — часто сигнализируют об изменении мысли.`
    ], `Ответ определяется смыслом высказывания, а не отдельным словом из варианта.`, `Ошибка: выбор ответа по услышанному слову без учёта контекста. Часто говорящий отрицает то, что упоминает первым.`, [`Определить ответ`, `«I thought it was cheap, but actually it cost a fortune.»`, `Signal but/actually.`, `Дорого.`], [
      [`Слово but в речи обычно:`, [`вводит контраст`, `подтверждает`, `завершает рассказ`, `не важно`], 0, `Контраст.`],
      [`Сколько раз звучит запись?`, [`1`, `2`, `3`, `4`], 1, `Дважды.`],
      [`Ловушка — это:`, [`слово из варианта, но с другим смыслом`, `громкий звук`, `пауза`, `имя`], 0, `Дистрактор.`]
    ]),
    tp(`speaking`, `Говорение: задания устной части`, `говорение устная часть чтение вслух диалог фото монолог`, [
      `Задание 1: чтение текста вслух (≈1,5 минуты на подготовку): интонация, паузы, правильное произношение.`,
      `Задание 2: ответы на вопросы по рекламе/объявлению (мини-диалог, 6 вопросов).`,
      `Задание 3: монолог по картинке/плану: расскажите о поставленной теме, опишите фото, выскажите отношение.`,
      `Задание 4: сравнение двух фотографий: сходства, различия, личное мнение (по плану).`
    ], `Ответ должен быть полным, по плану, с использованием связок и без длинных пауз.`, `Ошибка: ответ в одно слово; отсутствие вступления и заключения; выход за рамки задания.`, [`Составить фразу`, `Описание фото.`, `Начать: «The photo shows…».`, `The photo shows a family on a picnic.`], [
      [`Фраза для начала описания фото:`, [`The photo shows…`, `I don’t know`, `My name is…`, `Because`], 0, `Вводная формула.`],
      [`Для сравнения фото используем:`, [`Both photos…, while…`, `Yes/No`, `Thanks`, `Goodbye`], 0, `Сравнение.`],
      [`В чтении вслух важна:`, [`интонация`, `громкость только`, `скорость`, `шёпот`], 0, `Выразительность.`]
    ]),
    tp(`gramtasks`, `Грамматические задания ЕГЭ: стратегия`, `задание 19 20 21 22 23 24 25 26 27 28 29 30 31 грамматика ЕГЭ`, [
      `Задания 19–25: преобразовать слово в скобках в нужную грамматическую форму (время, залог, степень сравнения, местоимение).`,
      `Задания 26–31: словообразование (суффикс/префикс).`,
      `Алгоритм: прочитать предложение до конца → определить часть речи → определить время (по маркерам) → проверить согласование.`,
      `Проверка: повторить предложение вслух, оценить логику, орфографию.`
    ], `Не трансформируйте слово без учёта контекста: смысл предложения определяет форму.`, `Ошибка: пропуск маркера времени (yesterday, since, by the time). Орфографические ошибки в готовой форме ведут к потере балла.`, [`Выбрать форму`, `She ___ (live) here since 2010.`, `Since — Present Perfect.`, `has lived.`], [
      [`Задания 26–31 проверяют:`, [`словообразование`, `пунктуацию`, `аудирование`, `эссе`], 0, `Word formation.`],
      [`Маркер Present Perfect:`, [`since`, `yesterday`, `ago`, `last year`], 0, `Since.`],
      [`Первый шаг алгоритма:`, [`Прочитать предложение целиком`, `Писать наугад`, `Сразу вставлять`, `Пропустить`], 0, `Контекст.`]
    ]),
    tp(`chart`, `Описание графиков и таблиц (проект/задание 38)`, `задание 38 график диаграмма описание increase decrease percent`, [
      `Структура: введение (тема), основная часть (сравнение), вывод (своё мнение, проблема).`,
      `Лексика изменений: increase/rise/grow, decrease/fall/drop, remain stable, fluctuate; количества: the majority, a minority, a quarter, a half.`,
      `Фразы: According to the chart…, The graph shows…, It is clear that…, Compared with…, Overall…`,
      `Нужно включить сравнение двух показателей и личный комментарий, объём — 200–250 слов.`
    ], `Не просто перечисляйте цифры: сравните, выделите самые важные данные.`, `Ошибка: смешение стилей, пересказ без сравнения, пропуск вывода. Нельзя выдумывать данные.`, [`Выбрать глагол`, `The number of users ___ from 2010 to 2020.`, `Рост.`, `rose/increased.`], [
      [`Слово «снижаться»:`, [`decrease`, `increase`, `rise`, `grow`], 0, `Decrease.`],
      [`Вступление в описании графика:`, [`The graph shows…`, `Because…`, `Yes`, `Finally`], 0, `Вводная фраза.`],
      [`Обязательно в задании 38:`, [`Сравнение и вывод`, `Только цифры`, `Рассказ о себе`, `Рисунок`], 0, `Анализ.`]
    ])
  ]);
})();
