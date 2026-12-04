import "server-only";
import { db } from "@/lib/db";

export type NotifyKind = "application" | "pledge" | "donation" | "supplier" | "booking" | "wish";

/** Уведомление в личный кабинет. Без аккаунта человек видит статус по номеру на странице /track. */
export async function notify(userId: string | null | undefined, n: { kind: NotifyKind; title: string; text: string; href?: string }) {
  if (!userId) return;
  try {
    await db.notification.create({ data: { userId, kind: n.kind, title: n.title.slice(0, 120), text: n.text.slice(0, 400), href: n.href ?? null } });
  } catch {
    // уведомление не должно ломать основное действие
  }
}

export async function unreadCount(userId: string) {
  return db.notification.count({ where: { userId, readAt: null } });
}
