import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, Check, Clock, MapPin, Ticket, Users } from "lucide-react";
import { db } from "@/lib/db";
import { EVENT_KIND, eventBySlug } from "@/lib/events";
import { Chip, Progress } from "@/components/ui";
import { EventForm } from "@/components/BookingForms";
import { CITIES } from "@/lib/catalog";
import { money } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const e = eventBySlug((await params).slug);
  return { title: e?.title ?? "Событие", description: e?.lead };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const e = eventBySlug((await params).slug);
  if (!e) notFound();
  if (e.kind === "show") redirect(e.slug === "cat-show-almaty" ? "/shows/zimniy-murlyka" : e.slug === "dog-show-astana" ? "/shows/akbozat-cac" : "/shows");
  const booked = (await db.booking.aggregate({ where: { kind: "event", target: e.slug, status: { not: "cancelled" } }, _sum: { people: true } }))._sum.people ?? 0;
  const taken = e.taken + booked;
  const left = Math.max(0, e.capacity - taken);
  const when = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", weekday: "long", timeZone: "Asia/Almaty" }).format(e.start);
  const time = new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Almaty" }).format(e.start);
  const end = new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Almaty" }).format(new Date(+e.start + e.hours * 3_600_000));
  return (
    <div className="container-x pt-8">
      <Link href="/events" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-pine"><ArrowLeft className="size-4" /> Все события</Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <Chip tone={EVENT_KIND[e.kind].tone}>{EVENT_KIND[e.kind].label}</Chip>
            <Chip>{e.organizer}</Chip>
          </div>
          <h1 className="font-display mt-4 text-[44px] leading-[0.98] font-semibold text-pine sm:text-[64px]">{e.title}</h1>
          <p className="mt-5 text-[16.5px] leading-relaxed text-ink-700">{e.lead}</p>
          <dl className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="card p-4"><dt className="flex items-center gap-1.5 text-[12px] text-ink-500"><CalendarDays className="size-3.5" /> Когда</dt><dd className="mt-1 text-[15px] font-bold text-pine first-letter:uppercase">{when}</dd></div>
            <div className="card p-4"><dt className="flex items-center gap-1.5 text-[12px] text-ink-500"><Clock className="size-3.5" /> Время</dt><dd className="mt-1 text-[15px] font-bold text-pine">{time}–{end}</dd></div>
            <div className="card p-4"><dt className="flex items-center gap-1.5 text-[12px] text-ink-500"><MapPin className="size-3.5" /> Где</dt><dd className="mt-1 text-[15px] font-bold text-pine">{CITIES[e.city]}, {e.address}</dd><dd className="text-[12.5px] text-ink-500">{e.place}</dd></div>
          </dl>
          <section className="mt-10">
            <h2 className="font-display text-[32px] font-semibold text-pine">Программа</h2>
            <ol className="mt-4 grid gap-2">{e.program.map((x) => <li key={x} className="card px-5 py-3.5 text-[14.5px] text-ink-700">{x}</li>)}</ol>
          </section>
          <section className="mt-10">
            <h2 className="font-display text-[32px] font-semibold text-pine">Правила</h2>
            <ul className="mt-4 grid gap-2 text-[14.5px] text-ink-700">{e.rules.map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-pine" /> {x}</li>)}</ul>
            {e.participant && <p className="mt-5 rounded-2xl bg-brass-50 p-4 text-[14px] leading-relaxed text-brass-700 ring-1 ring-brass-100"><b>Участие со своим животным.</b> {e.participant}</p>}
            {e.shelter && <Link href={`/shelters/${e.shelter}`} className="btn-ghost mt-5">Профиль организатора</Link>}
          </section>
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            <p className="eyebrow text-clay">Регистрация</p>
            <p className="font-display mt-1 text-[32px] leading-none font-semibold text-pine">{e.price ? `от ${money(e.price)}` : "Бесплатно"}</p>
            {e.priceNote && <p className="mt-2 text-[12.5px] leading-relaxed text-ink-500">{e.priceNote}</p>}
            <div className="mt-4">
              <Progress value={taken} goal={e.capacity} tone="brass" />
              <p className="mt-1.5 flex items-center gap-1.5 text-[12.5px] text-ink-500"><Users className="size-3.5" /> Осталось {left} из {e.capacity} мест</p>
            </div>
            <div className="mt-5"><EventForm event={e.slug} left={left} canParticipate={!!e.participant} price={e.price} /></div>
            <p className="mt-4 flex items-center gap-1.5 text-[12px] text-ink-400"><Ticket className="size-3.5" /> Номер регистрации сохранится в личном кабинете</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
