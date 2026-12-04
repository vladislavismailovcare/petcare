/**
 * Ветеринарные клиники: справочники, расписание «открыто сейчас», слоты записи, уровень проверки.
 * Файл без серверных импортов — его используют и страницы, и сид базы.
 * Время всегда считаем по Казахстану (UTC+5), иначе сервер Vercel показывал бы «закрыто» днём.
 */

export const CLINIC_SPECIES: Record<string, { label: string; short: string }> = {
  dog: { label: "Собаки", short: "собаки" },
  cat: { label: "Кошки", short: "кошки" },
  rabbit: { label: "Кролики", short: "кролики" },
  rodent: { label: "Грызуны", short: "грызуны" },
  bird: { label: "Птицы", short: "птицы" },
  reptile: { label: "Рептилии", short: "рептилии" },
  ferret: { label: "Хорьки", short: "хорьки" },
};

/** Группы услуг: так прайс читается быстрее, чем сплошной список */
export const SERVICE_GROUP: Record<string, string> = {
  first: "Приём и профилактика",
  surgery: "Хирургия",
  diag: "Диагностика",
  care: "Стационар и уход",
};

export const SERVICES: Record<string, { label: string; group: keyof typeof SERVICE_GROUP; minutes: number; hint?: string }> = {
  consult: { label: "Первичный приём терапевта", group: "first", minutes: 30, hint: "Осмотр, взвешивание, план лечения" },
  vaccine: { label: "Комплексная вакцинация", group: "first", minutes: 30, hint: "Вакцина и осмотр перед ней, отметка в ветпаспорте" },
  rabies: { label: "Прививка от бешенства", group: "first", minutes: 20, hint: "Обязательна по закону для собак и кошек" },
  chip: { label: "Чипирование и регистрация", group: "first", minutes: 20, hint: "Чип ISO 11784/11785, внесение в базу" },
  passport: { label: "Ветпаспорт и справка для вывоза", group: "first", minutes: 20 },
  parasites: { label: "Обработка от паразитов", group: "first", minutes: 15 },
  exotic: { label: "Приём экзотических животных", group: "first", minutes: 40, hint: "Кролики, грызуны, птицы, рептилии" },
  behavior: { label: "Консультация по поведению", group: "first", minutes: 60 },
  sterCat: { label: "Стерилизация кошки", group: "surgery", minutes: 60, hint: "С наркозом, попоной и повторным осмотром" },
  castCat: { label: "Кастрация кота", group: "surgery", minutes: 30 },
  sterDog: { label: "Стерилизация собаки", group: "surgery", minutes: 90, hint: "Цена зависит от веса" },
  castDog: { label: "Кастрация кобеля", group: "surgery", minutes: 60, hint: "Цена зависит от веса" },
  dental: { label: "Ультразвуковая чистка зубов", group: "surgery", minutes: 60 },
  ortho: { label: "Ортопедия и травматология", group: "surgery", minutes: 90 },
  blood: { label: "Общий и биохимический анализ крови", group: "diag", minutes: 15 },
  xray: { label: "Рентген", group: "diag", minutes: 20 },
  ultrasound: { label: "УЗИ брюшной полости", group: "diag", minutes: 30 },
  cardio: { label: "ЭхоКГ и ЭКГ", group: "diag", minutes: 40 },
  hospital: { label: "Стационар, сутки", group: "care", minutes: 0 },
  emergency: { label: "Экстренный приём", group: "care", minutes: 30, hint: "Без записи, в порядке тяжести" },
  home: { label: "Выезд врача на дом", group: "care", minutes: 60 },
  groom: { label: "Гигиенический груминг", group: "care", minutes: 60 },
};

export const EQUIPMENT: Record<string, string> = {
  xray: "Цифровой рентген",
  ultrasound: "УЗИ-аппарат",
  lab: "Своя лаборатория",
  oxygen: "Кислородный бокс",
  icu: "Реанимация",
  dental: "Стоматологическая установка",
  endoscopy: "Эндоскопия",
  isolation: "Инфекционный бокс",
};

export const PAYMENT: Record<string, string> = { cash: "Наличные", card: "Карта", kaspi: "Kaspi QR", transfer: "Перевод для юрлиц" };
export const LANGS: Record<string, string> = { ru: "Русский", kk: "Қазақша", en: "English" };

export const CLINIC_TRUST = [
  { key: "checkLicense", title: "Лицензия и регистрация", text: "Модератор сверил лицензию на ветеринарную деятельность и БИН" },
  { key: "checkVisit", title: "Выезд модератора", text: "Клиника существует по адресу, есть стерилизационная и стационар" },
  { key: "checkPrices", title: "Цены совпадают с чеками", text: "Прайс опубликован и сверен по чекам из отчётов приютов" },
  { key: "checkReviews", title: "Отзывы после визитов", text: "Не меньше 5 отзывов от людей, которые записывались через Pet Care" },
] as const;
export type ClinicFlags = Record<(typeof CLINIC_TRUST)[number]["key"], boolean>;
export const clinicLevel = (c: ClinicFlags) => CLINIC_TRUST.filter((t) => c[t.key]).length;

export const BOOKING_STATUS: Record<string, { label: string; step: number; hint: string }> = {
  new: { label: "Заявка отправлена", step: 0, hint: "Администратор перезвонит или напишет в течение рабочего часа." },
  confirmed: { label: "Подтверждено", step: 1, hint: "Время закреплено за вами. Если планы поменяются, предупредите заранее." },
  done: { label: "Состоялось", step: 2, hint: "Спасибо! Можно оставить отзыв: он поможет другим." },
  cancelled: { label: "Отменено", step: -1, hint: "Запись отменена. Можно выбрать другое время." },
};

export const BOOKING_KIND: Record<string, { label: string; prefix: string }> = {
  vet: { label: "Запись к ветеринару", prefix: "VT" },
  event: { label: "Регистрация на событие", prefix: "EV" },
  job: { label: "Отклик на вакансию", prefix: "JB" },
  show: { label: "Заявка на выставку", prefix: "SH" },
};

/* ---------- время ---------- */

export type Hours = ([number, number] | null)[]; // пн..вс, часы (дробные: 8.5 = 08:30)
export const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
export const WEEKDAYS_FULL = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];

/** Сейчас в Казахстане: день недели 0 = пн и часы с дробью */
export function kzNow(d = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Almaty", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  const day = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get("weekday"));
  return { day, hour: +get("hour") + +get("minute") / 60 };
}

export const hh = (h: number) => `${String(Math.floor(h) % 24).padStart(2, "0")}:${h % 1 ? String(Math.round((h % 1) * 60)).padStart(2, "0") : "00"}`;

export function hoursLabel(h: [number, number] | null, allDay = false) {
  if (allDay) return "Круглосуточно";
  if (!h) return "Выходной";
  return `${hh(h[0])}–${hh(h[1])}`;
}

/** Статус «открыто сейчас» с подсказкой, когда откроется или закроется */
export function openState(hours: Hours, allDay: boolean, d = new Date()): { open: boolean; text: string } {
  if (allDay) return { open: true, text: "Открыто круглосуточно" };
  const { day, hour } = kzNow(d);
  const today = hours[day];
  if (today && hour >= today[0] && hour < today[1]) {
    const left = today[1] - hour;
    return { open: true, text: left <= 1 ? `Открыто, закроется в ${hh(today[1])}` : `Открыто до ${hh(today[1])}` };
  }
  if (today && hour < today[0]) return { open: false, text: `Закрыто, откроется сегодня в ${hh(today[0])}` };
  for (let i = 1; i <= 7; i++) {
    const h = hours[(day + i) % 7];
    if (h) return { open: false, text: `Закрыто, откроется ${i === 1 ? "завтра" : WEEKDAYS_FULL[(day + i) % 7].toLowerCase()} в ${hh(h[0])}` };
  }
  return { open: false, text: "Закрыто" };
}

/** Ближайшие 7 дней со слотами по 30 минут. Прошедшее время сегодня не предлагаем. */
export function bookingDays(hours: Hours, allDay: boolean, d = new Date()) {
  const { day, hour } = kzNow(d);
  const base = new Date(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Almaty" }).format(d) + "T00:00:00+05:00");
  const out: { iso: string; label: string; weekday: string; slots: string[] }[] = [];
  for (let i = 0; i < 7; i++) {
    const wd = (day + i) % 7;
    const h: [number, number] | null = allDay ? [9, 21] : hours[wd];
    const date = new Date(base.getTime() + i * 86_400_000);
    const slots: string[] = [];
    if (h) for (let t = h[0]; t <= h[1] - 1; t += 0.5) if (i > 0 || t >= hour + 1) slots.push(hh(t));
    out.push({
      iso: new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Almaty" }).format(date),
      label: i === 0 ? "Сегодня" : i === 1 ? "Завтра" : new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", timeZone: "Asia/Almaty" }).format(date),
      weekday: WEEKDAYS[wd],
      slots,
    });
  }
  return out;
}

export function parseJSON<T>(s: string | null | undefined, fallback: T): T {
  if (!s) return fallback;
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
}

/** Средняя оценка и разбивка по звёздам */
export function ratingOf(reviews: { rating: number }[]) {
  const n = reviews.length;
  const avg = n ? reviews.reduce((a, r) => a + r.rating, 0) / n : 0;
  const bars = [5, 4, 3, 2, 1].map((s) => ({ s, n: reviews.filter((r) => r.rating === s).length }));
  return { n, avg: Math.round(avg * 10) / 10, bars };
}

/** Признаки, при которых к врачу нужно сразу, а не по записи. Источник: AAHA / WSAVA emergency triage. */
export const RED_FLAGS = [
  "Тяжело дышит, синие или бледные дёсны",
  "Вздутый твёрдый живот у собаки, пустые позывы к рвоте",
  "Кот тужится в лоток и не может пописать",
  "Судороги, потеря сознания, не встаёт",
  "Съел яд, лекарство, крысиную отраву, батарейку",
  "Кровотечение, которое не останавливается за 5 минут",
  "ДТП, падение с высоты, укус крупной собаки",
  "Рвота или понос с кровью, отказ от воды больше суток",
];

export const FIRST_AID = [
  { h: "Позвоните заранее", p: "Пока едете, клиника подготовит кислород, кровь или операционную. Номер круглосуточной клиники лучше сохранить сейчас." },
  { h: "Не давайте человеческие лекарства", p: "Парацетамол и ибупрофен смертельно опасны для кошек и собак даже в маленькой дозе." },
  { h: "Перевозите аккуратно", p: "Травмированное животное — на твёрдой поверхности или в переноске. Даже ласковая собака может укусить от боли: используйте мягкий намордник из бинта." },
  { h: "Возьмите с собой", p: "Ветпаспорт, упаковку от того, что съел питомец, и запишите время, когда всё началось." },
];

/** Что взять на плановый приём */
export const VISIT_PREP = [
  "Ветпаспорт или номер чипа",
  "Список лекарств и корма, который ест питомец",
  "Кошку — только в закрытой переноске",
  "Собаку — на поводке, крупную — в наморднике",
  "Для анализов: не кормить 8–12 часов, воду можно",
];
