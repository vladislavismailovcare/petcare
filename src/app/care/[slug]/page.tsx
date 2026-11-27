import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck, BookMarked, Check } from "lucide-react";
import { GUIDES, GUIDE_CATEGORIES, guideBySlug } from "@/lib/guides";
import { Chip } from "@/components/ui";
import { date } from "@/lib/format";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = guideBySlug((await params).slug);
  return { title: g?.title ?? "Материал", description: g?.lead };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const g = guideBySlug((await params).slug);
  if (!g) notFound();
  const more = GUIDES.filter((x) => x.slug !== g.slug && (x.category === g.category || x.species === g.species)).slice(0, 3);
  return (
    <article className="container-x pt-8">
      <Link href="/care" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-pine"><ArrowLeft className="size-4" /> Все материалы</Link>
      <header className="mx-auto mt-10 max-w-3xl text-center">
        <Chip tone={GUIDE_CATEGORIES[g.category].tone}>{GUIDE_CATEGORIES[g.category].label} · {g.minutes} мин чтения</Chip>
        <h1 className="font-display mt-6 text-[48px] leading-[0.98] font-semibold text-pine sm:text-[68px]">{g.title}</h1>
        <p className="font-display mt-6 text-[24px] leading-snug text-ink-700 italic">{g.lead}</p>
        <div className="mx-auto mt-8 inline-flex items-center gap-3 rounded-full bg-paper py-2 pr-5 pl-2 ring-1 ring-ink/5">
          <span className="grid size-10 place-items-center rounded-full bg-pine font-display text-[18px] font-semibold text-brass-300">{g.expert.name.split(" ").map((w) => w[0]).join("")}</span>
          <span className="text-left text-[13px] leading-tight"><b>{g.expert.name}</b> · {g.expert.role}<span className="block text-ink-400">{g.expert.creds}</span></span>
        </div>
      </header>

      <div className="mx-auto mt-14 grid max-w-5xl gap-12 lg:grid-cols-[1fr_280px]">
        <div className="space-y-10">
          {g.sections.map((s, i) => (
            <section key={s.h}>
              <h2 className="font-display flex items-baseline gap-3 text-[32px] font-semibold text-pine"><span className="text-[20px] text-clay italic">{String(i + 1).padStart(2, "0")}</span>{s.h}</h2>
              {s.p && <p className="mt-3 text-[17px] leading-[1.75] text-ink-700">{s.p}</p>}
              {s.list && (
                <ul className="mt-4 space-y-2.5">
                  {s.list.map((li) => <li key={li} className="flex gap-3 text-[16.5px] leading-relaxed text-ink-700"><span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-clay" />{li}</li>)}
                </ul>
              )}
            </section>
          ))}
          {g.checklist && (
            <section className="rounded-4xl bg-pine p-8 text-ivory">
              <p className="eyebrow text-brass-300">Чек-лист</p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {g.checklist.map((c) => (
                  <li key={c}>
                    <label className="flex cursor-pointer gap-3 text-[15px]">
                      <input type="checkbox" className="peer sr-only" />
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md ring-1 ring-ivory/30 peer-checked:bg-brass peer-checked:ring-brass"><Check className="size-3.5" /></span>
                      <span className="peer-checked:text-ivory/50 peer-checked:line-through">{c}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-4xl bg-brass-50 p-6 ring-1 ring-brass-100">
            <p className="flex items-center gap-2 text-[13px] font-bold text-brass-700"><BadgeCheck className="size-4" /> Проверено экспертом</p>
            <p className="mt-1 text-[12.5px] text-brass-700/80">Последняя проверка: {date(g.reviewed)}</p>
            <p className="mt-5 flex items-center gap-2 text-[13px] font-bold text-brass-700"><BookMarked className="size-4" /> Источники</p>
            <ul className="mt-2 space-y-2.5">
              {g.sources.map((s) => <li key={s.title} className="text-[12.5px] leading-snug text-ink-700"><b className="text-brass-700">{s.org}</b><br />{s.title}</li>)}
            </ul>
          </div>
          <Link href="/ready" className="block rounded-4xl bg-clay p-6 text-ivory">
            <p className="font-display text-[24px] leading-tight font-semibold">Проверьте готовность к питомцу</p>
            <p className="mt-1 text-[13px] text-ivory/80">Симулятор · 2 минуты →</p>
          </Link>
          <p className="px-2 text-[11.5px] leading-relaxed text-ink-400">Материал не заменяет консультацию ветеринара. При тревожных симптомах обращайтесь в клинику.</p>
        </aside>
      </div>

      {more.length > 0 && (
        <section className="mx-auto mt-24 max-w-5xl">
          <p className="font-display text-[34px] font-semibold text-pine">Читать дальше</p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {more.map((m) => (
              <Link key={m.slug} href={`/care/${m.slug}`} className="card p-6 transition hover:-translate-y-1 hover:shadow-lift">
                <Chip tone={GUIDE_CATEGORIES[m.category].tone}>{GUIDE_CATEGORIES[m.category].label}</Chip>
                <p className="font-display mt-4 text-[24px] leading-tight font-semibold text-pine">{m.title}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
