/**
 * Демо-данные доработки по отзывам жюри: истории, подарки приютам через партнёров, чеки ОФД в отчётах,
 * журнал проверки приютов, время ответа приюта, сквозной сбор «Кекс снова видит» с отчётом.
 * Добавляются и в уже заполненную базу (онлайн-версия получит их при следующем деплое), повтор ничего не дублирует.
 * Все животные, люди и партнёры вымышлены.
 */
import type { PrismaClient } from "@prisma/client";

const J = (v: unknown) => JSON.stringify(v);
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000);
const hoursAfter = (d: Date, h: number) => new Date(+d + h * 3_600_000);

/* ——— журнал проверки: что именно и когда проверил модератор ——— */
const CHECK_LOG: Record<string, { level: string; days: number; who: string; text: string }[]> = {
  "teplyi-nos": [
    { level: "checkDocs", days: 410, who: "Модератор Асель", text: "БИН 160940012345 найден в реестре юрлиц: общественный фонд, руководитель совпадает с заявителем. Устав и договор аренды земли до 2031 года сверены." },
    { level: "checkDocs", days: 410, who: "Модератор Асель", text: "Реквизиты Halyk Bank принадлежат фонду, а не частному лицу: проверено по справке банка." },
    { level: "checkVisit", days: 380, who: "Модератор Асель", text: "Выезд: 164 животных при заявленных 160, вольеры утеплены, карантин отдельно, ветжурнал ведётся. Акт и 24 фото в архиве модерации." },
    { level: "checkVisit", days: 35, who: "Модератор Тимур", text: "Повторный выезд перед зимой: отопление в щенячьей работает, запас корма на 9 дней — подтверждает срочный запрос." },
    { level: "checkReports", days: 60, who: "Модератор Асель", text: "5 из 5 завершённых сборов закрыты отчётом в срок (среднее — 12 дней). Чеки сверены с ОФД и счетами клиники." },
    { level: "checkCommunity", days: 40, who: "Сообщество", text: "34 усыновителя и 51 волонтёр подтвердили работу приюта. 2 жалобы за год проверены, обе не подтвердились." },
  ],
  shans: [
    { level: "checkDocs", days: 500, who: "Модератор Асель", text: "БИН 140340098765, общественный фонд с 2014 года. Договор с акиматом на ОСВВ сверен." },
    { level: "checkVisit", days: 300, who: "Модератор Ержан", text: "Выезд: кошачий дом и вольеры, 97 животных. Стерилизационная оборудована, ветврач в штате." },
    { level: "checkReports", days: 20, who: "Модератор Асель", text: "Сбор «Стерилизация 50 уличных кошек» закрыт полным отчётом: 50 актов стерилизации и чеки клиники." },
  ],
  kotodom: [
    { level: "checkDocs", days: 200, who: "Модератор Асель", text: "Частная передержка без юрлица: удостоверение куратора, договор аренды квартиры и ветучёт животных сверены." },
    { level: "checkVisit", days: 180, who: "Модератор Асель", text: "Выезд: 36 кошек, 2 комнаты, карантин в отдельной комнате. Условия подходят для котят." },
    { level: "checkCommunity", days: 90, who: "Сообщество", text: "19 усыновителей подтвердили. Деньги идут на личный счёт куратора: поэтому уровень «Отчёты» дают только после 3 отчётов подряд." },
  ],
  drug: [
    { level: "checkDocs", days: 600, who: "Модератор Тимур", text: "БИН 110540011122, общественный фонд с 2011 года. Документы на землю сверены." },
    { level: "checkVisit", days: 120, who: "Модератор Тимур", text: "Выезд: 231 собака при 250 местах. 6 вольеров требуют ремонта — запрос на доски и сетку подтверждён." },
    { level: "checkReports", days: 30, who: "Модератор Асель", text: "Отчёты по кормовым сборам публикуются с накладными поставщика." },
  ],
  zhan: [
    { level: "checkDocs", days: 300, who: "Модератор Тимур", text: "Коммунальное государственное предприятие акимата Шымкента, БИН 220440055566." },
    { level: "checkVisit", days: 260, who: "Модератор Тимур", text: "Выезд: 214 животных. Деньги приют не принимает — только вещи и помощь руками." },
  ],
  "laskovyi-dom": [
    { level: "checkDocs", days: 350, who: "Модератор Асель", text: "БИН 180540033344, общественный фонд. Реквизиты Jusan Bank принадлежат фонду." },
    { level: "checkReports", days: 50, who: "Модератор Асель", text: "Сбор «Тёплый пол для щенячьей» закрыт: чеки строительного магазина и акт работ мастеров." },
    { level: "checkCommunity", days: 70, who: "Сообщество", text: "22 усыновителя подтвердили работу приюта." },
  ],
};

/* ——— истории ——— */
type S = {
  slug: string; kind: string; title: string; lead: string; body: string[]; quote?: string; petName: string; species: string; coat: object;
  timeline: { when: string; text: string }[]; shelter?: string; pet?: string; fund?: string; helpers: number; author: string; authorRole: string;
  hearts: number; featured?: boolean; days: number;
};
const STORIES: S[] = [
  {
    slug: "keks-snova-vidit", kind: "recovery", title: "Кекс снова видит лестницу", featured: true,
    lead: "Девятилетний Кекс жил на ощупь: один глаз не видел, второй затягивала катаракта. 64 человека собрали на операцию за 11 дней — и теперь он сам спускается во двор.",
    body: [
      "Кекса привезли в «Ласковый дом» прошлой осенью: хозяйка уехала к детям в другой город, а старого пса с больными глазами взять не смогла. Он натыкался на миски и вздрагивал, когда к нему подходили сбоку.",
      "Ветеринар сказал честно: правый глаз не спасти, а левый можно, если успеть до зимы. Операция по удалению катаракты и капли на три месяца — 236 тысяч тенге. Счёт клиники приют приложил к сбору, модератор сверил его с прайсом.",
      "Сбор закрыли за 11 дней. Самый маленький перевод был 300 тенге, с подписью «на один день капель». Через неделю после операции Кекс впервые за год сам нашёл дверь во двор.",
      "Все чеки — из клиники и аптеки — висят в отчёте сбора, с фискальными признаками ОФД. А Кекс теперь ждёт семью, где нет крутых лестниц и есть мягкий диван.",
    ],
    quote: "Он поднял голову и посмотрел на меня. Не на звук, а на меня. Я плакала прямо в коридоре клиники.",
    petName: "Кекс", species: "dog", coat: { base: "#b5a28a", accent: "#6a5a4a", pattern: "mask", ears: "flop" },
    timeline: [
      { when: "Октябрь", text: "Кекс попадает в «Ласковый дом»: катаракта, почти не видит" },
      { when: "1 декабря", text: "Приют открывает сбор, модератор сверяет счёт клиники" },
      { when: "12 декабря", text: "64 человека собрали 236 000 ₸, приют подтвердил поступления" },
      { when: "15 декабря", text: "Операция: чек клиники с фискальным признаком ОФД в отчёте" },
      { when: "Через неделю", text: "Кекс сам находит дверь во двор. Ищет семью" },
    ],
    shelter: "laskovyi-dom", pet: "Кекс", fund: "keks-eyes", helpers: 64, author: "Ольга, куратор", authorRole: "shelter", hearts: 312, days: 3,
  },
  {
    slug: "baron-i-pustaya-dacha", kind: "home", title: "Барон больше не сторожит пустую дачу",
    lead: "Шесть лет Барон охранял дачу, пока хозяева не продали участок. Вместе с участком «продали» и его. Теперь он охраняет только диван Сауле.",
    body: [
      "Новые хозяева участка позвонили в приют: «Тут собака, сидит у ворот и не уходит». Барон две недели ждал у калитки, которую больше никто не открывал.",
      "В приюте он был самым вежливым: садился, когда к нему подходили, и никогда не лаял. Таких собак берут реже всего — они не бросаются к сетке и их не замечают.",
      "Сауле увидела Барона на выставке «Осенний ринг»: он получил номинацию «Самый спокойный» и спал прямо у ног судьи. Анкета, звонок куратора, две встречи — и через три недели Барон переехал.",
      "Сауле пишет приюту каждый месяц. Последнее письмо — фото Барона в свитере на балконе: он снова сторожит, но теперь своё.",
    ],
    quote: "Я пришла на выставку за кофе в ТРЦ. Ушла с анкетой.",
    petName: "Барон", species: "dog", coat: { base: "#5b4a3a", light: "#e8d9c2", pattern: "tuxedo", ears: "up" },
    timeline: [
      { when: "Весна", text: "Хозяева продают дачу, Барон остаётся у ворот" },
      { when: "Через 2 недели", text: "Новые владельцы звонят в приют «Друг»" },
      { when: "Осень", text: "Ринг приютских: номинация «Самый спокойный», анкета от Сауле" },
      { when: "Через 3 недели", text: "Договор ответственного содержания и переезд" },
      { when: "Каждый месяц", text: "Письмо из дома приюту" },
    ],
    shelter: "drug", helpers: 9, author: "Сауле", authorRole: "adopter", hearts: 241, days: 9,
  },
  {
    slug: "pyatero-iz-pod-teplotrassy", kind: "rescue", title: "Пятеро из-под теплотрассы",
    lead: "Дана шла с работы и услышала писк из-под трубы. Через 40 минут пятерых щенков отметили на карте, через сутки их забрал приют, а через три дня собрали треть на их зиму.",
    body: [
      "Ночью обещали минус восемнадцать. Щенки — около шести недель — грелись у трубы теплотрассы во дворе на Толе би. Мамы рядом не было.",
      "Дана не знала, куда звонить. Открыла Pet Care, нажала «Вижу бездомное животное», сфотографировала и отметила место. Модератор подтвердил фото через 40 минут, и отметку увидел приют «Тёплый нос».",
      "Утром волонтёр забрал щенков. Приют открыл срочный сбор: утеплённый вольер, прививки, корм. Дана была первой, кто перевёл деньги, — и теперь по номеру своего перевода видит, как он превращается в вольер и прививки.",
    ],
    quote: "Я думала, что ничего не могу сделать. Оказалось, нужно было просто отметить точку на карте.",
    petName: "Щенки", species: "dog", coat: { base: "#c9a06a", light: "#f2e4cc", pattern: "blaze", ears: "flop" },
    timeline: [
      { when: "22:10", text: "Дана отмечает щенков на карте помощи с фото" },
      { when: "22:50", text: "Модератор подтверждает фото, отметку видит приют" },
      { when: "Утро", text: "Волонтёр «Тёплого носа» забирает пятерых в приют" },
      { when: "Через сутки", text: "Срочный сбор «Щенки на морозе», смета проверена" },
    ],
    shelter: "teplyi-nos", fund: "puppies-frost", helpers: 35, author: "Дана", authorRole: "finder", hearts: 198, days: 1,
  },
  {
    slug: "nochka-ne-k-neschastyu", kind: "home", title: "Ночка — не к несчастью",
    lead: "Чёрную кошку Ночку не брали полтора года. Потом волонтёр сделал одну фотосессию — и анкет стало четыре за неделю.",
    body: [
      "В «Котодоме» шутили, что Ночка — талисман: всех пристраивают, а она остаётся. На фото в каталоге получалось чёрное пятно с двумя жёлтыми глазами.",
      "Волонтёр Мадина записалась на задачу «Фото и видео» и потратила на Ночку целый вечер: свет из окна, плед цвета охры, игрушка-удочка. Получилась кошка, а не пятно.",
      "За неделю пришло четыре анкеты. Ночка уехала к Айгерим, которая работает из дома и давно хотела «кошку с характером». Теперь Мадина снимает всех «невидимых» — чёрных, старых и пугливых.",
    ],
    quote: "Хорошая фотография — это не красота. Это шанс, что тебя заметят.",
    petName: "Ночка", species: "cat", coat: { base: "#4a4240", accent: "#2a2623", pattern: "solid", eyes: "#d2a83a" },
    timeline: [
      { when: "18 месяцев", text: "Ночка в каталоге, анкет нет" },
      { when: "Суббота", text: "Волонтёр Мадина снимает её для каталога" },
      { when: "Неделя", text: "Четыре анкеты, встреча с Айгерим" },
      { when: "Сейчас", text: "Дома. Спит на рабочем столе хозяйки" },
    ],
    shelter: "kotodom", helpers: 6, author: "Мадина", authorRole: "volunteer", hearts: 176, days: 14,
  },
  {
    slug: "rizhik-vernulsya", kind: "reunion", title: "Рыжий вернулся через 9 дней",
    lead: "Кот Персик выскользнул из шлейки у ветклиники. Объявление в «Потерялся», совпадение по приметам и сообщение незнакомца с парковки ТРЦ.",
    body: [
      "Самое страшное — первые сутки: Персик домашний, на улице никогда не был. Хозяйка Карина выложила объявление на Pet Care: окрас, надорванное ухо, район.",
      "Через неделю пришёл отклик от Нурлана: «Похоже, ваш кот на парковке у ТРЦ. Подкармливаю его второй день». Платформа показала совпадение по приметам и месту — 3 километра от клиники.",
      "Карина приехала ночью с переноской и любимым кормом. Персик узнал её голос не сразу — но узнал. Теперь у него шлейка-восьмёрка и адресник с QR.",
    ],
    quote: "Я раз сто перечитывала одно и то же сообщение, прежде чем поверить.",
    petName: "Персик", species: "cat", coat: { base: "#c9783f", accent: "#a4592a", pattern: "tabby", eyes: "#9fb04a" },
    timeline: [
      { when: "День 1", text: "Персик выскользнул из шлейки у клиники" },
      { when: "День 1", text: "Объявление в «Потерялся / Нашёл» с приметами" },
      { when: "День 8", text: "Отклик Нурлана: кот на парковке ТРЦ" },
      { when: "День 9", text: "Персик дома. Теперь — шлейка-восьмёрка и QR-адресник" },
    ],
    helpers: 4, author: "Карина", authorRole: "adopter", hearts: 134, days: 20,
  },
  {
    slug: "subbota-v-druge", kind: "volunteer", title: "Каждая суббота — в «Друге»",
    lead: "Тимур пришёл выгуливать собак «на один раз» два года назад. С тех пор он не пропустил ни одной субботы и научил гулять с собаками 40 новичков.",
    body: [
      "Первый раз Тимура записала жена — по подбору «Волонтёрство» им выпала задача «Выгул собак в выходные», 3 часа. Тимур боялся крупных собак.",
      "Куратор дала ему Альму — спокойную, воспитанную, которая ходит рядом без поводка. Через месяц Тимур уже гулял с Ветром, который тянет как трактор.",
      "Сейчас он наставник: встречает новичков и объясняет правила безопасности. В его кабинете на Pet Care — 104 часа помощи и уровень «Опора приюта».",
    ],
    quote: "Я думал, что помогаю собакам. А они два года вытаскивают меня из офиса.",
    petName: "Альма", species: "dog", coat: { base: "#6b4a32", light: "#c89a6a", accent: "#2a2623", pattern: "points", ears: "flop" },
    timeline: [
      { when: "2 года назад", text: "Первая запись на выгул через подбор волонтёров" },
      { when: "Через месяц", text: "Гуляет с самыми активными собаками" },
      { when: "Год назад", text: "Становится наставником новичков" },
      { when: "Сейчас", text: "104 часа помощи, 40 новичков" },
    ],
    shelter: "drug", helpers: 1, author: "Тимур", authorRole: "volunteer", hearts: 97, days: 30,
  },
  {
    slug: "pismo-alma-polgoda", kind: "letter", title: "Альма: полгода дома",
    lead: "Альму взяли после смерти хозяина. Через полгода новая семья пишет приюту: она перестала ждать у двери по вечерам.",
    body: ["Первые недели Альма каждый вечер ложилась у двери — ждала человека, которого больше не будет. Мы не мешали.", "Теперь она ложится у двери, только когда мы уходим. Встречает с игрушкой, хотя раньше игрушки не замечала.", "Спасибо куратору Сергею за три месяца звонков и советов. Без них мы бы, наверное, сдались в первый месяц."],
    quote: "Она перестала ждать у двери. Теперь она просто дома.",
    petName: "Альма", species: "dog", coat: { base: "#6b4a32", light: "#c89a6a", accent: "#2a2623", pattern: "points", ears: "flop" },
    timeline: [], shelter: "drug", helpers: 3, author: "Семья Беловых", authorRole: "adopter", hearts: 88, days: 6,
  },
  {
    slug: "pismo-pugovka", kind: "letter", title: "Пуговка и два школьника",
    lead: "Котёнок из «кошачьего декабря» растёт с двумя детьми и строгим расписанием кормления.",
    body: ["Дети сами составили расписание: кто кормит утром, кто вечером, кто меняет лоток. Висит на холодильнике.", "Пуговка спит в портфеле младшего, поэтому каждое утро начинается с проверки портфеля."],
    quote: "Каждое утро начинается с проверки портфеля: нет ли там кошки.",
    petName: "Пуговка", species: "cat", coat: { base: "#9a9b9d", accent: "#6d6e70", pattern: "tabby", eyes: "#8fb66b" },
    timeline: [], shelter: "kotodom", helpers: 2, author: "Асем", authorRole: "adopter", hearts: 64, days: 12,
  },
  {
    slug: "pismo-bonya", kind: "letter", title: "Боня и кот, который был против",
    lead: "В семье уже был кот, и он был категорически против. Куратор расписал план знакомства на две недели.",
    body: ["Первые три дня они видели друг друга только через приоткрытую дверь. Потом — миски по разные стороны двери.", "На десятый день кот впервые лёг рядом. Сейчас Боня спит, положив голову на кота, а кот делает вид, что так и надо."],
    quote: "На десятый день кот лёг рядом. Сейчас делает вид, что так и было задумано.",
    petName: "Боня", species: "dog", coat: { base: "#d9b88a", light: "#f6ead6", accent: "#a07850", pattern: "blaze", ears: "semi" },
    timeline: [], shelter: "teplyi-nos", helpers: 2, author: "Виктор", authorRole: "adopter", hearts: 51, days: 2,
  },
];

/* ——— просьбы приютов через партнёров ——— */
const WISHES: { shelter: string; pet?: string; product: string; size?: string; qty?: number; reason: string; status: string; donor?: string; days: number; thanks?: string }[] = [
  { shelter: "teplyi-nos", pet: "Бублик", product: "kombinezon-step", size: "M", reason: "Бублик гладкошёрстный и мёрзнет через 10 минут прогулки. Старый комбинезон порвался.", status: "open", days: 2 },
  { shelter: "drug", pet: "Граф", product: "lezhanka-orto", size: "L", reason: "Графу 7 лет, болят суставы. Сейчас спит на деревянном настиле.", status: "open", days: 4 },
  { shelter: "teplyi-nos", pet: "Найда", product: "popona-shelter", size: "M", reason: "После операции на суставе Найде нельзя мёрзнуть, а молния давит на шов.", status: "open", days: 1 },
  { shelter: "kotodom", product: "kogtetochka-dzhut", qty: 3, reason: "В кошачьей комнате три когтеточки стёрлись до ДСП. 36 кошек.", status: "open", days: 5 },
  { shelter: "drug", pet: "Ветер", product: "shleyka-anti", size: "L", reason: "Ветер едет на гостевые выходные. Нужна шлейка, из которой он не выскользнет.", status: "open", days: 3 },
  { shelter: "zhan", product: "miski-nerzh", qty: 10, reason: "Пластиковые миски грызут и бьют. Нужно 20 штук на новый блок.", status: "open", days: 6 },
  { shelter: "laskovyi-dom", pet: "Кекс", product: "sviter-kos", size: "S", reason: "Кекс стал мерзлячим после операции, в помещении зимой +16.", status: "reserved", donor: "Алина", days: 2 },
  { shelter: "teplyi-nos", pet: "Луна", product: "golovolomka", reason: "Луна очень умная и скучает в вольере: грызёт сетку. Нужна задача для головы.", status: "delivered", donor: "Жанна", days: 12, thanks: "Луна разобралась с первым уровнем за 4 минуты. Заказываем третий уровень сложности!" },
  { shelter: "shans", pet: "Шерхан", product: "domik-vojlok", reason: "Шерхан после травмы прячется и не выходит к людям.", status: "delivered", donor: "Тимур", days: 20, thanks: "На второй день Шерхан начал выглядывать из домика, когда приходит куратор." },
  { shelter: "kotodom", pet: "Мята", product: "myshi-fetr", reason: "Котятам нужны игрушки без мелких деталей.", status: "delivered", donor: "Асель", days: 30, thanks: "Мыши уехали в новые семьи вместе с котятами — как приданое." },
];

export async function ensureSections(db: PrismaClient, enc: (s: string) => string) {
  // журнал проверки — только демо-приютам и только если пусто
  for (const [slug, log] of Object.entries(CHECK_LOG)) {
    await db.shelter.updateMany({ where: { slug, demo: true, checkLog: null }, data: { checkLog: J(log.map((l) => ({ level: l.level, date: daysAgo(l.days).toISOString(), who: l.who, text: l.text }))) } });
  }

  // время ответа приюта: у анкет, на которые уже ответили, ставим момент первого ответа
  const apps = await db.application.findMany({ where: { respondedAt: null, status: { not: "new" } }, select: { id: true, createdAt: true, code: true } });
  for (const [i, a] of apps.entries()) await db.application.update({ where: { id: a.id }, data: { respondedAt: hoursAfter(a.createdAt, a.code.includes("-DEMO-") ? [3, 6, 5, 9][i % 4] : 24) } });

  // сквозной сбор «Кекс снова видит»: от просьбы до отчёта с чеками ОФД
  const ld = await db.shelter.findUnique({ where: { slug: "laskovyi-dom" } });
  const keks = await db.pet.findFirst({ where: { name: "Кекс", shelterId: ld?.id ?? "" } });
  if (ld && !(await db.fundraiser.findUnique({ where: { slug: "keks-eyes" } }))) {
    const created = daysAgo(19);
    const fr = await db.fundraiser.create({
      data: {
        slug: "keks-eyes", shelterId: ld.id, petId: keks?.id ?? null, title: "Кекс снова видит", purpose: "Операция на левом глазу и капли на 3 месяца",
        story: "Кексу 8 лет, правый глаз не видит, левый затягивает катаракта. Ветеринар клиники «Айболит 24» берётся оперировать до зимы. Счёт клиники приложен и сверен модератором с прайсом. Отчёт с чеками ОФД — здесь же.",
        goal: 236000, raised: 236000, donors: 64, breakdown: J([{ label: "Операция: факоэмульсификация катаракты (счёт № 2241)", amount: 180000 }, { label: "Капли и защитный воротник на 3 месяца", amount: 38000 }, { label: "Два контрольных осмотра", amount: 18000 }]),
        deadline: daysAgo(4), status: "reported", createdAt: created,
      },
    });
    const member = await db.user.findUnique({ where: { email: "member@petcare.kz" } });
    const gifts: [number, string | null, string | null, number][] = [[5000, "Дана", "Пусть видит снег", 18], [300, null, "На один день капель", 17], [20000, "Асель", null, 16], [10000, "Команда Aureon", null, 15], [2000, "Тимур", "Держись, старик", 13], [50000, null, null, 9]];
    for (const [i, [amount, name, message, d]] of gifts.entries())
      await db.donation.create({ data: { code: i === 0 ? "DN-DEMO-KEKS" : `DN-KEKS-${i}`, fundraiserId: fr.id, userId: i === 0 ? member?.id ?? null : null, amount, name, message, createdAt: daysAgo(d) } });
    const reports = [
      { label: "Операция на левом глазу", amount: 180000, receipt: "Счёт № 2241, оплачен 15.12", store: "Ветклиника «Айболит 24»", ofd: "ФП 2841 7730 0412", items: [{ name: "Факоэмульсификация катаракты", qty: 1, price: 152000 }, { name: "Наркоз и мониторинг", qty: 1, price: 28000 }], note: "Операция прошла без осложнений. Хрусталик заменён, Кекс проснулся через 40 минут.", paid: 8 },
      { label: "Капли и защитный воротник", amount: 38400, receipt: "Кассовый чек № 77-0193", store: "Ветаптека на Валиханова", ofd: "ФП 0937 5512 8846", items: [{ name: "Капли противовоспалительные, 5 мл", qty: 6, price: 4900 }, { name: "Воротник защитный мягкий, M", qty: 1, price: 9000 }], note: "Капли на 3 месяца по назначению врача. Остаток 400 ₸ покрыт приютом.", paid: 7 },
      { label: "Контрольный осмотр № 1", amount: 9000, receipt: "Счёт № 2302", store: "Ветклиника «Айболит 24»", ofd: "ФП 2841 7730 0587", items: [{ name: "Осмотр офтальмолога", qty: 1, price: 9000 }], note: "Глаз видит, давление в норме. Второй осмотр через месяц — отчёт дополним.", paid: 1 },
    ];
    for (const r of reports) {
      const { paid, items, ...data } = r;
      await db.fundReport.create({ data: { ...data, items: J(items), fundraiserId: fr.id, checked: true, paidAt: daysAgo(paid), createdAt: daysAgo(paid) } });
    }
  }

  // чеки и магазины для отчётов из стартовых данных
  const old = await db.fundReport.findMany({ where: { store: null, fundraiser: { shelter: { demo: true } } }, include: { fundraiser: true } });
  const STORES: Record<string, string> = { "sterilization-shans": "Ветклиника фонда «Шанс»", "warm-rooms-laskovyi": "Строительный магазин «Мастер»", "operation-nayda": "Ветклиника «Жануар-Мед»", "winter-feed-drug": "Поставщик кормов ТОО «Корм-Опт»", "kittens-december": "Ветаптека «Мур»" };
  for (const [i, r] of old.entries())
    await db.fundReport.update({ where: { id: r.id }, data: { store: STORES[r.fundraiser.slug] ?? "Поставщик приюта", ofd: `ФП ${String(1000 + i * 137).padStart(4, "0")} ${String(4000 + i * 911).slice(-4)} ${String(7000 + i * 53).slice(-4)}`, paidAt: r.createdAt } });

  // истории
  for (const s of STORIES) {
    if (await db.story.findUnique({ where: { slug: s.slug } })) continue;
    const pet = s.pet ? await db.pet.findFirst({ where: { name: s.pet }, select: { slug: true } }) : null;
    const fundOk = s.fund ? await db.fundraiser.findUnique({ where: { slug: s.fund }, select: { slug: true } }) : null;
    await db.story.create({
      data: {
        slug: s.slug, kind: s.kind, title: s.title, lead: s.lead, body: J(s.body), quote: s.quote ?? null, petName: s.petName, species: s.species, coat: J(s.coat),
        timeline: J(s.timeline), shelterSlug: s.shelter ?? null, petSlug: pet?.slug ?? null, fundSlug: fundOk?.slug ?? null, helpers: s.helpers,
        author: s.author, authorRole: s.authorRole, hearts: s.hearts, featured: !!s.featured, status: "published", createdAt: daysAgo(s.days),
      },
    });
  }
  // одна присланная история ждёт модератора — показать очередь
  if (!(await db.story.findFirst({ where: { slug: "demo-moderation" } })))
    await db.story.create({ data: { slug: "demo-moderation", kind: "home", title: "Зефир переехал к нам в Караганду", lead: "Мы ехали за Зефиром 200 километров и ни разу не пожалели.", body: J(["Мы ехали за Зефиром 200 километров и ни разу не пожалели.", "Он спит в ногах и встречает с работы."]), petName: "Зефир", species: "dog", author: "Гость", authorRole: "adopter", contactEnc: null, status: "moderation", createdAt: daysAgo(0) } });

  // подарки приютам
  if ((await db.wish.count()) === 0) {
    for (const [i, w] of WISHES.entries()) {
      const pet = w.pet ? await db.pet.findFirst({ where: { name: w.pet }, select: { slug: true } }) : null;
      const created = daysAgo(w.days);
      await db.wish.create({
        data: {
          shelterSlug: w.shelter, petSlug: pet?.slug ?? null, product: w.product, size: w.size ?? null, qty: w.qty ?? 1, reason: w.reason, status: w.status,
          code: w.status === "open" ? null : `GF-DEMO-0${i}`, donorName: w.donor ?? null, contactEnc: w.donor ? enc("+7 700 000 00 00") : null,
          reservedAt: w.status === "open" ? null : hoursAfter(created, 5), paidAt: w.status === "delivered" ? hoursAfter(created, 20) : null,
          deliveredAt: w.status === "delivered" ? hoursAfter(created, 70) : null, thanks: w.thanks ?? null, createdAt: created,
        },
      });
    }
  }

  // голоса ринга приютских: стартовые, чтобы было видно, как работает
  if ((await db.showVote.count()) === 0) {
    const seed: [string, string, number][] = [["zimniy-murlyka", "Маркиз", 41], ["zimniy-murlyka", "Фиалка", 37], ["zimniy-murlyka", "Соня", 29], ["zimniy-murlyka", "Сапфира", 18], ["zimniy-murlyka", "Шерхан", 12], ["akbozat-cac", "Бублик", 33], ["akbozat-cac", "Луна", 27], ["akbozat-cac", "Чара", 15], ["pushistye-geroi", "Граф", 22], ["pushistye-geroi", "Кекс", 30], ["pushistye-geroi", "Найда", 19]];
    for (const [show, entry, n] of seed) await db.showVote.createMany({ data: Array.from({ length: n }, (_, i) => ({ show, entry, voter: `seed-${show}-${entry}-${i}` })) });
  }
  console.log("✓ Истории, выставки, подарки партнёров, проверка приютов и чеки ОФД");
}
