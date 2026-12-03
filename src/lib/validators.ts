import { z } from "zod";

export const PASSWORD_RULE = "Пароль: минимум 10 символов, хотя бы одна буква и одна цифра";
export const password = z.string().min(10, PASSWORD_RULE).max(128).regex(/\p{L}/u, PASSWORD_RULE).regex(/\d/, PASSWORD_RULE);

/** Временный пароль, который модератор выдаёт при сбросе: легко продиктовать, трудно угадать */
export function tempPassword() {
  // 32 слова × 3 + число: ~28 бит вместо прежних ~20 — такой пароль не подобрать даже без блокировки входа
  const words = ["lapa", "hvost", "arka", "dom", "pled", "miska", "klubok", "sosna", "glina", "kotik", "shenok", "korm", "dver", "okno", "luna", "veter",
    "solnce", "reka", "gora", "sneg", "trava", "mjach", "bant", "plyush", "korzina", "fonar", "kamen", "listok", "most", "sad", "tropa", "zvezda"];
  const a = new Uint32Array(4);
  crypto.getRandomValues(a);
  return `${words[a[0] % 32]}-${words[a[1] % 32]}-${words[a[2] % 32]}-${(a[3] % 9000) + 1000}`;
}
