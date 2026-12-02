import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, ShieldCheck } from "lucide-react";
import { GUIDES, GUIDE_CATEGORIES } from "@/lib/guides";
import { FilterGroup, PageHero, type Params } from "@/components/FilterBar";
import { Chip } from "@/components/ui";
import { PetPortrait } from "@/components/PetPortrait";

export const metadata: Metadata = { title: "Ответственное владение" };

const PATH = [
  ["Перед решением", "Готов ли я? Деньги, время, жильё", ["/ready", "before-adoption", "cost-of-care"]],
  ["Первые недели", "Адаптация собаки и кошки", ["dog-first-month", "cat-first-week"]],
  ["Всю жизнь", "Здоровье, поведение и закон", ["vaccination", "sterilization", "walks-socialization", "owner-duties-law"]],
] as const;

export default async function CarePage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const list = GUIDES.filter((g) => (!p.cat || g.category === p.cat) && (!p.species || g.species === p.species || g.species === "all"));
  return (
    <>
      <PageHero
        eyebrow="Responsible Ownership · Expert Guides · Education"
        title={<>Знания, за которыми <span className="italic font-medium text-clay">стоят источники</span></>}
        text="Каждый материал опирается на открытые рекомендации WSAVA, International Cat Care, ASPCA и закон РК. Под статьёй — дата сверки и список источников. Материалы не заменяют консультацию ветврача."
        aside={
          <div className="flex items-center gap-4 rounded-4xl bg-brass-50 p-6 ring-1 ring-brass-100">
            <BookOpenCheck className="size-10 shrink-0 text-brass-700" />
            <p className="text-[13.5px] leading-relaxed text-brass-700"><b>Правило редакции:</b> без источника материал не публикуется. Советы пересматриваются раз в год или когда меняются рекомендации.</p>
          </div>
        }
      />

      {/* маршрут владельца */}
      <section className="container-x mb-14">
        <div className="grid gap-4 md:grid-cols-3">
          {PATH.map(([title, sub, slugs], i) => (
            <div key={title} className="relative overflow-hidden rounded-4xl bg-pine p-7 text-ivory">
              <span className="font-display text-[56px] leading-none font-semibold text-brass-300/40">0{i + 1}</span>
              <p className="font-display mt-2 text-[30px] font-semibold">{title}</p>
              <p className="text-[13.5px] text-ivory/60">{sub}</p>
              <ul className="mt-5 space-y-2">
                {slugs.map((s) => {
                  const g = GUIDES.find((x) => x.slug === s);
                  const href = s.startsWith("/") ? s : `/care/${s}`;
                  return (
                    <li key={s}>
                      <Link href={href} className="group flex items-center justify-between gap-2 rounded-2xl bg-ivory/[0.06] px-4 py-3 text-[14px] font-semibold transition hover:bg-ivory/[0.12]">
                        {g?.title ?? "Симулятор: готов ли я к питомцу?"} <ArrowRight className="size-4 shrink-0 text-brass-300 transition group-hover:translate-x-1" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x mb-14">
        <Link href="/animals" className="group flex flex-col gap-4 rounded-4xl bg-linen p-7 transition hover:bg-linen-300 sm:flex-row sm:items-center sm:justify-between">
          <span>
            <span className="eyebrow text-clay">Не только кошки и собаки</span>
            <span className="font-display mt-1 block text-[30px] leading-tight font-semibold text-pine">Справочник по 8 видам: корм, уход, здоровье, разведение</span>
          </span>
          <span className="btn-dark shrink-0">Все животные <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
        </Link>
      </section>

      <section className="container-x">
        <div className="mb-8 flex flex-col gap-3">
          <FilterGroup label="Тема" name="cat" options={Object.entries(GUIDE_CATEGORIES).map(([k, v]) => [k, v.label])} params={p} base="/care" />
          <FilterGroup label="Для кого" name="species" options={[["dog", "Собаки"], ["cat", "Кошки"]]} params={p} base="/care" />
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {list.map((g, i) => (
            <Link key={g.slug} href={`/care/${g.slug}`} className="card group flex flex-col p-7 transition duration-500 hover:-translate-y-1 hover:shadow-lift">
              <div className="flex items-start justify-between">
                <Chip tone={GUIDE_CATEGORIES[g.category].tone}>{GUIDE_CATEGORIES[g.category].label}</Chip>
                <span className="text-[12px] text-ink-400">{g.minutes} мин</span>
              </div>
              <h3 className="font-display mt-5 text-[28px] leading-[1.08] font-semibold text-pine">{g.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-500">{g.lead}</p>
              <div className="mt-auto flex items-center gap-3 pt-6">
                <span className="w-9"><PetPortrait species={i % 2 ? "cat" : "dog"} coat={{ base: "#1f3d33", light: "#3f6b5b", pattern: "solid", ears: "up", bg: "#ede4d6" }} bandana={null} /></span>
                <span className="text-[12.5px] leading-tight"><b className="text-ink">{g.expert.name}</b><span className="block text-ink-400">{g.expert.role}</span></span>
                <ShieldCheck className="ml-auto size-4 text-brass" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
