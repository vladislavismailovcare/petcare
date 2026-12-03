import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { db } from "./db";
import { hashPassword, verifyPassword } from "./password";
import { isStaff } from "./roles";

export const SESSION_COOKIE = "pc_session";
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
/** Команда работает с личными данными — короткая сессия. Участники — две недели. */
const ttlFor = (role: string) => (role === "member" ? 14 * DAY : 12 * HOUR);
/** После 5 неверных паролей подряд вход закрывается на 15 минут */
export const MAX_FAILS = 5;
const LOCK = 15 * MIN;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

/**
 * Публичные демо-аккаунты: их пароль напечатан на странице входа и в репозитории, им пользуются все гости.
 * Поэтому они работают только с демо-данными: не видят контакты настоящих людей, не трогают настоящие приюты,
 * не меняют пароль и не публикуют свои тексты и фото.
 */
export const DEMO_EMAILS = ["moderator@petcare.kz", "shelter@petcare.kz", "member@petcare.kz"];
export const PUBLIC_DEMO_PASSWORD = "PetCare-Demo-2026";
export const isDemoUser = (u: { email: string } | null | undefined) => !!u && DEMO_EMAILS.includes(u.email.toLowerCase());
/** Номера из стартовых данных: AD-DEMO-01, VT-DEMO-02… */
export const isDemoCode = (code: string | null | undefined) => !!code && code.includes("-DEMO-");
export const DEMO_DENIED = "В демо-доступе это отключено: этим входом пользуются все гости сайта. Настоящий приют получает свой личный вход.";

export type CurrentUser = { id: string; name: string; email: string; role: string; shelterId: string | null; sessionId: string };

/* ——— устройство и адрес: только для журнала, IP без последнего блока ——— */
export async function clientInfo() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "";
  const ipMask = ip.includes(".") ? ip.split(".").slice(0, 3).join(".") + ".•" : ip.includes(":") ? ip.split(":").slice(0, 3).join(":") + ":•" : "локально";
  const ua = h.get("user-agent") ?? "";
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /YaBrowser/.test(ua) ? "Яндекс Браузер" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Браузер";
  const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return { ip, ipMask, device: os ? `${browser} · ${os}` : browser };
}

export const maskEmail = (e: string) => e.replace(/^(.{2})[^@]*(@.*)$/, "$1•••$2");

/** Запись в журнал. kind: action — работа команды, auth — входы, security — блокировки и пароли, account — регистрация и удаление */
export async function logEvent(kind: "action" | "auth" | "security" | "account", who: { id?: string | null; name: string }, action: string, target?: string | null) {
  const { ipMask } = await clientInfo();
  await db.auditLog.create({ data: { kind, userId: who.id ?? null, userName: who.name, action, target: target ?? null, ipMask } });
}
export async function audit(user: CurrentUser, action: string, target?: string) {
  await logEvent("action", user, action, target);
}

export const currentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const id = sha(token);
  const s = await db.session.findUnique({ where: { id }, include: { user: true } });
  if (!s || s.expiresAt < new Date() || !s.user.active) return null;
  // отметка «был в сети» не чаще раза в 5 минут, чтобы не писать в базу на каждый клик
  if (Date.now() - s.lastSeenAt.getTime() > 5 * MIN) await db.session.update({ where: { id }, data: { lastSeenAt: new Date() } }).catch(() => {});
  const { name, email, role, shelterId } = s.user;
  return { id: s.user.id, name, email, role, shelterId, sessionId: id };
});

async function startSession(user: { id: string; role: string }) {
  const token = randomBytes(32).toString("base64url");
  const ttl = ttlFor(user.role);
  const { device, ipMask } = await clientInfo();
  await db.session.create({ data: { id: sha(token), userId: user.id, expiresAt: new Date(Date.now() + ttl), device, ipMask } });
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: await isHttps(), path: "/", maxAge: ttl / 1000 });
  // заодно чистим давно истёкшие сессии этого человека
  await db.session.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } });
}

const DUMMY = "scrypt$AAAAAAAAAAAAAAAAAAAAAA==$AAAA";
export type SignInResult = { user: { id: string; role: string; name: string } } | { error: string };

export async function signIn(emailRaw: string, password: string): Promise<SignInResult> {
  const email = emailRaw.trim().toLowerCase();
  const user = await db.user.findUnique({ where: { email } });
  // хеш считается и для несуществующего e-mail, чтобы по времени ответа нельзя было угадать адреса
  const ok = verifyPassword(password, user?.passwordHash ?? DUMMY);
  const generic = { error: "Неверный e-mail или пароль" };
  if (!user) {
    await logEvent("auth", { name: maskEmail(email) || "—" }, "Попытка входа: такого e-mail нет");
    return generic;
  }
  if (!user.active) {
    await logEvent("security", user, "Попытка входа в отключённый аккаунт");
    return generic;
  }
  // владелец с публичным демо-паролем = кто угодно владелец; такой вход не пускаем (см. ensureOwnerSafe в seed)
  if (ok && user.role === "owner" && password === PUBLIC_DEMO_PASSWORD) {
    await logEvent("security", user, "Вход владельца с публичным демо-паролем отклонён");
    return { error: "Пароль владельца совпадает с публичным демо-паролем. Задайте ADMIN_PASSWORD в настройках хостинга и перезапустите деплой." };
  }
  // демо-аккаунты не блокируем: иначе любой гость может закрыть вход жюри пятью неверными паролями
  const demo = isDemoUser(user);
  if (!demo && user.lockedUntil && user.lockedUntil > new Date()) {
    const min = Math.ceil((user.lockedUntil.getTime() - Date.now()) / MIN);
    await logEvent("security", user, "Попытка входа во время блокировки");
    return { error: `Слишком много неверных попыток. Вход откроется через ${min} мин.` };
  }
  if (!ok && demo) return generic;
  if (!ok) {
    const fails = user.failedLogins + 1;
    if (fails >= MAX_FAILS) {
      await db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK) } });
      await logEvent("security", user, `Вход заблокирован на 15 минут после ${MAX_FAILS} неверных паролей`);
      return { error: "Слишком много неверных попыток. Вход закрыт на 15 минут." };
    }
    await db.user.update({ where: { id: user.id }, data: { failedLogins: fails } });
    await logEvent("auth", user, `Неверный пароль (${fails} из ${MAX_FAILS})`);
    return generic;
  }
  await db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
  await startSession(user);
  await logEvent("auth", user, "Вход в аккаунт", (await clientInfo()).device);
  return { user };
}

export async function register(data: { name: string; email: string; password: string; city?: string | null }) {
  const email = data.email.trim().toLowerCase();
  const exists = await db.user.findUnique({ where: { email } });
  if (exists) return { error: "Этот e-mail уже зарегистрирован. Войдите или попросите модератора сбросить пароль." };
  const user = await db.user.create({ data: { email, name: data.name.trim(), role: "member", city: data.city || null, passwordHash: hashPassword(data.password) } });
  await logEvent("account", user, "Регистрация участника");
  await startSession(user);
  return { user };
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
  const u = await currentUser();
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: sha(token) } });
  jar.delete(SESSION_COOKIE);
  if (u) await logEvent("auth", u, "Выход из аккаунта");
}

export async function requireUser(next = "/me") {
  const u = await currentUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}

export async function requireStaff() {
  const u = await currentUser();
  if (!u || !isStaff(u.role)) redirect("/login");
  return u;
}

export async function requireOwner() {
  const u = await currentUser();
  if (!u || u.role !== "owner") redirect("/admin");
  return u;
}

/**
 * Кабинет приюта. Сам приют работает в своём кабинете; модератор или владелец может открыть кабинет
 * любого приюта (?as=<id>), чтобы занести первых животных с фото, пока приют не освоился.
 */
export async function requireShelter(as?: string | null) {
  const u = await currentUser();
  if (u && u.role === "shelter" && u.shelterId) return u as CurrentUser & { shelterId: string };
  if (u && isStaff(u.role) && as) {
    const sh = await db.shelter.findUnique({ where: { id: as }, select: { id: true, demo: true } });
    // демо-модератор открывает только демо-приюты: настоящие реквизиты и анкеты ему недоступны
    if (sh && (sh.demo || !isDemoUser(u))) return { ...u, shelterId: sh.id } as CurrentUser & { shelterId: string };
  }
  redirect("/login");
}

/** Неопубликованный приют (заявка, скрытый) видят только команда и сам приют */
export async function canSeeShelter(sh: { id: string; status: string }) {
  if (sh.status === "published") return true;
  const u = await currentUser();
  return !!u && (isStaff(u.role) || u.shelterId === sh.id);
}
