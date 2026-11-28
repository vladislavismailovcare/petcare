import { z } from "zod";

export const PASSWORD_RULE = "Пароль: минимум 10 символов, хотя бы одна буква и одна цифра";
export const password = z.string().min(10, PASSWORD_RULE).max(128).regex(/\p{L}/u, PASSWORD_RULE).regex(/\d/, PASSWORD_RULE);

/** Временный пароль, который модератор выдаёт при сбросе: легко продиктовать, трудно угадать */
export function tempPassword() {
  const words = ["lapa", "hvost", "arka", "dom", "pled", "miska", "klubok", "sosna", "glina", "kotik"];
  const a = new Uint32Array(3);
  crypto.getRandomValues(a);
  return `${words[a[0] % words.length]}-${words[a[1] % words.length]}-${(a[2] % 9000) + 1000}`;
}
