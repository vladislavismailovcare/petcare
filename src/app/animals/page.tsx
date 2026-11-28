import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, Dna, Scale, Stethoscope } from "lucide-react";
import { SPECIES_LIST } from "@/lib/animals";
import { PageHero } from "@/components/FilterBar";
import { SpeciesIcon } from "@/components/SpeciesIcon";

export const metadata: Metadata = { title: "Все животные", description: "Справочник по видам: характер, корм, уход, здоровье и ответственное разведение собак, кошек, кроликов, грызунов, птиц, рептилий, хорьков и рыб." };

const HUE: Record<string, number> = { dogs: 18, cats: 152, rabbits: 35, rodents: 260, birds: 95, reptiles: 120, ferrets: 330, fish: 205 };

export default function AnimalsPage() {
  return (
    <>
      <PageHero
        eyebrow="Все животные · корм · уход · рекомендации"
        title={<>Каждому виду — <span className="italic font-medium text-clay">свои правила</span></>}
        text="Не только кошки и собаки. Кролик, попугай или черепаха тоже живут годами и болеют от неправильного ухода. Выберите вид: что есть, как ухаживать, кому подходит, к какому врачу идти и почему разведение — это ответственность."
      />
      <section className="container-x">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SPECIES_LIST.map((s) => (
            <Link key={s.slug} href={`/animals/${s.slug}`} className="group card relative flex flex-col overflow-hidden p-6 transition duration-500 hover:-translate-y-1 hover:shadow-lift">
              <span className="grid h-24 w-20 place-items-center rounded-t-full rounded-b-2xl" style={{ background: `hsl(${HUE[s.slug]} 32% 86%)` }}>
                <SpeciesIcon icon={s.icon} className="size-10 text-pine" />
              </span>
              <h2 className="font-display mt-5 text-[30px] leading-none font-semibold text-pine">{s.plural}</h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">{s.lead}</p>
              <dl className="mt-auto grid grid-cols-2 gap-2 pt-5 text-[12px]">
                <div><dt className="text-ink-400">Живут</dt><dd className="font-bold text-ink">{s.facts.life}</dd></div>
                <div><dt className="text-ink-400">В день</dt><dd className="font-bold text-ink">{s.facts.time}</dd></div>
              </dl>
              <ArrowRight className="absolute top-6 right-6 size-5 text-clay transition group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      </section>

      <section className="container-x mt-16 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[
          { href: "/animals/feeding", icon: Scale, t: "Калькулятор корма", p: "Сколько граммов в день по весу и образу жизни" },
          { href: "/animals/breeding", icon: Dna, t: "Ответственное разведение", p: "Как проверить питомник и тревожные признаки" },
          { href: "/vets", icon: Stethoscope, t: "Ветклиники", p: "Где лечат собак, кошек и экзотических животных" },
          { href: "/events", icon: CalendarDays, t: "Выставки и события", p: "Частные выставки, дни знакомств, лекции" },
        ].map(({ href, icon: I, t, p }) => (
          <Link key={href} href={href} className="group flex flex-col rounded-4xl bg-pine p-6 text-ivory transition hover:bg-pine-800">
            <I className="size-7 text-brass-300" strokeWidth={1.6} />
            <p className="font-display mt-4 text-[26px] leading-tight font-semibold">{t}</p>
            <p className="mt-1 text-[13.5px] text-ivory/65">{p}</p>
            <ArrowRight className="mt-5 size-5 text-brass-300 transition group-hover:translate-x-1" />
          </Link>
        ))}
      </section>
    </>
  );
}
