"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { encrypt, trackCode } from "@/lib/crypto";
import { currentUser, isDemoUser, register, signIn, signOut } from "@/lib/auth";
import { homeFor } from "@/lib/roles";
import { password } from "@/lib/validators";
import { suppliersFor } from "@/lib/suppliers";
import { notify } from "@/lib/notify";

export type FormState = { ok?: boolean; error?: string; code?: string; message?: string } | null;

/* защита от спама: honeypot + ограничение частоты с одного адреса */
const WINDOW = 10 * 60_000;
async function clientIp() {
  const h = await headers();
  // на Vercel x-real-ip ставит сам хостинг, подделать его из браузера нельзя
  return h.get("x-real-ip")?.trim() || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}
/** true — лимит исчерпан. Старые адреса вычищаются, чтобы память сервера не росла бесконечно. */
function overLimit(map: Map<string, number[]>, ip: string, max: number) {
  const now = Date.now();
  if (map.size > 5000) for (const [k, v] of map) if (!v.length || now - v[v.length - 1] > WINDOW) map.delete(k);
  const list = (map.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (list.length >= max) return true;
  list.push(now);
  map.set(ip, list);
  return false;
}
const hits = new Map<string, number[]>();
async function guard(fd: FormData) {
  if (String(fd.get("website") ?? "")) return "Ошибка отправки";
  return overLimit(hits, await clientIp(), 12) ? "Слишком много заявок подряд. Попробуйте через 10 минут." : null;
}
/** Кому привязать заявку. Общий демо-аккаунт не получает чужие заявки: иначе их увидит любой гость. */
async function ownerId() {
  const me = await currentUser();
  return me && !isDemoUser(me) ? me.id : null;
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
  const uid = await ownerId();
  await db.application.create({
    data: {
      code, userId: uid, petId: pet.id, name: r.data.name, contactEnc: encrypt(r.data.contact), channel: r.data.channel, city: r.data.city,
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
  const uid = await ownerId();
  await db.$transaction([
    db.pledge.create({ data: { code, userId: uid, requestId: req.id, name: r.data.name, contactEnc: encrypt(r.data.contact), amount, way: r.data.way } }),
    db.helpRequest.update({ where: { id: req.id }, data: { status: "progress" } }),
    db.helpUpdate.create({ data: { requestId: req.id, kind: "info", text: `${r.data.name.split(" ")[0]} обещает закрыть ${amount} ${req.unit}` } }),
  ]);
  revalidatePath(`/help/${req.id}`);
  return { ok: true, code, message: `Вы закрываете ${amount} ${req.unit}. Приют увидит это сразу.` };
}

/* ——— Пожертвования. Деньги идут напрямую на Kaspi или счёт приюта, Pet Care их не принимает.
   Человек переводит по реквизитам и сообщает «Я перевёл»; приют сверяет с выпиской и подтверждает —
   только тогда растёт прогресс. Для демо-сборов из стартовых данных перевод засчитывается сразу. ——— */
const DonSchema = z.object({ fundraiserId: z.string(), amount: z.coerce.number().int().min(100, "Минимум 100 ₸").max(5_000_000), name: z.string().trim().max(60).optional(), message: z.string().trim().max(200).optional() });
export async function donate(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const r = DonSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  const f = await db.fundraiser.findUnique({ where: { id: r.data.fundraiserId }, include: { shelter: true } });
  if (!f || f.status !== "active") return { error: "Сбор завершён" };
  const code = trackCode("DN");
  const uid = await ownerId();
  if (!f.shelter.demo) {
    if (!f.shelter.accountNote) return { error: "Приют ещё не указал реквизиты" };
    await db.donation.create({ data: { code, userId: uid, fundraiserId: f.id, amount: r.data.amount, name: r.data.name || null, message: r.data.message || null, status: "pending" } });
    return { ok: true, code, message: "pending" };
  }
  const raised = f.raised + r.data.amount;
  await db.$transaction([
    db.donation.create({ data: { code, userId: uid, fundraiserId: f.id, amount: r.data.amount, name: r.data.name || null, message: r.data.message || null } }),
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
  const uid = await ownerId();
  await db.$transaction([
    db.signup.create({ data: { code, userId: uid, opportunityId: o.id, name: r.data.name, contactEnc: encrypt(r.data.contact), skills: r.data.skills ?? "" } }),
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
  bin: z.string().trim().regex(/^\d{12}$/, "БИН — 12 цифр").optional().or(z.literal("")),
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

/* ——— вход, регистрация, выход ——— */
// отдельный лимит для входа: не больше 20 попыток за 10 минут с одного адреса, вне зависимости от e-mail
const authHits = new Map<string, number[]>();
async function authGuard(fd: FormData) {
  if (String(fd.get("website") ?? "")) return "Ошибка отправки";
  return overLimit(authHits, await clientIp(), 20) ? "Слишком много попыток входа с этого устройства. Подождите 10 минут." : null;
}
/** Переход только на свои страницы, чтобы ссылкой ?next= нельзя было увести на чужой сайт */
const safeNext = (v: FormDataEntryValue | null) => {
  const n = String(v ?? "");
  return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : null;
};

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const g = await authGuard(fd);
  if (g) return { error: g };
  const r = await signIn(String(fd.get("email") ?? ""), String(fd.get("password") ?? ""));
  if ("error" in r) return { error: r.error };
  const next = safeNext(fd.get("next"));
  redirect(r.user.role === "member" && next ? next : homeFor(r.user.role));
}

const RegSchema = z.object({
  name, consent,
  email: z.string().trim().toLowerCase().email("Проверьте e-mail").max(120),
  password,
  password2: z.string(),
  city: z.string().optional(),
}).refine((d) => d.password === d.password2, { message: "Пароли не совпадают", path: ["password2"] });

export async function signUp(_: FormState, fd: FormData): Promise<FormState> {
  const g = await authGuard(fd);
  if (g) return { error: g };
  const r = RegSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  const res = await register(r.data);
  if ("error" in res) return { error: res.error };
  redirect(safeNext(fd.get("next")) ?? "/me?welcome=1");
}

export async function logout() {
  await signOut();
  redirect("/");
}

/* ——— Ветклиники: запись на приём ——— */
const VetSchema = z.object({
  clinicId: z.string().min(1),
  name, contact, consent,
  channel: z.enum(["whatsapp", "telegram", "call"]).default("call"),
  petName: z.string().trim().min(1, "Как зовут питомца?").max(40),
  species: z.string().min(1, "Кто у вас?"),
  service: z.string().min(1, "Выберите услугу"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Выберите день"),
  slot: z.string().regex(/^\d{2}:\d{2}$/, "Выберите время"),
  note: z.string().trim().max(500).optional(),
  fromShelter: z.string().optional(),
});
export async function bookVet(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const r = VetSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  const c = await db.clinic.findUnique({ where: { id: r.data.clinicId } });
  if (!c || c.status !== "published") return { error: "Клиника сейчас не принимает записи через Pet Care" };
  // день и время должны быть из расписания клиники на ближайшие 7 дней (как в форме), а не любые
  const { bookingDays, parseJSON } = await import("@/lib/vets");
  const day = bookingDays(parseJSON(c.hours, [] as Parameters<typeof bookingDays>[0]), c.allDay).find((d) => d.iso === r.data.date);
  if (!day) return { error: "Запись открыта на ближайшие 7 дней" };
  if (!day.slots.includes(r.data.slot)) return { error: "Это время уже прошло или клиника в это время закрыта. Выберите другое." };
  const when = new Date(`${r.data.date}T${r.data.slot}:00+05:00`);
  const busy = await db.booking.count({ where: { kind: "vet", target: c.slug, date: when, status: { in: ["new", "confirmed"] } } });
  if (busy >= 2) return { error: "Это время только что заняли. Выберите соседний слот." };
  const code = trackCode("VT");
  const uid = await ownerId();
  await db.booking.create({
    data: {
      code, kind: "vet", target: c.slug, userId: uid, name: r.data.name, contactEnc: encrypt(r.data.contact), channel: r.data.channel,
      petName: r.data.petName, species: r.data.species, service: r.data.service, date: when, slot: r.data.slot,
      note: [r.data.fromShelter === "on" ? "Животное из приюта (скидка)" : "", r.data.note ?? ""].filter(Boolean).join(" · ") || null,
    },
  });
  return { ok: true, code, message: `${c.name} подтвердит запись по телефону или в ${r.data.channel === "telegram" ? "Telegram" : r.data.channel === "whatsapp" ? "WhatsApp" : "звонком"}.` };
}

/* ——— Ветклиники: отзыв (публикуется после модерации) ——— */
const ReviewSchema = z.object({
  clinicId: z.string().min(1),
  name,
  rating: z.coerce.number().int().min(1, "Поставьте оценку").max(5),
  care: z.coerce.number().int().min(1).max(5).optional(),
  clarity: z.coerce.number().int().min(1).max(5).optional(),
  text: z.string().trim().min(20, "Расскажите подробнее: хотя бы пару предложений").max(1000),
  code: z.string().trim().max(20).optional(),
});
export async function reviewClinic(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const raw = Object.fromEntries(fd);
  const r = ReviewSchema.safeParse({ ...raw, care: raw.care || undefined, clarity: raw.clarity || undefined });
  if (!r.success) return { error: first(r.error) };
  const c = await db.clinic.findUnique({ where: { id: r.data.clinicId } });
  if (!c) return { error: "Клиника не найдена" };
  const uid = await ownerId();
  // «подтверждённый визит»: номер записи в эту клинику со статусом «состоялось» или запись этого аккаунта
  const code = r.data.code?.toUpperCase();
  const visit = await db.booking.findFirst({
    where: { kind: "vet", target: c.slug, status: { in: ["confirmed", "done"] }, OR: [...(code ? [{ code }] : []), ...(uid ? [{ userId: uid }] : [])] },
  });
  await db.clinicReview.create({
    data: { clinicId: c.id, userId: uid, name: r.data.name, rating: r.data.rating, care: r.data.care, clarity: r.data.clarity, text: r.data.text, visited: !!visit },
  });
  return { ok: true, message: visit ? "Спасибо! Визит подтверждён, отзыв появится после проверки модератором." : "Спасибо! Отзыв появится после проверки модератором." };
}

/* ——— События и выставки: регистрация ——— */
const EventSchema = z.object({
  event: z.string().min(1),
  name, contact, consent,
  people: z.coerce.number().int().min(1).max(6).default(1),
  service: z.enum(["guest", "participant", "volunteer"]).default("guest"),
  petName: z.string().trim().max(40).optional(),
  note: z.string().trim().max(300).optional(),
});
export async function bookEvent(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const r = EventSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  const { eventBySlug } = await import("@/lib/events");
  const e = eventBySlug(r.data.event);
  if (!e) return { error: "Событие не найдено" };
  if (e.start.getTime() < Date.now()) return { error: "Событие уже прошло" };
  const taken = e.taken + (await db.booking.aggregate({ where: { kind: "event", target: e.slug, status: { not: "cancelled" } }, _sum: { people: true } }))._sum.people!;
  if (taken + r.data.people > e.capacity) return { error: "Мест не осталось. Подпишитесь на приют, чтобы узнать о следующем событии." };
  if (r.data.service === "participant" && !r.data.petName) return { error: "Укажите кличку питомца-участника" };
  const code = trackCode("EV");
  const uid = await ownerId();
  await db.booking.create({
    data: { code, kind: "event", target: e.slug, userId: uid, name: r.data.name, contactEnc: encrypt(r.data.contact), people: r.data.people, service: r.data.service, petName: r.data.petName || null, note: r.data.note || null, date: e.start },
  });
  revalidatePath(`/events/${e.slug}`);
  return { ok: true, code };
}

/* ——— Заявка ветклиники: попадает к модератору, публикуется после проверки лицензии ——— */
const ClinicApply = z.object({
  name: z.string().trim().min(2, "Название клиники").max(80),
  city: z.string().min(1),
  address: z.string().trim().min(5, "Адрес клиники").max(160),
  phone: contact,
  license: z.string().trim().min(4, "Номер лицензии на ветеринарную деятельность").max(40),
  about: z.string().trim().min(30, "Расскажите о клинике хотя бы в паре предложений").max(1200),
  allDay: z.string().optional(),
  consent,
});
export async function applyClinic(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const r = ClinicApply.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  const species = fd.getAll("species").map(String).filter((x) => x.length < 12).slice(0, 8);
  const base = r.data.name.toLowerCase().replace(/[^a-zа-я0-9]+/gi, "-").slice(0, 30);
  const slug = `${base}-${Math.random().toString(36).slice(2, 6)}`.replace(/[^a-z0-9-]/g, "") || `clinic-${Date.now()}`;
  const week = Array(7).fill([9, 19]);
  await db.clinic.create({
    data: {
      slug: /^[a-z]/.test(slug) ? slug : `clinic-${slug}`, name: r.data.name, city: r.data.city, address: r.data.address, phone: r.data.phone, license: r.data.license,
      about: r.data.about, founded: new Date().getFullYear(), allDay: r.data.allDay === "on", hours: JSON.stringify(week),
      species: JSON.stringify(species.length ? species : ["dog", "cat"]), services: "[]", doctors: "[]", equipment: "[]", status: "pending",
    },
  });
  return { ok: true, message: "Модератор сверит лицензию и свяжется в течение 3 рабочих дней, чтобы заполнить прайс, врачей и часы работы. Подключение бесплатное." };
}

/* ——— Улица: отметка бездомного животного (ОСВВ) ——— */
const StreetSchema = z.object({
  city: z.string().min(1, "Выберите город"),
  district: z.string().trim().max(40).optional(),
  landmark: z.string().trim().min(5, "Опишите место: улица, двор, ориентир").max(160),
  x: z.coerce.number().min(0).max(100),
  y: z.coerce.number().min(0).max(100),
  species: z.enum(["dog", "cat"], { error: "Кого вы видели?" }),
  count: z.coerce.number().int().min(1).max(30).default(1),
  condition: z.enum(["ok", "thin", "puppies", "injured", "aggressive"]),
  note: z.string().trim().max(500).optional(),
  name: z.string().trim().max(60).optional(),
  contact: z.string().trim().max(60).optional(),
  photo: z.string().max(450_000, "Фото слишком большое, выберите другое").regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "Не удалось прочитать фото").optional().or(z.literal("")),
  consent,
});
export async function reportStreet(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const r = StreetSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  if (!fd.get("picked")) return { error: "Отметьте место на схеме: нажмите туда, где видели животное" };
  const code = trackCode("ST");
  const uid = await ownerId();
  const { contact: c, consent: _c, ...data } = r.data;
  await db.streetReport.create({
    data: { ...data, code, userId: uid, district: data.district || null, note: data.note || null, name: data.name || null, photo: data.photo || null, contactEnc: c && c.length >= 5 ? encrypt(c) : null },
  });
  const urgent = ["injured", "puppies", "aggressive"].includes(r.data.condition);
  return { ok: true, code, message: urgent ? "Отметка срочная: модератор передаст её волонтёрам сегодня." : "Модератор проверит отметку в течение суток, после этого животное попадёт в список на стерилизацию." };
}

/* ——— Потерялся / Нашёл: объявление ——— */
const LostSchema = z.object({
  kind: z.enum(["lost", "found"]),
  species: z.enum(["dog", "cat", "other"], { error: "Кто потерялся?" }),
  petName: z.string().trim().max(40).optional(),
  color: z.string().min(1, "Выберите окрас"),
  features: z.string().trim().min(10, "Опишите приметы: порода, особые отметины, ошейник").max(400),
  date: z.string().min(8, "Когда это было?"),
  city: z.string().min(1),
  district: z.string().trim().max(40).optional(),
  landmark: z.string().trim().min(5, "Где это было? Улица, двор, ориентир").max(160),
  x: z.coerce.number().min(0).max(100),
  y: z.coerce.number().min(0).max(100),
  chip: z.string().optional(),
  collar: z.string().optional(),
  name, contact, consent,
});
export async function postLost(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const r = LostSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  if (!fd.get("picked")) return { error: "Отметьте место на схеме" };
  const date = new Date(`${r.data.date}T12:00:00+05:00`);
  if (Number.isNaN(date.getTime()) || date.getTime() > Date.now() + 86_400_000) return { error: "Проверьте дату" };
  const { COLORS } = await import("@/lib/street");
  const code = trackCode("LF");
  const uid = await ownerId();
  const { contact: c, consent: _c, chip, collar, date: _d, ...data } = r.data;
  const post = await db.lostPost.create({
    data: {
      ...data, code, userId: uid, date, petName: data.petName || null, district: data.district || null,
      chip: chip === "on", collar: collar === "on", contactEnc: encrypt(c), hue: COLORS[data.color]?.hex ?? "#c2603a",
    },
  });
  return { ok: true, code, message: `/lost/${post.id}` };
}

/* ——— Потерялся / Нашёл: «Я видел» / «Это мой» ——— */
const RespondSchema = z.object({ postId: z.string().min(1), name, contact, consent, text: z.string().trim().min(10, "Где и когда вы видели животное?").max(600) });
export async function respondLost(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const r = RespondSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  const post = await db.lostPost.findUnique({ where: { id: r.data.postId } });
  if (!post || post.status !== "active") return { error: "Объявление уже закрыто" };
  await db.lostResponse.create({ data: { postId: post.id, name: r.data.name, contactEnc: encrypt(r.data.contact), text: r.data.text } });
  return { ok: true, message: `${post.name.split(" ")[0]} увидит ваш контакт и сообщение по номеру объявления и свяжется с вами.` };
}

/* ——— Потерялся / Нашёл: автор закрывает объявление по своему номеру ——— */
export async function resolveLost(fd: FormData) {
  const code = String(fd.get("code") ?? "").trim().toUpperCase();
  const post = await db.lostPost.findUnique({ where: { code } });
  if (!post || post.status !== "active") return;
  await db.lostPost.update({ where: { code }, data: { status: "resolved" } });
  revalidatePath("/lost");
  redirect(`/track?code=${code}`);
}

/* ——— Оплата напрямую поставщику. Даритель платит магазину или ветаптеке по их счёту, поставщик везёт
   в приют, приют подтверждает получение и прикладывает чек ОФД. Pet Care и приют деньги не держат. ——— */
const SupplySchema = z.object({ requestId: z.string(), supplier: z.string().min(1, "Выберите поставщика"), qty: z.coerce.number().int().min(1, "Сколько оплатите?").max(100000), name, contact, consent });
export async function orderSupplier(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const r = SupplySchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  const req = await db.helpRequest.findUnique({ where: { id: r.data.requestId }, include: { shelter: true } });
  if (!req || !["open", "progress"].includes(req.status)) return { error: "Запрос уже закрыт" };
  const sup = suppliersFor(req.category, req.shelter.city, req.unit).find((x) => x.slug === r.data.supplier);
  if (!sup) return { error: "Этот поставщик не возит такие нужды в город приюта" };
  const qty = Math.min(r.data.qty, Math.max(req.needed - req.covered, 1));
  const amount = qty * sup.unitPrice;
  const code = trackCode("PS");
  const uid = await ownerId();
  await db.$transaction([
    db.supplierPay.create({ data: { code, requestId: req.id, supplier: sup.slug, qty, amount, name: r.data.name, contactEnc: encrypt(r.data.contact), userId: uid } }),
    db.helpRequest.update({ where: { id: req.id }, data: { status: "progress" } }),
    db.helpUpdate.create({ data: { requestId: req.id, kind: "info", text: `${r.data.name.split(" ")[0]} оплачивает ${qty} ${req.unit} напрямую поставщику «${sup.name.replace(/^.*«|».*$/g, "")}»` } }),
  ]);
  if (uid) await notify(uid, { kind: "supplier", title: "Заказ передан поставщику", text: `${sup.name}: ${qty} ${req.unit} для «${req.shelter.name}» на ${amount.toLocaleString("ru-RU")} ₸. ${sup.pay}.`, href: `/track?code=${code}` });
  revalidatePath(`/help/${req.id}`);
  return { ok: true, code, message: `${sup.pay}. Сумма ${amount.toLocaleString("ru-RU")} ₸ за ${qty} ${req.unit}. После оплаты отметьте «Я оплатил» по номеру — приют увидит, что заказ едет.` };
}

/** Даритель отмечает оплату по номеру PS-: номер знает только он. */
export async function markSupplierPaid(fd: FormData) {
  const code = String(fd.get("code") ?? "").trim().toUpperCase();
  const p = await db.supplierPay.findUnique({ where: { code }, include: { request: true } });
  if (!p || p.status !== "ordered") return;
  await db.supplierPay.update({ where: { id: p.id }, data: { status: "paid", paidAt: new Date() } });
  await db.helpUpdate.create({ data: { requestId: p.requestId, kind: "info", text: `Заказ ${p.qty} ${p.request.unit} оплачен поставщику и едет в приют` } });
  await notify(p.userId, { kind: "supplier", title: "Оплата отмечена", text: `Поставщик везёт ${p.qty} ${p.request.unit} в приют. Когда приют подтвердит получение, здесь появится чек ОФД.`, href: `/track?code=${p.code}` });
  revalidatePath("/", "layout");
}
