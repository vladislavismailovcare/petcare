/** Все подписи платформы в одном месте: ключи хранятся в базе, человекочитаемые названия — здесь. */

export const CITIES: Record<string, string> = {
  almaty: "Алматы",
  astana: "Астана",
  shymkent: "Шымкент",
  karaganda: "Караганда",
};

export const SHELTER_KIND: Record<string, string> = {
  shelter: "Приют",
  fund: "Фонд защиты животных",
  foster: "Частная передержка",
  municipal: "Муниципальный приют",
};

export const SPECIES: Record<string, string> = { dog: "Собака", cat: "Кошка" };
export const SIZE: Record<string, string> = { s: "Маленький", m: "Средний", l: "Крупный" };
export const ENERGY: Record<number, string> = { 1: "Спокойный", 2: "Умеренный", 3: "Очень активный" };

export const PET_STATUS: Record<string, { label: string; tone: string }> = {
  available: { label: "Ищет дом", tone: "clay" },
  reserved: { label: "Знакомится с семьёй", tone: "brass" },
  adopted: { label: "Уже дома", tone: "pine" },
};

export const HELP_CATEGORY: Record<string, { label: string; icon: string }> = {
  food: { label: "Корм", icon: "bowl" },
  meds: { label: "Медикаменты", icon: "pill" },
  equipment: { label: "Оборудование", icon: "box" },
  transport: { label: "Транспорт", icon: "car" },
  vet: { label: "Лечение", icon: "stethoscope" },
  other: { label: "Другое", icon: "hand" },
};

export const URGENCY: Record<string, { label: string; tone: string }> = {
  urgent: { label: "Срочно", tone: "clay" },
  soon: { label: "На этой неделе", tone: "brass" },
  normal: { label: "Планово", tone: "sage" },
};

/** Статусы запроса: путь, который видит каждый, кто откликнулся */
export const REQUEST_STATUS: Record<string, { label: string; step: number }> = {
  moderation: { label: "На проверке", step: 0 },
  open: { label: "Открыт", step: 1 },
  progress: { label: "Помощь в пути", step: 2 },
  done: { label: "Закрыт, есть отчёт", step: 3 },
  rejected: { label: "Отклонён модератором", step: -1 },
};

export const APPLICATION_STATUS: Record<string, { label: string; step: number; hint: string }> = {
  new: { label: "Анкета получена", step: 0, hint: "Куратор прочитает анкету в течение 2 дней." },
  call: { label: "Знакомство по телефону", step: 1, hint: "Куратор свяжется, чтобы рассказать о характере и задать пару вопросов." },
  meeting: { label: "Встреча в приюте", step: 2, hint: "Приезжайте познакомиться лично. Можно взять с собой всю семью." },
  approved: { label: "Договор и переезд", step: 3, hint: "Подписываем договор ответственного содержания и готовим переезд." },
  declined: { label: "Не в этот раз", step: -1, hint: "Приют объяснит причину и поможет подобрать другого питомца." },
};

export const PLEDGE_WAY: Record<string, string> = {
  bring: "Привезу сам",
  delivery: "Закажу доставку",
  buy: "Куплю в зоомагазине-партнёре",
};

export const VOLUNTEER_KIND: Record<string, { label: string; icon: string }> = {
  walk: { label: "Выгул собак", icon: "footprints" },
  clean: { label: "Уборка и уход", icon: "brush" },
  photo: { label: "Фото и видео", icon: "camera" },
  transport: { label: "Автоволонтёр", icon: "car" },
  foster: { label: "Временная передержка", icon: "home" },
  vet: { label: "Ветеринарная помощь", icon: "stethoscope" },
  repair: { label: "Ремонт вольеров", icon: "hammer" },
  smm: { label: "Тексты и соцсети", icon: "megaphone" },
  event: { label: "Мероприятия", icon: "flag" },
};

export const SKILLS: Record<string, string> = {
  animals: "Опыт с животными",
  car: "Есть машина",
  photo: "Фотография",
  texts: "Тексты, SMM",
  hands: "Руки из нужного места",
  vet: "Ветеринарное образование",
  kids: "Работа с детьми",
  events: "Организация событий",
};

export const WHEN: Record<string, string> = {
  weekday: "Будни, днём",
  evening: "Вечером",
  weekend: "Выходные",
  flexible: "Когда удобно",
};

export const HOUSING: Record<string, string> = { flat: "Квартира", house: "Частный дом", rent: "Съёмное жильё" };
export const EXPERIENCE: Record<string, string> = { none: "Питомца ещё не было", had: "Был раньше", has: "Есть сейчас" };
export const CHANNEL: Record<string, string> = { whatsapp: "WhatsApp", telegram: "Telegram", call: "Звонок" };

/** Четыре уровня доверия к приюту */
export const TRUST_LEVELS = [
  { key: "checkDocs", title: "Документы", text: "Регистрация организации, БИН и реквизиты счёта сверены с госреестром" },
  { key: "checkVisit", title: "Выезд модератора", text: "Модератор побывал в приюте: условия, количество животных, ветучёт" },
  { key: "checkReports", title: "Отчёты", text: "Приют вовремя публикует отчёты по сборам с чеками" },
  { key: "checkCommunity", title: "Сообщество", text: "Волонтёры и усыновители подтверждают работу приюта" },
] as const;

export type TrustFlags = { checkDocs: boolean; checkVisit: boolean; checkReports: boolean; checkCommunity: boolean };
export const trustLevel = (s: TrustFlags) => [s.checkDocs, s.checkVisit, s.checkReports, s.checkCommunity].filter(Boolean).length;
