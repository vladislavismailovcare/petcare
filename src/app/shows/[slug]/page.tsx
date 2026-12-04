import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { createHash } from "node:crypto";
import { ArrowLeft, Ban, CalendarDays, Check, Clock, Gavel, Heart, MapPin, ShieldCheck, Ticket, Trophy, Users } from "lucide-react";
import { db } from "@/lib/db";
import { PetArt } from "@/components/cards";
import { Chip, DemoBadge, Progress } from "@/components/ui";
import { ShowForm } from "@/components/SectionForms";
import { voteShow } from "@/app/sections/actions";
import { CITIES } from "@/lib/catalog";
import { SHOW_SPECIES, SHOW_SYSTEM, showBySlug } from "@/lib/shows";
import { age, money, pct } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = showBySlug((await params).slug);
  return { title: s ? `${s.title} — выставка` : "Выставка", description: s?.lead };
}

const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("ru-RU", { ...o, timeZone: "Asia/Almaty" }).format(d);

export default async function ShowPage({ params }: { params: Promise<{ slug: string }> }) {
  const s = showBySlug((await params).slug);
  if (!s) notFound();
  const isPast = +s.start < Date.now() - 86_400_000;
  const dev = (await cookies()).get("pc_dev")?.value;
  const voter = dev ? createHash("sha256").update(`pc-vote:${dev}`).digest("hex") : null;
  const [booked, pets, votes, mine] = await Promise.all([
    db.booking.count({ where: { kind: "show", target: s.slug, status: { not: "cancelled" } } }),
    s.shelterRing ? db.pet.findMany({ where: { name: { in: s.shelterRing.pets }, shelter: { status: "published" } }, include: { shelter: { select: { name: true, slug: true } } } }) : [],
    db.showVote.groupBy({ by: ["entry"], where: { show: s.slug }, _count: true }),
    voter ? db.showVote.findMany({ where: { show: s.slug, voter }, select: { entry: true } }) : [],
  ]);
  const taken = s.taken + booked;
  const closes = new Date(+s.start - s.deadline * 86_400_000);
  const closed = Date.now() > +closes || taken >= s.capacity;
  const voteBy = Object.fromEntries(votes.map((v) => [v.entry, v._count]));
  const total = votes.reduce((a, v) => a + v._count, 0);
  const voted = new Set(mine.map((m) => m.entry));
  const ring = [...pets].sort((a, b) => (voteBy[b.name] ?? 0) - (voteBy[a.name] ?? 0));
  const end = new Date(+s.start + s.hours * 3_600_000);

  return (
    <div className="container-x pt-8">
      <Link href="/events" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-pine"><ArrowLeft className="size-4" /> Все мероприятия</Link>
      <div className="mt-6 grid gap-12 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="pine">Мероприятие · офлайн</Chip>
            <Chip tone="brass">{SHOW_SYSTEM[s.system].label}</Chip>
            {s.species.map((x) => <Chip key={x}>{SHOW_SPECIES[x]}</Chip>)}
            <Chip>{s.organizer}</Chip>
            <DemoBadge />
          </div>
          <h1 className="font-display mt-5 text-[48px] leading-[0.95] font-semibold text-pine sm:text-[72px]">{s.title}</h1>
          <p className="mt-3 text-[18px] text-clay-700">{s.tagline}</p>
          <p className="mt-6 max-w-3xl text-[16.5px] leading-[1.7] text-ink-700">{s.lead}</p>

          <dl className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              [CalendarDays, "Когда", fmt(s.start, { day: "numeric", month: "long", weekday: "long" }), `${fmt(s.start, { hour: "2-digit", minute: "2-digit" })}–${fmt(end, { hour: "2-digit", minute: "2-digit" })}`],
              [MapPin, "Где", `${CITIES[s.city]}, ${s.address}`, s.venue],
              [Ticket, "Зрителям", s.ticket ? `вход ${money(s.ticket)}` : "вход свободный", s.ticketNote],
            ].map(([I, k, v, sub]) => {
              const Ico = I as typeof Ticket;
              return (
                <div key={String(k)} className="card p-5">
                  <dt className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-500"><Ico className="size-4" /> {String(k)}</dt>
                  <dd className="mt-1.5 text-[15px] font-bold text-pine first-letter:uppercase">{String(v)}</dd>
                  <dd className="mt-1 text-[12.5px] leading-snug text-ink-500">{String(sub)}</dd>
                </div>
              );
            })}
          </dl>

          {/* ринг приютских */}
          {s.shelterRing && ring.length > 0 && (
            <section id="vote" className="mt-14 scroll-mt-24">
              <p className="eyebrow text-clay-700">{s.shelterRing.title} · {total} голосов</p>
              <h2 className="font-display mt-2 text-[36px] leading-tight font-semibold text-pine sm:text-[44px]">За кого болеете?</h2>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-700">{s.shelterRing.text} Один голос с устройства за каждого участника.</p>
              <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3">
                {ring.map((p, i) => {
                  const v = voteBy[p.name] ?? 0;
                  const home = p.status === "adopted";
                  return (
                    <div key={p.id} className="flex flex-col">
                      <Link href={`/pets/${p.slug}`} className="group relative block">
                        <div className="transition duration-700 group-hover:-translate-y-1"><PetArt pet={p} bandana={home ? "#1f3d33" : "#c2603a"} /></div>
                        {i === 0 && v > 0 && <span className="absolute top-3 left-1/2 -translate-x-1/2 chip bg-brass text-paper shadow-soft"><Trophy className="size-3.5" /> лидер</span>}
                        {home && <span className="absolute top-3 left-1/2 -translate-x-1/2 chip bg-pine text-ivory shadow-soft whitespace-nowrap">Уже дома</span>}
                      </Link>
                      <p className="font-display mt-3 text-[26px] leading-none font-semibold text-pine">{p.name}</p>
                      <p className="mt-1 text-[12.5px] text-ink-500">{age(p.ageMonths)} · {p.shelter.name}</p>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/[0.07]"><div className="h-full rounded-full bg-clay" style={{ width: `${Math.max(3, pct(v, Math.max(total, 1)))}%` }} /></div>
                      {!home && !isPast && (
                        <form action={voteShow} className="mt-3">
                          <input type="hidden" name="show" value={s.slug} />
                          <input type="hidden" name="entry" value={p.name} />
                          <button disabled={voted.has(p.name)} className={`inline-flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-[13px] font-semibold ring-1 transition ${voted.has(p.name) ? "bg-clay-50 text-clay-700 ring-clay-200" : "text-ink-700 ring-ink/15 hover:ring-clay hover:text-clay-700"}`}>
                            <Heart className={`size-4 ${voted.has(p.name) ? "fill-current" : ""}`} /> {voted.has(p.name) ? `Ваш голос · ${v}` : `Болею · ${v}`}
                          </button>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
              {s.shelterStand && <p className="mt-8 rounded-3xl bg-ivory p-5 text-[14px] leading-relaxed text-ink-700 ring-1 ring-ink/5"><b className="text-pine">На стенде приютов:</b> {s.shelterStand}</p>}
            </section>
          )}

          {/* итоги прошедшей */}
          {s.past && (
            <section className="mt-14 rounded-4xl bg-pine p-8 text-ivory">
              <p className="eyebrow text-brass-300">Итоги</p>
              <p className="font-display mt-2 text-[40px] leading-tight font-semibold">{s.past.adoptedAfter} из {s.past.ringOf} нашли дом за месяц</p>
              <ul className="mt-6 grid gap-3">{s.past.winners.map(([n, t]) => <li key={n} className="rounded-2xl bg-ivory/[0.07] p-4 text-[14.5px]"><b className="text-brass-300">{n}.</b> {t}</li>)}</ul>
            </section>
          )}

          {/* классы */}
          <section className="mt-14">
            <h2 className="font-display text-[34px] font-semibold text-pine">Классы и взносы</h2>
            <div className="card mt-5 overflow-hidden">
              {s.classes.map((c) => (
                <div key={c.name} className="flex items-center justify-between gap-4 border-b border-ink/5 px-6 py-4 last:border-0">
                  <span><b className="text-[15px] text-ink">{c.name}</b><span className="block text-[13px] text-ink-500">{c.who}</span></span>
                  <b className="shrink-0 text-[15px] text-pine">{c.fee ? money(c.fee) : "бесплатно"}</b>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[13px] text-ink-500">{SHOW_SYSTEM[s.system].text}</p>
          </section>

          <section className="mt-14 grid gap-5 md:grid-cols-2">
            <div className="card p-6">
              <p className="flex items-center gap-2 font-bold text-pine"><Clock className="size-5" /> Расписание</p>
              <ol className="mt-4 space-y-3">{s.schedule.map(([t, x]) => <li key={t + x} className="flex gap-4 text-[14px]"><b className="w-12 shrink-0 text-clay-700">{t}</b><span className="text-ink-700">{x}</span></li>)}</ol>
            </div>
            <div className="card p-6">
              <p className="flex items-center gap-2 font-bold text-pine"><Gavel className="size-5" /> Судьи</p>
              <ul className="mt-4 space-y-4">{s.judges.map((j) => <li key={j.name}><b className="text-[14.5px] text-ink">{j.name}</b><span className="block text-[12.5px] text-ink-500">{[j.from, j.system].filter(Boolean).join(" · ")}</span><span className="block text-[13px] text-ink-700">{j.note}</span></li>)}</ul>
              {s.nominations && <><p className="mt-6 text-[12px] font-bold tracking-wider text-ink-500 uppercase">Номинации</p><div className="mt-2 flex flex-wrap gap-1.5">{s.nominations.map((n) => <Chip key={n} tone="brass">{n}</Chip>)}</div></>}
            </div>
          </section>

          <section className="mt-5 grid gap-5 md:grid-cols-2">
            <div className="rounded-4xl bg-brass-50 p-6 ring-1 ring-brass-100">
              <p className="flex items-center gap-2 font-bold text-brass-700"><ShieldCheck className="size-5" /> Ветконтроль на входе</p>
              <ul className="mt-4 space-y-2.5 text-[14px] leading-relaxed text-ink-700">{s.vet.map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brass-700" />{x}</li>)}</ul>
            </div>
            <div className="rounded-4xl bg-clay-50 p-6 ring-1 ring-clay-100">
              <p className="flex items-center gap-2 font-bold text-clay-700"><Ban className="size-5" /> Благополучие животных</p>
              <ul className="mt-4 space-y-2.5 text-[14px] leading-relaxed text-ink-700">{s.welfare.map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-clay-700" />{x}</li>)}</ul>
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6 sm:p-7">
            <p className="eyebrow text-pine-600">{isPast ? "Выставка прошла" : "Участие со своим питомцем"}</p>
            {!isPast && <p className="font-display mt-1 text-[30px] leading-tight font-semibold text-pine">Записать питомца</p>}
            <div className="mt-4">
              <Progress value={taken} goal={s.capacity} tone="pine" />
              <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-ink-500"><Users className="size-3.5" /> Участников {taken} из {s.capacity}{!isPast && <> · запись до {fmt(closes, { day: "numeric", month: "long" })}</>}</p>
            </div>
            <div className="mt-5">{isPast ? <Link href="/shows" className="btn-dark w-full">Ближайшие выставки</Link> : <ShowForm show={s.slug} classes={s.classes} species={s.species} closed={closed} />}</div>
          </div>
          <p className="mt-4 px-2 text-[12.5px] leading-relaxed text-ink-500">Животных из приютов на ринг записывают их кураторы через кабинет приюта. Зрителям регистрация не нужна.</p>
        </aside>
      </div>
    </div>
  );
}
