import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Feather, Heart, PenLine, ShieldCheck } from "lucide-react";
import { db } from "@/lib/db";
import { FilterGroup, PageHero, type Params } from "@/components/FilterBar";
import { StoryArt, StoryCard } from "@/components/StoryCard";
import { Empty, SectionHead } from "@/components/ui";
import { STORY_KIND } from "@/lib/stories";
import { num } from "@/lib/format";

export const metadata: Metadata = { title: "Трогательные истории", description: "Настоящие истории животных из приютов: как их нашли, вылечили и как они живут дома. Каждую историю проверяет приют." };
export const dynamic = "force-dynamic";

export default async function StoriesPage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const where = { status: "published", ...(p.kind ? { kind: p.kind } : {}), ...(p.sp ? { species: p.sp } : {}) };
  const [list, featured, totals, letters] = await Promise.all([
    db.story.findMany({ where, orderBy: [{ featured: "desc" }, { createdAt: "desc" }] }),
    db.story.findFirst({ where: { status: "published", featured: true }, orderBy: { createdAt: "desc" } }),
    db.story.aggregate({ where: { status: "published" }, _count: true, _sum: { helpers: true, hearts: true } }),
    db.story.findMany({ where: { status: "published", kind: "letter" }, orderBy: { createdAt: "desc" }, take: 3 }),
  ]);
  const showFeatured = featured && !p.kind && !p.sp;
  const rest = list.filter((s) => !(showFeatured && s.id === featured!.id));

  return (
    <>
      <PageHero
        eyebrow="Трогательные истории"
        title={<>Ради этих историй <span className="italic font-medium text-clay">всё и затевалось</span></>}
        text="Как Найда встала на лапы после операции, как Граф перестал сторожить пустую стройку, как пятерых щенков забрали из-под теплотрассы. Каждую историю подтверждает приют, а под ней видно, кто помог и сколько это стоило."
        aside={
          <div className="grid grid-cols-3 gap-3 rounded-4xl bg-linen p-6">
            {[[totals._count, "историй"], [totals._sum.helpers ?? 0, "человек помогли"], [totals._sum.hearts ?? 0, "раз тронуло"]].map(([v, l]) => (
              <div key={String(l)}><p className="font-display text-[38px] leading-none font-semibold text-pine">{num(Number(v))}</p><p className="mt-1.5 text-[12.5px] leading-snug text-ink-700">{l}</p></div>
            ))}
            <Link href="/stories/new" className="btn-dark col-span-3 mt-2 !py-3"><PenLine className="size-4" /> Рассказать свою историю</Link>
          </div>
        }
      />

      {showFeatured && (
        <section className="container-x">
          <p className="eyebrow mb-4 text-clay-700">История недели</p>
          <StoryCard s={featured!} big />
        </section>
      )}

      <section className="container-x mt-12">
        <div className="card mb-8 grid gap-4 p-5 sm:p-6">
          <FilterGroup label="О чём" name="kind" options={Object.entries(STORY_KIND).map(([k, v]) => [k, v.label])} params={p} base="/stories" />
          <FilterGroup label="Кто" name="sp" options={[["dog", "Собаки"], ["cat", "Кошки"]]} params={p} base="/stories" />
        </div>
        {rest.length === 0 ? (
          <Empty title="Таких историй пока нет" text="Может, первой будет ваша?"><Link href="/stories/new" className="btn-dark">Рассказать историю</Link></Empty>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{rest.map((s) => <StoryCard key={s.id} s={s} />)}</div>
        )}
      </section>

      {letters.length > 0 && !p.kind && (
        <section className="container-x mt-20">
          <SectionHead eyebrow="Письма из дома" title={<>Через полгода <span className="italic font-medium text-clay">после «да»</span></>} text="Приют просит усыновителей написать через 1, 3 и 6 месяцев. Так мы знаем, что животное осталось дома, а будущие хозяева видят, как это бывает на самом деле." />
          <div className="grid gap-4 md:grid-cols-3">
            {letters.map((s) => (
              <Link key={s.id} href={`/stories/${s.slug}`} className="group relative rounded-4xl bg-paper p-7 shadow-soft ring-1 ring-ink/[0.06] transition hover:-translate-y-1">
                <Feather className="size-6 text-clay-700" />
                <p className="font-display mt-4 text-[22px] leading-snug text-ink italic">«{s.quote ?? s.lead}»</p>
                <div className="mt-6 flex items-center gap-3">
                  <div className="w-12 shrink-0"><StoryArt s={s} /></div>
                  <p className="text-[13px] text-ink-700"><b>{s.author}</b><br /><span className="text-ink-500">о {s.petName}</span></p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="container-x mt-20 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="grain overflow-hidden rounded-5xl bg-pine p-8 text-ivory sm:p-12">
          <Heart className="size-8 text-brass-300" />
          <h2 className="font-display mt-5 text-[40px] leading-[1.02] font-semibold sm:text-[52px]">Каждая история здесь — чья-то помощь</h2>
          <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-ivory/75">Под историей видно, сколько людей помогли, какой был сбор и где отчёт с чеками. Хочется, чтобы так закончилось и у кого-то ещё? Следующие уже ждут.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/pets" className="btn-light">Найти питомца <ArrowRight className="size-4" /></Link>
            <Link href="/donate" className="btn-primary">Поддержать сбор</Link>
          </div>
        </div>
        <div className="card p-8">
          <ShieldCheck className="size-7 text-brass-700" />
          <p className="font-display mt-4 text-[28px] leading-tight font-semibold text-pine">Как мы проверяем истории</p>
          <ul className="mt-4 space-y-3 text-[14px] leading-relaxed text-ink-700">
            <li>• Модератор связывается с автором и с приютом, если животное оттуда.</li>
            <li>• Суммы и операции сверяются со сбором и чеками на платформе.</li>
            <li>• Фамилии, адреса и телефоны убираем. Лица детей — только с согласия родителей.</li>
            <li>• Если история оказалась неправдой, её снимают, а автора блокируют.</li>
          </ul>
          <Link href="/stories/new" className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-bold text-pine underline underline-offset-4">Рассказать свою историю</Link>
        </div>
      </section>
    </>
  );
}
