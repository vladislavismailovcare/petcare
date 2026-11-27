"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { encrypt, trackCode } from "@/lib/crypto";
import { signIn, signOut } from "@/lib/auth";
import { isStaff } from "@/lib/roles";

export type FormState = { ok?: boolean; error?: string; code?: string; message?: string } | null;

/* защита от спама: honeypot + ограничение частоты с одного адреса */
const hits = new Map<string, number[]>();
async function guard(fd: FormData) {
  if (String(fd.get("website") ?? "")) return "Ошибка отправки";
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  if (list.length >= 12) return "Слишком много заявок подряд. Попробуйте через 10 минут.";
  list.push(now);
  hits.set(ip, list);
  return null;
}
const consent = z.literal("on", { error: "Нужно согласие на обработку данных" });
const contact = z.string().trim().min(5, "Укажите телефон или ник в Telegram").max(60);
const name = z.string().trim().min(2, "Как к вам обращаться?").max(60);
const first = (e: z.ZodError) => e.issues[0]?.message ?? "Проверьте поля формы";

/* ——— Adoption: анкета ——— */
const AppSchema = z.object({
  petId: z.string().min(1),
  name, contact, consent,
  channel: z.enum(["whatsapp", "telegram", "call"]),
  city: z.string().min(1),
  housing: z.enum(["flat", "house", "rent"], { error: "Где вы живёте?" }),
  experience: z.enum(["none", "had", "has"], { error: "Был ли у вас питомец?" }),
  family: z.string().trim().min(2, "Расскажите коротко о семье").max(200),
  readiness: z.coerce.number().int().min(0).max(100).optional(),
  message: z.string().trim().max(800).optional(),
});
export async function applyForPet(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const r = AppSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  const pet = await db.pet.findUnique({ where: { id: r.data.petId } });
  if (!pet || pet.status === "adopted") return { error: "Этот питомец уже нашёл дом" };
  const code = trackCode("AD");
  await db.application.create({
    data: {
      code, petId: pet.id, name: r.data.name, contactEnc: encrypt(r.data.contact), channel: r.data.channel, city: r.data.city,
      housing: r.data.housing, experience: r.data.experience, family: r.data.family, readiness: r.data.readiness || null, message: r.data.message || null,
    },
  });
  return { ok: true, code };
}

/* ——— Help Requests: «я привезу» ——— */
const PledgeSchema = z.object({ requestId: z.string(), name, contact, consent, amount: z.coerce.number().int().min(1, "Сколько вы закроете?").max(100000), way: z.enum(["bring", "delivery", "buy"]) });
export async function pledge(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const r = PledgeSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  const req = await db.helpRequest.findUnique({ where: { id: r.data.requestId } });
  if (!req || !["open", "progress"].includes(req.status)) return { error: "Запрос уже закрыт" };
  const left = req.needed - req.covered;
  const amount = Math.min(r.data.amount, Math.max(left, 1));
  const code = trackCode("PL");
  await db.$transaction([
    db.pledge.create({ data: { code, requestId: req.id, name: r.data.name, contactEnc: encrypt(r.data.contact), amount, way: r.data.way } }),
    db.helpRequest.update({ where: { id: req.id }, data: { status: "progress" } }),
    db.helpUpdate.create({ data: { requestId: req.id, kind: "info", text: `${r.data.name.split(" ")[0]} обещает закрыть ${amount} ${req.unit}` } }),
  ]);
  revalidatePath(`/help/${req.id}`);
  return { ok: true, code, message: `Вы закрываете ${amount} ${req.unit}. Приют увидит это сразу.` };
}

/* ——— Direct Donations: демо-перевод ——— */
const DonSchema = z.object({ fundraiserId: z.string(), amount: z.coerce.number().int().min(100, "Минимум 100 ₸").max(5_000_000), name: z.string().trim().max(60).optional(), message: z.string().trim().max(200).optional() });
export async function donate(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const r = DonSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  const f = await db.fundraiser.findUnique({ where: { id: r.data.fundraiserId } });
  if (!f || f.status !== "active") return { error: "Сбор завершён" };
  const code = trackCode("DN");
  const raised = f.raised + r.data.amount;
  await db.$transaction([
    db.donation.create({ data: { code, fundraiserId: f.id, amount: r.data.amount, name: r.data.name || null, message: r.data.message || null } }),
    db.fundraiser.update({ where: { id: f.id }, data: { raised, donors: { increment: 1 }, status: raised >= f.goal ? "done" : "active" } }),
  ]);
  revalidatePath(`/donate/${f.slug}`);
  return { ok: true, code };
}

/* ——— Volunteer Matching: запись ——— */
const SignSchema = z.object({ opportunityId: z.string(), name, contact, consent, skills: z.string().max(300).optional() });
export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const r = SignSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  const o = await db.opportunity.findUnique({ where: { id: r.data.opportunityId } });
  if (!o || o.status !== "open" || o.taken >= o.spots) return { error: "Места закончились — посмотрите другие задачи" };
  const code = trackCode("VL");
  await db.$transaction([
    db.signup.create({ data: { code, opportunityId: o.id, name: r.data.name, contactEnc: encrypt(r.data.contact), skills: r.data.skills ?? "" } }),
    db.opportunity.update({ where: { id: o.id }, data: { taken: { increment: 1 } } }),
  ]);
  revalidatePath("/volunteer");
  return { ok: true, code };
}

/* ——— жалоба на недостоверность ——— */
export async function complain(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const target = String(fd.get("target") ?? "").slice(0, 120);
  const reason = String(fd.get("reason") ?? "").slice(0, 120);
  if (!target || !reason) return { error: "Выберите причину" };
  await db.complaint.create({ data: { target, reason, details: String(fd.get("details") ?? "").slice(0, 600) || null } });
  return { ok: true, message: "Спасибо. Модератор проверит в течение 24 часов, а сбор или запрос будет приостановлен, если сомнение подтвердится." };
}

/* ——— заявка приюта ——— */
const ShelterSchema = z.object({
  name: z.string().trim().min(2, "Название организации").max(80),
  kind: z.enum(["shelter", "fund", "foster", "municipal"]),
  city: z.string().min(1),
  address: z.string().trim().min(5, "Адрес приюта").max(160),
  capacity: z.coerce.number().int().min(1, "Сколько животных вмещает?").max(5000),
  bin: z.string().trim().max(12).optional(),
  about: z.string().trim().min(30, "Расскажите о приюте хотя бы в паре предложений").max(1200),
  contactName: name, phone: contact, consent,
});
export async function applyShelter(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const r = ShelterSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  const d = r.data;
  const slug = `new-${Date.now().toString(36)}`;
  await db.shelter.create({
    data: {
      slug, name: d.name, kind: d.kind, city: d.city, address: d.address, capacity: d.capacity, animalsNow: 0, bin: d.bin || null, about: d.about,
      phone: "скрыт до проверки", founded: new Date().getFullYear(), visitHours: "Уточняется", visitRules: "Уточняется",
      contactName: d.contactName, contactEnc: encrypt(d.phone), status: "pending",
    },
  });
  return { ok: true, message: "Заявка у модератора. Мы позвоним в течение 3 рабочих дней и договоримся о проверке документов и выезде." };
}

/* ——— вход и выход ——— */
export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const u = await signIn(String(fd.get("email") ?? ""), String(fd.get("password") ?? ""));
  if (!u) return { error: "Неверный e-mail или пароль" };
  redirect(isStaff(u.role) ? "/admin" : "/cabinet");
}
export async function logout() {
  await signOut();
  redirect("/");
}
