import clsx from "clsx";
import { BadgeCheck, Clock } from "lucide-react";
import type { FundReport } from "@prisma/client";
import { photoSrc } from "@/lib/photo";
import { dateShort, money } from "@/lib/format";

type Item = { name: string; qty: number; price: number };
const items = (s: string | null) => {
  try { return s ? (JSON.parse(s) as Item[]) : []; } catch { return []; }
};

/**
 * Чек в отчёте: так, как он выглядит на бумаге. Фискальный признак (ФП) — номер, под которым чек
 * зарегистрирован у оператора фискальных данных: его можно проверить на сайте ОФД, подделать нельзя.
 */
export function Receipt({ r, className }: { r: FundReport; className?: string }) {
  const list = items(r.items);
  return (
    <figure className={clsx("relative mx-auto w-full max-w-[340px] bg-white px-6 pt-6 pb-8 font-mono text-[12.5px] leading-relaxed text-ink shadow-soft", className)}>
      <span aria-hidden className="absolute inset-x-0 -bottom-[7px] h-2 bg-[radial-gradient(circle_at_7px_8px,transparent_6px,white_6.5px)] bg-[length:14px_8px]" />
      <p className="text-center text-[13px] font-bold uppercase">{r.store ?? "Поставщик"}</p>
      <p className="text-center text-ink-500">{r.receipt}{r.paidAt && ` · ${dateShort(r.paidAt)}`}</p>
      <div className="my-3 border-t border-dashed border-ink/30" />
      {list.length ? (
        list.map((x) => (
          <div key={x.name} className="flex justify-between gap-3"><span className="min-w-0">{x.name}{x.qty > 1 && ` × ${x.qty}`}</span><span className="shrink-0">{money(x.price * x.qty).replace(" ₸", "")}</span></div>
        ))
      ) : (
        <div className="flex justify-between gap-3"><span>{r.label}</span><span className="shrink-0">{money(r.amount).replace(" ₸", "")}</span></div>
      )}
      <div className="my-3 border-t border-dashed border-ink/30" />
      <div className="flex justify-between text-[14px] font-bold"><span>ИТОГО</span><span>{money(r.amount)}</span></div>
      {r.ofd && <p className="mt-3 text-ink-500">{r.ofd}</p>}
      <p className="text-ink-500">Оплачено приютом по безналу</p>
      {r.checked ? (
        <span className="absolute right-4 bottom-6 flex -rotate-12 items-center gap-1 rounded-lg px-2 py-1 font-sans text-[11px] font-extrabold tracking-wider text-brass-700 uppercase ring-2 ring-brass-700/70"><BadgeCheck className="size-3.5" /> сверено</span>
      ) : (
        <span className="absolute right-4 bottom-6 flex items-center gap-1 font-sans text-[11px] font-bold text-ink-500"><Clock className="size-3.5" /> ждёт сверки</span>
      )}
    </figure>
  );
}

export function ReportPhoto({ r, fallback }: { r: FundReport; fallback?: React.ReactNode }) {
  if (r.photo && r.checked)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photoSrc("report", r.id, r.photo)} alt={`Фото к отчёту: ${r.label}`} className="aspect-[4/3] w-full rounded-3xl object-cover" />;
  return <>{fallback}</>;
}
