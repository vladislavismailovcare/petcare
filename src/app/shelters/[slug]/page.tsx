import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Clock, Globe, AtSign as Instagram, MapPin, Phone, Printer, Receipt, X } from "lucide-react";
import { db } from "@/lib/db";
import { FundCard, OpportunityCard, PetCard, RequestCard } from "@/components/cards";
import { ComplaintForm } from "@/components/forms";
import { CityMap } from "@/components/Maps";
import { Chip, DemoBadge, SectionHead, TrustSeal } from "@/components/ui";
import { CITIES, SHELTER_KIND, TRUST_LEVELS, trustLevel } from "@/lib/catalog";
import { date, money, num } from "@/lib/format";
import { hoursText, responseStats } from "@/lib/trust";
import { VerifyLinks } from "@/components/VerifyLinks";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = await db.shelter.findUnique({ where: { slug: (await params).slug } });
  return { title: s?.name ?? "Приют" };
}

export default async function ShelterPage({ params }: { params: Promise<{ slug: string }> }) {
  const s = await db.shelter.findUnique({
    where: { slug: (await params).slug },
    include: {
      pets: { where: { status: { not: "adopted" } }, orderBy: { arrivedAt: "asc" } },
      requests: { where: { status: { in: ["open", "progress", "done"] } }, orderBy: { createdAt: "desc" } },
      fundraisers: { include: { pet: true, reports: true }, orderBy: { createdAt: "desc" } },
      opportunities: { where: { status: "open" } },
    },
  });
  if (!s || s.status !== "published") notFound();
  const lvl = trustLevel(s);
  const [adopted, resp] = await Promise.all([db.pet.count({ where: { shelterId: s.id, status: "adopted" } }), responseStats(s.id)]);
  const reportedSum = s.fundraisers.reduce((a, f) => a + f.reports.filter((r) => r.checked).reduce((b, r) => b + r.amount, 0), 0);

  return (
    <div>
      <section className="relative overflow-hidden" style={{ background: `linear-gradient(160deg, hsl(${s.hue} 30% 88%), #f7f2ea 70%)` }}>
        <svg viewBox="0 0 1200 300" className="absolute inset-x-0 bottom-0 h-[220px] w-full opacity-50" preserveAspectRatio="none" aria-hidden>
          {Array.from({ length: 14 }).map((_, i) => <path key={i} d={`M${i * 90 - 20} 300 V 150 A 40 40 0 0 1 ${i * 90 + 60} 150 V 300`} fill="none" stroke="#fbf8f3" strokeWidth="1.5" />)}
        </svg>
        <div className="container-x relative pt-8 pb-14">
          <Link href="/shelters" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-pine"><ArrowLeft className="size-4" /> Реестр приютов</Link>
          <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <Chip tone="ink" className="bg-paper/80">{SHELTER_KIND[s.kind]} · с {s.founded} года</Chip>{s.demo && <DemoBadge className="ml-2 bg-paper/80" />}
              <h1 className="font-display mt-4 text-[56px] leading-[0.92] font-semibold text-pine sm:text-[88px]">{s.name}</h1>
              <p className="mt-4 flex items-center gap-1.5 text-[15px] text-ink-700"><MapPin className="size-4" /> {CITIES[s.city]}, {s.address}</p>
              <p className="mt-5 max-w-2xl text-[16.5px] leading-relaxed text-ink-700">{s.about}</p>
            </div>
            <TrustSeal level={lvl} size={150} className="hidden lg:block" />
          </div>
          <dl className="mt-10 grid grid-cols-2 gap-6 border-t border-ink/10 pt-6 sm:grid-cols-4">
            {[[num(s.animalsNow), "животных сейчас"], [num(s.capacity), "мест в приюте"], [num(adopted), "уже дома через платформу"], [money(reportedSum), "отчитано чеками"]].map(([v, l]) => (
              <div key={l}><dt className="font-display text-[36px] leading-none font-semibold text-pine">{v}</dt><dd className="mt-1 text-[12.5px] text-ink-500">{l}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <div className="container-x mt-12 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          {/* Нужды */}
          {s.requests.length > 0 && (
            <section>
              <SectionHead eyebrow="Актуальные потребности" title="Что нужно сейчас" className="!mb-6" />
              <div className="grid gap-4 md:grid-cols-2">{s.requests.slice(0, 4).map((r) => <RequestCard key={r.id} r={r} shelter={s} />)}</div>
            </section>
          )}
          {s.pets.length > 0 && (
            <section className="mt-16">
              <SectionHead eyebrow="Ищут дом" title={`${s.pets.length} в ожидании семьи`} className="!mb-6" />
              <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3">{s.pets.map((p) => <PetCard key={p.id} pet={p} />)}</div>
            </section>
          )}
          {s.fundraisers.length > 0 && (
            <section className="mt-16">
              <SectionHead eyebrow="Сборы и отчёты" title="Куда идут деньги" className="!mb-6" />
              <div className="grid gap-4">{s.fundraisers.map((f) => <FundCard key={f.id} f={f} shelter={s} pet={f.pet} />)}</div>
            </section>
          )}
          {s.opportunities.length > 0 && (
            <section className="mt-16">
              <SectionHead eyebrow="Волонтёрство" title="Нужны руки" className="!mb-6" />
              <div className="grid gap-4 md:grid-cols-2">{s.opportunities.map((o) => <OpportunityCard key={o.id} o={o} shelter={s} />)}</div>
              <Link href="/volunteer" className="btn-ghost mt-5">Подобрать задачу по навыкам</Link>
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            <p className="eyebrow text-brass-700">Проверка Pet Care · {lvl}/4</p>
            <ul className="mt-4 space-y-3">
              {TRUST_LEVELS.map((t) => {
                const ok = s[t.key];
                return (
                  <li key={t.key} className="flex gap-3">
                    <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${ok ? "bg-brass text-paper" : "bg-ink/[0.06] text-ink-400"}`}>{ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}</span>
                    <span><b className={`text-[14px] ${ok ? "text-ink" : "text-ink-400"}`}>{t.title}</b><span className="block text-[12.5px] leading-snug text-ink-500">{t.text}</span></span>
                  </li>
                );
              })}
            </ul>
            {s.verifiedAt && <p className="mt-4 text-[12px] text-ink-400">Последняя проверка: {date(s.verifiedAt)}</p>}
            <p className="mt-3 flex items-center gap-2 text-[13px] text-ink-700"><Clock className="size-4 text-pine" /> Отвечает на анкеты: <b>{hoursText(resp.median)}</b></p>
            <Link href={`/shelters/${s.slug}/check`} className="btn-ghost mt-4 w-full justify-center">Паспорт проверки приюта</Link>
            {s.accountNote && (
              <p className="mt-4 flex gap-2 rounded-2xl bg-brass-50 p-4 text-[12.5px] leading-relaxed text-brass-700 ring-1 ring-brass-100">
                <Receipt className="size-4 shrink-0" /> <span><b>Куда идут пожертвования:</b> {s.accountNote}{s.bin && <> · БИН {s.bin}</>}</span>
              </p>
            )}
            {s.bin && <VerifyLinks kind="bin" value={s.bin} className="mt-3" />}
          </div>
          <div className="card p-6">
            <p className="eyebrow text-clay">Посещение и контакты</p>
            <ul className="mt-4 space-y-3 text-[14px]">
              <li className="flex gap-2.5"><Clock className="size-4 shrink-0 text-pine" /> {s.visitHours}</li>
              <li className="flex gap-2.5"><Phone className="size-4 shrink-0 text-pine" /> <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="font-semibold">{s.phone}</a></li>
              {s.instagram && <li className="flex gap-2.5"><Instagram className="size-4 shrink-0 text-pine" /> @{s.instagram}</li>}
              {s.website && <li className="flex gap-2.5"><Globe className="size-4 shrink-0 text-pine" /> {s.website}</li>}
            </ul>
            <p className="mt-4 rounded-2xl bg-ivory p-4 text-[13px] leading-relaxed text-ink-700">{s.visitRules}</p>
            <div className="mt-4 overflow-hidden rounded-2xl"><CityMap city={s.city} points={[{ slug: s.slug, name: s.name, x: s.mapX, y: s.mapY }]} active={s.slug} /></div>
          </div>
          <Link href={`/print/shelter/${s.slug}`} className="card flex items-center gap-3 p-5 text-[14px] font-semibold text-pine transition hover:shadow-lift">
            <Printer className="size-5" /> Стенд с QR для входа в приют
          </Link>
          <div className="px-2"><ComplaintForm target={`shelter:${s.slug}`} /></div>
        </aside>
      </div>
    </div>
  );
}
