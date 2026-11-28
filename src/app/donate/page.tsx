import type { Metadata } from "next";
import { Building2, FileCheck2, Receipt, ShieldCheck } from "lucide-react";
import { db } from "@/lib/db";
import { FundCard, UrgentFund } from "@/components/cards";
import { FilterGroup, PageHero, type Params } from "@/components/FilterBar";
import { SectionHead } from "@/components/ui";
import { money } from "@/lib/format";

export const metadata: Metadata = { title: "Прозрачные сборы" };
export const dynamic = "force-dynamic";

export default async function DonatePage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const status = p.status === "reported" ? { in: ["reported"] } : { in: ["active", "done"] };
  const funds = await db.fundraiser.findMany({ where: { status, shelter: { status: "published" } }, include: { shelter: true, pet: true }, orderBy: [{ urgent: "desc" }, { createdAt: "desc" }] });
  const urgent = funds.filter((f) => f.urgent && f.status === "active");
  const rest = funds.filter((f) => !urgent.includes(f));
  const [sum, reported] = await Promise.all([
    db.fundraiser.aggregate({ _sum: { raised: true } }),
    db.fundReport.aggregate({ _sum: { amount: true }, where: { checked: true } }),
  ]);

  return (
    <>
      <PageHero
        eyebrow="Direct Donations · прозрачные пожертвования"
        title={<>Помощь, которую <span className="italic font-medium text-clay">видно</span></>}
        text="Поддержите конкретное животное или приют. Перед сбором — смета, после — отчёт с чеками, который сверил модератор."
        aside={
          <div className="rounded-4xl bg-pine p-7 text-ivory">
            <p className="text-[12px] font-bold tracking-wider text-ivory/60 uppercase">Всего собрано на платформе</p>
            <p className="font-display mt-2 text-[48px] leading-none font-semibold">{money(sum._sum.raised ?? 0)}</p>
            <p className="mt-4 text-[13px] text-ivory/70">из них подтверждено чеками: <b className="text-brass-300">{money(reported._sum.amount ?? 0)}</b></p>
          </div>
        }
      />
      <section className="container-x">
        <div className="mb-8"><FilterGroup label="Сборы" name="status" options={[["reported", "Завершённые с отчётом"]]} params={p} base="/donate" /></div>
        {urgent.length > 0 && <div className="mb-6 grid gap-5">{urgent.map((f) => <UrgentFund key={f.id} f={f} shelter={f.shelter} />)}</div>}
        <div className="grid gap-5 lg:grid-cols-2">{rest.map((f) => <FundCard key={f.id} f={f} shelter={f.shelter} pet={f.pet} />)}</div>
      </section>
      <section className="container-x mt-24">
        <SectionHead eyebrow="Правила прозрачности" title="Почему этим сборам можно верить" />
        <div className="grid gap-4 md:grid-cols-4">
          {[
            [ShieldCheck, "Только проверенные приюты", "Открыть сбор может приют с проверкой документов и выездом модератора."],
            [Receipt, "Смета и подтверждение", "Счёт клиники или договор с поставщиком прикладываются до старта."],
            [Building2, "Напрямую на счёт приюта", "Pet Care не держит деньги и не берёт комиссию. Реквизиты сверены с госреестром."],
            [FileCheck2, "Отчёт обязателен", "Без отчёта с чеками в течение 30 дней приют не может открыть новый сбор."],
          ].map(([I, t, d], i) => {
            const Ico = I as typeof Receipt;
            return (
              <div key={i} className="card p-6">
                <span className="grid size-11 place-items-center rounded-2xl bg-brass-100 text-brass-700"><Ico className="size-5" /></span>
                <p className="mt-5 font-bold">{String(t)}</p>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">{String(d)}</p>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
