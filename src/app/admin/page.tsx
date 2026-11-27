import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { Check, Eye, LogOut } from "lucide-react";
import { db } from "@/lib/db";
import { audit, requireStaff } from "@/lib/auth";
import { decrypt, mask } from "@/lib/crypto";
import { logout } from "@/app/actions";
import { checkReport, closeComplaint, moderateRequest, setShelterStatus, toggleShelterCheck } from "./actions";
import { CITIES, HELP_CATEGORY, SHELTER_KIND, TRUST_LEVELS, trustLevel } from "@/lib/catalog";
import { dateTime, money } from "@/lib/format";
import { Chip } from "@/components/ui";
import { ROLE_LABEL } from "@/lib/roles";

export const metadata: Metadata = { title: "Модерация" };
export const dynamic = "force-dynamic";

const TABS = [
  ["shelters", "Приюты"],
  ["requests", "Запросы"],
  ["funds", "Отчёты сборов"],
  ["complaints", "Жалобы"],
  ["log", "Журнал"],
] as const;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string; reveal?: string }> }) {
  const u = await requireStaff();
  const { tab = "shelters", reveal } = await searchParams;
  const [pendingShelters, pendingReq, uncheckedReports, newComplaints] = await Promise.all([
    db.shelter.count({ where: { status: "pending" } }),
    db.helpRequest.count({ where: { status: "moderation" } }),
    db.fundReport.count({ where: { checked: false } }),
    db.complaint.count({ where: { status: "new" } }),
  ]);
  const badge: Record<string, number> = { shelters: pendingShelters, requests: pendingReq, funds: uncheckedReports, complaints: newComplaints };

  return (
    <div className="container-x pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-clay">Панель модерации · {ROLE_LABEL[u.role]}</p>
          <h1 className="font-display mt-2 text-[52px] leading-none font-semibold text-pine">Здравствуйте, {u.name.split(" ").pop()}</h1>
        </div>
        <form action={logout}><button className="btn-ghost !py-2.5"><LogOut className="size-4" /> Выйти</button></form>
      </div>
      <nav className="no-scrollbar mt-8 flex gap-1 overflow-x-auto border-b border-ink/10">
        {TABS.map(([k, l]) => (
          <Link key={k} href={`/admin?tab=${k}`} className={clsx("relative flex items-center gap-2 px-4 py-3 text-[14px] font-semibold whitespace-nowrap", tab === k ? "text-pine" : "text-ink-500 hover:text-ink")}>
            {l} {badge[k] ? <span className="grid min-w-5 place-items-center rounded-full bg-clay px-1.5 text-[11px] text-white">{badge[k]}</span> : null}
            {tab === k && <span className="absolute inset-x-3 -bottom-px h-0.5 bg-clay" />}
          </Link>
        ))}
      </nav>
      <div className="py-8">
        {tab === "shelters" && <Shelters reveal={reveal} user={u} />}
        {tab === "requests" && <Requests />}
        {tab === "funds" && <Funds />}
        {tab === "complaints" && <Complaints />}
        {tab === "log" && <Log />}
      </div>
    </div>
  );
}

async function Shelters({ reveal, user }: { reveal?: string; user: Awaited<ReturnType<typeof requireStaff>> }) {
  const list = await db.shelter.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }] });
  list.sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  const revealed = reveal ? list.find((s) => s.id === reveal) : null;
  if (revealed) await audit(user, "Открыла контакт заявителя", revealed.name);
  return (
    <div className="grid gap-4">
      {list.map((s) => (
        <div key={s.id} className={clsx("card grid gap-5 p-6 lg:grid-cols-[1.2fr_1.6fr_auto]", s.status === "pending" && "ring-2 ring-clay")}>
          <div>
            <div className="flex flex-wrap gap-2">
              <Chip tone={s.status === "published" ? "pine" : s.status === "pending" ? "clay" : "ink"}>{s.status === "published" ? "Опубликован" : s.status === "pending" ? "Новая заявка" : "Скрыт"}</Chip>
              <Chip tone="ink">{SHELTER_KIND[s.kind]}</Chip>
            </div>
            <p className="font-display mt-3 text-[28px] leading-tight font-semibold text-pine">{s.name}</p>
            <p className="text-[13px] text-ink-500">{CITIES[s.city]}, {s.address}{s.bin && ` · БИН ${s.bin}`}</p>
            {s.contactEnc && (
              <p className="mt-2 text-[13px]">
                {s.contactName}: {revealed?.id === s.id ? <b>{decrypt(s.contactEnc)}</b> : <>{mask(decrypt(s.contactEnc))} <Link href={`/admin?tab=shelters&reveal=${s.id}`} className="ml-1 inline-flex items-center gap-1 font-semibold text-clay"><Eye className="size-3.5" /> показать</Link></>}
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {TRUST_LEVELS.map((t) => (
              <form key={t.key} action={toggleShelterCheck}>
                <input type="hidden" name="id" value={s.id} /><input type="hidden" name="key" value={t.key} />
                <button className={clsx("flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-left text-[13px] font-semibold ring-1 transition", s[t.key] ? "bg-brass-50 text-brass-700 ring-brass-300" : "bg-ivory text-ink-500 ring-ink/10 hover:ring-ink/30")}>
                  <span className={clsx("grid size-5 place-items-center rounded-full", s[t.key] ? "bg-brass text-paper" : "ring-1 ring-ink/20")}>{s[t.key] && <Check className="size-3" />}</span>{t.title}
                </button>
              </form>
            ))}
          </div>
          <div className="flex flex-row items-center gap-2 lg:flex-col lg:items-stretch">
            <p className="text-center font-display text-[30px] font-semibold text-brass">{trustLevel(s)}/4</p>
            {(["published", "hidden"] as const).filter((x) => x !== s.status).map((st) => (
              <form key={st} action={setShelterStatus}>
                <input type="hidden" name="id" value={s.id} /><input type="hidden" name="status" value={st} />
                <button className={st === "published" ? "btn-dark !w-full !px-4 !py-2.5 !text-[13px]" : "btn-ghost !w-full !px-4 !py-2.5 !text-[13px]"}>{st === "published" ? "Опубликовать" : "Скрыть"}</button>
              </form>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

async function Requests() {
  const list = await db.helpRequest.findMany({ include: { shelter: true }, orderBy: { createdAt: "desc" } });
  list.sort((a, b) => Number(b.status === "moderation") - Number(a.status === "moderation"));
  return (
    <div className="grid gap-3">
      {list.map((r) => (
        <div key={r.id} className={clsx("card flex flex-wrap items-center gap-4 p-5", r.status === "moderation" && "ring-2 ring-clay")}>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold text-ink-400">{HELP_CATEGORY[r.category].label} · {r.shelter.name} · {dateTime(r.createdAt)}</p>
            <p className="mt-0.5 font-bold">{r.title}</p>
            <p className="mt-1 line-clamp-2 text-[13px] text-ink-500">{r.details}</p>
          </div>
          <span className="text-[13px] font-semibold text-ink-500">{r.covered}/{r.needed} {r.unit}</span>
          {r.status === "moderation" ? (
            <div className="flex gap-2">
              {(["approve", "reject"] as const).map((d) => (
                <form key={d} action={moderateRequest}>
                  <input type="hidden" name="id" value={r.id} /><input type="hidden" name="decision" value={d} />
                  <button className={d === "approve" ? "btn-dark !px-4 !py-2 !text-[13px]" : "btn-ghost !px-4 !py-2 !text-[13px]"}>{d === "approve" ? "Подтвердить" : "Отклонить"}</button>
                </form>
              ))}
            </div>
          ) : (
            <Chip tone={r.status === "rejected" ? "clay" : r.status === "done" ? "pine" : "sage"}>{r.status === "rejected" ? "Отклонён" : r.status === "done" ? "Закрыт" : `Проверил: ${r.verifiedBy ?? "—"}`}</Chip>
          )}
        </div>
      ))}
    </div>
  );
}

async function Funds() {
  const list = await db.fundraiser.findMany({ include: { shelter: true, reports: true }, orderBy: { createdAt: "desc" } });
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {list.map((f) => (
        <div key={f.id} className="card p-6">
          <p className="text-[12px] font-semibold text-ink-400">{f.shelter.name}</p>
          <p className="font-bold">{f.title}</p>
          <p className="text-[13px] text-ink-500">Собрано {money(f.raised)} из {money(f.goal)}</p>
          <ul className="mt-4 grid gap-2">
            {f.reports.length === 0 && <li className="text-[13px] text-ink-400">Отчёт ещё не загружен</li>}
            {f.reports.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 rounded-2xl bg-ivory px-4 py-2.5 text-[13px]">
                <span>{r.label} · <b>{money(r.amount)}</b><span className="block text-ink-400">{r.receipt}</span></span>
                <form action={checkReport}><input type="hidden" name="id" value={r.id} />
                  <button className={clsx("chip", r.checked ? "bg-brass text-paper" : "bg-paper ring-1 ring-ink/15")}>{r.checked ? "✓ Сверено" : "Сверить чек"}</button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

async function Complaints() {
  const list = await db.complaint.findMany({ orderBy: { createdAt: "desc" } });
  if (!list.length) return <p className="text-ink-500">Жалоб нет.</p>;
  return (
    <div className="grid gap-3">
      {list.map((c) => (
        <div key={c.id} className="card flex flex-wrap items-center gap-4 p-5">
          <div className="flex-1">
            <p className="text-[12px] font-semibold text-ink-400">{c.target} · {dateTime(c.createdAt)}</p>
            <p className="font-bold">{c.reason}</p>
            {c.details && <p className="text-[13px] text-ink-500">{c.details}</p>}
          </div>
          {c.status === "new" ? (
            <form action={closeComplaint}><input type="hidden" name="id" value={c.id} /><button className="btn-dark !px-4 !py-2 !text-[13px]">Проверено</button></form>
          ) : <Chip tone="pine">Проверено</Chip>}
        </div>
      ))}
    </div>
  );
}

async function Log() {
  const list = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <ul className="card divide-y divide-ink/5 p-2">
      {list.map((l) => (
        <li key={l.id} className="flex flex-wrap justify-between gap-2 px-4 py-3 text-[14px]">
          <span><b>{l.userName}</b> · {l.action}{l.target && <span className="text-ink-500"> — {l.target}</span>}</span>
          <span className="text-[12.5px] text-ink-400">{dateTime(l.createdAt)}</span>
        </li>
      ))}
    </ul>
  );
}
