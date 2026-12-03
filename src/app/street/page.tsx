import type { Metadata } from "next";
import { photoSrc } from "@/lib/photo";
import Link from "next/link";
import { AlertTriangle, ArrowRight, HeartHandshake, Scissors, ShieldCheck, Syringe, Tag } from "lucide-react";
import { db } from "@/lib/db";
import { FilterGroup, PageHero, hrefWith, type Params } from "@/components/FilterBar";
import { StreetMap, type Dot } from "@/components/StreetMap";
import { StreetForm } from "@/components/StreetForms";
import { CITIES } from "@/lib/catalog";
import { getLang } from "@/lib/lang";
import { t } from "@/lib/i18n";
import { CONDITION, OSVV_STEPS, STREET_SPECIES, STREET_STATUS, WHO_TARGET } from "@/lib/street";
import { plural, since } from "@/lib/format";

export const metadata: Metadata = {
  title: "Бездомные рядом · ОСВВ",
  description: "Отметьте бездомное животное на карте: волонтёры и клиники-партнёры стерилизуют, привьют и вернут его. Гуманная альтернатива отлову.",
};
export const dynamic = "force-dynamic";

const DONE = ["neutered", "returned", "adopted"];
// фото с места видно всем только после проверки модератором
const showPhoto = (r: { photo: string | null; status: string }) => Boolean(r.photo) && r.status !== "new";

export default async function StreetPage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const lang = await getLang();
  const L = (x: string) => t(lang, x);
  const city = p.city && CITIES[p.city] ? p.city : "almaty";
  const all = await db.streetReport.findMany({ where: { status: { not: "rejected" } }, orderBy: { createdAt: "desc" } });
  const here = all.filter((r) => r.city === city);
  const shown = here.filter((r) => !p.species || r.species === p.species).filter((r) => !p.status || (p.status === "done" ? DONE.includes(r.status) : r.status === p.status));

  const known = here.reduce((a, r) => a + r.count, 0);
  const safe = here.filter((r) => r.vaccinated).reduce((a, r) => a + r.count, 0);
  const pct = known ? Math.round((safe / known) * 100) : 0;
  const waiting = here.filter((r) => ["confirmed", "inwork"].includes(r.status));
  const urgent = here.filter((r) => r.status !== "returned" && CONDITION[r.condition]?.urgent && !DONE.includes(r.status));

  const dotsFor = (list: typeof all): Dot[] =>
    list.map((r) => ({
      id: r.id, x: r.x, y: r.y, color: STREET_STATUS[r.status]?.color ?? "#8d8b82", ring: CONDITION[r.condition]?.urgent && !DONE.includes(r.status),
      size: 1 + Math.min(r.count, 5) * 0.25, title: `${STREET_SPECIES[r.species]}${r.count > 1 ? ` × ${r.count}` : ""} · ${STREET_STATUS[r.status].label} · ${r.landmark}`,
    }));
  const byCity: Record<string, Dot[]> = {};
  for (const c of Object.keys(CITIES)) byCity[c] = dotsFor(all.filter((r) => r.city === c));

  return (
    <>
      <PageHero
        eyebrow={L("Бездомные рядом · ОСВВ")}
        title={<>{L("Не отлов, а")} <span className="italic font-medium text-clay">{L("стерилизация и прививка")}</span></>}
        text="Видите собаку или кошку без хозяина? Отметьте её на схеме. Волонтёры отвезут животное в клинику-партнёр, там его стерилизуют, привьют от бешенства и поставят бирку на ухо. Потом оно вернётся на своё место или найдёт дом. Отметки не передаются в службы отлова."
        aside={
          <div className="rounded-4xl bg-pine p-6 text-ivory">
            <p className="eyebrow text-brass-300">{CITIES[city]} · защищены от бешенства</p>
            <p className="font-display mt-3 text-[64px] leading-none font-semibold">{pct}%</p>
            <p className="mt-2 text-[13.5px] text-ivory/70">{safe} из {known} известных бездомных {plural(known, "животного", "животных", "животных")} стерилизованы и привиты</p>
            <div className="relative mt-5 h-3 rounded-full bg-ivory/10">
              <div className="h-3 rounded-full bg-brass-300 transition-all" style={{ width: `${Math.min(100, pct)}%` }} />
              <div className="absolute -top-1.5 h-6 w-0.5 bg-clay" style={{ left: `${WHO_TARGET}%` }} />
            </div>
            <p className="mt-2 flex justify-between text-[11.5px] text-ivory/60"><span>0%</span><span className="font-bold text-clay-200" style={{ marginLeft: `${WHO_TARGET - 12}%` }}>цель ВОЗ {WHO_TARGET}%</span><span>100%</span></p>
            <p className="mt-4 text-[12.5px] leading-relaxed text-ivory/60">ВОЗ: бешенство останавливается, когда привито не меньше {WHO_TARGET}% собак. По данным Минэкологии, в 2025 году стерилизовали только 13% отловленных собак.</p>
          </div>
        }
      >
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="#report" className="btn-primary">{L("Отметить животное")}</a>
          <Link href="/lost" className="btn-ghost">{L("Потерялся или нашёлся питомец")}</Link>
        </div>
      </PageHero>

      <section className="container-x">
        <div className="mb-4 flex flex-wrap gap-x-6 gap-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[12px] font-bold tracking-wider text-ink-400 uppercase">Город</span>
            {Object.entries(CITIES).map(([k, v]) => <Link key={k} href={hrefWith("/street", p, { city: k })} className={k === city ? "chip bg-pine text-ivory" : "chip bg-paper text-ink-700 ring-1 ring-ink/10 hover:ring-ink/30"}>{v}</Link>)}
          </div>
          <FilterGroup label="Кто" name="species" params={p} base="/street" options={[["dog", "Собаки"], ["cat", "Кошки"]]} />
          <FilterGroup label="Этап" name="status" params={p} base="/street" options={[["confirmed", "Ждут волонтёра"], ["inwork", "В работе"], ["done", "Стерилизованы"]]} />
        </div>
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="card overflow-hidden p-2">
            <StreetMap city={city} dots={dotsFor(shown)} label={`Карта отметок: ${CITIES[city]}`} />
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5 px-3 py-3 text-[12px] text-ink-500">
              {["new", "confirmed", "inwork", "neutered", "returned", "adopted"].map((k) => (
                <li key={k} className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: STREET_STATUS[k].color }} /> {STREET_STATUS[k].label}</li>
              ))}
              <li className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-clay/25 ring-2 ring-clay/30" /> срочно</li>
            </ul>
          </div>
          <div className="grid content-start gap-4">
            <div className="grid grid-cols-3 gap-3">
              {[["Отмечено", known], ["Ждут помощи", waiting.reduce((a, r) => a + r.count, 0)], ["Привиты", safe]].map(([l, v]) => (
                <div key={l as string} className="card p-4"><p className="font-display text-[34px] leading-none font-semibold text-pine">{v}</p><p className="mt-1.5 text-[12px] text-ink-500">{l}</p></div>
              ))}
            </div>
            {urgent.length > 0 && (
              <div className="rounded-3xl bg-clay-50 p-5 ring-1 ring-clay-200">
                <p className="flex items-center gap-2 text-[13px] font-bold text-clay-700"><AlertTriangle className="size-4" /> Срочно: {urgent.length} {plural(urgent.length, "отметка", "отметки", "отметок")}</p>
                <ul className="mt-3 grid gap-2.5 text-[13px] text-clay-700">
                  {[...urgent].sort((a, b) => Number(showPhoto(b)) - Number(showPhoto(a))).slice(0, 4).map((r) => (
                    <li key={r.id} className="flex items-center gap-3">
                      {showPhoto(r) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photoSrc("street", r.id, r.photo!)} alt={`Фото с места: ${r.landmark}`} className="size-14 shrink-0 rounded-xl object-cover ring-2 ring-white" />
                      ) : null}
                      <span>
                        {!showPhoto(r) && "· "}<b>{CONDITION[r.condition].label}{r.count > 1 ? ` × ${r.count}` : ""}</b>: {r.landmark} <span className="opacity-60">· {since(r.createdAt)}</span>
                        {showPhoto(r) && <span className="mt-0.5 flex items-center gap-1 text-[11.5px] font-bold text-pine"><ShieldCheck className="size-3.5" /> фото подтверждено модератором</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="card p-5">
              <p className="eyebrow text-pine">Ждут волонтёра</p>
              <ul className="mt-3 grid gap-2.5">
                {waiting.slice(0, 5).map((r) => (
                  <li key={r.id} className="flex items-start justify-between gap-3 text-[13.5px]">
                    {showPhoto(r) && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photoSrc("street", r.id, r.photo!)} alt={`Фото с места: ${r.landmark}`} className="size-11 shrink-0 rounded-lg object-cover" />
                    )}
                    <span className="flex-1"><b className="text-ink">{STREET_SPECIES[r.species]}{r.count > 1 ? ` × ${r.count}` : ""}</b> <span className="text-ink-500">· {r.district ? `${r.district}, ` : ""}{r.landmark}</span></span>
                    <span className="chip shrink-0 text-[11px]" style={{ background: `${STREET_STATUS[r.status].color}22`, color: STREET_STATUS[r.status].color }}>{STREET_STATUS[r.status].label}</span>
                  </li>
                ))}
                {!waiting.length && <li className="text-[13.5px] text-ink-500">Сейчас все отмеченные животные в работе. Спасибо!</li>}
              </ul>
              <Link href="/volunteer" className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] font-bold text-clay">Стать волонтёром ОСВВ <ArrowRight className="size-4" /></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="container-x mt-16">
        <h2 className="font-display text-[38px] font-semibold text-pine sm:text-[48px]">{L("Путь животного")} <span className="italic font-medium text-clay">{L("после вашей отметки")}</span></h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-5">
          {[
            [ShieldCheck, OSVV_STEPS[0], "Модератор проверяет отметку и объединяет повторы"],
            [HeartHandshake, OSVV_STEPS[1], "Животное в списке. Его видят волонтёры района"],
            [Syringe, OSVV_STEPS[2], "Волонтёр с переноской или ловушкой везёт в клинику-партнёр"],
            [Scissors, OSVV_STEPS[3], "Операция, прививка от бешенства, обработка от паразитов"],
            [Tag, OSVV_STEPS[4], "Бирка на ухе, возвращение на место или новая семья"],
          ].map(([I, t, d], i) => {
            const Icon = I as typeof Tag;
            return (
              <li key={t as string} className="card p-5">
                <span className="grid size-10 place-items-center rounded-full bg-pine text-ivory"><Icon className="size-5" /></span>
                <p className="mt-3 text-[12px] font-bold text-clay">Шаг {i + 1}</p>
                <p className="mt-1 text-[15px] font-bold text-ink">{t as string}</p>
                <p className="mt-1.5 text-[13px] leading-snug text-ink-500">{d as string}</p>
              </li>
            );
          })}
        </ol>
        <p className="mt-5 max-w-3xl text-[14px] leading-relaxed text-ink-500">Почему так. Животное с биркой не даёт потомства, защищено от бешенства и держит свою территорию: новые стаи туда не приходят. Это метод ОСВВ (отлов, стерилизация, вакцинация, возврат), который рекомендуют ВОЗ и Всемирная организация здоровья животных (WOAH). Клиники-партнёры Pet Care делают операции для таких животных со скидкой.</p>
      </section>

      <section id="report" className="container-x mt-16 grid scroll-mt-28 gap-10 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="eyebrow text-clay">Отметка за минуту</p>
          <h2 className="font-display mt-3 text-[38px] leading-[1.02] font-semibold text-pine sm:text-[48px]">{L("Вижу животное")} <span className="italic font-medium text-clay">{L("без хозяина")}</span></h2>
          <ul className="mt-6 grid gap-3 text-[14.5px] text-ink-700">
            <li>· Регистрация не нужна. Номер ST-… покажет, что стало с животным.</li>
            <li>· Если животное ранено или с детёнышами, выберите это в состоянии: отметку передадут волонтёрам сегодня.</li>
            <li>· Приложите фото: модератор сверит его и подтвердит отметку, после этого фото увидят волонтёры.</li>
            <li>· Агрессивная собака: держитесь на расстоянии и не кормите её. Укусили — сразу в травмпункт за прививкой.</li>
            <li>· Видите бирку на ухе? Животное уже стерилизовано и привито, отмечать не нужно.</li>
          </ul>
        </div>
        <div className="card p-6 sm:p-8"><StreetForm defaultCity={city} dots={byCity} /></div>
      </section>
    </>
  );
}
