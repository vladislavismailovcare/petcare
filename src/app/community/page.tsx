import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { CAMPAIGNS, COMMUNITIES, EVENTS, EVENT_KIND } from "@/lib/community";
import { GUIDES } from "@/lib/guides";
import { PageHero } from "@/components/FilterBar";
import { Chip, SectionHead } from "@/components/ui";
import { CITIES } from "@/lib/catalog";
import { num, pct } from "@/lib/format";

export const metadata: Metadata = { title: "Кампании и сообщество" };

const PAL = {
  pine: { bg: "bg-pine", accent: "text-brass-300", bar: "bg-brass-300" },
  clay: { bg: "bg-clay", accent: "text-clay-100", bar: "bg-ivory" },
  brass: { bg: "bg-brass-700", accent: "text-brass-100", bar: "bg-ivory" },
} as const;

export default function CommunityPage() {
  const humane = GUIDES.filter((g) => g.category === "humane");
  return (
    <>
      <PageHero
        eyebrow="Social Campaigns · Community · Education"
        title={<>Меняем отношение <span className="italic font-medium text-clay">вместе</span></>}
        text="Кампании о бездомных животных и усыновлении, события рядом с домом и сообщества, в которых помогать — привычка, а не порыв. Сейчас здесь демо-примеры: настоящие события появятся вместе с партнёрами."
      />

      <section className="container-x">
        <div className="grid gap-5 lg:grid-cols-3">
          {CAMPAIGNS.map((c, i) => {
            const pal = PAL[c.palette];
            return (
              <article key={c.slug} className={`grain relative flex min-h-[440px] flex-col overflow-hidden rounded-4xl p-8 text-ivory ${pal.bg}`}>
                <svg viewBox="0 0 200 200" className="absolute -right-12 -bottom-12 size-64 opacity-[0.13]" aria-hidden>
                  {[0, 1, 2, 3].map((k) => <path key={k} d={`M${20 + k * 20} 200 V ${110 - k * 4} A ${80 - k * 20} ${80 - k * 20} 0 0 1 ${180 - k * 20} ${110 - k * 4} V 200`} fill="none" stroke="#fbf8f3" strokeWidth="2" />)}
                </svg>
                <p className={`eyebrow ${pal.accent}`}>Кампания {String(i + 1).padStart(2, "0")} · {c.period}</p>
                <h2 className="font-display mt-4 text-[42px] leading-[0.98] font-semibold">{c.title}</h2>
                <p className="mt-3 text-[15px] font-semibold text-ivory/85">{c.tagline}</p>
                <p className="mt-3 text-[14px] leading-relaxed text-ivory/70">{c.text}</p>
                <div className="relative mt-auto pt-8">
                  <div className="mb-2 flex justify-between text-[13px]"><b>{num(c.metric.value)} / {num(c.metric.goal)}</b><span className="text-ivory/70">{c.metric.unit}</span></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-ivory/15"><div className={`h-full rounded-full ${pal.bar}`} style={{ width: `${pct(c.metric.value, c.metric.goal)}%` }} /></div>
                  <div className="mt-6 flex items-center justify-between gap-3">
                    {c.actions.map((a) => <Link key={a.href} href={a.href} className="btn-light !px-5 !py-3 !text-[13.5px]">{a.label}</Link>)}
                    <span className={`text-[12.5px] font-bold ${pal.accent}`}>{c.hashtag}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="container-x mt-24 grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <SectionHead eyebrow="События" title="Ближайшие встречи" className="!mb-6" />
          <ul className="divide-y divide-ink/10 border-y border-ink/10">
            {EVENTS.map((e) => {
              const d = new Date(e.date);
              return (
                <li key={e.id} className="grid grid-cols-[72px_1fr] gap-5 py-6 sm:grid-cols-[88px_1fr_auto]">
                  <div className="text-center">
                    <p className="font-display text-[48px] leading-none font-semibold text-clay">{d.getDate()}</p>
                    <p className="text-[12px] font-bold tracking-wider text-ink-400 uppercase">{d.toLocaleDateString("ru-RU", { month: "short" })}</p>
                  </div>
                  <div>
                    <Chip tone="ink">{EVENT_KIND[e.kind]}</Chip>
                    <p className="mt-2 text-[18px] font-bold text-ink">{e.title}</p>
                    <p className="mt-1 text-[14px] leading-relaxed text-ink-500">{e.text}</p>
                    <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] font-semibold text-ink-500">
                      <span className="flex items-center gap-1"><CalendarDays className="size-3.5" /> {e.time}</span>
                      <span className="flex items-center gap-1"><MapPin className="size-3.5" /> {e.place}, {CITIES[e.city]}</span>
                      <span>{e.host}</span>
                    </p>
                  </div>
                  <div className="col-span-2 flex items-center gap-3 sm:col-span-1 sm:flex-col sm:items-end sm:justify-center">
                    <span className="text-[12.5px] text-ink-500"><b className="text-pine">{e.going}</b> идут</span>
                    <Link href="/volunteer" className="btn-ghost !px-4 !py-2 !text-[13px]">Я приду</Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <SectionHead eyebrow="Сообщества" title="Найдите своих" className="!mb-6" />
          <div className="grid gap-3">
            {COMMUNITIES.map((c) => (
              <div key={c.name} className="card p-5">
                <div className="flex items-center justify-between">
                  <p className="font-display text-[24px] font-semibold text-pine">{c.name}</p>
                  <span className="flex items-center gap-1 text-[12.5px] font-semibold text-ink-500"><Users className="size-3.5" /> {num(c.members)}</span>
                </div>
                <p className="mt-1 text-[13.5px] text-ink-500">{c.text} · {CITIES[c.city]}</p>
                <div className="mt-3 flex gap-1.5">{c.tags.map((t) => <Chip key={t} tone="sage">{t}</Chip>)}</div>
              </div>
            ))}
          </div>
          <div className="mt-8 rounded-4xl bg-linen p-6">
            <p className="eyebrow text-clay">Educational Content</p>
            <p className="font-display mt-2 text-[26px] leading-tight font-semibold text-pine">Гуманное отношение и профилактика жестокости</p>
            <ul className="mt-4 space-y-2">
              {humane.map((g) => <li key={g.slug}><Link href={`/care/${g.slug}`} className="text-[14px] font-bold text-clay hover:underline">{g.title} →</Link></li>)}
              <li className="text-[13px] text-ink-500">Готовый сценарий «Урока доброты» для школ — у координатора сообщества.</li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
