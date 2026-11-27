import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/** Контакты людей хранятся в базе только в зашифрованном виде (AES-256-GCM). */
function key() {
  const k = process.env.DATA_ENCRYPTION_KEY;
  if (!k || k.length < 16) throw new Error("DATA_ENCRYPTION_KEY не задан в .env");
  return createHash("sha256").update(k).digest();
}

export function encrypt(text: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return `v1.${iv.toString("base64url")}.${c.getAuthTag().toString("base64url")}.${enc.toString("base64url")}`;
}

export function decrypt(payload: string) {
  try {
    const [, iv, tag, data] = payload.split(".");
    const d = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64url"));
    d.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([d.update(Buffer.from(data, "base64url")), d.final()]).toString("utf8");
  } catch {
    return "— не удалось расшифровать —";
  }
}

/** Скрытый вид контакта: +7 701 ••• 45 */
export function mask(contact: string) {
  const s = contact.trim();
  if (s.length <= 4) return "••••";
  return `${s.slice(0, Math.min(6, s.length - 4))} ••• ${s.slice(-2)}`;
}

/** Короткий понятный номер для отслеживания: PC-7K3Q-9D */
export function trackCode(prefix: string) {
  const abc = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const b = randomBytes(6);
  const s = Array.from(b, (x) => abc[x % abc.length]).join("");
  return `${prefix}-${s.slice(0, 4)}-${s.slice(4)}`;
}
