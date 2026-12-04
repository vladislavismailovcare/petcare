import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Ban, Heart, HeartPulse, MapPin, Stethoscope, Ticket, Trophy, Users } from "lucide-react";
import { db } from "@/lib/db";
import { PageHero } from "@/components/FilterBar";
import { PetArt } from "@/components/cards";
import { Chip, DemoBadge, Progress, SectionHead } from "@/components/ui";
import { CITIES } from "@/lib/catalog";
import { SHOW_PREP, SHOW_SPECIES, SHOW_SYSTEM, STRESS_SIGNS, pastShows, upcomingShows } from "@/lib/shows";
import { money, pct } from "@/lib/format";

export const metadata: Metadata = { title: "Выставки питомцев", description: "Выставки кошек и собак, где есть ринг для беспородных и приютских животных: запись участников, голосование зрителей, правила ветконтроля и подготовка." };
export const dynamic = "force-dynamic";

const dm = (d: Date) => ({
  d: new Intl.DateTimeFormat("ru-RU", { day: "numeric", timeZone: "Asia/Almaty" }).format(d),
  m: new Intl.DateTimeFormat("ru-RU", { month: "short", timeZone: "Asia/Almaty" }).format(d).replace(".", ""),
  w: new Intl.DateTimeFormat("ru-RU", { weekday: "long", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Almaty" }).format(d),
});

export default async function ShowsPage() {
  const list = upcomingShows();
  const past = pastShows();
  const names = [...new Set(list.flatMap((s) => s.shelterRing?.pets ?? []))];
  const [pets, booked, votes] = await Promise.all([
    db.pet.findMany({ where: { name: { in: names }, shelter: { status: "published" } }, select: { name: true, species: true, coat: true, number: true, photoUrl: true, slug: true, status: true } }),
    db.booking.groupBy({ by: ["target"], where: { kind: "show", status: { not: "cancelled" } }, _count: true }),
    db.showVote.groupBy({ by: ["show"], _count: true }),
  ]);
  const petBy = Object.fromEntries(pets.map((p) => [p.name, p]));
  const bookedBy = Object.fromEntries(booked.map((b) => [b.target, b._count]));
  const votesBy = Object.fromEntries(votes.map((v) => [v.show, v._count]));
  const last = past[0]?.past;

  return (
    <>
      <PageHero
        eyebrow="Мероприятия · выставки питомцев"
        title={<>Выставки вживую, где можно <span className="italic font-medium text-clay">болеть за питомца</span></>}
        text="Это офлайн-мероприятия: площадка, ринг, судьи и зрители. Животные из приютов выходят на «Ринг приютских», а вы голосуете за конкретного питомца — на сайте заранее или на месте по QR. Сейчас здесь демо-мероприятия с меткой «Пример»."
        aside={
          last && (
            <div className="rounded-4xl bg-pine p-7 text-ivory">
              <p className="eyebrow text-brass-300">После прошлого ринга приютских</p>
              <p className="font-display mt-3 text-[64px] leading-none font-semibold">{last.adoptedAfter} <span className="text-[28px] text-ivory/70">из {last.ringOf}</span></p>
              <p className="mt-2 text-[14px] leading-relaxed text-ivory/75">участников нашли дом в течение месяца. Выставка — самый короткий путь от «просто посмотреть» до анкеты.</p>
              <Link href={`/shows/${past[0].slug}`} className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-bold text-brass-300">Итоги выставки <ArrowRight className="size-4" /></Link>
            </div>
          )
        }
      />

      <section className="container-x">
        <div className="grid gap-6">
          {list.map((s) => {
            const t = dm(s.start);
            const taken = s.taken + (bookedBy[s.slug] ?? 0);
            const ring = (s.shelterRing?.pets ?? []).map((n) => petBy[n]).filter(Boolean).slice(0, 5);
            return (
              <Link key={s.slug} href={`/shows/${s.slug}${s.shelterRing ? "#vote" : ""}`} className="card group grid gap-6 p-6 transition duration-500 hover:-translate-y-1 hover:shadow-lift sm:p-8 lg:grid-cols-[96px_1fr_300px] lg:items-center">
                <div className="flex h-28 w-24 flex-col items-center justify-center rounded-t-full rounded-b-3xl bg-pine text-ivory">
                  <span className="font-display text-[44px] leading-none font-semibold">{t.d}</span>
                  <span className="text-[12px] font-bold tracking-wider text-brass-300 uppercase">{t.m}</span>
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Chip tone="brass">{SHOW_SYSTEM[s.system].label}</Chip>
                    {s.species.map((x) => <Chip key={x}>{SHOW_SPECIES[x]}</Chip>)}
                    {s.shelterRing && <Chip tone="clay">{s.shelterRing.title}</Chip>}
                    <DemoBadge />
                  </div>
                  <h2 className="font-display mt-4 text-[34px] leading-[1.02] font-semibold text-pine sm:text-[40px]">{s.title}</h2>
                  <p className="mt-2 text-[15px] text-ink-700">{s.tagline}</p>
                  <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[13.5px] text-ink-500">
                    <span className="flex items-center gap-1.5"><MapPin className="size-4" /> {CITIES[s.city]}, {s.venue}</span>
                    <span className="flex items-center gap-1.5 first-letter:uppercase"><Ticket className="size-4" /> {s.ticket ? `вход ${money(s.ticket)}` : "вход свободный"} · {t.w}</span>
                  </p>
                </div>
                <div className="rounded-3xl bg-ivory p-5">
                  {ring.length > 0 && (
                    <>
                      <div className="flex -space-x-3">
                        {ring.map((p) => <div key={p.number} className="w-12 shrink-0"><PetArt pet={p} /></div>)}
                      </div>
                      <p className="mt-3 text-[12.5px] leading-snug text-ink-700"><b>{ring.map((p) => p.name).join(", ")}</b> и другие на ринге · {votesBy[s.slug] ?? 0} голосов</p>
                      <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-clay px-3.5 py-2 text-[12.5px] font-bold text-paper"><Heart className="size-3.5" /> Голосовать за питомца</span>
                    </>
                  )}
                  <Progress value={taken} goal={s.capacity} tone="pine" className="mt-4" />
                  <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-ink-500"><Users className="size-3.5" /> Участников {taken} из {s.capacity} · запись до {new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", timeZone: "Asia/Almaty" }).format(new Date(+s.start - s.deadline * 86_400_000))}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* принципы */}
      <section className="container-x mt-20">
        <SectionHead eyebrow="Правила Pet Care для выставок" title={<>Публикуем только выставки, <span className="italic font-medium text-clay">где животным хорошо</span></>} text="Организатор подписывает эти условия, модератор проверяет их на месте. Нарушение — выставка снимается с платформы." />
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [Ban, "Продажа животных запрещена", "Ни щенков, ни котят на площадке. Животные из приютов уезжают домой только после анкеты и встречи, а не в день выставки."],
            [Trophy, "Ринг для беспородных и приютских", "У каждой выставки есть класс для метисов или ринг приютских. Беспородная кошка может стать «Лучшей домашней»."],
            [HeartPulse, "Ветконтроль и благополучие", "Прививки и обработка — до входа. Тихая зона, вода, тень. Животное в стрессе снимают с ринга, взнос возвращают."],
          ].map(([I, t, d]) => {
            const Ico = I as typeof Ban;
            return (
              <div key={String(t)} className="card p-7">
                <span className="grid size-12 place-items-center rounded-2xl bg-pine text-brass-300"><Ico className="size-6" /></span>
                <p className="font-display mt-5 text-[26px] leading-tight font-semibold text-pine">{String(t)}</p>
                <p className="mt-2 text-[14.5px] leading-relaxed text-ink-700">{String(d)}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* как подготовиться */}
      <section className="container-x mt-20">
        <SectionHead eyebrow="Первый раз на выставке" title="Как подготовить питомца" text="Чек-лист от решения до финала. Главное — не титул, а спокойный питомец, которому было интересно, а не страшно." />
        <ol className="grid gap-4 md:grid-cols-4">
          {SHOW_PREP.map((p, i) => (
            <li key={p.when} className="card p-6">
              <p className="eyebrow text-clay-700">{p.when}</p>
              <p className="font-display mt-2 text-[24px] leading-tight font-semibold text-pine"><span className="mr-2 text-brass">{i + 1}</span>{p.title}</p>
              <ul className="mt-4 space-y-2.5 text-[13.5px] leading-relaxed text-ink-700">{p.items.map((x) => <li key={x} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-clay" />{x}</li>)}</ul>
            </li>
          ))}
        </ol>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {(["dog", "cat"] as const).map((k) => (
            <div key={k} className="rounded-4xl bg-clay-50 p-6 ring-1 ring-clay-100">
              <p className="flex items-center gap-2 font-bold text-clay-700"><Stethoscope className="size-5" /> Когда пора уйти с ринга: {k === "dog" ? "собака" : "кошка"}</p>
              <ul className="mt-3 grid gap-2 text-[14px] text-ink-700 sm:grid-cols-2">{STRESS_SIGNS[k].map((x) => <li key={x} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-clay" />{x}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      {/* прошедшие */}
      {past.map((s) => s.past && (
        <section key={s.slug} className="container-x mt-20">
          <div className="grain overflow-hidden rounded-5xl bg-pine p-8 text-ivory sm:p-12">
            <p className="eyebrow text-brass-300">Итоги · {new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", timeZone: "Asia/Almaty" }).format(s.start)}</p>
            <h2 className="font-display mt-3 text-[40px] leading-tight font-semibold sm:text-[52px]">{s.title}</h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ivory/75">{s.lead}</p>
            <dl className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
              {[[s.past.participants, "животных из приютов на ринге"], [s.past.visitors.toLocaleString("ru-RU"), "зрителей"], [`${pct(s.past.adoptedAfter, s.past.ringOf)}%`, "нашли дом за месяц"], [money(s.past.raised), "собрали приютам"]].map(([v, l]) => (
                <div key={String(l)}><dt className="font-display text-[42px] leading-none font-semibold text-brass-300">{v}</dt><dd className="mt-2 text-[13px] text-ivory/65">{l}</dd></div>
              ))}
            </dl>
            <ul className="mt-8 grid gap-3 md:grid-cols-3">
              {s.past.winners.map(([n, t]) => <li key={n} className="rounded-3xl bg-ivory/[0.07] p-5 ring-1 ring-ivory/10"><p className="flex items-center gap-2 text-[12px] font-bold tracking-wider text-brass-300 uppercase"><Trophy className="size-4" /> {n}</p><p className="mt-2 text-[14.5px] leading-relaxed">{t}</p></li>)}
            </ul>
            <Link href="/stories" className="btn-light mt-8">Истории тех, кто нашёл дом <ArrowRight className="size-4" /></Link>
          </div>
        </section>
      ))}

      <section className="container-x mt-10">
        <div className="rounded-4xl bg-linen p-7 sm:p-9">
          <p className="font-display text-[30px] leading-tight font-semibold text-pine">Организуете выставку?</p>
          <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-ink-700">Клубы и приюты публикуют выставки бесплатно. Нужны три условия выше и договор с площадкой. Заявки участников, голосование и списки рингов вы получите в кабинете.</p>
          <Link href="/for-shelters" className="btn-dark mt-5">Предложить выставку</Link>
        </div>
      </section>
    </>
  );
}
