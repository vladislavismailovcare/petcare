import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { AlertTriangle, BadgeCheck, Clock, House, MapPin, Phone, Siren, Star, Stethoscope } from "lucide-react";
import { db } from "@/lib/db";
import { FilterGroup, PageHero, Toggle, hrefWith, type Params } from "@/components/FilterBar";
import { CityMap } from "@/components/Maps";
import { Chip, DemoBadge, Empty } from "@/components/ui";
import { CITIES } from "@/lib/catalog";
import { CLINIC_SPECIES, CLINIC_TRUST, RED_FLAGS, SERVICES, clinicLevel, openState, parseJSON, ratingOf, type Hours } from "@/lib/vets";
import { money, plural } from "@/lib/format";

export const metadata: Metadata = { title: "Ветеринарные клиники", description: "Проверенные ветклиники Казахстана: кто открыт сейчас, цены, врачи, отзывы после визитов и онлайн-запись." };
export const dynamic = "force-dynamic";

const NEED: [string, string][] = [
  ["sterCat", "Стерилизация"],
  ["vaccine", "Вакцинация"],
  ["exotic", "Экзоты"],
  ["xray", "Рентген"],
  ["ultrasound", "УЗИ"],
  ["dental", "Зубы"],
  ["hospital", "Стационар"],
];

export default async function VetsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const all = await db.clinic.findMany({
    where: { status: "published", ...(p.city ? { city: p.city } : {}) },
    include: { reviews: { where: { status: "published" }, select: { rating: true } } },
  });

  const list = all
    .map((c) => {
      const hours = parseJSON<Hours>(c.hours, []);
      const services = parseJSON<{ key: string; price: number }[]>(c.services, []);
      const species = parseJSON<string[]>(c.species, []);
      return { ...c, hoursArr: hours, servicesArr: services, speciesArr: species, state: openState(hours, c.allDay), rating: ratingOf(c.reviews), level: clinicLevel(c) };
    })
    .filter((c) => !p.species || c.speciesArr.includes(p.species))
    .filter((c) => !p.need || c.servicesArr.some((s) => s.key === p.need || (p.need === "sterCat" && s.key.startsWith("ster"))))
    .filter((c) => p.open !== "1" || c.state.open)
    .filter((c) => p.allday !== "1" || c.allDay)
    .filter((c) => p.home !== "1" || c.homeVisit)
    .filter((c) => p.shelter !== "1" || c.shelterOff >= 20)
    .filter((c) => p.verified !== "1" || c.level >= 3)
    .sort((a, b) => Number(b.state.open) - Number(a.state.open) || b.level - a.level || b.rating.avg - a.rating.avg);

  const nightCity = p.city ?? "almaty";
  const night = all.filter((c) => c.allDay && c.city === nightCity);
  const night2 = night.length ? night : await db.clinic.findMany({ where: { status: "published", allDay: true, city: nightCity } });

  return (
    <>
      <PageHero
        eyebrow="Ветеринарные клиники · проверенные"
        title={<>Врач рядом, <span className="italic font-medium text-clay">когда он нужен</span></>}
        text="Кто открыт прямо сейчас, сколько стоит приём, какие врачи и для каких животных. Лицензию и адрес проверяет модератор, отзывы оставляют после записи через Pet Care. Для приютов и бездомных животных — скидки клиник-партнёров."
        aside={
          <div className="overflow-hidden rounded-4xl bg-clay text-white shadow-clay">
            <div className="flex items-center gap-3 px-6 pt-6">
              <Siren className="size-6" />
              <p className="font-display text-[26px] leading-none font-semibold">Срочно? Не ждите записи</p>
            </div>
            <ul className="mt-4 grid gap-1.5 px-6 text-[13px] leading-snug text-white/90">
              {RED_FLAGS.slice(0, 4).map((f) => <li key={f} className="flex gap-2"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {f}</li>)}
            </ul>
            <div className="mt-5 grid gap-2 bg-clay-700/60 p-4">
              <p className="px-2 text-[11px] font-bold tracking-wider text-white/70 uppercase">Круглосуточно · {CITIES[nightCity]}</p>
              {night2.length ? night2.map((c) => (
                <a key={c.id} href={`tel:${c.phone.replace(/\s/g, "")}`} className="flex items-center justify-between gap-3 rounded-2xl bg-white/10 px-4 py-3 transition hover:bg-white/20">
                  <span><b className="block text-[15px]">{c.name}</b><span className="text-[12px] text-white/75">{c.address}</span></span>
                  <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-2 text-[13px] font-bold text-clay-700"><Phone className="size-3.5" /> Позвонить</span>
                </a>
              )) : <p className="px-2 pb-1 text-[13px] text-white/80">В этом городе пока нет круглосуточной клиники-партнёра. <Link href="/vets/first-aid" className="underline">Первая помощь →</Link></p>}
              <Link href="/vets/first-aid" className="px-2 pt-1 text-[12.5px] font-bold text-white/90 underline-offset-4 hover:underline">Что делать до приезда в клинику →</Link>
            </div>
          </div>
        }
      />

      <section className="container-x">
        <div className="card mb-8 grid gap-4 p-5 sm:p-6">
          <FilterGroup label="Город" name="city" options={Object.entries(CITIES)} params={p} base="/vets" />
          <FilterGroup label="Кто у вас" name="species" options={Object.entries(CLINIC_SPECIES).map(([k, v]) => [k, v.label])} params={p} base="/vets" />
          <FilterGroup label="Что нужно" name="need" options={NEED} params={p} base="/vets" />
          <div className="flex flex-wrap items-center gap-1.5 border-t border-ink/5 pt-4">
            <Toggle label="Открыто сейчас" name="open" params={p} base="/vets" />
            <Toggle label="Круглосуточно" name="allday" params={p} base="/vets" />
            <Toggle label="Выезд на дом" name="home" params={p} base="/vets" />
            <Toggle label="Скидка приютам от 20%" name="shelter" params={p} base="/vets" />
            <Toggle label="Проверка 3 из 4 и выше" name="verified" params={p} base="/vets" />
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0">
            <p className="mb-4 text-[13.5px] text-ink-500">
              {list.length} {plural(list.length, "клиника", "клиники", "клиник")}{p.city ? ` · ${CITIES[p.city]}` : " по Казахстану"} · сначала открытые сейчас
            </p>
            {list.length === 0 ? (
              <Empty title="Нет клиник по фильтру" text="Попробуйте убрать часть условий или выбрать другой город.">
                <Link href="/vets" className="btn-dark">Сбросить фильтры</Link>
              </Empty>
            ) : (
              <div className="grid gap-4">
                {list.map((c) => {
                  const show = ["consult", "vaccine", p.need ?? "sterCat"].map((k) => c.servicesArr.find((s) => s.key === k)).filter(Boolean).slice(0, 3) as { key: string; price: number }[];
                  return (
                    <article key={c.id} className="card group relative overflow-hidden p-5 transition duration-500 hover:shadow-lift sm:p-6">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={clsx("chip", c.state.open ? "bg-pine-100 text-pine" : "bg-ink/[0.06] text-ink-500")}>
                              <span className={clsx("size-2 rounded-full", c.state.open ? "bg-pine animate-pulse" : "bg-ink-300")} /> {c.state.text}
                            </span>
                            {c.emergency && <Chip tone="clay"><Siren className="size-3.5" /> Экстренные без записи</Chip>}
                            {c.demo && <DemoBadge />}
                          </div>
                          <h2 className="font-display mt-3 text-[30px] leading-none font-semibold text-pine">
                            <Link href={`/vets/${c.slug}`} className="after:absolute after:inset-0">{c.name}</Link>
                          </h2>
                          <p className="mt-2 flex items-center gap-1.5 text-[13.5px] text-ink-500"><MapPin className="size-3.5 shrink-0" /> {CITIES[c.city]}, {c.address}</p>
                        </div>
                        <div className="text-right">
                          {c.rating.n > 0 ? (
                            <p className="flex items-center justify-end gap-1 text-[18px] font-bold text-ink"><Star className="size-4 fill-brass text-brass" /> {c.rating.avg.toFixed(1)}</p>
                          ) : <p className="text-[12px] text-ink-400">Пока без отзывов</p>}
                          {c.rating.n > 0 && <p className="text-[12px] text-ink-400">{c.rating.n} {plural(c.rating.n, "отзыв", "отзыва", "отзывов")}</p>}
                          <p className="mt-1 flex items-center justify-end gap-1 text-[12px] font-semibold text-brass-700" title={CLINIC_TRUST.filter((t) => c[t.key]).map((t) => t.title).join(", ")}>
                            <BadgeCheck className="size-3.5" /> Проверка {c.level}/4
                          </p>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {c.speciesArr.map((s) => <span key={s} className={clsx("chip text-[12px]", s === p.species ? "bg-pine text-ivory" : "bg-ivory text-ink-700 ring-1 ring-ink/5")}>{CLINIC_SPECIES[s]?.label}</span>)}
                        {c.homeVisit && <span className="chip bg-ivory text-[12px] text-ink-700 ring-1 ring-ink/5"><House className="size-3" /> Выезд на дом</span>}
                      </div>
                      <div className="mt-4 grid gap-2 border-t border-ink/5 pt-4 sm:grid-cols-3">
                        {show.map((s) => (
                          <div key={s.key} className="min-w-0">
                            <p className="truncate text-[12px] text-ink-500">{SERVICES[s.key]?.label}</p>
                            <p className="text-[15px] font-bold text-pine">от {money(s.price)}</p>
                          </div>
                        ))}
                      </div>
                      {c.shelterOff > 0 && (
                        <p className="mt-4 rounded-2xl bg-brass-50 px-4 py-2.5 text-[12.5px] font-semibold text-brass-700 ring-1 ring-brass-100">−{c.shelterOff}% для животных из приютов</p>
                      )}
                      <div className="relative z-10 mt-4 flex flex-wrap gap-2">
                        <Link href={`/vets/${c.slug}#book`} className="btn-primary !px-5 !py-2.5 !text-[14px]"><Stethoscope className="size-4" /> Записаться</Link>
                        <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="btn-ghost !px-5 !py-2.5 !text-[14px]"><Phone className="size-4" /> {c.phone}</a>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            {p.city ? (
              <div className="card overflow-hidden p-4">
                <CityMap city={p.city} base="/vets" label="ветклиник" points={list.map((c) => ({ slug: c.slug, name: c.name, x: c.mapX, y: c.mapY }))} />
                <p className="px-2 pt-3 text-[12px] text-ink-400">Нажмите на метку, чтобы открыть клинику</p>
              </div>
            ) : (
              <div className="card p-6">
                <p className="eyebrow text-clay">Клиники по городам</p>
                <ul className="mt-4 grid gap-2">
                  {Object.entries(CITIES).map(([k, v]) => {
                    const n = all.filter((c) => c.city === k).length;
                    return (
                      <li key={k}>
                        <Link href={hrefWith("/vets", p, { city: k })} className="flex items-center justify-between rounded-2xl bg-ivory px-4 py-3 text-[14px] font-semibold text-pine transition hover:bg-linen">
                          {v} <span className="text-ink-400">{n}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            <div className="card p-6">
              <p className="eyebrow text-brass-700">Как мы проверяем клиники</p>
              <ol className="mt-4 space-y-3">
                {CLINIC_TRUST.map((t, i) => (
                  <li key={t.key} className="flex gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brass text-[12px] font-bold text-paper">{i + 1}</span>
                    <span><b className="text-[13.5px] text-ink">{t.title}</b><span className="block text-[12.5px] leading-snug text-ink-500">{t.text}</span></span>
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-[12px] leading-relaxed text-ink-400">Клиники не платят за место в каталоге и не могут купить позицию в списке. Подключение для клиник, приютов и организаций бесплатно.</p>
            </div>
            <Link href="/for-shelters#clinics" className="card flex items-center gap-3 p-5 text-[14px] font-semibold text-pine transition hover:shadow-lift">
              <Clock className="size-5" /> Вы клиника? Подключитесь бесплатно
            </Link>
          </aside>
        </div>
      </section>
    </>
  );
}
