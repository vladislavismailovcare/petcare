import "server-only";
import { db } from "./db";

/** Время ответа приюта на анкеты: медиана в часах и доля ответов за 48 часов. Считается по реальным анкетам. */
export async function responseStats(shelterId: string) {
  const apps = await db.application.findMany({ where: { pet: { shelterId } }, select: { createdAt: true, respondedAt: true, status: true } });
  const answered = apps.filter((a) => a.respondedAt).map((a) => (+a.respondedAt! - +a.createdAt) / 3_600_000).sort((a, b) => a - b);
  const waiting = apps.filter((a) => !a.respondedAt && a.status === "new").length;
  const median = answered.length ? answered[Math.floor(answered.length / 2)] : null;
  const fast = answered.filter((h) => h <= 48).length;
  return { total: apps.length, answered: answered.length, waiting, median, within48: answered.length ? Math.round((fast / answered.length) * 100) : null };
}

export const hoursText = (h: number | null) => (h === null ? "нет данных" : h < 1 ? "меньше часа" : h < 24 ? `${Math.round(h)} ч` : `${Math.round(h / 24)} дн`);

export type CheckEntry = { level: string; date: string; who: string; text: string };
export const parseCheckLog = (s: string | null): CheckEntry[] => {
  try { return s ? (JSON.parse(s) as CheckEntry[]) : []; } catch { return []; }
};
