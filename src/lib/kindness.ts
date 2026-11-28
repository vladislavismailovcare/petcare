/**
 * Уровень помощи и доброты. Считается только из проверяемых дел на платформе:
 * обещание помощи учитывается полностью, когда приют подтвердил получение,
 * отметка на карте — когда её подтвердил модератор. Самооценки и «лайков» нет.
 */
export const LEVELS = [
  { min: 0, name: "Первый шаг", text: "Вы уже здесь, и это важно. Любое первое дело откроет следующий уровень." },
  { min: 50, name: "Друг хвостов", text: "Приюты уже знают вас по делам, а не по словам." },
  { min: 150, name: "Опора приюта", text: "На таких людях держится помощь: регулярно и по делу." },
  { min: 300, name: "Хранитель", text: "Ваша помощь меняет судьбы животных в вашем городе." },
  { min: 600, name: "Сердце города", text: "Высший уровень доброты Pet Care." },
] as const;

export type Deeds = {
  apps: { status: string }[];
  pledges: { status: string }[];
  donations: { amount: number }[];
  signups: { status: string }[];
  street: { status: string; photo?: string | null }[];
  lost: { kind: string }[];
  bookings: { kind: string }[];
};

export function kindness(d: Deeds) {
  const parts = [
    { label: "Анкеты на усыновление", pts: d.apps.reduce((a, x) => a + (x.status === "declined" ? 10 : x.status === "approved" ? 100 : 30), 0) },
    { label: "Закрытые нужды приютов", pts: d.pledges.reduce((a, x) => a + (x.status === "received" ? 25 : x.status === "promised" ? 10 : 0), 0) },
    { label: "Пожертвования в сборы", pts: d.donations.reduce((a, x) => a + 10 + Math.min(40, Math.floor(x.amount / 1000)), 0) },
    { label: "Волонтёрство", pts: d.signups.reduce((a, x) => a + (x.status === "done" ? 50 : x.status === "confirmed" ? 30 : x.status === "new" ? 10 : 0), 0) },
    { label: "Отметки на карте помощи", pts: d.street.reduce((a, x) => a + (x.status === "rejected" ? 0 : x.status === "new" ? 5 : 20 + (x.photo ? 5 : 0)), 0) },
    { label: "Помощь в поиске потерянных", pts: d.lost.reduce((a, x) => a + (x.kind === "found" ? 20 : 5), 0) },
    { label: "Забота о своём питомце", pts: d.bookings.filter((b) => b.kind === "vet").length * 5 },
  ];
  const points = parts.reduce((a, p) => a + p.pts, 0);
  let i = 0;
  while (i < LEVELS.length - 1 && points >= LEVELS[i + 1].min) i++;
  const level = LEVELS[i];
  const next = LEVELS[i + 1];
  const progress = next ? Math.round(((points - level.min) / (next.min - level.min)) * 100) : 100;
  return { points, index: i, level, next, progress, toNext: next ? next.min - points : 0, parts: parts.filter((p) => p.pts > 0) };
}
