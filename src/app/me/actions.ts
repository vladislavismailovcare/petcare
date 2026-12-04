"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { DEMO_DENIED, SESSION_COOKIE, currentUser, isDemoUser, logEvent, requireUser } from "@/lib/auth";
import { password } from "@/lib/validators";
import type { FormState } from "@/app/actions";

const first = (e: z.ZodError) => e.issues[0]?.message ?? "Проверьте поля формы";

/* ——— профиль ——— */
const Profile = z.object({ name: z.string().trim().min(2, "Как к вам обращаться?").max(60), city: z.string().max(20).optional() });
export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  if (isDemoUser(u)) return { error: DEMO_DENIED };
  const r = Profile.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  await db.user.update({ where: { id: u.id }, data: { name: r.data.name, city: r.data.city || null } });
  revalidatePath("/me");
  return { ok: true, message: "Сохранено" };
}

/* ——— смена пароля: выходим на всех других устройствах ——— */
const Pw = z.object({ current: z.string().min(1, "Введите текущий пароль"), password, password2: z.string() }).refine((d) => d.password === d.password2, { message: "Новые пароли не совпадают" });
export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  // иначе любой гость сменит пароль демо-аккаунта и закроет вход жюри
  if (isDemoUser(u)) return { error: DEMO_DENIED };
  const r = Pw.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  const user = await db.user.findUniqueOrThrow({ where: { id: u.id } });
  if (!verifyPassword(r.data.current, user.passwordHash)) {
    await logEvent("security", u, "Неверный текущий пароль при смене пароля");
    return { error: "Текущий пароль указан неверно" };
  }
  await db.user.update({ where: { id: u.id }, data: { passwordHash: hashPassword(r.data.password), passwordAt: new Date() } });
  const { count } = await db.session.deleteMany({ where: { userId: u.id, id: { not: u.sessionId } } });
  await logEvent("security", u, "Смена пароля", count ? `завершено других сессий: ${count}` : null);
  revalidatePath("/me");
  return { ok: true, message: count ? `Пароль изменён. Вышли на других устройствах: ${count}.` : "Пароль изменён." };
}

/* ——— устройства ——— */
export async function endSession(fd: FormData) {
  const u = await requireUser();
  if (isDemoUser(u)) return;
  const id = String(fd.get("id") ?? "");
  if (id === u.sessionId) return;
  const s = await db.session.findFirst({ where: { id, userId: u.id } });
  if (!s) return;
  await db.session.delete({ where: { id } });
  await logEvent("security", u, "Завершён сеанс на другом устройстве", s.device);
  revalidatePath("/me");
}
export async function endOtherSessions() {
  const u = await requireUser();
  if (isDemoUser(u)) return;
  const { count } = await db.session.deleteMany({ where: { userId: u.id, id: { not: u.sessionId } } });
  if (count) await logEvent("security", u, "Выход на всех других устройствах", `сеансов: ${count}`);
  revalidatePath("/me");
}

/* ——— избранное ——— */
export async function toggleFavorite(fd: FormData) {
  const petId = String(fd.get("petId") ?? "");
  const raw = String(fd.get("back") ?? "/pets");
  const back = /^\/[\w\-/%.]*$/.test(raw) && !raw.startsWith("//") ? raw : "/pets";
  const u = await currentUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(back)}&why=fav`);
  const pet = await db.pet.findUnique({ where: { id: petId } });
  if (!pet) return;
  const ex = await db.favorite.findUnique({ where: { userId_petId: { userId: u.id, petId } } });
  if (ex) await db.favorite.delete({ where: { id: ex.id } });
  else await db.favorite.create({ data: { userId: u.id, petId } });
  revalidatePath(back);
  revalidatePath("/me");
}

/* ——— привязать номера, полученные до входа (хранятся в браузере) ——— */
export async function claimCodes(codes: string[]) {
  const u = await currentUser();
  // номера из браузера человека не привязываем к общему демо-аккаунту: их увидел бы любой гость
  if (!u || isDemoUser(u)) return 0;
  const list = codes.filter((c) => /^(AD|PL|DN|VL|VT|EV|JB|ST|LF|PS)-[A-Z0-9-]{4,16}$/.test(c)).slice(0, 50);
  if (!list.length) return 0;
  const where = { code: { in: list }, userId: null };
  const n = await db.$transaction([
    db.application.updateMany({ where, data: { userId: u.id } }),
    db.pledge.updateMany({ where, data: { userId: u.id } }),
    db.donation.updateMany({ where, data: { userId: u.id } }),
    db.signup.updateMany({ where, data: { userId: u.id } }),
    db.booking.updateMany({ where, data: { userId: u.id } }),
    db.streetReport.updateMany({ where, data: { userId: u.id } }),
    db.lostPost.updateMany({ where, data: { userId: u.id } }),
    db.supplierPay.updateMany({ where, data: { userId: u.id } }),
  ]);
  const total = n.reduce((a, r) => a + r.count, 0);
  if (total) {
    await logEvent("account", u, "Привязал номера к аккаунту", `${total} шт.`);
    revalidatePath("/me");
  }
  return total;
}

/* ——— уведомления о статусах ——— */
export async function markAllRead() {
  const u = await requireUser("/me");
  await db.notification.updateMany({ where: { userId: u.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/", "layout");
}

/* ——— удаление аккаунта: заявки и помощь остаются у приютов, но без связи с человеком ——— */
export async function deleteAccount(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  if (u.role !== "member") return { error: "Аккаунт команды или приюта удаляет владелец платформы" };
  if (isDemoUser(u)) return { error: DEMO_DENIED };
  const user = await db.user.findUniqueOrThrow({ where: { id: u.id } });
  if (!verifyPassword(String(fd.get("password") ?? ""), user.passwordHash)) return { error: "Пароль указан неверно" };
  if (String(fd.get("confirm") ?? "") !== "on") return { error: "Подтвердите удаление" };
  await logEvent("account", { id: null, name: "Участник (удалён)" }, "Аккаунт удалён по просьбе владельца");
  await db.user.delete({ where: { id: u.id } });
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/?deleted=1");
}
