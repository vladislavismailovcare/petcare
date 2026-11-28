import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { db } from "@/lib/db";
import { FilterGroup, PageHero, hrefWith, type Params } from "@/components/FilterBar";
import { StreetMap } from "@/components/StreetMap";
import { LostForm } from "@/components/StreetForms";
import { LostCard } from "@/components/LostCard";
import { Empty } from "@/components/ui";
import { CITIES } from "@/lib/catalog";
import { getLang } from "@/lib/lang";
import { t } from "@/lib/i18n";
import { LOST_SPECIES, matchScore } from "@/lib/street";

export const metadata: Metadata = { title: "Потерялся / Нашёл", description: "Объявления о потерянных и найденных животных с картой и автоматическим подбором совпадений." };
export const dynamic = "force-dynamic";

export default async function LostPage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const lang = await getLang();
  const L = (x: string) => t(lang, x);
  const city = p.city && CITIES[p.city] ? p.city : "almaty";
  const all = await db.lostPost.findMany({ where: { status: { in: ["active", "resolved"] } }, orderBy: { date: "desc" } });
  const active = all.filter((x) => x.status === "active");
  const list = all
    .filter((x) => x.city === city)
    .filter((x) => !p.kind || x.kind === p.kind)
    .filter((x) => !p.species || x.species === p.species)
    .sort((a, b) => Number(a.status === "resolved") - Number(b.status === "resolved"));
  const matchesOf = (x: (typeof all)[number]) => active.filter((o) => matchScore(x, o) >= 60).length;
  const resolved = all.filter((x) => x.status === "resolved").length;

  return (
    <>
      <PageHero
        eyebrow={L("Потерялся · Нашёл")}
        title={<>{L("Помогаем вернуться")} <span className="italic font-medium text-clay">{L("домой")}</span></>}
        text="Разместите объявление за две минуты. Pet Care сразу сравнит его с найденными и потерянными животными рядом: вид, окрас, район, даты и приметы. Ваш телефон не публикуется, так что мошенники «нашедшие» его не получат."
        aside={
          <div className="rounded-4xl bg-clay p-6 text-white shadow-clay">
            <p className="eyebrow text-clay-100">Первые 24 часа решают</p>
            <ol className="mt-4 grid gap-2.5 text-[14px]">
              <li>1. Обойдите двор и подъезды, позовите тихо и спокойно</li>
              <li>2. Разместите объявление здесь, с точным местом и приметами</li>
              <li>3. Обзвоните ветклиники и приюты рядом: туда часто приносят найденных</li>
              <li>4. Если есть чип, сообщите номер в клинику</li>
            </ol>
            <a href="#post" className="mt-5 inline-flex rounded-full bg-white px-5 py-2.5 text-[14px] font-bold text-clay">{L("Разместить объявление")}</a>
          </div>
        }
      >
        <p className="mt-5 text-[13.5px] text-ink-500"><b className="text-pine">{active.length}</b> активных объявлений · <b className="text-pine">{resolved}</b> {resolved === 1 ? "питомец вернулся" : "питомцев вернулись"} домой</p>
      </PageHero>

      <section className="container-x">
        <div className="mb-5 flex flex-wrap gap-x-6 gap-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[12px] font-bold tracking-wider text-ink-400 uppercase">Город</span>
            {Object.entries(CITIES).map(([k, v]) => <Link key={k} href={hrefWith("/lost", p, { city: k })} className={k === city ? "chip bg-pine text-ivory" : "chip bg-paper text-ink-700 ring-1 ring-ink/10 hover:ring-ink/30"}>{v}</Link>)}
          </div>
          <FilterGroup label="Объявления" name="kind" params={p} base="/lost" options={[["lost", "Потерялись"], ["found", "Нашлись"]]} />
          <FilterGroup label="Кто" name="species" params={p} base="/lost" options={Object.entries(LOST_SPECIES)} />
        </div>
        <div className="grid gap-6 lg:grid-cols-[1fr_1.25fr]">
          <div className="card self-start overflow-hidden p-2 lg:sticky lg:top-28">
            <StreetMap city={city} label={`Объявления: ${CITIES[city]}`} dots={list.filter((x) => x.status === "active").map((x) => ({ id: x.id, x: x.x, y: x.y, color: x.kind === "lost" ? "#c2603a" : "#1f3d33", ring: true, size: 1.5, href: `/lost/${x.id}`, title: `${x.kind === "lost" ? "Потерялся" : "Найден"}: ${x.petName ?? LOST_SPECIES[x.species]} · ${x.landmark}` }))} />
            <p className="flex gap-4 px-3 py-3 text-[12px] text-ink-500"><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-clay" /> потерялся</span><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-pine" /> найден</span></p>
          </div>
          <div className="grid content-start gap-3">
            {list.map((x) => <LostCard key={x.id} post={x} matches={matchesOf(x)} />)}
            {!list.length && <Empty title="Объявлений нет" text="В этом городе сейчас никто не ищет питомца. Хорошая новость." />}
          </div>
        </div>
      </section>

      <section id="post" className="container-x mt-16 grid scroll-mt-28 gap-10 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="eyebrow text-clay">Объявление</p>
          <h2 className="font-display mt-3 text-[38px] leading-[1.02] font-semibold text-pine sm:text-[48px]">{L("Потеряли")} <span className="italic font-medium text-clay">{L("или нашли?")}</span></h2>
          <ul className="mt-6 grid gap-3 text-[14.5px] text-ink-700">
            <li className="flex gap-2"><Search className="mt-0.5 size-4 shrink-0 text-clay" /> Подбор совпадений сравнивает вид, город, окрас, район, расстояние, даты и слова в приметах.</li>
            <li className="flex gap-2"><Search className="mt-0.5 size-4 shrink-0 text-clay" /> Люди отвечают через форму. Вы видите их телефоны по номеру LF-…, а ваш номер скрыт.</li>
            <li className="flex gap-2"><Search className="mt-0.5 size-4 shrink-0 text-clay" /> Нашли животное? Сначала проверьте чип в любой ветклинике: это бесплатно и занимает минуту.</li>
            <li className="flex gap-2"><Search className="mt-0.5 size-4 shrink-0 text-clay" /> Никогда не переводите деньги «нашедшему» до встречи и не называйте все приметы: попросите описать особую.</li>
          </ul>
        </div>
        <div className="card p-6 sm:p-8"><LostForm defaultKind={p.kind === "found" ? "found" : "lost"} /></div>
      </section>
    </>
  );
}
