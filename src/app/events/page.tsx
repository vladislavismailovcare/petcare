import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Heart, MapPin, Ticket } from "lucide-react";
import { upcomingShows } from "@/lib/shows";
import { DemoBadge } from "@/components/ui";
import { db } from "@/lib/db";
import { EVENTS, EVENT_KIND } from "@/lib/events";
import { FilterGroup, PageHero, type Params } from "@/components/FilterBar";
import { Chip, Empty, Progress } from "@/components/ui";
import { CITIES } from "@/lib/catalog";
import { money } from "@/lib/format";

export const metadata: Metadata = { title: "Мероприятия", description: "Выставки кошек и собак с голосованием за животных из приютов, дни знакомств с животными из приютов, лекции и благотворительные забеги." };
export const dynamic = "force-dynamic";

const fmt = (d: Date) => new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Almaty" }).format(d);

export default async function EventsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const sums = await db.booking.groupBy({ by: ["target"], where: { kind: "event", status: { not: "cancelled" } }, _sum: { people: true } });
  const extra = Object.fromEntries(sums.map((s) => [s.target, s._sum.people ?? 0]));
  const list = EVENTS.filter((e) => e.kind !== "show" && (!p.city || e.city === p.city) && (!p.kind || e.kind === p.kind) && (!p.free || e.price === 0)).sort((a, b) => +a.start - +b.start);
  const shows = upcomingShows().filter((x) => (!p.city || x.city === p.city) && (!p.kind || p.kind === "show") && (!p.free || x.ticket === 0));
  const votes = await db.showVote.groupBy({ by: ["show"], _count: true });
  const votesBy = Object.fromEntries(votes.map((v) => [v.show, v._count]));
  return (
    <>
      <PageHero
        eyebrow="Мероприятия · выставки · дни знакомств"
        title={<>Встретиться <span className="italic font-medium text-clay">вживую</span></>}
        text="Выставки с рингом приютских и голосованием за конкретного питомца, дни знакомств с животными, открытые двери, лекции ветеринаров и благотворительные забеги. Регистрация в один шаг, номер на входе. Сейчас здесь демо-примеры: настоящие события появятся вместе с партнёрами."
      />
      <section className="container-x">
        <div className="card mb-8 grid gap-4 p-5 sm:p-6">
          <FilterGroup label="Город" name="city" options={Object.entries(CITIES)} params={p} base="/events" />
          <FilterGroup label="Формат" name="kind" options={Object.entries(EVENT_KIND).map(([k, v]) => [k, v.label])} params={p} base="/events" />
          <FilterGroup label="Цена" name="free" options={[["1", "Бесплатно"]]} params={p} base="/events" />
        </div>
        {list.length + shows.length === 0 ? (
          <Empty title="Нет событий по фильтру" text="Попробуйте другой город или формат." />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {shows.map((x) => {
              const d = new Intl.DateTimeFormat("ru-RU", { day: "numeric", timeZone: "Asia/Almaty" }).format(x.start);
              const m = new Intl.DateTimeFormat("ru-RU", { month: "short", timeZone: "Asia/Almaty" }).format(x.start);
              return (
                <Link key={x.slug} href={`/shows/${x.slug}`} className="card group flex gap-5 p-5 ring-1 ring-brass/30 transition duration-500 hover:-translate-y-1 hover:shadow-lift sm:p-6">
                  <div className="flex h-24 w-[72px] shrink-0 flex-col items-center justify-center rounded-t-full rounded-b-2xl bg-pine text-ivory">
                    <span className="font-display text-[36px] leading-none font-semibold">{d}</span>
                    <span className="text-[12px] font-bold uppercase text-brass-300">{m}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap gap-1.5">
                      <Chip tone="brass">Выставка</Chip>
                      <Chip>{x.ticket ? `вход ${money(x.ticket)}` : "Бесплатно"}</Chip>
                      <DemoBadge />
                    </div>
                    <h2 className="font-display mt-3 text-[25px] leading-[1.08] font-semibold text-pine">{x.title}</h2>
                    <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-500"><CalendarDays className="size-3.5 shrink-0" /> {fmt(x.start)}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-500"><MapPin className="size-3.5 shrink-0" /> {CITIES[x.city]}, {x.venue}</p>
                    {x.shelterRing && <p className="mt-4 flex items-center gap-1.5 rounded-2xl bg-clay-50 px-3 py-2 text-[12.5px] font-semibold text-clay-700"><Heart className="size-3.5 shrink-0" /> {x.shelterRing.title}: голосуйте за питомца · {votesBy[x.slug] ?? 0} голосов</p>}
                  </div>
                </Link>
              );
            })}
            {list.map((e) => {
              const taken = e.taken + (extra[e.slug] ?? 0);
              const d = new Intl.DateTimeFormat("ru-RU", { day: "numeric", timeZone: "Asia/Almaty" }).format(e.start);
              const m = new Intl.DateTimeFormat("ru-RU", { month: "short", timeZone: "Asia/Almaty" }).format(e.start);
              return (
                <Link key={e.slug} href={`/events/${e.slug}`} className="card group flex gap-5 p-5 transition duration-500 hover:-translate-y-1 hover:shadow-lift sm:p-6">
                  <div className="flex h-24 w-[72px] shrink-0 flex-col items-center justify-center rounded-t-full rounded-b-2xl bg-pine text-ivory">
                    <span className="font-display text-[36px] leading-none font-semibold">{d}</span>
                    <span className="text-[12px] font-bold uppercase text-brass-300">{m}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap gap-1.5">
                      <Chip tone={EVENT_KIND[e.kind].tone}>{EVENT_KIND[e.kind].label}</Chip>
                      <Chip>{e.price ? `от ${money(e.price)}` : "Бесплатно"}</Chip>
                    </div>
                    <h2 className="font-display mt-3 text-[25px] leading-[1.08] font-semibold text-pine">{e.title}</h2>
                    <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-500"><CalendarDays className="size-3.5 shrink-0" /> {fmt(e.start)}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-500"><MapPin className="size-3.5 shrink-0" /> {CITIES[e.city]}, {e.place}</p>
                    <div className="mt-4">
                      <Progress value={taken} goal={e.capacity} tone="brass" />
                      <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-ink-400"><Ticket className="size-3.5" /> Осталось {Math.max(0, e.capacity - taken)} из {e.capacity} мест</p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
        <div className="mt-10 rounded-4xl bg-linen p-7 sm:p-9">
          <p className="font-display text-[30px] leading-tight font-semibold text-pine">Организуете выставку или день знакомств?</p>
          <p className="mt-2 max-w-2xl text-[14.5px] text-ink-700">Клубы, приюты и клиники публикуют события бесплатно. Условие одно: на частной выставке есть стенд приютов или ринг для беспородных, а продажа животных на площадке запрещена.</p>
          <Link href="/for-shelters" className="btn-dark mt-5">Предложить событие</Link>
        </div>
      </section>
    </>
  );
}
