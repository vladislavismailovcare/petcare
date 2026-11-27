import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { db } from "./db";
import { verifyPassword } from "./password";
import { isStaff } from "./roles";

export const SESSION_COOKIE = "pc_session";
const HOURS = 3600_000;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export type CurrentUser = { id: string; name: string; email: string; role: string; shelterId: string | null };

export const currentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const s = await db.session.findUnique({ where: { id: sha(token) }, include: { user: true } });
  if (!s || s.expiresAt < new Date() || !s.user.active) return null;
  const { id, name, email, role, shelterId } = s.user;
  return { id, name, email, role, shelterId };
});

export async function signIn(email: string, password: string) {
  const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  // хеш считается и для несуществующего e-mail, чтобы по времени ответа нельзя было угадать адреса
  const ok = verifyPassword(password, user?.passwordHash ?? "scrypt$AAAAAAAAAAAAAAAAAAAAAA==$AAAA");
  if (!user || !ok || !user.active) return null;
  const token = randomBytes(32).toString("base64url");
  const ttl = 12 * HOURS;
  await db.session.create({ data: { id: sha(token), userId: user.id, expiresAt: new Date(Date.now() + ttl) } });
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: await isHttps(), path: "/", maxAge: ttl / 1000 });
  return user;
}

async function isHttps() {
  const h = await headers();
  const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (proto) return proto === "https";
  const host = (h.get("host") ?? "").split(":")[0];
  const local = host === "localhost" || /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host);
  return process.env.NODE_ENV === "production" && !local;
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: sha(token) } });
  jar.delete(SESSION_COOKIE);
}

export async function requireStaff() {
  const u = await currentUser();
  if (!u || !isStaff(u.role)) redirect("/login");
  return u;
}

export async function requireShelter() {
  const u = await currentUser();
  if (!u || u.role !== "shelter" || !u.shelterId) redirect("/login");
  return u as CurrentUser & { shelterId: string };
}

export async function audit(user: CurrentUser, action: string, target?: string) {
  await db.auditLog.create({ data: { userName: user.name, action, target } });
}
