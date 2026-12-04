"use server";
/**
 * Действия трёх новых разделов: выставки (заявка, голос), истории (своя история, «Тронуло»),
 * подарки приютам через партнёров (даритель бронирует вещь). Приют и модератор двигают статусы в своих кабинетах.
 */
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { encrypt, trackCode } from "@/lib/crypto";
import { audit, currentUser, isDemoCode, isDemoUser, requireShelter, requireStaff } from "@/lib/auth";
import { notify } from "@/lib/notify";
import { showBySlug } from "@/lib/shows";
import { WISH_STATUS, productBySlug } from "@/lib/shop";
import type { FormState } from "@/app/actions";

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const WINDOW = 10 * 60_000;
const hits = new Map<string, number[]>();
async function guard(fd: FormData, max = 10) {
  if (s(fd, "website")) return "Ошибка отправки";
  const h = await headers();
  const ip = h.get("x-real-ip")?.trim() || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > WINDOW) hits.delete(k);
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (list.length >= max) return "Слишком много отправок подряд. Попробуйте через 10 минут.";
  list.push(now);
  hits.set(ip, list);
  return null;
}
async function ownerId() {
  const me = await currentUser();
  return me && !isDemoUser(me) ? me.id : null;
}
/** Устройство голосующего: случайный идентификатор в cookie, в базе — только его хеш */
async function deviceKey() {
  const jar = await cookies();
  let id = jar.get("pc_dev")?.value;
  if (!id || !/^[a-f0-9]{32}$/.test(id)) {
    id = randomBytes(16).toString("hex");
    jar.set("pc_dev", id, { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365, path: "/" });
  }
  return createHash("sha256").update(`pc-vote:${id}`).digest("hex");
}
const consent = z.literal("on", { error: "Нужно согласие на обработку данных" });
const contact = z.string().trim().min(5, "Укажите телефон или ник в Telegram").max(60);
const name = z.string().trim().min(2, "Как к вам обращаться?").max(60);
const first = (e: z.ZodError) => e.issues[0]?.message ?? "Проверьте поля формы";
const PHOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const photoOk = (v: string) => !v || (PHOTO.test(v) && v.length <= 450_000);

/* ——— Выставки: заявка участника ——— */
const ShowSchema = z.object({
  show: z.string().min(1),
  klass: z.string().trim().min(2, "Выберите класс").max(80),
  petName: z.string().trim().min(2, "Кличка питомца").max(40),
  species: z.enum(["dog", "cat", "exotic"]),
  breed: z.string().trim().max(60).optional(),
  chip: z.string().trim().max(20).optional(),
  vet: z.literal("on", { error: "Подтвердите, что прививки в порядке" }),
  name, contact, consent,
  note: z.string().trim().max(300).optional(),
});
export async function applyShow(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd);
  if (g) return { error: g };
  const r = ShowSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  const show = showBySlug(r.data.show);
  if (!show) return { error: "Выставка не найдена" };
  const closes = +show.start - show.deadline * 86_400_000;
  if (Date.now() > closes) return { error: "Запись участников уже закрыта. Приходите зрителем!" };
  if (!show.classes.some((c) => c.name === r.data.klass)) return { error: "Выберите класс из списка" };
  const taken = show.taken + (await db.booking.count({ where: { kind: "show", target: show.slug, status: { not: "cancelled" } } }));
  if (taken >= show.capacity) return { error: "Места для участников закончились" };
  const code = trackCode("SH");
  await db.booking.create({
    data: {
      code, kind: "show", target: show.slug, userId: await ownerId(), name: r.data.name, contactEnc: encrypt(r.data.contact), channel: "call",
      petName: r.data.petName, species: r.data.species, service: r.data.klass, date: show.start,
      note: [r.data.breed && `Порода: ${r.data.breed}`, r.data.chip && `Чип: ${r.data.chip}`, r.data.note].filter(Boolean).join(" · ") || null,
    },
  });
  revalidatePath(`/shows/${show.slug}`);
  return { ok: true, code };
}

/* ——— Выставки: голос за участника ринга приютских ——— */
export async function voteShow(fd: FormData) {
  const show = showBySlug(s(fd, "show"));
  const entry = s(fd, "entry");
  if (!show?.shelterRing || !show.shelterRing.pets.some((p) => p === entry)) return;
  if (await guard(fd, 30)) return;
  const voter = await deviceKey();
  await db.showVote.upsert({ where: { show_entry_voter: { show: show.slug, entry, voter } }, update: {}, create: { show: show.slug, entry, voter } });
  revalidatePath(`/shows/${show.slug}`);
}

/* ——— Истории: «Тронуло» ——— */
export async function heartStory(fd: FormData) {
  const slug = s(fd, "slug");
  const jar = await cookies();
  const done = (jar.get("pc_hearts")?.value ?? "").split(".").filter(Boolean);
  if (done.includes(slug) || done.length > 200) return;
  if (await guard(fd, 40)) return;
  const st = await db.story.findUnique({ where: { slug }, select: { id: true, status: true } });
  if (!st || st.status !== "published") return;
  await db.story.update({ where: { id: st.id }, data: { hearts: { increment: 1 } } });
  jar.set("pc_hearts", [...done, slug].join("."), { sameSite: "lax", maxAge: 60 * 60 * 24 * 365, path: "/" });
  revalidatePath(`/stories/${slug}`);
  revalidatePath("/stories");
}

/* ——— Истории: человек присылает свою ——— */
const StorySchema = z.object({
  kind: z.enum(["home", "rescue", "recovery", "reunion", "volunteer", "letter"]),
  authorRole: z.enum(["adopter", "shelter", "volunteer", "donor", "finder"]),
  petName: z.string().trim().min(2, "Кличка").max(30),
  species: z.enum(["dog", "cat", "other"]),
  title: z.string().trim().min(6, "Заголовок — пара слов о главном").max(90),
  text: z.string().trim().min(120, "Расскажите подробнее: хотя бы 3–4 предложения").max(4000),
  quote: z.string().trim().max(200).optional(),
  shelter: z.string().trim().max(60).optional(),
  author: name, contact, consent,
  photo: z.string().optional(),
  publish: z.literal("on", { error: "Нужно разрешение на публикацию истории" }),
});
export async function submitStory(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd, 4);
  if (g) return { error: g };
  const r = StorySchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  if (!photoOk(r.data.photo ?? "")) return { error: "Фото не подошло: попробуйте другое, до 5 МБ" };
  const paras = r.data.text.split(/\n\s*\n|\r?\n/).map((p) => p.trim()).filter(Boolean).slice(0, 12);
  const sh = r.data.shelter ? await db.shelter.findUnique({ where: { slug: r.data.shelter }, select: { slug: true, status: true } }) : null;
  const slug = `${r.data.petName.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, "-").slice(0, 20)}-${randomBytes(3).toString("hex")}`;
  await db.story.create({
    data: {
      slug, kind: r.data.kind, title: r.data.title, lead: paras[0].slice(0, 220), body: JSON.stringify(paras), quote: r.data.quote || null,
      petName: r.data.petName, species: r.data.species, photo: r.data.photo || null, shelterSlug: sh?.status === "published" ? sh.slug : null,
      author: r.data.author, authorRole: r.data.authorRole, contactEnc: encrypt(r.data.contact), userId: await ownerId(), status: "moderation",
    },
  });
  return { ok: true, message: "История ушла модератору. Он проверит её с приютом и опубликует в течение 2 дней — мы напишем вам." };
}

/* ——— Подарок приюту: даритель бронирует вещь и оплачивает её партнёру ——— */
const WishSchema = z.object({ wish: z.string().min(1), name, contact, consent });
export async function reserveWish(_: FormState, fd: FormData): Promise<FormState> {
  const g = await guard(fd, 6);
  if (g) return { error: g };
  const r = WishSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { error: first(r.error) };
  const code = trackCode("GF");
  // бронь атомарна: два дарителя одновременно не получат одну вещь
  const res = await db.wish.updateMany({
    where: { id: r.data.wish, status: "open" },
    data: { status: "reserved", code, donorName: r.data.name.split(" ")[0], contactEnc: encrypt(r.data.contact), userId: await ownerId(), reservedAt: new Date() },
  });
  if (res.count === 0) return { error: "Эту вещь уже кто-то дарит. Посмотрите другие просьбы приютов." };
  revalidatePath("/shop");
  return { ok: true, code };
}

/* ——— Модератор: истории и подарки ——— */
export async function moderateStory(fd: FormData) {
  const u = await requireStaff();
  const st = await db.story.findUnique({ where: { id: s(fd, "id") } });
  if (!st) return;
  if (isDemoUser(u) && st.contactEnc) return; // демо-модератор не трогает присланные людьми истории
  const d = s(fd, "decision");
  if (d === "feature") await db.story.update({ where: { id: st.id }, data: { featured: !st.featured } });
  else if (["published", "rejected", "moderation"].includes(d)) await db.story.update({ where: { id: st.id }, data: { status: d } });
  else return;
  await audit(u, d === "published" ? "Опубликовала историю" : d === "rejected" ? "Отклонила историю" : d === "feature" ? "Изменила «историю недели»" : "Вернула историю на проверку", st.title);
  revalidatePath("/", "layout");
}

export async function setWishStatus(fd: FormData) {
  const u = await requireStaff();
  const w = await db.wish.findUnique({ where: { id: s(fd, "id") } });
  if (!w) return;
  if (isDemoUser(u) && w.code && !isDemoCode(w.code)) return;
  const st = s(fd, "status");
  if (!["open", "reserved", "paid", "delivered"].includes(st)) return;
  const reset = st === "open" ? { code: null, donorName: null, contactEnc: null, userId: null, reservedAt: null, paidAt: null } : {};
  await db.wish.update({ where: { id: w.id }, data: { status: st, ...reset, ...(st === "paid" ? { paidAt: new Date() } : {}), ...(st === "delivered" ? { deliveredAt: new Date() } : {}) } });
  await audit(u, `Подарок приюту: ${st}`, productBySlug(w.product)?.title ?? w.product);
  if (w.code && st !== w.status && (st === "paid" || st === "delivered")) await notify(w.userId, { kind: "wish", title: st === "paid" ? "Оплата подарка подтверждена" : "Подарок доставлен в приют", text: `${productBySlug(w.product)?.title ?? "Подарок"}: ${WISH_STATUS[st]?.label ?? st}.`, href: `/track?code=${w.code}` });
  revalidatePath("/", "layout");
}

/* ——— Приют: просит вещь и подтверждает доставку фото ——— */
export async function createWish(fd: FormData) {
  const u = await requireShelter(s(fd, "as"));
  if (isDemoUser(u)) return;
  const sh = await db.shelter.findUnique({ where: { id: u.shelterId ?? "" } });
  const p = productBySlug(s(fd, "product"));
  const reason = s(fd, "reason").slice(0, 200);
  if (!sh || !p || reason.length < 10) return;
  const pet = s(fd, "pet") ? await db.pet.findFirst({ where: { slug: s(fd, "pet"), shelterId: sh.id } }) : null;
  const size = s(fd, "size");
  await db.wish.create({ data: { shelterSlug: sh.slug, petSlug: pet?.slug ?? null, product: p.slug, size: p.sizes?.includes(size) ? size : null, qty: Math.min(10, Math.max(1, Number(s(fd, "qty")) || 1)), reason } });
  await audit(u, "Попросила подарок через партнёра", p.title);
  revalidatePath("/", "layout");
}

export async function deliverWish(fd: FormData) {
  const u = await requireShelter(s(fd, "as"));
  if (isDemoUser(u)) return;
  const sh = await db.shelter.findUnique({ where: { id: u.shelterId ?? "" } });
  const w = await db.wish.findUnique({ where: { id: s(fd, "id") } });
  if (!sh || !w || w.shelterSlug !== sh.slug || !["reserved", "paid"].includes(w.status)) return;
  const photo = s(fd, "photo");
  if (!photoOk(photo)) return;
  await db.wish.update({ where: { id: w.id }, data: { status: "delivered", deliveredAt: new Date(), photo: photo || null, thanks: s(fd, "thanks").slice(0, 300) || null, paidAt: w.paidAt ?? new Date() } });
  await audit(u, "Подтвердила получение подарка", productBySlug(w.product)?.title ?? w.product);
  if (w.code) await notify(w.userId, { kind: "wish", title: `${sh.name} получил ваш подарок`, text: `${productBySlug(w.product)?.title ?? "Подарок"} на месте${s(fd, "thanks") ? `. Приют пишет: ${s(fd, "thanks").slice(0, 200)}` : ""}.`, href: `/track?code=${w.code}` });
  revalidatePath("/", "layout");
}
