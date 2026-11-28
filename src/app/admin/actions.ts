"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { z } from "zod";
import { audit, logEvent, requireStaff } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { tempPassword } from "@/lib/validators";
import { ROLE_LABEL } from "@/lib/roles";
import type { FormState } from "@/app/actions";

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "");

export async function toggleShelterCheck(fd: FormData) {
  const u = await requireStaff();
  const id = s(fd, "id");
  const key = s(fd, "key") as "checkDocs" | "checkVisit" | "checkReports" | "checkCommunity";
  if (!["checkDocs", "checkVisit", "checkReports", "checkCommunity"].includes(key)) return;
  const sh = await db.shelter.findUniqueOrThrow({ where: { id } });
  await db.shelter.update({ where: { id }, data: { [key]: !sh[key], verifiedAt: new Date() } });
  await audit(u, `${sh[key] ? "Сняла" : "Подтвердила"} уровень «${key}»`, sh.name);
  revalidatePath("/", "layout");
}

export async function setShelterStatus(fd: FormData) {
  const u = await requireStaff();
  const id = s(fd, "id");
  const status = s(fd, "status");
  if (!["pending", "published", "hidden"].includes(status)) return;
  const sh = await db.shelter.findUniqueOrThrow({ where: { id } });
  if (status === "published" && !sh.checkDocs) await db.shelter.update({ where: { id }, data: { checkDocs: true } });
  await db.shelter.update({ where: { id }, data: { status } });
  await audit(u, status === "published" ? "Опубликовала приют" : status === "hidden" ? "Скрыла приют" : "Вернула на проверку", sh.name);
  revalidatePath("/", "layout");
}

export async function moderateRequest(fd: FormData) {
  const u = await requireStaff();
  const id = s(fd, "id");
  const ok = s(fd, "decision") === "approve";
  const r = await db.helpRequest.update({ where: { id }, data: { status: ok ? "open" : "rejected", verifiedBy: ok ? u.name : null } });
  await db.helpUpdate.create({ data: { requestId: id, kind: "info", text: ok ? "Запрос проверен модератором: документы и потребность подтверждены" : "Запрос отклонён модератором" } });
  await audit(u, ok ? "Одобрила запрос" : "Отклонила запрос", r.title);
  revalidatePath("/", "layout");
}

export async function checkReport(fd: FormData) {
  const u = await requireStaff();
  const id = s(fd, "id");
  const rep = await db.fundReport.findUniqueOrThrow({ where: { id }, include: { fundraiser: true } });
  await db.fundReport.update({ where: { id }, data: { checked: !rep.checked } });
  await audit(u, rep.checked ? "Сняла отметку с чека" : "Сверила чек", `${rep.fundraiser.title}: ${rep.label}`);
  revalidatePath("/", "layout");
}

/** Срочный сбор поднимается на главную и первым в «Сборах». Решает модератор, а не приют. */
export async function toggleFundUrgent(fd: FormData) {
  const u = await requireStaff();
  const f = await db.fundraiser.findUniqueOrThrow({ where: { id: s(fd, "id") } });
  await db.fundraiser.update({ where: { id: f.id }, data: { urgent: !f.urgent } });
  await audit(u, f.urgent ? "Сняла метку «Срочно» со сбора" : "Отметила сбор как срочный", f.title);
  revalidatePath("/", "layout");
}

export async function closeComplaint(fd: FormData) {
  const u = await requireStaff();
  const c = await db.complaint.update({ where: { id: s(fd, "id") }, data: { status: "checked" } });
  await audit(u, "Проверила жалобу", c.target);
  revalidatePath("/admin");
}

/* ——— пользователи ———
   модератор: видит всех, снимает блокировку, сбрасывает пароль участникам («забыли пароль»)
   владелец: всё это для любых аккаунтов, плюс создаёт аккаунты команды и приютов, отключает доступ */
export async function unlockUser(fd: FormData) {
  const u = await requireStaff();
  const t = await db.user.update({ where: { id: s(fd, "id") }, data: { lockedUntil: null, failedLogins: 0 } });
  await logEvent("security", u, "Сняла блокировку входа", t.email);
  revalidatePath("/admin");
}

export async function setUserActive(fd: FormData) {
  const u = await requireStaff();
  if (u.role !== "owner") return;
  const id = s(fd, "id");
  if (id === u.id) return;
  const active = s(fd, "active") === "1";
  const t = await db.user.update({ where: { id }, data: { active } });
  if (!active) await db.session.deleteMany({ where: { userId: id } });
  await logEvent("security", u, active ? "Вернула доступ" : "Отключила доступ и завершила все сеансы", t.email);
  revalidatePath("/admin");
}

export async function resetUserPassword(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireStaff();
  const t = await db.user.findUnique({ where: { id: s(fd, "id") } });
  if (!t || t.id === u.id) return { error: "Свой пароль меняйте в профиле" };
  if (u.role !== "owner" && t.role !== "member") return { error: "Пароль команды и приютов сбрасывает только владелец" };
  const pw = tempPassword();
  await db.user.update({ where: { id: t.id }, data: { passwordHash: hashPassword(pw), passwordAt: new Date(), failedLogins: 0, lockedUntil: null } });
  await db.session.deleteMany({ where: { userId: t.id } });
  await logEvent("security", u, "Выдала временный пароль и завершила сеансы", t.email);
  // без revalidatePath: иначе список перерисуется и одноразовый пароль исчезнет с экрана
  return { ok: true, message: pw };
}

const NewUser = z.object({
  name: z.string().trim().min(2, "Имя").max(60),
  email: z.string().trim().toLowerCase().email("Проверьте e-mail"),
  role: z.enum(["moderator", "shelter"]),
  shelterId: z.string().optional(),
});
export async function createUser(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireStaff();
  if (u.role !== "owner") return { error: "Аккаунты команды создаёт только владелец" };
  const r = NewUser.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: r.error.issues[0]?.message };
  if (r.data.role === "shelter" && !r.data.shelterId) return { error: "Выберите приют" };
  if (await db.user.findUnique({ where: { email: r.data.email } })) return { error: "Такой e-mail уже есть" };
  const pw = tempPassword();
  const t = await db.user.create({ data: { name: r.data.name, email: r.data.email, role: r.data.role, shelterId: r.data.role === "shelter" ? r.data.shelterId : null, passwordHash: hashPassword(pw) } });
  await logEvent("account", u, `Создала аккаунт: ${ROLE_LABEL[t.role]}`, t.email);
  revalidatePath("/admin");
  return { ok: true, message: pw, code: t.email };
}

/* ——— Ветклиники ——— */
const CLINIC_KEYS = ["checkLicense", "checkVisit", "checkPrices", "checkReviews"] as const;
export async function toggleClinicCheck(fd: FormData) {
  const u = await requireStaff();
  const key = s(fd, "key") as (typeof CLINIC_KEYS)[number];
  if (!CLINIC_KEYS.includes(key)) return;
  const c = await db.clinic.findUniqueOrThrow({ where: { id: s(fd, "id") } });
  await db.clinic.update({ where: { id: c.id }, data: { [key]: !c[key], verifiedAt: new Date() } });
  await audit(u, `${c[key] ? "Сняла" : "Подтвердила"} проверку клиники «${key}»`, c.name);
  revalidatePath("/", "layout");
}

export async function setClinicStatus(fd: FormData) {
  const u = await requireStaff();
  const status = s(fd, "status");
  if (!["pending", "published", "hidden"].includes(status)) return;
  const c = await db.clinic.findUniqueOrThrow({ where: { id: s(fd, "id") } });
  if (status === "published" && !c.license) return; // без лицензии клинику не публикуем
  await db.clinic.update({ where: { id: c.id }, data: { status, ...(status === "published" ? { checkLicense: true, verifiedAt: new Date() } : {}) } });
  await audit(u, status === "published" ? "Опубликовала клинику" : "Скрыла клинику", c.name);
  revalidatePath("/", "layout");
}

export async function moderateReview(fd: FormData) {
  const u = await requireStaff();
  const ok = s(fd, "decision") === "approve";
  const r = await db.clinicReview.update({ where: { id: s(fd, "id") }, data: { status: ok ? "published" : "rejected" }, include: { clinic: true } });
  await audit(u, ok ? "Опубликовала отзыв" : "Отклонила отзыв", `${r.clinic.name}: ${r.name}, ${r.rating}★`);
  revalidatePath("/", "layout");
}

const BookingStatus = z.object({ id: z.string().min(1), status: z.enum(["new", "confirmed", "done", "cancelled"]), reply: z.string().trim().max(300).optional() });
export async function setBookingStatus(fd: FormData) {
  const u = await requireStaff();
  const r = BookingStatus.safeParse({ id: fd.get("id"), status: fd.get("status"), reply: fd.get("reply") || undefined });
  if (!r.success) {
    console.error("setBookingStatus: bad input", [...fd.keys()], r.error.issues[0]?.message);
    return;
  }
  const b = await db.booking.update({ where: { id: r.data.id }, data: { status: r.data.status, ...(r.data.reply ? { reply: r.data.reply } : {}) } });
  await audit(u, `Запись ${b.code}: ${r.data.status}`, b.target);
  revalidatePath("/admin");
}

const StreetStatus = z.object({
  id: z.string().min(1),
  status: z.enum(["new", "confirmed", "inwork", "neutered", "returned", "adopted", "rejected"]),
  tag: z.string().trim().max(20).optional(),
  reply: z.string().trim().max(300).optional(),
});
export async function setStreetStatus(fd: FormData) {
  const u = await requireStaff();
  const r = StreetStatus.safeParse({ id: fd.get("id"), status: fd.get("status"), tag: fd.get("tag") || undefined, reply: fd.get("reply") || undefined });
  if (!r.success) return;
  const done = ["neutered", "returned", "adopted"].includes(r.data.status);
  const x = await db.streetReport.update({
    where: { id: r.data.id },
    data: { status: r.data.status, neutered: done, vaccinated: done, ...(r.data.tag ? { tag: r.data.tag } : {}), ...(r.data.reply ? { reply: r.data.reply } : {}) },
  });
  await audit(u, `Отметка ${x.code}: ${r.data.status}`, x.landmark);
  revalidatePath("/admin");
  revalidatePath("/street");
}

export async function setLostStatus(fd: FormData) {
  const u = await requireStaff();
  const id = s(fd, "id");
  const status = s(fd, "status");
  if (!["active", "resolved", "hidden"].includes(status)) return;
  const x = await db.lostPost.update({ where: { id }, data: { status } });
  await audit(u, status === "hidden" ? "Скрыла объявление" : status === "resolved" ? "Закрыла объявление" : "Вернула объявление", x.code);
  revalidatePath("/admin");
  revalidatePath("/lost");
}
