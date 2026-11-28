export function plural(n: number, one: string, few: string, many: string) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

export const money = (n: number) => `${new Intl.NumberFormat("ru-RU").format(Math.round(n))} ₸`;
export const num = (n: number) => new Intl.NumberFormat("ru-RU").format(n);

export function age(months: number) {
  if (months < 12) return `${months} ${plural(months, "месяц", "месяца", "месяцев")}`;
  const y = Math.floor(months / 12);
  const m = months % 12;
  const ys = `${y} ${plural(y, "год", "года", "лет")}`;
  return m >= 6 && y < 3 ? `${ys} с половиной` : ys;
}
/** Время платформы — Казахстан (UTC+5): на сервере Vercel иначе было бы UTC */
const TZ = "Asia/Almaty";

export const date = (d: Date | string) => new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", timeZone: TZ }).format(new Date(d));
export const dateShort = (d: Date | string) => new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", timeZone: TZ }).format(new Date(d));
export const dateTime = (d: Date | string) =>
  new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(d));

export function since(d: Date | string) {
  const days = Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 86_400_000));
  if (days === 0) return "сегодня";
  if (days === 1) return "вчера";
  if (days < 30) return `${days} ${plural(days, "день", "дня", "дней")} назад`;
  const m = Math.round(days / 30);
  if (m < 12) return `${m} ${plural(m, "месяц", "месяца", "месяцев")} назад`;
  const y = Math.round(m / 12);
  return `${y} ${plural(y, "год", "года", "лет")} назад`;
}

export function daysLeft(d: Date | string | null | undefined) {
  if (!d) return null;
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86_400_000);
}

export const pct = (a: number, b: number) => (b <= 0 ? 0 : Math.min(100, Math.round((a / b) * 100)));

export function parseList(s: string | null | undefined): string[] {
  if (!s) return [];
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

export const petNo = (n: number) => `№ ${String(n).padStart(3, "0")}`;
