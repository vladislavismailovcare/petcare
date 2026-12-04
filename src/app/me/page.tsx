import type { Metadata } from "next";
import Link from "next/link";
import { BOOKING_KIND, BOOKING_STATUS, SERVICES } from "@/lib/vets";
import { eventBySlug, jobBySlug } from "@/lib/events";
import { redirect } from "next/navigation";
import { ArrowUpRight, Bell, HandHeart, Store, Heart, LogOut, MonitorSmartphone, PawPrint, Receipt, ShieldCheck, Users, Stethoscope, CalendarDays, Briefcase, MapPin, Sparkles } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/actions";
import { endOtherSessions, endSession, markAllRead, toggleFavorite } from "./actions";
import { SUPPLY_STATUS, supplierBySlug } from "@/lib/suppliers";
import { PetCard } from "@/components/cards";
import { ClaimCodes } from "@/components/ClaimCodes";
import { DeleteAccountForm, PasswordForm, ProfileForm } from "@/components/forms";
import { Chip, Empty } from "@/components/ui";
import { APPLICATION_STATUS, CITIES, PET_STATUS, REQUEST_STATUS } from "@/lib/catalog";
import { dateTime, money, num, plural, since } from "@/lib/format";
import { homeFor } from "@/lib/roles";
import { kindness, LEVELS } from "@/lib/kindness";
import { CONDITION, STREET_SPECIES, STREET_STATUS } from "@/lib/street";

export const metadata: Metadata = { title: "Личный кабинет" };
export const dynamic = "force-dynamic";

const PLEDGE_STATUS: Record<string, string> = { promised: "Обещано", received: "Приют получил", cancelled: "Отменено" };
const SIGNUP_STATUS: Record<string, string> = { new: "Ждёт подтверждения", confirmed: "Подтверждено", done: "Выполнено", cancelled: "Отменено" };

export default async function MePage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const u = await requireUser("/me");
  if (u.role !== "member") redirect(homeFor(u.role));
  const { welcome } = await searchParams;
  const [user, apps, pledges, donations, signups, favs, sessions, events, bookings, street, lost, notes, supplyPays] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: u.id } }),
    db.application.findMany({ where: { userId: u.id }, include: { pet: { include: { shelter: true } } }, orderBy: { createdAt: "desc" } }),
    db.pledge.findMany({ where: { userId: u.id }, include: { request: { include: { shelter: true } } }, orderBy: { createdAt: "desc" } }),
    db.donation.findMany({ where: { userId: u.id, status: { in: ["confirmed", "pending"] } }, include: { fundraiser: { include: { shelter: true } } }, orderBy: { createdAt: "desc" } }),
    db.signup.findMany({ where: { userId: u.id }, include: { opportunity: { include: { shelter: true } } }, orderBy: { createdAt: "desc" } }),
    db.favorite.findMany({ where: { userId: u.id }, include: { pet: { include: { shelter: true } } }, orderBy: { createdAt: "desc" } }),
    db.session.findMany({ where: { userId: u.id, expiresAt: { gt: new Date() } }, orderBy: { lastSeenAt: "desc" } }),
    db.auditLog.findMany({ where: { userId: u.id, kind: { in: ["auth", "security", "account"] } }, orderBy: { createdAt: "desc" }, take: 8 }),
    db.booking.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" } }),
    db.streetReport.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" } }),
    db.lostPost.findMany({ where: { userId: u.id }, select: { kind: true } }),
    db.notification.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, take: 12 }),
    db.supplierPay.findMany({ where: { userId: u.id }, include: { request: { include: { shelter: true } } }, orderBy: { createdAt: "desc" } }),
  ]);
  const unread = notes.filter((n) => !n.readAt).length;
  const clinicNames = Object.fromEntries((await db.clinic.findMany({ where: { slug: { in: bookings.filter((b) => b.kind === "vet").map((b) => b.target) } }, select: { slug: true, name: true } })).map((c) => [c.slug, c.name]));
  const confirmedDonations = donations.filter((d) => d.status === "confirmed");
  const donated = confirmedDonations.reduce((a, d) => a + d.amount, 0);
  const actions = apps.length + pledges.length + supplyPays.length + donations.length + signups.length + bookings.length + street.length;
  const k = kindness({ apps, pledges, donations: confirmedDonations, signups, street, lost, bookings });

  return (
    <div className="container-x pt-10 pb-6">
      <ClaimCodes />
      {welcome && (
        <div className="animate-rise mb-8 rounded-3xl bg-pine p-6 text-ivory sm:p-8">
          <p className="font-display text-[34px] leading-tight font-semibold">Добро пожаловать, {user.name.split(" ")[0]}!</p>
          <p className="mt-2 max-w-2xl text-[14.5px] text-ivory/75">Теперь всё, что вы делаете на Pet Care, собирается здесь. Номера, полученные на этом устройстве раньше, мы привязали автоматически.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/pets" className="btn-light !py-2.5">Посмотреть питомцев</Link>
            <Link href="/help" className="btn-ghost !py-2.5 !text-ivory ring-ivory/30">Закрыть нужду приюта</Link>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-clay">Личный кабинет · {CITIES[user.city ?? ""] ?? "город не указан"}</p>
          <h1 className="font-display mt-2 text-[52px] leading-none font-semibold text-pine">{user.name}</h1>
          <p className="mt-2 text-[13.5px] text-ink-500">{user.email} · с нами {since(user.createdAt)}</p>
        </div>
        <form action={logout}><button className="btn-ghost !py-2.5"><LogOut className="size-4" /> Выйти</button></form>
      </div>

      {/* ——— Уведомления о статусах ——— */}
      <section id="notifications" className="mt-8 scroll-mt-32 rounded-4xl bg-paper p-6 ring-1 ring-ink/5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2.5 font-display text-[30px] leading-none font-semibold text-pine">
            <Bell className="size-6 text-clay" /> Уведомления
            {unread > 0 && <span className="rounded-full bg-clay px-2.5 py-0.5 font-sans text-[13px] font-bold text-ivory">{unread} новых</span>}
          </h2>
          {unread > 0 && <form action={markAllRead}><button className="btn-ghost !py-2 !text-[13px]">Отметить прочитанными</button></form>}
        </div>
        {notes.length === 0 ? (
          <p className="mt-4 max-w-2xl text-[14px] text-ink-500">Здесь появится, когда приют ответит на анкету, получит вашу помощь, подтвердит перевод или приложит чек ОФД. Не нужно проверять номера вручную.</p>
        ) : (
          <ul className="mt-5 grid gap-2.5 lg:grid-cols-2">
            {notes.map((n) => {
              const body = (
                <>
                  <span className="flex items-start justify-between gap-3">
                    <b className="text-[14.5px] text-ink">{n.title}</b>
                    <span className="shrink-0 text-[11.5px] text-ink-400">{dateTime(n.createdAt)}</span>
                  </span>
                  <span className="mt-1 block text-[13px] leading-relaxed text-ink-500">{n.text}</span>
                </>
              );
              const cls = `block rounded-2xl p-4 ring-1 transition ${n.readAt ? "bg-ivory/60 ring-ink/5" : "bg-linen/70 ring-clay/30"}`;
              return <li key={n.id}>{n.href ? <Link href={n.href} className={`${cls} hover:ring-clay/50`}>{body}</Link> : <div className={cls}>{body}</div>}</li>;
            })}
          </ul>
        )}
      </section>

      {/* ——— Уровень помощи и доброты ——— */}
      <section id="kindness" className="mt-8 grid gap-4 overflow-hidden rounded-4xl bg-pine p-6 text-ivory sm:p-8 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="eyebrow flex items-center gap-2 text-brass-300"><Sparkles className="size-4" /> Уровень помощи и доброты</p>
          <div className="mt-4 flex items-end gap-4">
            <span className="font-display text-[88px] leading-[0.8] font-semibold text-brass-300">{k.index + 1}</span>
            <div>
              <p className="font-display text-[38px] leading-none font-semibold">{k.level.name}</p>
              <p className="mt-1.5 text-[13.5px] text-ivory/70">{num(k.points)} {plural(k.points, "балл", "балла", "баллов")} доброты · {k.level.text}</p>
            </div>
          </div>
          <div className="mt-6">
            <div className="h-3 rounded-full bg-ivory/10"><div className="h-3 rounded-full bg-brass-300" style={{ width: `${Math.max(4, k.progress)}%` }} /></div>
            <p className="mt-2 text-[12.5px] text-ivory/70">{k.next ? <>До уровня «{k.next.name}»: {num(k.toNext)} {plural(k.toNext, "балл", "балла", "баллов")}</> : "Максимальный уровень"}</p>
          </div>
          <ol className="mt-6 flex flex-wrap gap-1.5">
            {LEVELS.map((l, i) => (
              <li key={l.name} className={i <= k.index ? "chip bg-brass-300 text-pine" : "chip bg-ivory/10 text-ivory/50"}>{i + 1}. {l.name}</li>
            ))}
          </ol>
        </div>
        <div className="rounded-3xl bg-ivory/[0.06] p-5 ring-1 ring-ivory/10">
          <p className="text-[13px] font-bold text-ivory">Из чего сложился уровень</p>
          <ul className="mt-3 grid gap-2 text-[13.5px]">
            {k.parts.map((p) => (
              <li key={p.label} className="flex items-center justify-between gap-3 border-b border-ivory/10 pb-2 last:border-0"><span className="text-ivory/80">{p.label}</span><b className="text-brass-300">+{p.pts}</b></li>
            ))}
            {!k.parts.length && <li className="text-ivory/60">Пока нет дел. Закройте первую нужду приюта или отметьте животное на карте помощи.</li>}
          </ul>
          <p className="mt-4 text-[12px] leading-relaxed text-ivory/55">Считаются только подтверждённые дела: приют отметил, что получил помощь, модератор проверил отметку на карте. Уровень видите вы и приюты, которым вы помогаете.</p>
        </div>
      </section>

      <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          [num(actions), plural(actions, "дело на платформе", "дела на платформе", "дел на платформе"), HandHeart],
          [money(donated), "пожертвовано напрямую приютам", Receipt],
          [num(favs.length), "в избранном", Heart],
          [num(sessions.length), plural(sessions.length, "активное устройство", "активных устройства", "активных устройств"), MonitorSmartphone],
        ].map(([v, l, I]) => {
          const Ico = I as typeof Heart;
          return (
            <div key={String(l)} className="card p-5">
              <Ico className="size-5 text-clay" />
              <dt className="font-display mt-3 text-[34px] leading-none font-semibold text-pine">{v as string}</dt>
              <dd className="mt-1 text-[12.5px] text-ink-500">{l as string}</dd>
            </div>
          );
        })}
      </dl>

      <nav className="no-scrollbar sticky top-[72px] z-10 -mx-1 mt-10 flex gap-1 overflow-x-auto bg-ivory/90 px-1 py-2 backdrop-blur">
        {[["#help", "Моя помощь"], ["#favorites", "Избранное"], ["#profile", "Профиль"], ["#security", "Безопасность"]].map(([h, l]) => (
          <a key={h} href={h} className="chip bg-paper whitespace-nowrap text-ink-700 ring-1 ring-ink/10 hover:ring-clay">{l}</a>
        ))}
      </nav>

      {/* ——— Моя помощь ——— */}
      <section id="help" className="scroll-mt-32 pt-8">
        <h2 className="font-display text-[38px] leading-none font-semibold text-pine">Моя помощь</h2>
        {actions === 0 ? (
          <div className="mt-6"><Empty title="Пока пусто" text="Анкеты, обещания помощи, пожертвования и записи появятся здесь, как только вы что-то сделаете на платформе.">
            <Link href="/help" className="btn-primary">Найти, чем помочь</Link>
          </Empty></div>
        ) : (
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {apps.map((a) => {
              const st = APPLICATION_STATUS[a.status];
              return (
                <Row key={a.id} icon={<PawPrint className="size-4" />} kind="Анкета на усыновление" code={a.code} title={a.pet.name} href={`/pets/${a.pet.slug}`} meta={`${a.pet.shelter.name} · ${dateTime(a.createdAt)}`}>
                  <Chip tone={st.step < 0 ? "clay" : st.step >= 3 ? "pine" : "brass"}>{st.label}</Chip>
                  {a.note && <p className="mt-2 text-[13px] text-ink-700"><b>Куратор:</b> {a.note}</p>}
                </Row>
              );
            })}
            {pledges.map((p) => (
              <Row key={p.id} icon={<HandHeart className="size-4" />} kind="Закрываю нужду" code={p.code} title={p.request.title} href={`/help/${p.requestId}`} meta={`${p.request.shelter.name} · ${p.amount} ${p.request.unit}`}>
                <Chip tone={p.status === "received" ? "pine" : p.status === "cancelled" ? "clay" : "brass"}>{PLEDGE_STATUS[p.status]}</Chip>
                <span className="ml-2 text-[12.5px] text-ink-400">запрос: {REQUEST_STATUS[p.request.status]?.label.toLowerCase()}</span>
              </Row>
            ))}
            {supplyPays.map((p) => {
              const st = SUPPLY_STATUS[p.status] ?? SUPPLY_STATUS.ordered;
              return (
                <Row key={p.id} icon={<Store className="size-4" />} kind={`Оплата поставщику · ${money(p.amount)}`} code={p.code} title={p.request.title} href={`/track?code=${p.code}`} meta={`${p.request.shelter.name} · ${p.qty} ${p.request.unit} · ${supplierBySlug(p.supplier)?.name ?? p.supplier}`}>
                  <Chip tone={p.status === "delivered" ? "pine" : p.status === "cancelled" ? "clay" : "brass"}>{st.label}</Chip>
                  {p.ofd && <span className="ml-2 font-mono text-[12px] text-ink-500">чек ОФД: {p.ofd}</span>}
                </Row>
              );
            })}
            {donations.map((d) => (
              <Row key={d.id} icon={<Receipt className="size-4" />} kind={`Пожертвование · ${money(d.amount)}`} code={d.code} title={d.fundraiser.title} href={`/donate/${d.fundraiser.slug}`} meta={`${d.fundraiser.shelter.name} · ${dateTime(d.createdAt)}`}>
                {d.status === "pending" ? <Chip tone="brass">Приют сверяет перевод</Chip> : <Chip tone={d.fundraiser.status === "reported" ? "pine" : "brass"}>{d.fundraiser.status === "reported" ? "Отчёт с чеками опубликован" : d.fundraiser.status === "done" ? "Цель собрана, ждём отчёт" : "Сбор идёт"}</Chip>}
              </Row>
            ))}
            {signups.map((s) => (
              <Row key={s.id} icon={<Users className="size-4" />} kind="Волонтёрская задача" code={s.code} title={s.opportunity.title} href="/volunteer" meta={`${s.opportunity.shelter.name} · ${dateTime(s.createdAt)}`}>
                <Chip tone={s.status === "confirmed" || s.status === "done" ? "pine" : "brass"}>{SIGNUP_STATUS[s.status]}</Chip>
              </Row>
            ))}
            {street.map((r) => {
              const st = STREET_STATUS[r.status] ?? STREET_STATUS.new;
              return (
                <Row key={r.id} icon={<MapPin className="size-4" />} kind="Отметка на карте помощи" code={r.code} title={`${STREET_SPECIES[r.species]}${r.count > 1 ? ` × ${r.count}` : ""} · ${r.landmark}`} href={`/street?city=${r.city}`} meta={`${CONDITION[r.condition]?.label ?? ""} · ${dateTime(r.createdAt)}`}>
                  <div className="flex items-center gap-3">
                    {r.photo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.photo} alt="Фото с места" className="h-12 w-16 rounded-lg object-cover" />
                    )}
                    <span className="chip text-[11px]" style={{ background: `${st.color}22`, color: st.color }}>{st.label}</span>
                  </div>
                  {r.reply && <p className="mt-2 text-[13px] text-ink-700"><b>Модератор:</b> {r.reply}</p>}
                </Row>
              );
            })}
            {bookings.map((b) => {
              const st = BOOKING_STATUS[b.status] ?? BOOKING_STATUS.new;
              const ev = b.kind === "event" ? eventBySlug(b.target) : undefined;
              const jb = b.kind === "job" ? jobBySlug(b.target) : undefined;
              const title = b.kind === "vet" ? clinicNames[b.target] ?? "Клиника" : ev?.title ?? jb?.title ?? b.target;
              const href = b.kind === "vet" ? `/vets/${b.target}` : b.kind === "event" ? `/events/${b.target}` : `/jobs/${b.target}`;
              const meta = b.kind === "vet" ? `${b.petName} · ${SERVICES[b.service ?? ""]?.label ?? "приём"} · ${b.date ? dateTime(b.date) : ""}` : b.kind === "event" ? `${ev ? dateTime(ev.start) : ""} · ${b.people} чел.` : `${jb?.org ?? ""} · ${dateTime(b.createdAt)}`;
              return (
                <Row key={b.id} icon={b.kind === "vet" ? <Stethoscope className="size-4" /> : b.kind === "event" ? <CalendarDays className="size-4" /> : <Briefcase className="size-4" />} kind={BOOKING_KIND[b.kind]?.label ?? "Запись"} code={b.code} title={title} href={href} meta={meta}>
                  <Chip tone={st.step < 0 ? "clay" : st.step >= 1 ? "pine" : "brass"}>{st.label}</Chip>
                  {b.reply && <p className="mt-2 text-[13px] text-ink-700"><b>Ответ:</b> {b.reply}</p>}
                </Row>
              );
            })}
          </div>
        )}
      </section>

      {/* ——— Избранное ——— */}
      <section id="favorites" className="scroll-mt-32 pt-16">
        <h2 className="font-display text-[38px] leading-none font-semibold text-pine">Избранное</h2>
        {favs.length === 0 ? (
          <div className="mt-6"><Empty title="Здесь будут питомцы, которых вы отметили сердцем" text="Нажмите «В избранное» на странице питомца, чтобы следить за его статусом."><Link href="/pets" className="btn-primary">К питомцам</Link></Empty></div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
            {favs.map((f) => (
              <div key={f.id}>
                <PetCard pet={f.pet} shelter={f.pet.shelter} />
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-[12px] text-ink-400">{PET_STATUS[f.pet.status].label}</span>
                  <form action={toggleFavorite}><input type="hidden" name="petId" value={f.petId} /><input type="hidden" name="back" value="/me" /><button className="text-[12.5px] font-semibold text-ink-400 hover:text-clay">Убрать</button></form>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ——— Профиль и безопасность ——— */}
      <div className="grid gap-6 pt-16 lg:grid-cols-2">
        <section id="profile" className="card scroll-mt-32 p-7">
          <h2 className="font-display text-[32px] leading-none font-semibold text-pine">Профиль</h2>
          <p className="mt-2 mb-6 text-[13px] text-ink-500">Имя видят только приюты, которым вы помогаете. E-mail не показывается никому.</p>
          <ProfileForm name={user.name} city={user.city} />
        </section>
        <section className="card p-7">
          <h2 className="font-display text-[32px] leading-none font-semibold text-pine">Пароль</h2>
          <p className="mt-2 mb-6 text-[13px] text-ink-500">Последняя смена: {dateTime(user.passwordAt)}</p>
          <PasswordForm />
        </section>
      </div>

      <section id="security" className="card mt-6 scroll-mt-32 p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display flex items-center gap-2 text-[32px] leading-none font-semibold text-pine"><ShieldCheck className="size-7 text-brass" /> Безопасность</h2>
            <p className="mt-2 text-[13px] text-ink-500">Если видите незнакомое устройство, завершите его сеанс и смените пароль.</p>
          </div>
          {sessions.length > 1 && <form action={endOtherSessions}><button className="btn-ghost !py-2.5 !text-[13px]">Выйти на всех других устройствах</button></form>}
        </div>
        <ul className="mt-6 divide-y divide-ink/5">
          {sessions.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <span className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-2xl bg-linen text-pine"><MonitorSmartphone className="size-5" /></span>
                <span>
                  <b className="text-[14px]">{s.device ?? "Устройство"}</b> {s.id === u.sessionId && <Chip tone="pine" className="ml-1 !text-[11px]">это устройство</Chip>}
                  <span className="block text-[12.5px] text-ink-400">вход {dateTime(s.createdAt)} · активность {dateTime(s.lastSeenAt)} · {s.ipMask ?? "адрес скрыт"}</span>
                </span>
              </span>
              {s.id !== u.sessionId && <form action={endSession}><input type="hidden" name="id" value={s.id} /><button className="text-[13px] font-semibold text-clay hover:text-clay-700">Завершить</button></form>}
            </li>
          ))}
        </ul>
        {events.length > 0 && (
          <>
            <p className="eyebrow mt-8 text-ink-400">Последние события аккаунта</p>
            <ul className="mt-3 grid gap-1.5 text-[13px]">
              {events.map((e) => (
                <li key={e.id} className="flex flex-wrap justify-between gap-2 text-ink-700">
                  <span>{e.action}{e.target && <span className="text-ink-400"> · {e.target}</span>}</span>
                  <span className="text-ink-400">{dateTime(e.createdAt)} · {e.ipMask}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="mt-8 border-t border-ink/5 pt-6"><DeleteAccountForm /></div>
      </section>
    </div>
  );
}

function Row({ icon, kind, code, title, href, meta, children }: { icon: React.ReactNode; kind: string; code: string; title: string; href: string; meta: string; children: React.ReactNode }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between gap-2 text-[12.5px] font-semibold text-ink-500">
        <span className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-full bg-linen text-pine">{icon}</span>{kind}</span>
        <Link href={`/track?code=${code}`} className="font-mono text-[12px] text-ink-400 hover:text-clay">{code}</Link>
      </div>
      <Link href={href} className="mt-3 flex items-start justify-between gap-2 text-[17px] leading-snug font-bold text-ink hover:text-clay">{title} <ArrowUpRight className="mt-1 size-4 shrink-0" /></Link>
      <p className="mt-1 text-[12.5px] text-ink-500">{meta}</p>
      <div className="mt-3">{children}</div>
    </div>
  );
}
