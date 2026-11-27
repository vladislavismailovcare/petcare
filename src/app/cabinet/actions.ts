"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireShelter } from "@/lib/auth";

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function setApplicationStatus(fd: FormData) {
  const u = await requireShelter();
  const a = await db.application.findUnique({ where: { id: s(fd, "id") }, include: { pet: true } });
  if (!a || a.pet.shelterId !== u.shelterId) return;
  const status = s(fd, "status");
  if (!["new", "call", "meeting", "approved", "declined"].includes(status)) return;
  await db.application.update({ where: { id: a.id }, data: { status, note: s(fd, "note") || a.note } });
  if (status === "approved") await db.pet.update({ where: { id: a.petId }, data: { status: "adopted" } });
  if (status === "meeting") await db.pet.update({ where: { id: a.petId }, data: { status: "reserved" } });
  await audit(u, `Анкета ${a.code}: ${status}`, a.pet.name);
  revalidatePath("/", "layout");
}

export async function setPetStatus(fd: FormData) {
  const u = await requireShelter();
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
  const u = await requireShelter();
  const r = ReqSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return;
  const { days, ...d } = r.data;
  // новый запрос всегда идёт на модерацию: публикует его модератор, не приют
  await db.helpRequest.create({ data: { ...d, shelterId: u.shelterId, deadline: new Date(Date.now() + days * 86_400_000), status: "moderation" } });
  await audit(u, "Отправила запрос на модерацию", d.title);
  revalidatePath("/cabinet");
}

export async function receivePledge(fd: FormData) {
  const u = await requireShelter();
  const p = await db.pledge.findUnique({ where: { id: s(fd, "id") }, include: { request: true } });
  if (!p || p.request.shelterId !== u.shelterId || p.status !== "promised") return;
  const covered = Math.min(p.request.needed, p.request.covered + p.amount);
  await db.$transaction([
    db.pledge.update({ where: { id: p.id }, data: { status: "received" } }),
    db.helpRequest.update({ where: { id: p.requestId }, data: { covered } }),
    db.helpUpdate.create({ data: { requestId: p.requestId, kind: "received", text: `Получили ${p.amount} ${p.request.unit} от ${p.name.split(" ")[0]}. Спасибо!` } }),
  ]);
  revalidatePath("/", "layout");
}

export async function closeRequest(fd: FormData) {
  const u = await requireShelter();
  const r = await db.helpRequest.findUnique({ where: { id: s(fd, "id") } });
  if (!r || r.shelterId !== u.shelterId) return;
  const text = s(fd, "report") || "Запрос закрыт. Всё получено и используется по назначению.";
  await db.$transaction([
    db.helpRequest.update({ where: { id: r.id }, data: { status: "done", covered: Math.max(r.covered, r.needed) } }),
    db.helpUpdate.create({ data: { requestId: r.id, kind: "done", text } }),
  ]);
  await audit(u, "Закрыла запрос с отчётом", r.title);
  revalidatePath("/", "layout");
}

export async function addReport(fd: FormData) {
  const u = await requireShelter();
  const f = await db.fundraiser.findUnique({ where: { id: s(fd, "id") } });
  if (!f || f.shelterId !== u.shelterId) return;
  const amount = Number(s(fd, "amount"));
  const label = s(fd, "label");
  const receipt = s(fd, "receipt");
  if (!label || !receipt || !(amount > 0)) return;
  await db.fundReport.create({ data: { fundraiserId: f.id, label, amount, receipt } });
  await audit(u, "Добавила строку отчёта (ждёт сверки)", f.title);
  revalidatePath("/", "layout");
}
