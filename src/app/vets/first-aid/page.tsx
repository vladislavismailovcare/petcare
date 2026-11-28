import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Phone, Siren } from "lucide-react";
import { db } from "@/lib/db";
import { CITIES } from "@/lib/catalog";
import { FIRST_AID, RED_FLAGS } from "@/lib/vets";

export const metadata: Metadata = { title: "Первая помощь питомцу", description: "Когда ехать к ветеринару немедленно и что делать по дороге." };
export const dynamic = "force-dynamic";

const CASES = [
  { h: "Тепловой удар", do: ["Перенесите в тень или прохладное помещение", "Смачивайте лапы, живот и паховую область прохладной (не ледяной) водой", "Дайте воду маленькими порциями", "Сразу в клинику, даже если стало лучше"], dont: "Не накрывайте мокрым полотенцем целиком и не кладите лёд: это сужает сосуды и мешает остыть." },
  { h: "Отравление", do: ["Уберите остатки яда, сохраните упаковку", "Позвоните в клинику и назовите вещество", "Везите немедленно"], dont: "Не вызывайте рвоту сами без указания врача: при кислотах, щелочах и нефтепродуктах это опасно." },
  { h: "Кровотечение", do: ["Прижмите рану чистой салфеткой или бинтом на 5 минут без перерыва", "Если пропиталось, наложите сверху ещё слой, не снимая первый", "Везите в клинику"], dont: "Не накладывайте жгут без опыта: можно потерять лапу." },
  { h: "Переохлаждение и обморожение", do: ["Занесите в тепло, заверните в сухое одеяло", "Отогревайте постепенно, тёплой (не горячей) водой", "Обмороженные участки не растирайте"], dont: "Не грейте феном и грелкой вплотную: обожжёте кожу, которая потеряла чувствительность." },
  { h: "Подавился", do: ["Если видно предмет, аккуратно достаньте пальцами", "Маленькую собаку или кошку поднимите за задние лапы и встряхните", "Крупной собаке — резкие толчки под рёбра"], dont: "Не лезьте глубоко в горло палкой или пинцетом: протолкнёте глубже." },
];

export default async function FirstAid() {
  const night = await db.clinic.findMany({ where: { status: "published", allDay: true }, orderBy: { city: "asc" } });
  return (
    <div className="container-x pt-8">
      <Link href="/vets" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-pine"><ArrowLeft className="size-4" /> Ветклиники</Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <p className="eyebrow flex items-center gap-2 text-clay"><span className="h-px w-8 bg-clay" /> Первая помощь</p>
          <h1 className="font-display mt-4 text-[48px] leading-[0.96] font-semibold text-pine sm:text-[68px]">Что делать, пока едете <span className="italic font-medium text-clay">к врачу</span></h1>
          <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-ink-700">Эти шаги не заменяют ветеринара. Их задача — не навредить и выиграть время до клиники. Проверено ветеринаром-реаниматологом, по рекомендациям AAHA и RECOVER Initiative.</p>
        </div>
        <div className="rounded-4xl bg-clay p-6 text-white shadow-clay">
          <p className="flex items-center gap-2 font-display text-[26px] font-semibold"><Siren className="size-6" /> Круглосуточно</p>
          <ul className="mt-4 grid gap-2">
            {night.map((c) => (
              <li key={c.id}>
                <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="flex items-center justify-between gap-3 rounded-2xl bg-white/10 px-4 py-3 transition hover:bg-white/20">
                  <span><b className="block">{c.name}</b><span className="text-[12.5px] text-white/75">{CITIES[c.city]}, {c.address}</span></span>
                  <Phone className="size-5 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section className="mt-14">
        <h2 className="font-display text-[36px] font-semibold text-pine">Немедленно в клинику, если</h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {RED_FLAGS.map((f) => <li key={f} className="card flex gap-3 p-4 text-[14.5px] text-ink-700"><AlertTriangle className="size-5 shrink-0 text-clay" /> {f}</li>)}
        </ul>
      </section>

      <section className="mt-14 grid gap-4 md:grid-cols-2">
        {FIRST_AID.map((x) => (
          <div key={x.h} className="rounded-4xl bg-pine p-6 text-ivory">
            <p className="font-display text-[24px] font-semibold">{x.h}</p>
            <p className="mt-2 text-[14px] leading-relaxed text-ivory/75">{x.p}</p>
          </div>
        ))}
      </section>

      <section className="mt-14">
        <h2 className="font-display text-[36px] font-semibold text-pine">Частые ситуации</h2>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {CASES.map((c) => (
            <div key={c.h} className="card p-6">
              <p className="font-display text-[26px] font-semibold text-pine">{c.h}</p>
              <ol className="mt-3 grid gap-2 text-[14px] text-ink-700">
                {c.do.map((d, i) => <li key={d} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-pine text-[12px] font-bold text-ivory">{i + 1}</span> {d}</li>)}
              </ol>
              <p className="mt-4 rounded-2xl bg-clay-50 p-3.5 text-[13px] leading-relaxed text-clay-700 ring-1 ring-clay-200"><b>Нельзя:</b> {c.dont}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
