import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Check } from "lucide-react";
import { BREEDING } from "@/lib/animals";

export const metadata: Metadata = { title: "Ответственное разведение", description: "Правила для питомников, тревожные признаки и почему стерилизация важна для всех остальных животных." };

export default function BreedingPage() {
  return (
    <div className="container-x pt-8">
      <Link href="/animals" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-pine"><ArrowLeft className="size-4" /> Все животные</Link>
      <div className="mt-6 max-w-3xl">
        <p className="eyebrow flex items-center gap-2 text-clay"><span className="h-px w-8 bg-clay" /> Разведение</p>
        <h1 className="font-display mt-4 text-[48px] leading-[0.96] font-semibold text-pine sm:text-[68px]">Разводить можно. <span className="italic font-medium text-clay">Безответственно — нельзя</span></h1>
        <p className="mt-5 text-[16.5px] leading-relaxed text-ink-700">{BREEDING.why}</p>
      </div>

      <section className="mt-12">
        <h2 className="font-display text-[36px] font-semibold text-pine">Шесть правил, по которым Pet Care проверяет питомник</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {BREEDING.rules.map((r, i) => (
            <div key={r.h} className="card p-6">
              <span className="font-display text-[44px] leading-none font-semibold text-brass/50">0{i + 1}</span>
              <p className="font-display mt-2 text-[24px] leading-tight font-semibold text-pine">{r.h}</p>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-500">{r.p}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12 grid gap-6 lg:grid-cols-2">
        <div className="rounded-4xl bg-clay-50 p-7 ring-1 ring-clay-200">
          <p className="flex items-center gap-2 font-display text-[28px] font-semibold text-clay-700"><AlertTriangle className="size-6" /> Тревожные признаки</p>
          <ul className="mt-4 grid gap-2.5 text-[14.5px] text-clay-700">{BREEDING.redFlags.map((f) => <li key={f} className="flex gap-2"><span>·</span> {f}</li>)}</ul>
        </div>
        <div className="rounded-4xl bg-pine p-7 text-ivory">
          <p className="font-display text-[28px] font-semibold">Если не планируете разводить</p>
          <ul className="mt-4 grid gap-2.5 text-[14.5px] text-ivory/85">
            {["Стерилизация защищает от пиометры и рака молочных желёз у самок", "Кастрация снижает метки, побеги и драки у самцов", "Клиники-партнёры дают скидку животным из приютов", "Для кураторов уличных кошек — программы бесплатной стерилизации"].map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brass-300" /> {x}</li>)}
          </ul>
          <Link href="/vets?need=sterCat" className="btn-primary mt-6">Клиники для стерилизации</Link>
        </div>
      </section>

      <p className="mt-10 max-w-3xl text-[13px] leading-relaxed text-ink-400">Правила составлены по рекомендациям FCI, WCF и RSPCA. Требования к регистрации, чипированию и содержанию животных определяет Закон РК «Об ответственном обращении с животными» и местные правила акиматов; перед открытием питомника уточните их в акимате своего города.</p>
    </div>
  );
}
