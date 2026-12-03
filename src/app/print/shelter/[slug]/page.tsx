import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { canSeeShelter } from "@/lib/auth";
import { qrSvg, siteUrl } from "@/lib/qr";
import { Mark } from "@/components/Logo";
import { PrintBar } from "@/components/PrintBar";
import { TrustSeal } from "@/components/ui";
import { HELP_CATEGORY, trustLevel } from "@/lib/catalog";
import { pct } from "@/lib/format";

export const metadata: Metadata = { title: "Стенд приюта" };
export const dynamic = "force-dynamic";

/**
 * Offline Touchpoint №2 — стенд у входа в приют / в ТРЦ на Дне знакомств (A4, книжный).
 * Три текущие нужды крупно + один QR на страницу приюта, где можно закрыть их за минуту.
 */
export default async function ShelterStand({ params }: { params: Promise<{ slug: string }> }) {
  const s = await db.shelter.findUnique({
    where: { slug: (await params).slug },
    include: { requests: { where: { status: { in: ["open", "progress"] } }, take: 3, orderBy: { createdAt: "desc" } }, _count: { select: { pets: { where: { status: "available" } } } } },
  });
  if (!s || !(await canSeeShelter(s))) notFound();
  const base = await siteUrl();
  const qr = await qrSvg(`${base}/shelters/${s.slug}?from=stand`, "#13271f");

  return (
    <>
      <PrintBar hint="Стенд A4 для входа в приют, ветклиники-партнёра или Дня знакомств в ТРЦ. Нужды обновляются автоматически — перепечатайте раз в неделю." />
      <style>{`@page { size: A4 portrait; margin: 0 } @media print { header, footer, nav { display:none !important } main{min-height:0!important} }`}</style>
      <div className="mx-auto mb-10 w-[210mm] max-w-full print:mb-0">
        <article className="relative flex h-[297mm] flex-col overflow-hidden bg-pine p-[14mm] text-ivory shadow-lift print:shadow-none" style={{ WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}>
          <svg viewBox="0 0 200 200" className="absolute -right-[30mm] -top-[30mm] size-[150mm] opacity-[0.08]" aria-hidden>
            {[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${10 + k * 18} 200 V ${100} A ${90 - k * 18} ${90 - k * 18} 0 0 1 ${190 - k * 18} 100 V 200`} fill="none" stroke="#fbf8f3" strokeWidth="1.5" />)}
          </svg>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3"><Mark className="size-10" tone="ivory" /><span className="font-display text-[26px] font-semibold">Pet <i>Care</i></span></div>
            <TrustSeal level={trustLevel(s)} size={92} />
          </div>
          <p className="mt-[14mm] text-[12px] font-bold tracking-[0.25em] text-brass-300 uppercase">{s.name}</p>
          <h1 className="font-display mt-3 text-[78px] leading-[0.88] font-semibold">Хотите помочь?<br /><span className="italic text-brass-300">Это займёт минуту.</span></h1>

          <div className="mt-[12mm] grid gap-[4mm]">
            {s.requests.map((r, i) => (
              <div key={r.id} className="flex items-center gap-[5mm] rounded-[5mm] bg-ivory/[0.07] p-[5mm] ring-1 ring-ivory/10">
                <span className="font-display text-[40px] leading-none font-semibold text-brass-300">{i + 1}</span>
                <div className="flex-1">
                  <p className="text-[11px] font-bold tracking-wider text-ivory/50 uppercase">{HELP_CATEGORY[r.category].label}</p>
                  <p className="text-[19px] leading-tight font-bold">{r.title}</p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ivory/15"><div className="h-full rounded-full bg-brass-300" style={{ width: `${pct(r.covered, r.needed)}%` }} /></div>
                </div>
                <span className="text-[14px] font-bold whitespace-nowrap">{r.needed - r.covered} {r.unit}<span className="block text-right text-[10px] font-normal text-ivory/50">осталось</span></span>
              </div>
            ))}
          </div>

          <div className="mt-auto grid grid-cols-[62mm_1fr] items-center gap-[10mm] rounded-[6mm] bg-ivory p-[8mm] text-ink">
            <div className="size-[62mm] [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />
            <div>
              <p className="font-display text-[34px] leading-tight font-semibold text-pine">Наведите камеру телефона</p>
              <ul className="mt-4 space-y-2 text-[14px] text-ink-700">
                <li>→ Закрыть часть нужды и следить за доставкой</li>
                <li>→ Познакомиться с {s._count.pets} животными, которые ищут дом</li>
                <li>→ Записаться волонтёром на выходные</li>
              </ul>
              <p className="mt-4 text-[11px] text-ink-400">Приют проверен Pet Care: документы, выезд модератора, отчёты с чеками.</p>
            </div>
          </div>
        </article>
      </div>
    </>
  );
}
