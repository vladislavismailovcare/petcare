import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { RequestCard } from "@/components/cards";
import { FilterGroup, PageHero, type Params } from "@/components/FilterBar";
import { Empty } from "@/components/ui";
import { CITIES, HELP_CATEGORY, URGENCY } from "@/lib/catalog";
import { num } from "@/lib/format";

export const metadata: Metadata = { title: "Запросы на помощь" };
export const dynamic = "force-dynamic";

export default async function HelpPage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const where: Prisma.HelpRequestWhereInput = {
    shelter: { status: "published", ...(p.city ? { city: p.city } : {}) },
    status: p.status === "done" ? "done" : { in: ["open", "progress"] },
  };
  if (p.category) where.category = p.category;
  if (p.urgency) where.urgency = p.urgency;
  const list = await db.helpRequest.findMany({ where, include: { shelter: true }, orderBy: [{ createdAt: "desc" }] });
  const rank: Record<string, number> = { urgent: 0, soon: 1, normal: 2 };
  list.sort((a, b) => rank[a.urgency] - rank[b.urgency]);
  const [open, done, pledges] = await Promise.all([
    db.helpRequest.count({ where: { status: { in: ["open", "progress"] } } }),
    db.helpRequest.count({ where: { status: "done" } }),
    db.pledge.count(),
  ]);

  return (
    <>
      <PageHero
        eyebrow="Help Requests · адресная помощь"
        title={<>Не можете взять домой? <span className="italic font-medium text-clay">Закройте нужду</span></>}
        text="Корм, лекарства, оборудование или одна поездка на машине. Выберите запрос, нажмите «Я закрою эту часть» — и приют сразу увидит, что помощь в пути."
        aside={
          <div className="grid grid-cols-3 gap-3">
            {[[open, "открытых запросов"], [done, "закрыто с отчётом"], [pledges, "человек откликнулись"]].map(([v, l]) => (
              <div key={String(l)} className="rounded-3xl bg-paper p-5 ring-1 ring-ink/5">
                <p className="font-display text-[40px] leading-none font-semibold text-pine">{num(Number(v))}</p>
                <p className="mt-2 text-[12px] leading-snug text-ink-500">{l}</p>
              </div>
            ))}
          </div>
        }
      />
      <section className="container-x">
        <div className="card mb-10 grid gap-4 p-5 sm:p-6">
          <FilterGroup label="Что нужно" name="category" options={Object.entries(HELP_CATEGORY).map(([k, v]) => [k, v.label])} params={p} base="/help" />
          <FilterGroup label="Срочность" name="urgency" options={Object.entries(URGENCY).map(([k, v]) => [k, v.label])} params={p} base="/help" />
          <FilterGroup label="Город" name="city" options={Object.entries(CITIES)} params={p} base="/help" />
          <FilterGroup label="Статус" name="status" options={[["done", "Закрытые с отчётом"]]} params={p} base="/help" />
        </div>
        {list.length === 0 ? <Empty title="Все запросы по фильтру закрыты" text="Это хорошая новость. Загляните в другие категории." /> : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{list.map((r) => <RequestCard key={r.id} r={r} shelter={r.shelter} />)}</div>
        )}
      </section>
    </>
  );
}
