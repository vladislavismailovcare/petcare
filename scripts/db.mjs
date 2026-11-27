#!/usr/bin/env node
/**
 * База данных Pet Care. Одинаково работает на Windows, macOS и Linux.
 *   npm run setup        — создать таблицы и загрузить демо-данные
 *   npm run db:reset     — очистить базу и загрузить демо-данные заново (только локально!)
 *   npm run build:deploy — на хостинге: выбирает движок по DATABASE_URL (postgres → PostgreSQL),
 *                          создаёт/обновляет таблицы и загружает демо-данные только в ПУСТУЮ базу
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SCHEMA = join(ROOT, "prisma", "schema.prisma");
const PRISMA = join(ROOT, "node_modules", "prisma", "build", "index.js");
const TSX = join(ROOT, "node_modules", "tsx", "dist", "cli.mjs");

const run = (script, args, quiet = false) => {
  const r = spawnSync(process.execPath, [script, ...args], { cwd: ROOT, stdio: quiet ? "pipe" : "inherit", encoding: "utf8" });
  return { ok: r.status === 0, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
};
const must = (r, what) => { if (!r.ok) { console.error(`\n✗ ${what} не удалось.\n${r.out}`); process.exit(1); } };

if (!existsSync(join(ROOT, ".env")) && !process.env.DATABASE_URL) {
  writeFileSync(join(ROOT, ".env"), readFileSync(join(ROOT, ".env.example"), "utf8"));
  console.log("✓ Создан .env из .env.example — поменяйте DATA_ENCRYPTION_KEY и ADMIN_PASSWORD");
}

function setProvider() {
  const url = process.env.DATABASE_URL ?? "";
  const provider = /^postgres(ql)?:/.test(url) ? "postgresql" : "sqlite";
  const s = readFileSync(SCHEMA, "utf8");
  const next = s.replace(/provider = "(sqlite|postgresql)"(\s*\n\s*url)/, `provider = "${provider}"$2`);
  if (next !== s) writeFileSync(SCHEMA, next);
  return provider;
}

const cmd = process.argv[2];
if (cmd === "setup" || cmd === "reset") {
  if (cmd === "reset") rmSync(join(ROOT, "prisma", "dev.db"), { force: true });
  must(run(PRISMA, ["db", "push", "--skip-generate"]), "Создание таблиц");
  must(run(PRISMA, ["generate"]), "Генерация клиента");
  must(run(TSX, ["prisma/seed.ts"]), "Загрузка демо-данных");
  console.log("\n✓ Готово. Запуск: npm run dev → http://localhost:3000\n");
} else if (cmd === "deploy") {
  const p = setProvider();
  console.log(`База: ${p}`);
  must(run(PRISMA, ["db", "push", "--skip-generate"]), "Создание таблиц");
  must(run(PRISMA, ["generate"]), "Генерация клиента");
  must(run(TSX, ["prisma/seed.ts", "--if-empty"]), "Загрузка демо-данных");
} else {
  console.log("Команды: setup | reset | deploy");
}
