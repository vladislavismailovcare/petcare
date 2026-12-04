"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { z } from "zod";
import { DEMO_DENIED, audit, isDemoCode, isDemoUser, logEvent, requireStaff, type CurrentUser } from "@/lib/auth";
import { decrypt } from "@/lib/crypto";
import { notify } from "@/lib/notify";
import { BOOKING_STATUS } from "@/lib/vets";
import { encrypt } from "@/lib/crypto";
import { hashPassword } from "@/lib/password";
import { tempPassword } from "@/lib/validators";
import { ROLE_LABEL } from "@/lib/roles";
import type { FormState } from "@/app/actions";

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "");
/** Демо-модератор (пароль публичный) может менять только демо-данные. false — действие запрещено. */
const may = (u: CurrentUser, demoTarget: boolean) => !isDemoUser(u) || demoTarget;

export async function toggleShelterCheck(fd: FormData) {
  const u = await requireStaff();
  const id = s(fd, "id");
  const key = s(fd, "key") as "checkDocs" | "checkVisit" | "checkReports" | "checkCommunity";
  if (!["checkDocs", "checkVisit", "checkReports", "checkCommunity"].includes(key)) return;
  const sh = await db.shelter.findUniqueOrThrow({ where: { id } });
  if (!may(u, sh.demo)) return;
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
  if (!may(u, sh.demo)) return;
  // заявка с сайта хранит телефон зашифрованным, а на странице стоит «скрыт до проверки»: при публикации подставляем его
  const phone = status === "published" && sh.phone === "скрыт до проверки" && sh.contactEnc ? decrypt(sh.contactEnc) : undefined;
  await db.shelter.update({ where: { id }, data: { status, ...(status === "published" ? { checkDocs: true } : {}), ...(phone ? { phone } : {}) } });
  await audit(u, status === "published" ? "Опубликовала приют" : status === "hidden" ? "Скрыла приют" : "Вернула на проверку", sh.name);
  revalidatePath("/", "layout");
}

export async function moderateRequest(fd: FormData) {
  const u = await requireStaff();
  const id = s(fd, "id");
  const ok = s(fd, "decision") === "approve";
  const req = await db.helpRequest.findUniqueOrThrow({ where: { id }, include: { shelter: { select: { demo: true } } } });
  if (!may(u, req.shelter.demo)) return;
  const r = await db.helpRequest.update({ where: { id }, data: { status: ok ? "open" : "rejected", verifiedBy: ok ? u.name : null } });
  await db.helpUpdate.create({ data: { requestId: id, kind: "info", text: ok ? "Запрос проверен модератором: документы и потребность подтверждены" : "Запрос отклонён модератором" } });
  await audit(u, ok ? "Одобрила запрос" : "Отклонила запрос", r.title);
  revalidatePath("/", "layout");
}

export async function checkReport(fd: FormData) {
  const u = await requireStaff();
  const id = s(fd, "id");
  const rep = await db.fundReport.findUniqueOrThrow({ where: { id }, include: { fundraiser: { include: { shelter: { select: { demo: true } } } } } });
  if (!may(u, rep.fundraiser.shelter.demo)) return;
  await db.fundReport.update({ where: { id }, data: { checked: !rep.checked } });
  await audit(u, rep.checked ? "Сняла отметку с чека" : "Сверила чек", `${rep.fundraiser.title}: ${rep.label}`);
  revalidatePath("/", "layout");
}

/** Срочный сбор поднимается на главную и первым в «Сборах». Решает модератор, а не приют. */
export async function toggleFundUrgent(fd: FormData) {
  const u = await requireStaff();
  const f = await db.fundraiser.findUniqueOrThrow({ where: { id: s(fd, "id") }, include: { shelter: { select: { demo: true } } } });
  if (!may(u, f.shelter.demo)) return;
  await db.fundraiser.update({ where: { id: f.id }, data: { urgent: !f.urgent } });
  await audit(u, f.urgent ? "Сняла метку «Срочно» со сбора" : "Отметила сбор как срочный", f.title);
  revalidatePath("/", "layout");
}

export async function closeComplaint(fd: FormData) {
  const u = await requireStaff();
  if (isDemoUser(u)) return;
  const c = await db.complaint.update({ where: { id: s(fd, "id") }, data: { status: "checked" } });
  await audit(u, "Проверила жалобу", c.target);
  revalidatePath("/admin");
}

/* ——— пользователи ———
   модератор: видит всех, снимает блокировку, сбрасывает пароль участникам («забыли пароль»)
   владелец: всё это для любых аккаунтов, плюс создаёт аккаунты команды и приютов, отключает доступ */
export async function unlockUser(fd: FormData) {
  const u = await requireStaff();
  if (isDemoUser(u)) return;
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
  if (isDemoUser(u)) return { error: DEMO_DENIED };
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
  if (!may(u, c.demo)) return;
  await db.clinic.update({ where: { id: c.id }, data: { [key]: !c[key], verifiedAt: new Date() } });
  await audit(u, `${c[key] ? "Сняла" : "Подтвердила"} проверку клиники «${key}»`, c.name);
  revalidatePath("/", "layout");
}

export async function setClinicStatus(fd: FormData) {
  const u = await requireStaff();
  const status = s(fd, "status");
  if (!["pending", "published", "hidden"].includes(status)) return;
  const c = await db.clinic.findUniqueOrThrow({ where: { id: s(fd, "id") } });
  if (!may(u, c.demo)) return;
  if (status === "published" && !c.license) return; // без лицензии клинику не публикуем
  await db.clinic.update({ where: { id: c.id }, data: { status, ...(status === "published" ? { checkLicense: true, verifiedAt: new Date() } : {}) } });
  await audit(u, status === "published" ? "Опубликовала клинику" : "Скрыла клинику", c.name);
  revalidatePath("/", "layout");
}

export async function moderateReview(fd: FormData) {
  const u = await requireStaff();
  const ok = s(fd, "decision") === "approve";
  const rv = await db.clinicReview.findUniqueOrThrow({ where: { id: s(fd, "id") }, include: { clinic: { select: { demo: true } } } });
  if (!may(u, rv.clinic.demo)) return;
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
  const cur = await db.booking.findUnique({ where: { id: r.data.id }, select: { code: true } });
  if (!cur || !may(u, isDemoCode(cur.code))) return;
  const b = await db.booking.update({ where: { id: r.data.id }, data: { status: r.data.status, ...(r.data.reply ? { reply: r.data.reply } : {}) } });
  await audit(u, `Запись ${b.code}: ${r.data.status}`, b.target);
  if (!isDemoCode(b.code)) await notify(b.userId, { kind: "booking", title: `Запись ${b.code}: ${(BOOKING_STATUS[b.status]?.label ?? b.status).toLowerCase()}`, text: `${BOOKING_STATUS[b.status]?.hint ?? ""}${r.data.reply ? ` Ответ: ${r.data.reply}` : ""}`.trim(), href: `/track?code=${b.code}` });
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
  const cur = await db.streetReport.findUnique({ where: { id: r.data.id }, select: { code: true } });
  if (!cur || !may(u, isDemoCode(cur.code))) return;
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
  const cur = await db.lostPost.findUnique({ where: { id }, select: { code: true } });
  if (!cur || !may(u, isDemoCode(cur.code))) return;
  const x = await db.lostPost.update({ where: { id }, data: { status } });
  await audit(u, status === "hidden" ? "Скрыла объявление" : status === "resolved" ? "Закрыла объявление" : "Вернула объявление", x.code);
  revalidatePath("/admin");
  revalidatePath("/lost");
}

/* ——— Первые настоящие приюты: модератор заводит приют сам и наполняет его кабинет ——— */
const DirectShelter = z.object({
  name: z.string().trim().min(2, "Название приюта").max(80),
  kind: z.enum(["shelter", "fund", "foster", "municipal"]),
  city: z.string().min(1),
  district: z.string().trim().max(60).optional(),
  address: z.string().trim().min(5, "Адрес").max(160),
  phone: z.string().trim().min(6, "Телефон приюта").max(40),
  instagram: z.string().trim().max(60).optional(),
  capacity: z.coerce.number().int().min(1, "Сколько животных вмещает").max(5000),
  founded: z.coerce.number().int().min(1990).max(2100),
  about: z.string().trim().min(30, "О приюте — хотя бы пара предложений").max(1200),
  visitHours: z.string().trim().max(80).optional(),
  accountNote: z.string().trim().max(300).optional(),
  contactName: z.string().trim().min(2, "Контактное лицо").max(60),
});
export async function createShelterDirect(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireStaff();
  if (isDemoUser(u)) return { error: DEMO_DENIED };
  const r = DirectShelter.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: r.error.issues[0]?.message };
  const d = r.data;
  if (fd.get("consent") !== "on") return { error: "Подтвердите, что приют согласился на публикацию данных и фото" };
  const sh = await db.shelter.create({
    data: {
      slug: `new-${Date.now().toString(36)}`, name: d.name, kind: d.kind, city: d.city, district: d.district || null, address: d.address,
      phone: d.phone, instagram: d.instagram?.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@+/, "").replace(/[/?].*$/, "") || null, capacity: d.capacity, animalsNow: 0, founded: d.founded, about: d.about,
      visitHours: d.visitHours || "По договорённости", visitRules: "Встреча по предварительной записи через анкету на сайте",
      accountNote: d.accountNote || null, contactName: d.contactName, contactEnc: encrypt(d.phone),
      status: "published", checkDocs: true, verifiedAt: new Date(), demo: false,
    },
  });
  await audit(u, "Завела приют вручную (согласие приюта получено)", sh.name);
  revalidatePath("/shelters");
  return { ok: true, code: sh.id, message: sh.name };
}

export async function setFundStatus(fd: FormData) {
  const u = await requireStaff();
  const f = await db.fundraiser.findUniqueOrThrow({ where: { id: s(fd, "id") }, include: { shelter: { select: { demo: true } } } });
  if (!may(u, f.shelter.demo)) return;
  const ok = s(fd, "decision") === "approve";
  if (f.status !== "moderation") return;
  await db.fundraiser.update({ where: { id: f.id }, data: { status: ok ? "active" : "rejected" } });
  await audit(u, ok ? "Проверила смету и опубликовала сбор" : "Отклонила сбор", f.title);
  revalidatePath("/", "layout");
}

/** Демо-примеры можно спрятать одной кнопкой, когда на платформе появятся настоящие приюты, и вернуть для показа. */
export async function setDemoVisible(fd: FormData) {
  const u = await requireStaff();
  if (isDemoUser(u)) return;
  const status = s(fd, "show") === "1" ? "published" : "hidden";
  await db.shelter.updateMany({ where: { demo: true, status: { in: ["published", "hidden"] } }, data: { status } });
  await db.clinic.updateMany({ where: { demo: true, status: { in: ["published", "hidden"] } }, data: { status } });
  await audit(u, status === "hidden" ? "Скрыла все демо-примеры" : "Вернула демо-примеры", "приюты и клиники");
  revalidatePath("/", "layout");
}

/** Приют прислал новые реквизиты. Модератор сверяет их с приютом по телефону (получатель = приют или его руководитель) и подтверждает. */
export async function reviewRequisites(fd: FormData) {
  const u = await requireStaff();
  const sh = await db.shelter.findUniqueOrThrow({ where: { id: s(fd, "id") } });
  if (!may(u, sh.demo) || !sh.accountNotePending) return;
  const ok = s(fd, "decision") === "approve";
  await db.shelter.update({ where: { id: sh.id }, data: ok ? { accountNote: sh.accountNotePending, accountNotePending: null } : { accountNotePending: null } });
  await audit(u, ok ? "Подтвердила новые реквизиты приюта" : "Отклонила новые реквизиты приюта", `${sh.name}: ${sh.accountNotePending}`);
  revalidatePath("/", "layout");
}
