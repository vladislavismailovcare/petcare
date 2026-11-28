import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { FeedCalc } from "@/components/BookingForms";

export const metadata: Metadata = { title: "Калькулятор корма", description: "Сколько корма в день нужно собаке или кошке: расчёт по формуле WSAVA." };

const BCS = [
  ["Худой", "Рёбра, позвоночник и кости таза видны издалека"],
  ["Идеальный", "Рёбра легко прощупываются под тонким слоем жира, сверху видна талия"],
  ["Лишний вес", "Рёбра прощупываются с трудом, талии нет, живот провисает"],
];

export default function FeedingPage() {
  return (
    <div className="container-x pt-8">
      <Link href="/animals" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-pine"><ArrowLeft className="size-4" /> Все животные</Link>
      <div className="mt-6 max-w-3xl">
        <p className="eyebrow flex items-center gap-2 text-clay"><span className="h-px w-8 bg-clay" /> Корм</p>
        <h1 className="font-display mt-4 text-[48px] leading-[0.96] font-semibold text-pine sm:text-[68px]">Сколько корма <span className="italic font-medium text-clay">на самом деле</span> нужно</h1>
        <p className="mt-5 text-[16.5px] leading-relaxed text-ink-700">По данным Association for Pet Obesity Prevention, в США лишний вес у 59% собак и 61% кошек, и чаще всего — из-за порций «на глаз». Калькулятор считает по формуле, которую используют ветеринары.</p>
      </div>
      <div className="mt-10"><FeedCalc /></div>
      <section className="mt-12 grid gap-4 md:grid-cols-3">
        {BCS.map(([h, p], i) => (
          <div key={h} className={i === 1 ? "rounded-4xl bg-pine p-6 text-ivory" : "card p-6"}>
            <p className={`font-display text-[26px] font-semibold ${i === 1 ? "" : "text-pine"}`}>{h}</p>
            <p className={`mt-2 text-[14px] leading-relaxed ${i === 1 ? "text-ivory/75" : "text-ink-500"}`}>{p}</p>
          </div>
        ))}
      </section>
      <section className="card mt-6 p-6">
        <p className="font-display text-[26px] font-semibold text-pine">Как выбрать корм</p>
        <ul className="mt-3 grid gap-2 text-[14.5px] text-ink-700 md:grid-cols-2">
          {["На упаковке написано «полнорационный» (complete) — значит, другого ничего не нужно", "Корм соответствует возрасту: щенок, взрослый, пожилой", "Первым в составе стоит конкретный источник белка", "Новый корм вводите 7–10 дней, смешивая со старым", "Беззерновой корм не полезнее обычного без показаний врача", "Вода всегда в свободном доступе"].map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-pine" /> {x}</li>)}
        </ul>
        <p className="mt-4 text-[12px] text-ink-400">Источники: WSAVA Global Nutrition Guidelines, FEDIAF Nutritional Guidelines 2024, Association for Pet Obesity Prevention.</p>
      </section>
    </div>
  );
}
