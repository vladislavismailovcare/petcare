/** Улица (ОСВВ) и «Потерялся / Нашёл»: подписи, статусы и подбор похожих объявлений. */

export const DISTRICTS: Record<string, string[]> = {
  almaty: ["Алмалинский", "Ауэзовский", "Бостандыкский", "Медеуский", "Наурызбайский", "Турксибский", "Алатауский", "Жетысуский"],
  astana: ["Алматы", "Есиль", "Сарыарка", "Байконур", "Нура"],
  shymkent: ["Абайский", "Аль-Фарабийский", "Енбекшинский", "Каратауский", "Туран"],
  karaganda: ["Казыбек би", "Алихана Бокейханова"],
};

export const STREET_SPECIES: Record<string, string> = { dog: "Собака", cat: "Кошка" };

export const CONDITION: Record<string, { label: string; urgent?: boolean }> = {
  ok: { label: "Выглядит здоровым" },
  thin: { label: "Истощён" },
  puppies: { label: "Со щенками или котятами", urgent: true },
  injured: { label: "Ранен или хромает", urgent: true },
  aggressive: { label: "Ведёт себя агрессивно", urgent: true },
};

/** Путь ОСВВ. step — позиция в шкале на странице статуса, color — точка на карте. */
export const STREET_STATUS: Record<string, { label: string; hint: string; step: number; color: string }> = {
  new: { label: "Новая отметка", hint: "Модератор проверит отметку в течение суток.", step: 0, color: "#8d8b82" },
  confirmed: { label: "Подтверждено", hint: "Животное в списке на стерилизацию. Ждём волонтёра с переноской или ловушкой.", step: 1, color: "#c2603a" },
  inwork: { label: "Волонтёр взял", hint: "Волонтёр везёт животное в клинику-партнёр.", step: 2, color: "#d9a441" },
  neutered: { label: "Стерилизован и привит", hint: "Операция и прививка от бешенства сделаны, на ухе бирка. Животное восстанавливается.", step: 3, color: "#2f7d6d" },
  returned: { label: "Возвращён на место", hint: "Животное вернулось туда, где жило: здоровое, привитое и больше не даёт потомства.", step: 4, color: "#1f3d33" },
  adopted: { label: "Нашёл дом", hint: "Животное не вернулось на улицу: его забрала семья или приют.", step: 4, color: "#b08a4a" },
  rejected: { label: "Не подтвердилось", hint: "На месте животное не нашли или отметка повторная.", step: -1, color: "#c9c4b8" },
};
export const OSVV_STEPS = ["Отметка", "Подтверждено", "Волонтёр взял", "Стерилизован и привит", "Вернулся или нашёл дом"];

/** ВОЗ: чтобы остановить бешенство, привито должно быть не меньше 70% собак. */
export const WHO_TARGET = 70;

export const LOST_KIND: Record<string, { label: string; verb: string; tone: string }> = {
  lost: { label: "Потерялся", verb: "Потерялся", tone: "clay" },
  found: { label: "Нашёлся на улице", verb: "Найден", tone: "pine" },
};
export const LOST_SPECIES: Record<string, string> = { dog: "Собака", cat: "Кошка", other: "Другое животное" };
export const COLORS: Record<string, { label: string; hex: string }> = {
  black: { label: "Чёрный", hex: "#2a2623" },
  white: { label: "Белый", hex: "#f4efe6" },
  ginger: { label: "Рыжий", hex: "#c97a3a" },
  grey: { label: "Серый", hex: "#8a8a86" },
  brown: { label: "Коричневый", hex: "#6b4a32" },
  cream: { label: "Палевый", hex: "#e1c497" },
  tricolor: { label: "Трёхцветный", hex: "#d6a35c" },
  mixed: { label: "Пятнистый", hex: "#a8957c" },
};

type LostLike = { id: string; kind: string; species: string; color: string; features: string; city: string; district: string | null; date: Date; x: number; y: number; chip: boolean; collar: boolean; status: string };

const words = (s: string) => new Set(s.toLowerCase().replace(/[^а-яёa-z0-9 ]/gi, " ").split(/\s+/).filter((w) => w.length > 3));

/**
 * Насколько «найден» похож на «потерялся»: 0–100.
 * Вид и город обязательны; дальше окрас, район, расстояние на схеме, даты, общие приметы.
 */
export function matchScore(a: LostLike, b: LostLike) {
  if (a.kind === b.kind || a.species !== b.species || a.city !== b.city || b.status !== "active") return 0;
  const [lost, found] = a.kind === "lost" ? [a, b] : [b, a];
  const days = (found.date.getTime() - lost.date.getTime()) / 86_400_000;
  if (days < -1 || days > 45) return 0;
  let s = 30;
  if (a.color === b.color) s += 25;
  if (a.district && a.district === b.district) s += 10;
  const dist = Math.hypot(a.x - b.x, a.y - b.y);
  s += Math.max(0, 15 - dist / 3);
  s += days <= 7 ? 10 : days <= 20 ? 5 : 0;
  const wa = words(a.features), wb = words(b.features);
  let common = 0;
  wa.forEach((w) => wb.has(w) && common++);
  s += Math.min(10, common * 4);
  if (a.collar && b.collar) s += 3;
  return Math.min(99, Math.round(s));
}
