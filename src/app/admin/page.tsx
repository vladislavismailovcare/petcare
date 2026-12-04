import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { Check, Eye, Lock, LogOut, Search } from "lucide-react";
import { db } from "@/lib/db";
import { audit, isDemoCode, isDemoUser, requireStaff } from "@/lib/auth";
import { decrypt, mask } from "@/lib/crypto";
import { logout } from "@/app/actions";
import { AdminShelterForm } from "@/components/ShelterForms";
import { checkReport, closeComplaint, reviewRequisites, setDemoVisible, setFundStatus, toggleFundUrgent, moderateRequest, moderateReview, setBookingStatus, setLostStatus, setStreetStatus, setClinicStatus, setShelterStatus, setUserActive, toggleClinicCheck, toggleShelterCheck, unlockUser } from "./actions";
import { BOOKING_KIND, BOOKING_STATUS, CLINIC_SPECIES, CLINIC_TRUST, SERVICES, clinicLevel } from "@/lib/vets";
import { eventBySlug, jobBySlug } from "@/lib/events";
import { showBySlug } from "@/lib/shows";
import { moderateStory, setWishStatus } from "@/app/sections/actions";
import { STORY_KIND } from "@/lib/stories";
import { WISH_STATUS, productBySlug } from "@/lib/shop";
import { CreateUser, ResetPassword } from "./UserTools";
import { CITIES, HELP_CATEGORY, SHELTER_KIND, TRUST_LEVELS, trustLevel } from "@/lib/catalog";
import { dateTime, money } from "@/lib/format";
import { Chip } from "@/components/ui";
import { ROLE_LABEL } from "@/lib/roles";
import { CONDITION, LOST_KIND, LOST_SPECIES, STREET_SPECIES, STREET_STATUS } from "@/lib/street";

export const metadata: Metadata = { title: "Модерация" };
export const dynamic = "force-dynamic";

const DEMO_HIDDEN = <span className="text-ink-400">скрыт в демо-доступе</span>;

const TABS = [
  ["shelters", "Приюты"],
  ["clinics", "Клиники"],
  ["bookings", "Записи"],
  ["street", "Улица"],
  ["requests", "Запросы"],
  ["funds", "Отчёты сборов"],
  ["stories", "Истории"],
  ["gifts", "Подарки"],
  ["complaints", "Жалобы"],
  ["users", "Пользователи"],
  ["log", "Журнал"],
] as const;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string; reveal?: string; kind?: string; q?: string; role?: string }> }) {
  const u = await requireStaff();
  const { tab = "shelters", reveal, kind, q, role } = await searchParams;
  const [storyQueue, giftQueue] = await Promise.all([db.story.count({ where: { status: "moderation" } }), db.wish.count({ where: { status: "reserved" } })]);
  const [pendingShelters, pendingReq, uncheckedReports, newComplaints, locked, clinicQueue, newBookings] = await Promise.all([
    db.shelter.count({ where: { OR: [{ status: "pending" }, { accountNotePending: { not: null } }] } }),
    db.helpRequest.count({ where: { status: "moderation" } }),
    db.fundReport.count({ where: { checked: false } }),
    db.complaint.count({ where: { status: "new" } }),
    db.user.count({ where: { lockedUntil: { gt: new Date() } } }),
    Promise.all([db.clinic.count({ where: { status: "pending" } }), db.clinicReview.count({ where: { status: "moderation" } })]).then(([a, b]) => a + b),
    db.booking.count({ where: { status: "new" } }),
  ]);
  const demo = isDemoUser(u);
  const badge: Record<string, number> = { shelters: pendingShelters, clinics: clinicQueue, bookings: newBookings, requests: pendingReq, funds: uncheckedReports, complaints: newComplaints, users: locked, stories: storyQueue, gifts: giftQueue };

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
        {tab === "clinics" && <Clinics />}
        {tab === "bookings" && <Bookings reveal={reveal} user={u} kind={kind} />}
        {tab === "street" && <Street reveal={reveal} user={u} kind={kind} />}
        {tab === "requests" && <Requests />}
        {tab === "funds" && <Funds />}
        {tab === "complaints" && <Complaints />}
        {tab === "stories" && <Stories />}
        {tab === "gifts" && <Gifts />}
        {demo && (tab === "users" || tab === "log") && <p className="card p-6 text-ink-500">В демо-доступе этот раздел скрыт: здесь e-mail и действия настоящих людей. Его видит модератор с личным входом.</p>}
        {!demo && tab === "users" && <UsersTab me={u} q={q} role={role} />}
        {!demo && tab === "log" && <Log kind={kind} q={q} />}
      </div>
    </div>
  );
}

async function Shelters({ reveal, user }: { reveal?: string; user: Awaited<ReturnType<typeof requireStaff>> }) {
  const list = await db.shelter.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }] });
  const demo = isDemoUser(user);
  const urgent = (s: (typeof list)[number]) => Number(s.status === "pending" || !!s.accountNotePending);
  list.sort((a, b) => urgent(b) - urgent(a));
  const revealed = reveal ? list.find((s) => s.id === reveal && (!demo || s.demo)) : null;
  if (revealed) await audit(user, "Открыла контакт заявителя", revealed.name);
  const demoShown = list.some((s) => s.demo && s.status === "published");
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {!demo && <AdminShelterForm />}
        {!demo && list.some((s) => s.demo) && (
          <form action={setDemoVisible} className="flex items-center gap-3 text-[13px] text-ink-500">
            <input type="hidden" name="show" value={demoShown ? "0" : "1"} />
            Демо-примеры {demoShown ? "видны всем" : "скрыты"}
            <button className="btn-ghost !px-4 !py-2 !text-[13px]">{demoShown ? "Скрыть все примеры" : "Показать примеры"}</button>
          </form>
        )}
      </div>
      {list.map((s) => (
        <div key={s.id} className={clsx("card grid gap-5 p-6 lg:grid-cols-[1.2fr_1.6fr_auto]", urgent(s) && "ring-2 ring-clay")}>
          <div>
            <div className="flex flex-wrap gap-2">
              <Chip tone={s.status === "published" ? "pine" : s.status === "pending" ? "clay" : "ink"}>{s.status === "published" ? "Опубликован" : s.status === "pending" ? "Новая заявка" : "Скрыт"}</Chip>
              <Chip tone="ink">{SHELTER_KIND[s.kind]}</Chip>
              {s.demo && <Chip tone="ink">Пример</Chip>}
            </div>
            <p className="font-display mt-3 text-[28px] leading-tight font-semibold text-pine">{s.name}</p>
            <p className="text-[13px] text-ink-500">{CITIES[s.city]}, {s.address}{s.bin && ` · БИН ${s.bin}`}</p>
            {(!demo || s.demo) && <Link href={`/cabinet?as=${s.id}`} className="mt-1 inline-block text-[13px] font-semibold text-clay">Кабинет приюта: животные, фото, реквизиты →</Link>}
            {s.accountNotePending && (
              <div className="mt-3 rounded-2xl bg-clay-50 p-4 text-[13px] ring-1 ring-clay-200">
                <p className="font-bold text-clay-700">Приют прислал новые реквизиты</p>
                <p className="mt-1 text-ink-500">Сейчас: {s.accountNote ?? "не указаны"}</p>
                <p className="text-ink">Новые: <b>{s.accountNotePending}</b></p>
                <p className="mt-1 text-[12px] text-ink-500">Позвоните приюту по известному номеру и уточните, что меняли именно они. Получатель должен быть приютом или его руководителем.</p>
                <div className="mt-2 flex gap-2">
                  {(["approve", "reject"] as const).map((d) => (
                    <form key={d} action={reviewRequisites}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="decision" value={d} />
                      <button className={d === "approve" ? "btn-dark !px-4 !py-2 !text-[13px]" : "btn-ghost !px-4 !py-2 !text-[13px]"}>{d === "approve" ? "Подтвердить" : "Отклонить"}</button>
                    </form>
                  ))}
                </div>
              </div>
            )}
            {s.contactEnc && (
              <p className="mt-2 text-[13px]">
                {s.contactName}: {demo && !s.demo ? DEMO_HIDDEN : revealed?.id === s.id ? <b>{decrypt(s.contactEnc)}</b> : <>{mask(decrypt(s.contactEnc))} <Link href={`/admin?tab=shelters&reveal=${s.id}`} className="ml-1 inline-flex items-center gap-1 font-semibold text-clay"><Eye className="size-3.5" /> показать</Link></>}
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

async function Clinics() {
  const [list, reviews] = await Promise.all([
    db.clinic.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { reviews: true } } } }),
    db.clinicReview.findMany({ where: { status: "moderation" }, include: { clinic: true }, orderBy: { createdAt: "desc" } }),
  ]);
  list.sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  return (
    <div className="grid gap-8">
      {reviews.length > 0 && (
        <section>
          <p className="eyebrow mb-3 text-clay">Отзывы на модерации · {reviews.length}</p>
          <div className="grid gap-3">
            {reviews.map((r) => (
              <div key={r.id} className="card flex flex-wrap items-start justify-between gap-4 p-5 ring-2 ring-clay">
                <div className="min-w-0 max-w-2xl">
                  <p className="text-[13px] text-ink-500"><b className="text-ink">{r.clinic.name}</b> · {r.name} · {"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} {r.visited && <Chip tone="pine">Подтверждённый визит</Chip>}</p>
                  <p className="mt-1.5 text-[14.5px] text-ink-700">{r.text}</p>
                  <p className="mt-1 text-[12px] text-ink-400">{dateTime(r.createdAt)} · критику не удаляем, отклоняем только оскорбления, рекламу и личные данные</p>
                </div>
                <div className="flex gap-2">
                  {(["approve", "reject"] as const).map((d) => (
                    <form key={d} action={moderateReview}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="decision" value={d} />
                      <button className={d === "approve" ? "btn-dark !px-4 !py-2 !text-[13px]" : "btn-ghost !px-4 !py-2 !text-[13px]"}>{d === "approve" ? "Опубликовать" : "Отклонить"}</button>
                    </form>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      <section className="grid gap-4">
        {list.map((c) => (
          <div key={c.id} className={clsx("card grid gap-5 p-6 lg:grid-cols-[1.2fr_1.6fr_auto]", c.status === "pending" && "ring-2 ring-clay")}>
            <div>
              <div className="flex flex-wrap gap-2">
                <Chip tone={c.status === "published" ? "pine" : c.status === "pending" ? "clay" : "ink"}>{c.status === "published" ? "Опубликована" : c.status === "pending" ? "Новая заявка" : "Скрыта"}</Chip>
                {c.allDay && <Chip tone="brass">24/7</Chip>}
              </div>
              <Link href={c.status === "published" ? `/vets/${c.slug}` : "#"} className="font-display mt-3 block text-[28px] leading-tight font-semibold text-pine">{c.name}</Link>
              <p className="text-[13px] text-ink-500">{CITIES[c.city]}, {c.address} · {c.phone}</p>
              <p className="text-[12.5px] text-ink-400">Лицензия {c.license ?? "не указана"} · отзывов {c._count.reviews} · скидка приютам {c.shelterOff}%</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {CLINIC_TRUST.map((t) => (
                <form key={t.key} action={toggleClinicCheck}>
                  <input type="hidden" name="id" value={c.id} /><input type="hidden" name="key" value={t.key} />
                  <button className={clsx("flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-left text-[13px] font-semibold ring-1 transition", c[t.key] ? "bg-brass-50 text-brass-700 ring-brass-300" : "bg-ivory text-ink-500 ring-ink/10 hover:ring-ink/30")}>
                    <span className={clsx("grid size-5 shrink-0 place-items-center rounded-full", c[t.key] ? "bg-brass text-paper" : "ring-1 ring-ink/20")}>{c[t.key] && <Check className="size-3" />}</span>{t.title}
                  </button>
                </form>
              ))}
            </div>
            <div className="flex flex-row items-center gap-2 lg:flex-col lg:items-stretch">
              <p className="text-center font-display text-[30px] font-semibold text-brass">{clinicLevel(c)}/4</p>
              {(["published", "hidden"] as const).filter((x) => x !== c.status).map((st) => (
                <form key={st} action={setClinicStatus}>
                  <input type="hidden" name="id" value={c.id} /><input type="hidden" name="status" value={st} />
                  <button className={st === "published" ? "btn-dark !w-full !px-4 !py-2.5 !text-[13px]" : "btn-ghost !w-full !px-4 !py-2.5 !text-[13px]"}>{st === "published" ? "Опубликовать" : "Скрыть"}</button>
                </form>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

async function Bookings({ reveal, user, kind }: { reveal?: string; user: Awaited<ReturnType<typeof requireStaff>>; kind?: string }) {
  const k = kind && ["vet", "event", "job"].includes(kind) ? kind : undefined;
  const list = await db.booking.findMany({ where: k ? { kind: k } : {}, orderBy: { createdAt: "desc" }, take: 100 });
  const clinics = Object.fromEntries((await db.clinic.findMany({ select: { slug: true, name: true } })).map((c) => [c.slug, c.name]));
  const demo = isDemoUser(user);
  const revealed = reveal ? list.find((b) => b.id === reveal && (!demo || isDemoCode(b.code))) : null;
  if (revealed) await audit(user, "Открыла контакт записи", revealed.code);
  const title = (b: (typeof list)[number]) => b.kind === "vet" ? clinics[b.target] ?? b.target : b.kind === "event" ? eventBySlug(b.target)?.title ?? b.target : b.kind === "show" ? `${showBySlug(b.target)?.title ?? b.target} · ${b.petName ?? ""}, ${b.service ?? ""}` : jobBySlug(b.target)?.title ?? b.target;
  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-1.5">
        {[["", "Все"], ["vet", "Ветеринар"], ["event", "События"], ["job", "Вакансии"]].map(([v, l]) => (
          <Link key={v} href={`/admin?tab=bookings${v ? `&kind=${v}` : ""}`} className={clsx("chip", (k ?? "") === v ? "bg-pine text-ivory" : "bg-paper text-ink-700 ring-1 ring-ink/10")}>{l}</Link>
        ))}
      </div>
      <p className="mb-4 text-[13px] text-ink-500">В рабочей версии клиника и организатор видят только свои записи в своём кабинете. Здесь модератор видит все, чтобы помочь при споре.</p>
      <div className="grid gap-3">
        {list.map((b) => (
          <div key={b.id} className={clsx("card grid gap-4 p-5 lg:grid-cols-[1.4fr_1fr_auto]", b.status === "new" && "ring-2 ring-clay")}>
            <div className="min-w-0">
              <p className="text-[12px] text-ink-400"><span className="font-mono font-bold text-ink-700">{b.code}</span> · {BOOKING_KIND[b.kind]?.label} · {dateTime(b.createdAt)}</p>
              <p className="mt-1 text-[16px] font-bold text-pine">{title(b)}</p>
              <p className="text-[13px] text-ink-700">
                {b.kind === "vet" && <>{b.petName} ({CLINIC_SPECIES[b.species ?? ""]?.short}) · {SERVICES[b.service ?? ""]?.label} · <b>{b.date ? dateTime(b.date) : ""}</b></>}
                {b.kind === "event" && <>{b.people} чел. · {b.service === "participant" ? `участник: ${b.petName}` : b.service === "volunteer" ? "волонтёр" : "зритель"}</>}
                {b.kind === "job" && <span className="line-clamp-2">{b.note}</span>}
              </p>
              {b.kind !== "job" && b.note && <p className="text-[12.5px] text-ink-500">{b.note}</p>}
            </div>
            <div className="text-[13px]">
              <p>{b.name}: {demo && !isDemoCode(b.code) ? DEMO_HIDDEN : revealed?.id === b.id ? <b>{decrypt(b.contactEnc)}</b> : <>{mask(decrypt(b.contactEnc))} <Link href={`/admin?tab=bookings&reveal=${b.id}${k ? `&kind=${k}` : ""}`} className="ml-1 inline-flex items-center gap-1 font-semibold text-clay"><Eye className="size-3.5" /> показать</Link></>}</p>
              <p className="mt-1"><Chip tone={b.status === "new" ? "clay" : b.status === "cancelled" ? "ink" : "pine"}>{BOOKING_STATUS[b.status]?.label}</Chip></p>
              {b.reply && <p className="mt-1 text-[12.5px] text-ink-500">Ответ: {b.reply}</p>}
            </div>
            <form action={setBookingStatus} className="flex flex-wrap items-center gap-2 lg:w-[260px] lg:flex-col lg:items-stretch">
              <input type="hidden" name="id" value={b.id} />
              <input name="reply" className="field !py-2 !text-[13px]" placeholder="Ответ человеку (необязательно)" maxLength={300} />
              <div className="flex gap-1.5">
                <select name="status" defaultValue={b.status === "new" ? "confirmed" : b.status} className="field !py-2 !text-[13px]" aria-label="Статус">
                  <option value="confirmed">Подтвердить</option>
                  <option value="done">Состоялось</option>
                  <option value="cancelled">Отменить</option>
                  <option value="new">Вернуть в новые</option>
                </select>
                <button className="rounded-full bg-pine px-4 py-2 text-[12.5px] font-bold text-ivory">Сохранить</button>
              </div>
            </form>
          </div>
        ))}
        {list.length === 0 && <p className="text-ink-500">Пока нет записей.</p>}
      </div>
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
  const list = await db.fundraiser.findMany({ where: { status: { not: "rejected" } }, include: { shelter: true, reports: true }, orderBy: [{ urgent: "desc" }, { createdAt: "desc" }] });
  list.sort((a, b) => Number(b.status === "moderation") - Number(a.status === "moderation"));
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {list.map((f) => (
        <div key={f.id} className={clsx("card p-6", f.urgent && "ring-2 ring-clay", f.status === "moderation" && "ring-2 ring-brass")}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12px] font-semibold text-ink-400">{f.shelter.name}</p>
              <p className="font-bold">{f.title}</p>
            </div>
            {f.status === "moderation" && (
              <div className="flex shrink-0 gap-1.5">
                <form action={setFundStatus}><input type="hidden" name="id" value={f.id} /><input type="hidden" name="decision" value="approve" /><button className="chip bg-pine text-ivory">Смета верна, опубликовать</button></form>
                <form action={setFundStatus}><input type="hidden" name="id" value={f.id} /><button className="chip bg-paper ring-1 ring-ink/15">Отклонить</button></form>
              </div>
            )}
            {f.status === "active" && (
              <form action={toggleFundUrgent}><input type="hidden" name="id" value={f.id} />
                <button className={clsx("chip whitespace-nowrap", f.urgent ? "bg-clay text-white" : "bg-paper ring-1 ring-ink/15")}>{f.urgent ? "● Срочно, на главной" : "Сделать срочным"}</button>
              </form>
            )}
          </div>
          <p className="text-[13px] text-ink-500">{f.status === "moderation" ? <>На проверке · цель {money(f.goal)} · смета: {(JSON.parse(f.breakdown) as { label: string; amount: number }[]).map((i) => `${i.label} ${money(i.amount)}`).join("; ")}</> : <>Собрано {money(f.raised)} из {money(f.goal)}</>}</p>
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

const KINDS = [
  ["", "Всё"],
  ["action", "Работа команды"],
  ["auth", "Входы"],
  ["security", "Безопасность"],
  ["account", "Аккаунты"],
] as const;
const KIND_TONE: Record<string, string> = { action: "bg-pine-50 text-pine", auth: "bg-ink/[0.05] text-ink-700", security: "bg-clay-50 text-clay-700", account: "bg-brass-50 text-brass-700" };

async function Log({ kind, q }: { kind?: string; q?: string }) {
  const k = KINDS.some(([v]) => v === kind) ? kind : "";
  const where = {
    ...(k ? { kind: k } : {}),
    ...(q ? { OR: [{ userName: { contains: q } }, { action: { contains: q } }, { target: { contains: q } }] } : {}),
  };
  const since24 = new Date(Date.now() - 86_400_000);
  const [list, total, fails, locks, logins] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, take: 200 }),
    db.auditLog.count({ where }),
    db.auditLog.count({ where: { kind: "auth", action: { startsWith: "Неверный пароль" }, createdAt: { gt: since24 } } }),
    db.auditLog.count({ where: { kind: "security", action: { startsWith: "Вход заблокирован" }, createdAt: { gt: since24 } } }),
    db.auditLog.count({ where: { kind: "auth", action: "Вход в аккаунт", createdAt: { gt: since24 } } }),
  ]);
  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-3 gap-3">
        {[[logins, "входов за сутки"], [fails, "неверных паролей за сутки"], [locks, "блокировок за сутки"]].map(([v, l]) => (
          <div key={l} className="card p-4"><p className={clsx("font-display text-[30px] leading-none font-semibold", l === "блокировок за сутки" && Number(v) > 0 ? "text-clay" : "text-pine")}>{v}</p><p className="mt-1 text-[12px] text-ink-500">{l}</p></div>
        ))}
      </div>
      <form className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="tab" value="log" />
        {KINDS.map(([v, l]) => (
          <Link key={v} href={`/admin?tab=log${v ? `&kind=${v}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={clsx("chip ring-1", k === v ? "bg-pine text-ivory ring-pine" : "bg-paper text-ink-700 ring-ink/10 hover:ring-clay")}>{l}</Link>
        ))}
        {k && <input type="hidden" name="kind" value={k} />}
        <label className="relative ml-auto min-w-[220px] flex-1 sm:flex-none">
          <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400" />
          <input name="q" defaultValue={q} placeholder="Кто, что, e-mail" className="field !py-2.5 !pl-10" />
        </label>
      </form>
      <p className="text-[12.5px] text-ink-400">Найдено: {total}{total > 200 && ", показаны последние 200"}. IP хранится без последнего блока, пароли и контакты в журнал не попадают.</p>
      <ul className="card divide-y divide-ink/5 p-2">
        {list.map((l) => (
          <li key={l.id} className="grid gap-1 px-4 py-3 text-[14px] sm:grid-cols-[110px_1fr_auto] sm:items-center sm:gap-4">
            <span className={clsx("w-fit rounded-full px-2.5 py-1 text-[11px] font-bold", KIND_TONE[l.kind] ?? KIND_TONE.action)}>{KINDS.find(([v]) => v === l.kind)?.[1] ?? l.kind}</span>
            <span><b>{l.userName}</b> · {l.action}{l.target && <span className="text-ink-500"> — {l.target}</span>}</span>
            <span className="text-[12.5px] whitespace-nowrap text-ink-400">{dateTime(l.createdAt)}{l.ipMask && ` · ${l.ipMask}`}</span>
          </li>
        ))}
        {list.length === 0 && <li className="px-4 py-8 text-center text-ink-500">Ничего не найдено</li>}
      </ul>
    </div>
  );
}

async function UsersTab({ me, q, role }: { me: Awaited<ReturnType<typeof requireStaff>>; q?: string; role?: string }) {
  const where = {
    ...(role && ROLE_LABEL[role] ? { role } : {}),
    ...(q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }] } : {}),
  };
  const [users, shelters, counts] = await Promise.all([
    db.user.findMany({ where, include: { shelter: true, _count: { select: { sessions: true, applications: true, pledges: true, donations: true, signups: true } } }, orderBy: [{ role: "asc" }, { createdAt: "desc" }], take: 200 }),
    db.shelter.findMany({ where: { status: { not: "hidden" } }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.user.groupBy({ by: ["role"], _count: true }),
  ]);
  const now = new Date();
  const owner = me.role === "owner";
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/admin?tab=users" className={clsx("chip ring-1", !role ? "bg-pine text-ivory ring-pine" : "bg-paper text-ink-700 ring-ink/10")}>Все · {counts.reduce((a, c) => a + c._count, 0)}</Link>
        {counts.map((c) => (
          <Link key={c.role} href={`/admin?tab=users&role=${c.role}`} className={clsx("chip ring-1", role === c.role ? "bg-pine text-ivory ring-pine" : "bg-paper text-ink-700 ring-ink/10 hover:ring-clay")}>{ROLE_LABEL[c.role] ?? c.role} · {c._count}</Link>
        ))}
        <form className="relative ml-auto min-w-[220px] flex-1 sm:flex-none">
          <input type="hidden" name="tab" value="users" />
          {role && <input type="hidden" name="role" value={role} />}
          <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400" />
          <input name="q" defaultValue={q} placeholder="Имя или e-mail" className="field !py-2.5 !pl-10" />
        </form>
      </div>
      {owner && (
        <div>
          <p className="eyebrow mb-2 text-clay">Новый аккаунт команды или приюта</p>
          <CreateUser shelters={shelters} />
        </div>
      )}
      <ul className="grid gap-3">
        {users.map((x) => {
          const isLocked = x.lockedUntil && x.lockedUntil > now;
          const acts = x._count.applications + x._count.pledges + x._count.donations + x._count.signups;
          return (
            <li key={x.id} className={clsx("card grid gap-3 p-5 lg:grid-cols-[1.3fr_1fr_auto] lg:items-center", !x.active && "opacity-60", isLocked && "ring-2 ring-clay")}>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <b className="text-[15px]">{x.name}</b>
                  <Chip tone={x.role === "member" ? "ink" : x.role === "shelter" ? "brass" : "pine"} className="!text-[11px]">{ROLE_LABEL[x.role] ?? x.role}</Chip>
                  {!x.active && <Chip tone="clay" className="!text-[11px]">доступ отключён</Chip>}
                  {isLocked && <Chip tone="clay" className="!text-[11px]"><Lock className="size-3" /> заблокирован до {dateTime(x.lockedUntil!)}</Chip>}
                </div>
                <p className="mt-1 text-[13px] text-ink-500">{x.email}{x.shelter && ` · ${x.shelter.name}`}</p>
              </div>
              <p className="text-[12.5px] leading-relaxed text-ink-500">
                Последний вход: {x.lastLoginAt ? dateTime(x.lastLoginAt) : "ещё не входил"}<br />
                Устройств: {x._count.sessions}{x.role === "member" && ` · дел на платформе: ${acts}`}{x.failedLogins > 0 && ` · неверных паролей подряд: ${x.failedLogins}`}
              </p>
              <div className="flex flex-wrap items-start gap-x-4 gap-y-2 lg:justify-end">
                {isLocked && <form action={unlockUser}><input type="hidden" name="id" value={x.id} /><button className="text-[12.5px] font-semibold text-pine hover:text-clay">Снять блокировку</button></form>}
                {x.id !== me.id && (owner || x.role === "member") && <ResetPassword id={x.id} />}
                {owner && x.id !== me.id && (
                  <form action={setUserActive}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="active" value={x.active ? "0" : "1"} /><button className="text-[12.5px] font-semibold text-ink-500 hover:text-clay">{x.active ? "Отключить доступ" : "Вернуть доступ"}</button></form>
                )}
                {x.id === me.id && <span className="text-[12.5px] text-ink-400">это вы</span>}
              </div>
            </li>
          );
        })}
        {users.length === 0 && <li className="card p-8 text-center text-ink-500">Никого не нашли</li>}
      </ul>
    </div>
  );
}

async function Street({ reveal, user, kind }: { reveal?: string; user: Awaited<ReturnType<typeof requireStaff>>; kind?: string }) {
  const lostTab = kind === "lost";
  const reports = lostTab ? [] : await db.streetReport.findMany({ orderBy: [{ updatedAt: "desc" }], take: 60 });
  const order = ["new", "confirmed", "inwork", "neutered", "returned", "adopted", "rejected"];
  reports.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || Number(Boolean(b.photo)) - Number(Boolean(a.photo)));
  const posts = lostTab ? await db.lostPost.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { responses: true } } }, take: 60 }) : [];
  const demo = isDemoUser(user);
  const revealed = reveal ? reports.find((r) => r.id === reveal && (!demo || isDemoCode(r.code))) : null;
  if (revealed) await audit(user, "Открыла контакт отметки", revealed.code);
  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-1.5">
        {[["", "Отметки ОСВВ"], ["lost", "Потерялся / Нашёл"]].map(([v, l]) => (
          <Link key={v} href={`/admin?tab=street${v ? `&kind=${v}` : ""}`} className={clsx("chip", (lostTab ? "lost" : "") === v ? "bg-pine text-ivory" : "bg-paper text-ink-700 ring-1 ring-ink/10")}>{l}</Link>
        ))}
      </div>
      {!lostTab && (
        <div className="grid gap-3">
          {reports.map((r) => (
            <div key={r.id} className={clsx("card grid gap-4 p-5 lg:grid-cols-[1.4fr_1fr_auto]", r.status === "new" && "ring-2 ring-clay")}>
              <div className="min-w-0">
                <p className="text-[12px] text-ink-400"><span className="font-mono font-bold text-ink-700">{r.code}</span> · {CITIES[r.city]}{r.district ? `, ${r.district}` : ""} · {dateTime(r.createdAt)}</p>
                <p className="mt-1 text-[16px] font-bold text-pine">{STREET_SPECIES[r.species]}{r.count > 1 ? ` × ${r.count}` : ""} · {r.landmark}</p>
                <p className={clsx("text-[13px]", CONDITION[r.condition]?.urgent ? "font-bold text-clay-700" : "text-ink-700")}>{CONDITION[r.condition]?.label}{r.note ? ` · ${r.note}` : ""}</p>
                {r.photo && (
                  <div className="mt-3 flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={r.photo} alt={`Фото к отметке ${r.code}`} className="h-24 w-32 rounded-xl object-cover ring-1 ring-ink/10" />
                    <p className="text-[12px] text-ink-500">{r.status === "new" ? "Фото от жителя. Сверьте с описанием: после подтверждения его увидят все." : "Фото подтверждено и видно на карте помощи."}</p>
                  </div>
                )}
              </div>
              <div className="text-[13px]">
                {r.contactEnc ? <p>{r.name ?? "Житель"}: {demo && !isDemoCode(r.code) ? DEMO_HIDDEN : revealed?.id === r.id ? <b>{decrypt(r.contactEnc)}</b> : <>{mask(decrypt(r.contactEnc))} <Link href={`/admin?tab=street&reveal=${r.id}`} className="ml-1 inline-flex items-center gap-1 font-semibold text-clay"><Eye className="size-3.5" /> показать</Link></>}</p> : <p className="text-ink-400">Без контакта</p>}
                <p className="mt-1"><span className="chip text-[11px]" style={{ background: `${STREET_STATUS[r.status].color}22`, color: STREET_STATUS[r.status].color }}>{STREET_STATUS[r.status].label}</span>{r.tag && <span className="ml-2 font-mono text-[12px]">бирка {r.tag}</span>}</p>
              </div>
              <form action={setStreetStatus} className="flex flex-wrap items-center gap-2 lg:w-[280px] lg:flex-col lg:items-stretch">
                <input type="hidden" name="id" value={r.id} />
                <div className="flex gap-1.5">
                  <input name="tag" className="field !py-2 !text-[13px]" placeholder="Бирка" defaultValue={r.tag ?? ""} maxLength={20} />
                  <input name="reply" className="field !py-2 !text-[13px]" placeholder="Комментарий" maxLength={300} />
                </div>
                <div className="flex gap-1.5">
                  <select name="status" defaultValue={r.status === "new" ? "confirmed" : r.status} className="field !py-2 !text-[13px]" aria-label="Этап">
                    {Object.entries(STREET_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                  <button className="rounded-full bg-pine px-4 py-2 text-[12.5px] font-bold text-ivory">Сохранить</button>
                </div>
              </form>
            </div>
          ))}
        </div>
      )}
      {lostTab && (
        <div className="grid gap-3">
          <p className="text-[13px] text-ink-500">Объявления публикуются сразу, чтобы не терять первые часы. Модератор скрывает спам и мошеннические объявления.</p>
          {posts.map((x) => (
            <div key={x.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="min-w-0">
                <p className="text-[12px] text-ink-400"><span className="font-mono font-bold text-ink-700">{x.code}</span> · {LOST_KIND[x.kind].label} · {dateTime(x.createdAt)} · ответов: {x._count.responses}</p>
                <Link href={`/lost/${x.id}`} className="mt-1 block text-[16px] font-bold text-pine hover:text-clay">{x.petName ?? LOST_SPECIES[x.species]} · {x.landmark}</Link>
                <p className="line-clamp-1 text-[13px] text-ink-700">{x.features}</p>
              </div>
              <form action={setLostStatus} className="flex gap-1.5">
                <input type="hidden" name="id" value={x.id} />
                <select name="status" defaultValue={x.status} className="field !py-2 !text-[13px]" aria-label="Статус">
                  <option value="active">Активно</option>
                  <option value="resolved">Нашёлся</option>
                  <option value="hidden">Скрыть</option>
                </select>
                <button className="rounded-full bg-pine px-4 py-2 text-[12.5px] font-bold text-ivory">Сохранить</button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

async function Stories() {
  const list = await db.story.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 60 });
  const order = ["moderation", "published", "rejected"];
  list.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  return (
    <div className="grid gap-3">
      <p className="text-[14px] text-ink-500">Присланные людьми истории ждут проверки: свяжитесь с автором и приютом, уберите фамилии и адреса. «История недели» — одна, первая на странице историй.</p>
      {list.map((s) => (
        <div key={s.id} className="card flex flex-wrap items-start justify-between gap-4 p-5">
          <div className="min-w-0 max-w-2xl">
            <p className="flex flex-wrap items-center gap-2 font-bold">{s.title} <Chip tone={s.status === "published" ? "pine" : s.status === "moderation" ? "brass" : "ink"}>{s.status === "published" ? "Опубликована" : s.status === "moderation" ? "Ждёт проверки" : "Отклонена"}</Chip>{s.featured && <Chip tone="dark">История недели</Chip>}</p>
            <p className="mt-1 text-[13px] text-ink-500">{STORY_KIND[s.kind]?.label} · {s.petName} · {s.author} · {dateTime(s.createdAt)}{s.contactEnc && " · есть контакт автора"}</p>
            <p className="mt-2 line-clamp-2 text-[13.5px] text-ink-700">{s.lead}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {s.status !== "published" && <form action={moderateStory}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="decision" value="published" /><button className="btn-dark !px-4 !py-2 !text-[13px]"><Check className="size-4" /> Опубликовать</button></form>}
            {s.status === "published" && <form action={moderateStory}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="decision" value="feature" /><button className="btn-ghost !px-4 !py-2 !text-[13px]">{s.featured ? "Снять с недели" : "История недели"}</button></form>}
            {s.status !== "rejected" && <form action={moderateStory}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="decision" value="rejected" /><button className="btn-ghost !px-4 !py-2 !text-[13px]">Отклонить</button></form>}
            {s.status === "published" && <Link href={`/stories/${s.slug}`} className="btn-ghost !px-4 !py-2 !text-[13px]">Открыть</Link>}
          </div>
        </div>
      ))}
    </div>
  );
}

async function Gifts() {
  const list = await db.wish.findMany({ orderBy: { createdAt: "desc" }, take: 60 });
  const order = ["reserved", "paid", "open", "delivered"];
  list.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  return (
    <div className="grid gap-3">
      <p className="text-[14px] text-ink-500">Партнёр сообщает об оплате — отметьте «Оплачено». Если даритель не оплатил за 48 часов, верните подарок в «Ждёт дарителя».</p>
      {list.map((w) => (
        <div key={w.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 font-bold">{productBySlug(w.product)?.title ?? w.product}{w.size && ` · ${w.size}`} <Chip tone={w.status === "delivered" ? "pine" : w.status === "open" ? "ink" : "clay"}>{WISH_STATUS[w.status]?.label}</Chip></p>
            <p className="mt-1 text-[13px] text-ink-500">{w.shelterSlug}{w.petSlug && ` · ${w.petSlug}`} · {w.code ?? "без дарителя"}{w.donorName && ` · ${w.donorName}`}</p>
          </div>
          <div className="flex gap-2">
            {w.status === "reserved" && <form action={setWishStatus}><input type="hidden" name="id" value={w.id} /><input type="hidden" name="status" value="paid" /><button className="btn-dark !px-4 !py-2 !text-[13px]">Оплачено</button></form>}
            {["reserved", "paid"].includes(w.status) && <form action={setWishStatus}><input type="hidden" name="id" value={w.id} /><input type="hidden" name="status" value="open" /><button className="btn-ghost !px-4 !py-2 !text-[13px]">Снять бронь</button></form>}
          </div>
        </div>
      ))}
    </div>
  );
}
