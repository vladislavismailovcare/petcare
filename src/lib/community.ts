/** Social Campaigns + Community Engagement. В демо — статичные данные, в продукте — из кабинета модератора. */

export type Campaign = {
  slug: string;
  title: string;
  tagline: string;
  text: string;
  period: string;
  metric: { value: number; goal: number; unit: string };
  actions: { label: string; href: string }[];
  palette: "pine" | "clay" | "brass";
  hashtag: string;
};

export const CAMPAIGNS: Campaign[] = [
  {
    slug: "adult-dogs",
    title: "Взрослым тоже нужен дом",
    tagline: "Собаки старше 5 лет ждут семью в 4 раза дольше щенков",
    text: "Взрослая собака уже знает поводок и не грызёт обувь, её характер виден сразу. В декабре приюты показывают тех, кого чаще всего пролистывают.",
    period: "1–31 декабря",
    metric: { value: 37, goal: 60, unit: "взрослых собак нашли дом" },
    actions: [{ label: "Смотреть взрослых собак", href: "/pets?species=dog&age=adult" }],
    palette: "pine",
    hashtag: "#взрослымтоженуждом",
  },
  {
    slug: "winter-warm",
    title: "Тёплая зима для вольеров",
    tagline: "Утеплить 120 вольеров до морозов",
    text: "Солома, утеплённые будки и обогреватели для карантинных отделений. Каждый запрос проверен модератором, каждая поставка видна в статусе.",
    period: "15 ноября – 15 января",
    metric: { value: 74, goal: 120, unit: "вольеров утеплено" },
    actions: [{ label: "Помочь вещами", href: "/help?category=equipment" }],
    palette: "clay",
    hashtag: "#тёплаязима",
  },
  {
    slug: "no-to-street",
    title: "Не на улицу",
    tagline: "Если не можете больше содержать — есть другой путь",
    text: "Кампания о том, что выбросить животное — правонарушение, и о том, куда обратиться: приюты платформы помогут найти новую семью без улицы.",
    period: "Весь год",
    metric: { value: 212, goal: 300, unit: "животных переданы в новые семьи без улицы" },
    actions: [{ label: "Обязанности владельца", href: "/care/owner-duties-law" }],
    palette: "brass",
    hashtag: "#неналицу",
  },
];

export type CommunityEvent = {
  id: string;
  title: string;
  kind: "adoption-day" | "cleanup" | "lecture" | "school" | "photo";
  date: string;
  time: string;
  place: string;
  city: string;
  host: string;
  going: number;
  text: string;
};

export const EVENT_KIND: Record<CommunityEvent["kind"], string> = {
  "adoption-day": "День знакомств",
  cleanup: "Субботник",
  lecture: "Лекция эксперта",
  school: "Урок доброты",
  photo: "Фотодень",
};

export const EVENTS: CommunityEvent[] = [
  { id: "e1", title: "День знакомств в ТРЦ «Есентай»", kind: "adoption-day", date: "2026-12-06", time: "12:00–18:00", place: "Атриум, 1 этаж", city: "almaty", host: "Pet Care + 4 приюта", going: 148, text: "30 собак и кошек, кураторы, ветеринар на месте. Можно заполнить анкету и познакомиться без поездки в приют." },
  { id: "e2", title: "Субботник «Тёплая зима»", kind: "cleanup", date: "2026-12-07", time: "10:00–14:00", place: "Приют «Тёплый нос»", city: "almaty", host: "Сообщество «Лапа помощи»", going: 42, text: "Утепляем вольеры соломой, собираем будки. Перчатки и чай — от приюта." },
  { id: "e3", title: "Лекция: «Собака из приюта. Первый месяц»", kind: "lecture", date: "2026-12-10", time: "19:00", place: "Онлайн", city: "almaty", host: "Кинолог Дмитрий Ковалёв", going: 311, text: "Правило 3-3-3, ошибки первого месяца, ответы на вопросы." },
  { id: "e4", title: "Урок доброты в школе-гимназии № 159", kind: "school", date: "2026-12-12", time: "11:00", place: "Школа № 159", city: "almaty", host: "Программа «Гуманное отношение»", going: 64, text: "Как понимать язык тела животных и почему нельзя бросать питомцев. Для 3–5 классов." },
  { id: "e5", title: "Фотодень для «долгожителей» приюта", kind: "photo", date: "2026-12-14", time: "11:00–16:00", place: "Фонд «Шанс»", city: "astana", host: "Клуб фотографов Астаны", going: 19, text: "Хорошее фото удваивает шанс найти дом. Нужны фотографы и помощники." },
];

export const COMMUNITIES = [
  { name: "Лапа помощи", city: "almaty", members: 1240, text: "Автоволонтёры и субботники в приютах Алматы", tags: ["транспорт", "субботники"] },
  { name: "Хвосты Астаны", city: "astana", members: 860, text: "Передержки и выгул в столице", tags: ["передержка", "выгул"] },
  { name: "Фото для хвостов", city: "almaty", members: 312, text: "Фотографы, которые снимают животных из приютов бесплатно", tags: ["фото"] },
  { name: "Ветврачи-волонтёры", city: "almaty", members: 94, text: "Консультации и стерилизации со скидкой для приютов", tags: ["ветеринария"] },
];
