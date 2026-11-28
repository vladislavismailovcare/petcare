import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Ban, CalendarClock, Check, Clock, Dna, HeartPulse, Home, ShieldCheck, Utensils, Wallet, X } from "lucide-react";
import { SPECIES_LIST, speciesBySlug } from "@/lib/animals";
import { SpeciesIcon } from "@/components/SpeciesIcon";
import { ClinicCTA } from "@/components/BookingForms";

export function generateStaticParams() {
  return SPECIES_LIST.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = speciesBySlug((await params).slug);
  return { title: s ? `${s.plural}: корм, уход, здоровье` : "Животные", description: s?.lead };
}

export default async function SpeciesPage({ params }: { params: Promise<{ slug: string }> }) {
  const s = speciesBySlug((await params).slug);
  if (!s) notFound();
  const adopt = s.icon === "dog" || s.icon === "cat";
  return (
    <div>
      <section className="bg-linen">
        <div className="container-x pt-8 pb-12">
          <Link href="/animals" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-pine"><ArrowLeft className="size-4" /> Все животные</Link>
          <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="eyebrow text-clay">Справочник владельца</p>
              <h1 className="font-display mt-3 text-[56px] leading-[0.92] font-semibold text-pine sm:text-[84px]">{s.plural}</h1>
              <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-ink-700">{s.lead}</p>
            </div>
            <span className="hidden h-44 w-36 place-items-center rounded-t-full rounded-b-3xl bg-paper lg:grid"><SpeciesIcon icon={s.icon} className="size-16 text-pine" /></span>
          </div>
          <dl className="mt-10 grid grid-cols-2 gap-6 border-t border-ink/10 pt-6 lg:grid-cols-4">
            {[[CalendarClock, "Продолжительность жизни", s.facts.life], [Wallet, "Расходы", s.facts.cost], [Clock, "Ваше время", s.facts.time], [Home, "Где жить", s.facts.space]].map(([I, l, v]) => {
              const Icon = I as typeof Clock;
              return (
                <div key={l as string}>
                  <dt className="flex items-center gap-1.5 text-[12px] text-ink-500"><Icon className="size-3.5" /> {l as string}</dt>
                  <dd className="mt-1 text-[16px] font-bold text-pine">{v as string}</dd>
                </div>
              );
            })}
          </dl>
        </div>
      </section>

      <nav className="no-print sticky top-[72px] z-30 border-b border-ink/5 bg-ivory/95 backdrop-blur" aria-label="Разделы">
        <div className="container-x flex gap-1 overflow-x-auto py-2 text-[13.5px] font-semibold [scrollbar-width:none]">
          {[["#fit", "Кому подходит"], ["#food", "Корм"], ["#care", "Уход"], ["#health", "Здоровье"], ["#breeding", "Разведение"]].map(([h, l]) => (
            <a key={h} href={h} className="shrink-0 rounded-full px-3.5 py-2 text-ink-700 transition hover:bg-paper hover:text-pine">{l}</a>
          ))}
        </div>
      </nav>

      <div className="container-x mt-10 grid gap-10 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-14">
          <section id="fit" className="scroll-mt-32">
            <h2 className="font-display text-[38px] font-semibold text-pine">Характер и кому подходит</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-ink-700">{s.character}</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="card p-5">
                <p className="eyebrow text-pine">Подойдёт</p>
                <ul className="mt-3 grid gap-2 text-[14px] text-ink-700">{s.fits.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-pine" /> {f}</li>)}</ul>
              </div>
              <div className="card p-5">
                <p className="eyebrow text-clay">Лучше подумать ещё раз</p>
                <ul className="mt-3 grid gap-2 text-[14px] text-ink-700">{s.notFor.map((f) => <li key={f} className="flex gap-2"><X className="mt-0.5 size-4 shrink-0 text-clay" /> {f}</li>)}</ul>
              </div>
            </div>
          </section>

          <section id="food" className="scroll-mt-32">
            <h2 className="flex items-center gap-3 font-display text-[38px] font-semibold text-pine"><Utensils className="size-7 text-clay" /> Корм</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-ink-700">{s.food.base}</p>
            <p className="mt-3 rounded-2xl bg-paper p-4 text-[14.5px] leading-relaxed text-ink-700 ring-1 ring-ink/5"><b>Сколько и как часто.</b> {s.food.portions}</p>
            <div className="mt-4 rounded-4xl bg-clay-50 p-6 ring-1 ring-clay-200">
              <p className="flex items-center gap-2 text-[14px] font-bold text-clay-700"><Ban className="size-4" /> Нельзя давать</p>
              <ul className="mt-3 grid gap-2 text-[14px] text-clay-700 sm:grid-cols-2">{s.food.never.map((f) => <li key={f}>· {f}</li>)}</ul>
            </div>
            {adopt && <Link href="/animals/feeding" className="btn-ghost mt-4">Рассчитать порцию в калькуляторе</Link>}
          </section>

          <section id="care" className="scroll-mt-32">
            <h2 className="font-display text-[38px] font-semibold text-pine">Уход</h2>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {([["Каждый день", s.care.daily], ["Каждую неделю", s.care.weekly], ["Раз в год", s.care.yearly]] as const).map(([h, list]) => (
                <div key={h} className="card p-5">
                  <p className="eyebrow text-brass-700">{h}</p>
                  <ul className="mt-3 grid gap-2 text-[14px] leading-snug text-ink-700">{list.map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-pine" /> {x}</li>)}</ul>
                </div>
              ))}
            </div>
          </section>

          <section id="health" className="scroll-mt-32">
            <h2 className="flex items-center gap-3 font-display text-[38px] font-semibold text-pine"><HeartPulse className="size-7 text-clay" /> Здоровье</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-ink-700">{s.health.prevent}</p>
            <p className="mt-5 text-[14px] font-bold text-ink">Когда к врачу без промедления</p>
            <ul className="mt-2 grid gap-2">{s.health.watch.map((w) => <li key={w} className="card px-4 py-3 text-[14px] text-ink-700">{w}</li>)}</ul>
            {s.clinic && <div className="mt-5"><ClinicCTA species={s.clinic} /></div>}
          </section>

          <section id="breeding" className="scroll-mt-32">
            <h2 className="flex items-center gap-3 font-display text-[38px] font-semibold text-pine"><Dna className="size-7 text-clay" /> Разведение</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-ink-700">{s.breeding}</p>
            <Link href="/animals/breeding" className="btn-ghost mt-4">Правила ответственного разведения</Link>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-4xl bg-pine p-6 text-ivory">
            <p className="eyebrow text-brass-300">Где взять</p>
            <p className="mt-3 text-[15px] leading-relaxed text-ivory/85">{s.start}</p>
            <Link href={adopt ? `/pets?species=${s.icon}` : "/vets?species=" + s.clinic} className="btn-primary mt-5 w-full">{adopt ? "Смотреть, кто ищет дом" : "Спросить в клинике"}</Link>
            {adopt && <Link href="/ready" className="mt-3 block text-center text-[13px] font-bold text-brass-300 underline-offset-4 hover:underline">Готов ли я? Пройти симулятор</Link>}
          </div>
          <div className="card p-6">
            <p className="flex items-center gap-2 eyebrow text-brass-700"><ShieldCheck className="size-4" /> Источники</p>
            <ul className="mt-3 grid gap-1.5 text-[13px] text-ink-500">{s.sources.map((x) => <li key={x}>{x}</li>)}</ul>
            <p className="mt-3 text-[12px] text-ink-400">Материал проверен ветеринарным врачом. Расходы — ориентир по Алматы и Астане, 2026.</p>
          </div>
          <div className="card p-6">
            <p className="eyebrow text-clay">Другие виды</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {SPECIES_LIST.filter((x) => x.slug !== s.slug).map((x) => <Link key={x.slug} href={`/animals/${x.slug}`} className="chip bg-ivory text-ink-700 ring-1 ring-ink/10 hover:ring-ink/30">{x.plural}</Link>)}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
