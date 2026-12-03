"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { DEMO_DENIED, audit, isDemoCode, isDemoUser, requireShelter } from "@/lib/auth";

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function setApplicationStatus(fd: FormData) {
  const u = await requireShelter(s(fd, "as"));
  const a = await db.application.findUnique({ where: { id: s(fd, "id") }, include: { pet: true } });
  if (!a || a.pet.shelterId !== u.shelterId) return;
  // демо-вход трогает только демо-анкеты и не пишет сообщений: заявитель видит их по номеру
  const demo = isDemoUser(u);
  if (demo && !isDemoCode(a.code)) return;
  const status = s(fd, "status");
  if (!["new", "call", "meeting", "approved", "declined"].includes(status)) return;
  await db.application.update({ where: { id: a.id }, data: { status, note: demo ? a.note : s(fd, "note").slice(0, 300) || a.note } });
  if (status === "approved") await db.pet.update({ where: { id: a.petId }, data: { status: "adopted" } });
  if (status === "meeting") await db.pet.update({ where: { id: a.petId }, data: { status: "reserved" } });
  await audit(u, `Анкета ${a.code}: ${status}`, a.pet.name);
  revalidatePath("/", "layout");
}

export async function setPetStatus(fd: FormData) {
  const u = await requireShelter(s(fd, "as"));
  const pet = await db.pet.findUnique({ where: { id: s(fd, "id") } });
  if (!pet || pet.shelterId !== u.shelterId) return;
  const status = s(fd, "status");
  if (!["available", "reserved", "adopted"].includes(status)) return;
  await db.pet.update({ where: { id: pet.id }, data: { status } });
  revalidatePath("/", "layout");
}

const ReqSchema = z.object({
  title: z.string().min(4).max(120),
  category: z.enum(["food", "meds", "equipment", "transport", "vet", "other"]),
  urgency: z.enum(["urgent", "soon", "normal"]),
  unit: z.string().min(1).max(20),
  needed: z.coerce.number().int().min(1).max(100000),
  details: z.string().min(10).max(1500),
  dropoff: z.string().min(3).max(200),
  days: z.coerce.number().int().min(1).max(90),
});
export async function createRequest(fd: FormData) {
  const u = await requireShelter(s(fd, "as"));
  if (isDemoUser(u)) return;
  const r = ReqSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return;
  const { days, ...d } = r.data;
  // новый запрос всегда идёт на модерацию: публикует его модератор, не приют
  await db.helpRequest.create({ data: { ...d, shelterId: u.shelterId, deadline: new Date(Date.now() + days * 86_400_000), status: "moderation" } });
  await audit(u, "Отправила запрос на модерацию", d.title);
  revalidatePath("/cabinet");
}

export async function receivePledge(fd: FormData) {
  const u = await requireShelter(s(fd, "as"));
  const p = await db.pledge.findUnique({ where: { id: s(fd, "id") }, include: { request: true } });
  if (!p || p.request.shelterId !== u.shelterId || p.status !== "promised") return;
  if (isDemoUser(u) && !isDemoCode(p.code)) return;
  const covered = Math.min(p.request.needed, p.request.covered + p.amount);
  await db.$transaction([
    db.pledge.update({ where: { id: p.id }, data: { status: "received" } }),
    db.helpRequest.update({ where: { id: p.requestId }, data: { covered } }),
    db.helpUpdate.create({ data: { requestId: p.requestId, kind: "received", text: `Получили ${p.amount} ${p.request.unit} от ${p.name.split(" ")[0]}. Спасибо!` } }),
  ]);
  revalidatePath("/", "layout");
}

export async function closeRequest(fd: FormData) {
  const u = await requireShelter(s(fd, "as"));
  const r = await db.helpRequest.findUnique({ where: { id: s(fd, "id") } });
  if (!r || r.shelterId !== u.shelterId) return;
  const text = (!isDemoUser(u) && s(fd, "report").slice(0, 600)) || "Запрос закрыт. Всё получено и используется по назначению.";
  await db.$transaction([
    db.helpRequest.update({ where: { id: r.id }, data: { status: "done", covered: Math.max(r.covered, r.needed) } }),
    db.helpUpdate.create({ data: { requestId: r.id, kind: "done", text } }),
  ]);
  await audit(u, "Закрыла запрос с отчётом", r.title);
  revalidatePath("/", "layout");
}

export async function addReport(fd: FormData) {
  const u = await requireShelter(s(fd, "as"));
  if (isDemoUser(u)) return;
  const f = await db.fundraiser.findUnique({ where: { id: s(fd, "id") } });
  if (!f || f.shelterId !== u.shelterId) return;
  const amount = Number(s(fd, "amount"));
  const label = s(fd, "label").slice(0, 120);
  const receipt = s(fd, "receipt").slice(0, 60);
  if (!label || !receipt || !(amount > 0) || amount > 50_000_000) return;
  await db.fundReport.create({ data: { fundraiserId: f.id, label, amount, receipt } });
  await audit(u, "Добавила строку отчёта (ждёт сверки)", f.title);
  revalidatePath("/", "layout");
}

/* ——— Реальные приюты: питомцы с фото, реквизиты, сборы, подтверждение переводов ——— */
export type CabState = { ok?: boolean; error?: string; message?: string } | null;
const PHOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const photoOk = (v: string) => PHOTO.test(v) && v.length <= 450_000;
const yes = (fd: FormData, k: string) => fd.get(k) === "on";

const PetSchema = z.object({
  name: z.string().trim().min(2, "Кличка").max(30),
  species: z.enum(["dog", "cat"]),
  sex: z.enum(["f", "m"]),
  years: z.coerce.number().int().min(0).max(25),
  months: z.coerce.number().int().min(0).max(11),
  size: z.enum(["s", "m", "l"]),
  breed: z.string().trim().max(40).optional(),
  energy: z.coerce.number().int().min(1).max(3),
  character: z.string().trim().min(3, "Пара слов о характере, через запятую").max(200),
  story: z.string().trim().min(30, "История — хотя бы пара предложений").max(1500),
  specialNeeds: z.string().trim().max(300).optional(),
  curator: z.string().trim().min(2, "Кто куратор животного").max(60),
});
export async function createPet(_: CabState, fd: FormData): Promise<CabState> {
  const u = await requireShelter(s(fd, "as"));
  if (isDemoUser(u)) return { error: DEMO_DENIED };
  const r = PetSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: r.error.issues[0]?.message };
  const photos = fd.getAll("photos").map(String).filter(Boolean);
  if (photos.length === 0) return { error: "Добавьте хотя бы одно фото" };
  if (photos.length > 4 || !photos.every(photoOk)) return { error: "Фото не подошло: до 4 снимков в формате JPEG, PNG или WEBP" };
  const d = r.data;
  const ageMonths = d.years * 12 + d.months;
  if (ageMonths < 1) return { error: "Укажите возраст" };
  const last = await db.pet.findFirst({ orderBy: { number: "desc" }, select: { number: true } });
  const number = (last?.number ?? 0) + 1;
  const traits = d.character.split(/[,;\n]/).map((t) => t.trim()).filter(Boolean).slice(0, 6);
  const pet = await db.pet.create({
    data: {
      slug: `pet-${number}-${Date.now().toString(36)}`, number, name: d.name, species: d.species, sex: d.sex, ageMonths, size: d.size,
      breed: d.breed || "Метис", coat: JSON.stringify({ base: "#b98a5a" }), photoUrl: photos[0], gallery: photos.length > 1 ? JSON.stringify(photos.slice(1)) : null,
      story: d.story, character: JSON.stringify(traits), energy: d.energy,
      vaccinated: yes(fd, "vaccinated"), sterilized: yes(fd, "sterilized"), chipped: yes(fd, "chipped"),
      goodKids: yes(fd, "goodKids"), goodCats: yes(fd, "goodCats"), goodDogs: yes(fd, "goodDogs"), firstTimeOk: yes(fd, "firstTimeOk"),
      specialNeeds: d.specialNeeds || null, curator: d.curator, arrivedAt: new Date(), shelterId: u.shelterId,
    },
  });
  await db.shelter.update({ where: { id: u.shelterId }, data: { animalsNow: { increment: 1 } } });
  await audit(u, "Добавила животное", pet.name);
  revalidatePath("/", "layout");
  return { ok: true, message: `${pet.name} опубликован(а) на сайте` };
}

export async function setPetPhotos(fd: FormData) {
  const u = await requireShelter(s(fd, "as"));
  if (isDemoUser(u)) return;
  const pet = await db.pet.findUnique({ where: { id: s(fd, "id") } });
  if (!pet || pet.shelterId !== u.shelterId) return;
  const photos = fd.getAll("photos").map(String).filter(Boolean);
  if (photos.length === 0 || photos.length > 4 || !photos.every(photoOk)) return;
  await db.pet.update({ where: { id: pet.id }, data: { photoUrl: photos[0], gallery: photos.length > 1 ? JSON.stringify(photos.slice(1)) : null } });
  await audit(u, "Обновила фото животного", pet.name);
  revalidatePath("/", "layout");
}

export async function setRequisites(fd: FormData) {
  const u = await requireShelter(s(fd, "as"));
  if (isDemoUser(u)) return;
  const note = s(fd, "accountNote").slice(0, 300);
  if (u.role === "shelter" && note) {
    // реквизиты = куда уходят деньги. Если вход приюта украдут, номер подменить нельзя: новый ждёт модератора
    await db.shelter.update({ where: { id: u.shelterId }, data: { accountNotePending: note } });
    await audit(u, "Отправила новые реквизиты на проверку", note);
  } else {
    await db.shelter.update({ where: { id: u.shelterId }, data: { accountNote: note || null, accountNotePending: null } });
    await audit(u, "Обновила реквизиты для пожертвований", note || "удалены");
  }
  revalidatePath("/", "layout");
}

const FundSchema = z.object({
  title: z.string().trim().min(5, "Название сбора").max(80),
  purpose: z.string().trim().min(5, "На что именно собираете").max(160),
  story: z.string().trim().min(30, "Расскажите историю хотя бы в паре предложений").max(1500),
  breakdown: z.string().trim().min(3, "Смета: хотя бы одна строка «Статья — сумма»").max(1500),
  days: z.coerce.number().int().min(3).max(90),
  petId: z.string().optional(),
});
export async function createFund(_: CabState, fd: FormData): Promise<CabState> {
  const u = await requireShelter(s(fd, "as"));
  if (isDemoUser(u)) return { error: DEMO_DENIED };
  const sh = await db.shelter.findUniqueOrThrow({ where: { id: u.shelterId } });
  if (!sh.accountNote) return { error: "Сначала укажите реквизиты для пожертвований: без них люди не смогут перевести деньги" };
  const r = FundSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: r.error.issues[0]?.message };
  const d = r.data;
  const lines = d.breakdown.split("\n").map((l) => l.trim()).filter(Boolean);
  const items = lines.map((l) => {
    const m = l.match(/^(.+?)\s*[—–\-:]\s*([\d\s]+)\s*(₸|тг|тенге)?$/i);
    return m ? { label: m[1].trim(), amount: Number(m[2].replace(/\s/g, "")) } : null;
  });
  if (items.some((x) => !x || !(x.amount > 0))) return { error: "Смета: каждая строка в виде «Корм на месяц — 45000»" };
  const goal = items.reduce((a, x) => a + x!.amount, 0);
  if (goal < 1000 || goal > 50_000_000) return { error: "Проверьте суммы в смете" };
  const pet = d.petId ? await db.pet.findFirst({ where: { id: d.petId, shelterId: u.shelterId } }) : null;
  await db.fundraiser.create({
    data: {
      slug: `f-${Date.now().toString(36)}`, shelterId: u.shelterId, petId: pet?.id ?? null, title: d.title, purpose: d.purpose, story: d.story,
      goal, breakdown: JSON.stringify(items), deadline: new Date(Date.now() + d.days * 86_400_000), status: "moderation",
    },
  });
  await audit(u, "Отправила сбор на модерацию", d.title);
  revalidatePath("/cabinet");
  return { ok: true, message: `Сбор на ${goal.toLocaleString("ru-RU")} ₸ отправлен модератору. После проверки сметы он появится на сайте.` };
}

/** Человек сообщил о переводе — приют сверяет с выпиской Kaspi или банка и подтверждает. Только тогда растёт прогресс сбора. */
export async function confirmDonation(fd: FormData) {
  const u = await requireShelter(s(fd, "as"));
  const d = await db.donation.findUnique({ where: { id: s(fd, "id") }, include: { fundraiser: true } });
  if (!d || d.fundraiser.shelterId !== u.shelterId || d.status !== "pending") return;
  if (isDemoUser(u)) return;
  if (s(fd, "decision") === "reject") {
    await db.donation.update({ where: { id: d.id }, data: { status: "rejected" } });
    await audit(u, `Перевод ${d.code} не найден в выписке`, d.fundraiser.title);
  } else {
    const raised = d.fundraiser.raised + d.amount;
    await db.$transaction([
      db.donation.update({ where: { id: d.id }, data: { status: "confirmed" } }),
      db.fundraiser.update({ where: { id: d.fundraiserId }, data: { raised, donors: { increment: 1 }, status: raised >= d.fundraiser.goal ? "done" : d.fundraiser.status } }),
    ]);
    await audit(u, `Подтвердила перевод ${d.code}`, d.fundraiser.title);
  }
  revalidatePath("/", "layout");
}
