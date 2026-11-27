"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { audit, requireStaff } from "@/lib/auth";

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

export async function closeComplaint(fd: FormData) {
  const u = await requireStaff();
  const c = await db.complaint.update({ where: { id: s(fd, "id") }, data: { status: "checked" } });
  await audit(u, "Проверила жалобу", c.target);
  revalidatePath("/admin");
}
