import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";
import { ArrowLeft, AtSign, BadgeCheck, Check, CreditCard, Languages, MapPin, MessageCircle, Phone, ShieldCheck, Siren, Star, Stethoscope, X } from "lucide-react";
import { db } from "@/lib/db";
import { CityMap } from "@/components/Maps";
import { Chip, DemoBadge, SectionHead, TrustSeal } from "@/components/ui";
import { ReviewForm, VetBookingForm } from "@/components/BookingForms";
import { ComplaintForm } from "@/components/forms";
import { CITIES } from "@/lib/catalog";
import {
  CLINIC_SPECIES, CLINIC_TRUST, EQUIPMENT, LANGS, PAYMENT, SERVICES, SERVICE_GROUP, VISIT_PREP, WEEKDAYS_FULL,
  bookingDays, clinicLevel, hoursLabel, kzNow, openState, parseJSON, ratingOf, type Hours,
} from "@/lib/vets";
import { date, money, plural, since } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await db.clinic.findUnique({ where: { slug: (await params).slug }, select: { name: true, city: true } });
  return { title: c ? `${c.name} — ветклиника, ${CITIES[c.city]}` : "Ветклиника" };
}

type Doctor = { name: string; role: string; years: number; focus: string };

export default async function ClinicPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ service?: string }> }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const c = await db.clinic.findUnique({ where: { slug }, include: { reviews: { where: { status: "published" }, orderBy: { createdAt: "desc" } } } });
  if (!c || c.status !== "published") notFound();

  const hours = parseJSON<Hours>(c.hours, []);
  const services = parseJSON<{ key: string; price: number }[]>(c.services, []);
  const species = parseJSON<string[]>(c.species, []);
  const doctors = parseJSON<Doctor[]>(c.doctors, []);
  const equipment = parseJSON<string[]>(c.equipment, []);
  const payment = parseJSON<string[]>(c.payment, []);
  const langs = parseJSON<string[]>(c.languages, []);
  const state = openState(hours, c.allDay);
  const lvl = clinicLevel(c);
  const rating = ratingOf(c.reviews);
  const avg = (k: "care" | "clarity") => {
    const v = c.reviews.map((r) => r[k]).filter((x): x is number => !!x);
    return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : "—";
  };
  const today = kzNow().day;
  const days = bookingDays(hours, c.allDay);
  const groups = Object.keys(SERVICE_GROUP).map((g) => ({ g, items: services.filter((s) => SERVICES[s.key]?.group === g) })).filter((x) => x.items.length);
  const others = await db.clinic.findMany({ where: { status: "published", city: c.city, NOT: { id: c.id } }, select: { slug: true, name: true, mapX: true, mapY: true } });
  const wa = c.whatsapp?.replace(/\D/g, "");

  return (
    <div>
      <section className="relative overflow-hidden" style={{ background: `linear-gradient(160deg, hsl(${c.hue} 28% 88%), #f7f2ea 72%)` }}>
        <svg viewBox="0 0 1200 300" className="absolute inset-x-0 bottom-0 h-[200px] w-full opacity-40" preserveAspectRatio="none" aria-hidden>
          {Array.from({ length: 14 }).map((_, i) => <path key={i} d={`M${i * 90 - 20} 300 V 150 A 40 40 0 0 1 ${i * 90 + 60} 150 V 300`} fill="none" stroke="#fbf8f3" strokeWidth="1.5" />)}
        </svg>
        <div className="container-x relative pt-8 pb-12">
          <Link href={`/vets?city=${c.city}`} className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-pine"><ArrowLeft className="size-4" /> Ветклиники · {CITIES[c.city]}</Link>
          <div className="mt-7 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <div className="flex flex-wrap gap-2">
                <span className={clsx("chip", state.open ? "bg-pine text-ivory" : "bg-paper/80 text-ink-700")}>
                  <span className={clsx("size-2 rounded-full", state.open ? "bg-brass-300 animate-pulse" : "bg-ink-300")} /> {state.text}
                </span>
                {c.emergency && <Chip tone="clay"><Siren className="size-3.5" /> Экстренные без записи</Chip>}
                <Chip className="bg-paper/80">С {c.founded} года</Chip>
                {c.demo && <DemoBadge className="bg-paper/80" />}
              </div>
              <h1 className="font-display mt-4 text-[54px] leading-[0.92] font-semibold text-pine sm:text-[84px]">{c.name}</h1>
              <p className="mt-4 flex items-start gap-1.5 text-[15px] text-ink-700"><MapPin className="mt-0.5 size-4 shrink-0" /> <span>{CITIES[c.city]}, {c.address}{c.district && <span className="text-ink-500"> · {c.district}</span>}{c.landmark && <span className="block text-[13px] text-ink-500">{c.landmark}</span>}</span></p>
              <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-ink-700">{c.about}</p>
              <div className="mt-6 flex flex-wrap gap-2">
                <a href="#book" className="btn-primary"><Stethoscope className="size-4" /> Записаться онлайн</a>
                <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="btn-dark"><Phone className="size-4" /> Позвонить</a>
                {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="btn-ghost bg-paper/70"><MessageCircle className="size-4" /> WhatsApp</a>}
              </div>
            </div>
            <TrustSeal level={lvl} size={150} className="hidden lg:block" />
          </div>
          <dl className="mt-10 grid grid-cols-2 gap-6 border-t border-ink/10 pt-6 sm:grid-cols-4">
            <div><dt className="flex items-center gap-1.5 font-display text-[36px] leading-none font-semibold text-pine">{rating.n ? rating.avg.toFixed(1) : "—"} <Star className="size-5 fill-brass text-brass" /></dt><dd className="mt-1 text-[12.5px] text-ink-500">{rating.n} {plural(rating.n, "отзыв", "отзыва", "отзывов")}</dd></div>
            <div><dt className="font-display text-[36px] leading-none font-semibold text-pine">{doctors.length}</dt><dd className="mt-1 text-[12.5px] text-ink-500">{plural(doctors.length, "врач", "врача", "врачей")} в команде</dd></div>
            <div><dt className="font-display text-[36px] leading-none font-semibold text-pine">{money(services.find((s) => s.key === "consult")?.price ?? services[0]?.price ?? 0)}</dt><dd className="mt-1 text-[12.5px] text-ink-500">первичный приём</dd></div>
            <div><dt className="font-display text-[36px] leading-none font-semibold text-pine">{c.shelterOff ? `−${c.shelterOff}%` : "—"}</dt><dd className="mt-1 text-[12.5px] text-ink-500">для животных из приютов</dd></div>
          </dl>
        </div>
      </section>

      <nav className="no-print sticky top-[72px] z-30 border-b border-ink/5 bg-ivory/95 backdrop-blur" aria-label="Разделы клиники">
        <div className="container-x flex gap-1 overflow-x-auto py-2 text-[13.5px] font-semibold [scrollbar-width:none]">
          {[["#prices", "Услуги и цены"], ["#doctors", "Врачи"], ["#reviews", "Отзывы"], ["#hours", "Часы и адрес"], ["#book", "Запись"]].map(([h, l]) => (
            <a key={h} href={h} className="shrink-0 rounded-full px-3.5 py-2 text-ink-700 transition hover:bg-paper hover:text-pine">{l}</a>
          ))}
        </div>
      </nav>

      <div className="container-x mt-10 grid gap-10 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0 space-y-16">
          <section id="prices" className="scroll-mt-32">
            <SectionHead eyebrow="Прозрачный прайс" title="Услуги и цены" text="Цены «от»: окончательную стоимость врач называет до процедуры. Если в чеке сумма выше прайса без объяснения, нажмите «Сообщить о проблеме» внизу страницы." className="!mb-6" />
            <div className="grid gap-4">
              {groups.map(({ g, items }) => (
                <div key={g} className="card overflow-hidden">
                  <p className="border-b border-ink/5 bg-paper px-5 py-3 text-[12px] font-bold tracking-wider text-ink-500 uppercase">{SERVICE_GROUP[g]}</p>
                  <ul className="divide-y divide-ink/5">
                    {items.map((s) => (
                      <li key={s.key} className="flex items-center justify-between gap-4 px-5 py-3.5">
                        <span className="min-w-0">
                          <span className="block text-[14.5px] font-semibold text-ink">{SERVICES[s.key].label}</span>
                          {SERVICES[s.key].hint && <span className="block text-[12.5px] text-ink-400">{SERVICES[s.key].hint}</span>}
                        </span>
                        <span className="flex shrink-0 items-center gap-3">
                          <span className="text-right">
                            <span className="block text-[15px] font-bold whitespace-nowrap text-pine">от {money(s.price)}</span>
                            {c.shelterOff > 0 && s.key !== "emergency" && <span className="block text-[11.5px] whitespace-nowrap text-brass-700">приюты: {money(Math.round(s.price * (1 - c.shelterOff / 100)))}</span>}
                          </span>
                          {s.key !== "hospital" && <Link href={`?service=${s.key}#book`} scroll={false} className="hidden rounded-full bg-pine/[0.07] px-3 py-1.5 text-[12px] font-bold text-pine transition hover:bg-pine hover:text-ivory sm:inline-block">Записаться</Link>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="card p-5">
                <p className="eyebrow text-clay">Кого лечат</p>
                <div className="mt-3 flex flex-wrap gap-1.5">{species.map((s) => <Chip key={s} tone="pine">{CLINIC_SPECIES[s]?.label}</Chip>)}</div>
              </div>
              <div className="card p-5">
                <p className="eyebrow text-clay">Оборудование</p>
                <ul className="mt-3 grid gap-1.5 text-[13.5px] text-ink-700">
                  {equipment.length ? equipment.map((e) => <li key={e} className="flex items-center gap-2"><Check className="size-4 text-pine" /> {EQUIPMENT[e]}</li>) : <li className="text-ink-400">Базовое: приём и процедуры</li>}
                </ul>
              </div>
            </div>
            {c.shelterCare && (
              <div className="mt-4 flex gap-4 rounded-4xl bg-pine p-6 text-ivory">
                <ShieldCheck className="size-7 shrink-0 text-brass-300" />
                <div>
                  <p className="font-display text-[24px] leading-tight font-semibold">Для приютов и бездомных животных</p>
                  <p className="mt-2 text-[14px] leading-relaxed text-ivory/75">{c.shelterCare}</p>
                </div>
              </div>
            )}
          </section>

          <section id="doctors" className="scroll-mt-32">
            <SectionHead eyebrow="Команда" title="Врачи" className="!mb-6" />
            <div className="grid gap-4 sm:grid-cols-2">
              {doctors.map((d, i) => (
                <div key={d.name} className="card flex gap-4 p-5">
                  <span className="grid size-14 shrink-0 place-items-center rounded-t-full rounded-b-2xl font-display text-[24px] font-semibold text-ivory" style={{ background: `hsl(${(c.hue + i * 40) % 360} 30% 35%)` }} aria-hidden>
                    {d.name.split(" ").map((w) => w[0]).join("")}
                  </span>
                  <div>
                    <p className="text-[15.5px] font-bold text-ink">{d.name}</p>
                    <p className="text-[13px] text-clay-700">{d.role}</p>
                    <p className="mt-1.5 text-[13px] leading-snug text-ink-500">{d.focus} · стаж {d.years} {plural(d.years, "год", "года", "лет")}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[12px] text-ink-400">Имена врачей в демо-версии вымышлены.</p>
          </section>

          <section id="reviews" className="scroll-mt-32">
            <SectionHead eyebrow="Отзывы после визитов" title="Что говорят владельцы" className="!mb-6" />
            <div className="card grid gap-6 p-6 sm:grid-cols-[180px_1fr]">
              <div>
                <p className="font-display text-[64px] leading-none font-semibold text-pine">{rating.n ? rating.avg.toFixed(1) : "—"}</p>
                <div className="mt-1 flex gap-0.5">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={clsx("size-4", i <= Math.round(rating.avg) ? "fill-brass text-brass" : "text-ink-300")} />)}</div>
                <p className="mt-1 text-[12.5px] text-ink-500">{rating.n} {plural(rating.n, "отзыв", "отзыва", "отзывов")}</p>
              </div>
              <div className="grid gap-1.5">
                {rating.bars.map((b) => (
                  <div key={b.s} className="flex items-center gap-3 text-[12.5px]">
                    <span className="w-3 text-ink-500">{b.s}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink/[0.07]"><div className="h-full rounded-full bg-brass" style={{ width: `${rating.n ? (b.n / rating.n) * 100 : 0}%` }} /></div>
                    <span className="w-5 text-right text-ink-400">{b.n}</span>
                  </div>
                ))}
                <div className="mt-2 flex flex-wrap gap-4 text-[12.5px] text-ink-500">
                  <span>Отношение к животному: <b className="text-ink">{avg("care")}</b></span>
                  <span>Понятность лечения и цены: <b className="text-ink">{avg("clarity")}</b></span>
                </div>
              </div>
            </div>
            <ul className="mt-4 grid gap-3">
              {c.reviews.map((r) => (
                <li key={r.id} className="card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-2 text-[14px] font-bold text-ink">
                      {r.name}
                      {r.visited && <span className="chip bg-pine-100 text-[11px] text-pine"><BadgeCheck className="size-3" /> Подтверждённый визит</span>}
                    </p>
                    <span className="flex items-center gap-2 text-[12px] text-ink-400">
                      <span className="flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={clsx("size-3.5", i <= r.rating ? "fill-brass text-brass" : "text-ink-300")} />)}</span>
                      {since(r.createdAt)}
                    </span>
                  </div>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-ink-700">{r.text}</p>
                  {r.reply && <p className="mt-3 rounded-2xl bg-ivory p-3.5 text-[13px] leading-relaxed text-ink-700"><b className="text-pine">Ответ клиники:</b> {r.reply}</p>}
                </li>
              ))}
            </ul>
            <details className="card mt-4 p-6">
              <summary className="cursor-pointer text-[15px] font-bold text-pine">Оставить отзыв</summary>
              <div className="mt-5"><ReviewForm clinicId={c.id} /></div>
            </details>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-32 lg:self-start">
          <div id="book" className="card scroll-mt-32 p-6">
            <p className="eyebrow text-clay">Онлайн-запись</p>
            <p className="font-display mt-1 mb-5 text-[30px] leading-tight font-semibold text-pine">Выберите время</p>
            <VetBookingForm clinicId={c.id} clinicName={c.name} services={services} species={species} days={days} shelterOff={c.shelterOff} preset={sp.service} />
          </div>

          <div id="hours" className="card scroll-mt-32 p-6">
            <p className="eyebrow text-clay">Часы работы</p>
            <ul className="mt-3 grid gap-1 text-[14px]">
              {WEEKDAYS_FULL.map((d, i) => (
                <li key={d} className={clsx("flex justify-between rounded-xl px-3 py-1.5", i === today && "bg-ivory font-bold")}>
                  <span className={i === today ? "text-pine" : "text-ink-500"}>{d}{i === today && " · сегодня"}</span>
                  <span className={clsx(!c.allDay && !hours[i] && "text-clay-700")}>{hoursLabel(hours[i] ?? null, c.allDay)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 overflow-hidden rounded-2xl">
              <CityMap city={c.city} base="/vets" label="ветклиник" active={c.slug} points={[{ slug: c.slug, name: c.name, x: c.mapX, y: c.mapY }, ...others.map((o) => ({ slug: o.slug, name: o.name, x: o.mapX, y: o.mapY }))]} />
            </div>
            <ul className="mt-4 space-y-2.5 text-[13.5px] text-ink-700">
              <li className="flex gap-2.5"><Phone className="size-4 shrink-0 text-pine" /> <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="font-semibold">{c.phone}</a></li>
              {c.instagram && <li className="flex gap-2.5"><AtSign className="size-4 shrink-0 text-pine" /> {c.instagram}</li>}
              <li className="flex gap-2.5"><CreditCard className="size-4 shrink-0 text-pine" /> {payment.map((x) => PAYMENT[x]).join(", ")}</li>
              <li className="flex gap-2.5"><Languages className="size-4 shrink-0 text-pine" /> {langs.map((x) => LANGS[x]).join(", ")}</li>
            </ul>
          </div>

          <div className="card p-6">
            <p className="eyebrow text-brass-700">Проверка Pet Care · {lvl}/4</p>
            <ul className="mt-4 space-y-3">
              {CLINIC_TRUST.map((t) => {
                const ok = c[t.key];
                return (
                  <li key={t.key} className="flex gap-3">
                    <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${ok ? "bg-brass text-paper" : "bg-ink/[0.06] text-ink-400"}`}>{ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}</span>
                    <span><b className={`text-[14px] ${ok ? "text-ink" : "text-ink-400"}`}>{t.title}</b><span className="block text-[12.5px] leading-snug text-ink-500">{t.text}</span></span>
                  </li>
                );
              })}
            </ul>
            {c.license && <p className="mt-4 text-[12px] text-ink-400">Лицензия {c.license}</p>}
            {c.verifiedAt && <p className="text-[12px] text-ink-400">Последняя проверка: {date(c.verifiedAt)}</p>}
          </div>

          <div className="card p-6">
            <p className="eyebrow text-clay">Что взять на приём</p>
            <ul className="mt-3 grid gap-2 text-[13.5px] text-ink-700">
              {VISIT_PREP.map((v) => <li key={v} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-pine" /> {v}</li>)}
            </ul>
          </div>
          <div className="px-2"><ComplaintForm target={`clinic:${c.slug}`} /></div>
        </aside>
      </div>
    </div>
  );
}
