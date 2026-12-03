import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { canSeeShelter } from "@/lib/auth";
import { qrSvg, siteUrl } from "@/lib/qr";
import { PetArt } from "@/components/cards";
import { Mark } from "@/components/Logo";
import { PrintBar } from "@/components/PrintBar";
import { age, parseList, petNo } from "@/lib/format";
import { SIZE } from "@/lib/catalog";

export const metadata: Metadata = { title: "QR-паспорт вольера" };
export const dynamic = "force-dynamic";

/**
 * Offline Touchpoint №1 — паспорт вольера (A5, альбомный).
 * Висит на вольере: человек в приюте сканирует QR и попадает на карточку питомца с анкетой.
 */
export default async function PetPassport({ params }: { params: Promise<{ slug: string }> }) {
  const pet = await db.pet.findUnique({ where: { slug: (await params).slug }, include: { shelter: true } });
  if (!pet || !(await canSeeShelter(pet.shelter))) notFound();
  const base = await siteUrl();
  const qr = await qrSvg(`${base}/pets/${pet.slug}?from=qr`);
  const traits = parseList(pet.character).slice(0, 3);
  const label = pet.species === "dog" ? (pet.sex === "f" ? "Собака" : "Пёс") : pet.sex === "f" ? "Кошка" : "Кот";

  return (
    <>
      <PrintBar hint="Паспорт вольера, формат A5 альбомный. Распечатайте на плотной бумаге и повесьте в прозрачном файле — QR откроет карточку питомца с анкетой." />
      <style>{`@page { size: A5 landscape; margin: 0 } @media print { header, footer, nav { display:none !important } main{min-height:0!important} }`}</style>
      <div className="mx-auto mb-10 w-[210mm] max-w-full print:mb-0">
        <article className="grid h-[148mm] grid-cols-[62mm_1fr_52mm] overflow-hidden rounded-[6mm] bg-ivory shadow-lift ring-1 ring-ink/10 print:rounded-none print:shadow-none print:ring-0" style={{ WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}>
          <div className="flex flex-col justify-end bg-linen p-[6mm]">
            <PetArt pet={pet} />
            <p className="mt-[3mm] text-center text-[9px] font-bold tracking-[0.25em] text-ink-500 uppercase">Паспорт {petNo(pet.number)}</p>
          </div>
          <div className="flex flex-col p-[8mm]">
            <div className="flex items-center gap-2"><Mark className="size-6" /><span className="font-display text-[16px] font-semibold text-pine">Pet <i>Care</i></span></div>
            <p className="mt-[6mm] text-[10px] font-bold tracking-[0.2em] text-clay uppercase">Ищу дом</p>
            <h1 className="font-display text-[64px] leading-[0.9] font-semibold text-pine">{pet.name}</h1>
            <p className="mt-2 text-[12px] text-ink-700">{label} · {age(pet.ageMonths)} · {SIZE[pet.size].toLowerCase()}</p>
            <div className="mt-3 flex flex-wrap gap-1">{traits.map((t) => <span key={t} className="rounded-full bg-paper px-2.5 py-1 text-[10px] font-semibold text-ink-700 ring-1 ring-ink/10">{t}</span>)}</div>
            <p className="font-display mt-4 line-clamp-4 text-[14px] leading-snug text-ink-700 italic">{pet.story}</p>
            <div className="mt-auto flex gap-3 text-[9.5px] font-semibold text-ink-500">
              <span>✓ привит</span><span>✓ {pet.sterilized ? "стерилизован" : "стерилизация по возрасту"}</span><span>✓ чипирован</span>
            </div>
            <p className="mt-1 text-[9px] text-ink-400">Куратор: {pet.curator} · {pet.shelter.name} · {pet.shelter.phone}</p>
          </div>
          <div className="flex flex-col items-center justify-center bg-pine p-[6mm] text-center text-ivory">
            <div className="rounded-[4mm] bg-ivory p-[3mm]"><div className="size-[36mm] [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} /></div>
            <p className="font-display mt-[5mm] text-[19px] leading-tight font-semibold">Наведите камеру</p>
            <p className="mt-1 text-[9.5px] leading-snug text-ivory/70">История, характер, здоровье и анкета «Хочу познакомиться». Без регистрации.</p>
            <p className="mt-[5mm] border-t border-ivory/15 pt-[3mm] text-[8.5px] leading-snug text-brass-300">Не можете взять домой? По этому же коду — помочь {pet.name} иначе</p>
          </div>
        </article>
      </div>
    </>
  );
}
