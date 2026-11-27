import Link from "next/link";
import clsx from "clsx";
import { ArrowUpRight, Clock, MapPin, Users } from "lucide-react";
import type { Fundraiser, HelpRequest, Opportunity, Pet, Shelter } from "@prisma/client";
import { PetPortrait, parseCoat } from "./PetPortrait";
import { Chip, Icon, Progress, TrustDots } from "./ui";
import { CITIES, HELP_CATEGORY, PET_STATUS, SHELTER_KIND, SIZE, URGENCY, VOLUNTEER_KIND, WHEN, trustLevel } from "@/lib/catalog";
import { age, daysLeft, money, num, parseList, pct, petNo, plural } from "@/lib/format";

export function PetArt({ pet, className, bandana }: { pet: Pick<Pet, "species" | "coat" | "number" | "name" | "photoUrl">; className?: string; bandana?: string | null }) {
  if (pet.photoUrl)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={pet.photoUrl} alt={pet.name} className={clsx("arch aspect-[5/6] w-full object-cover", className)} />;
  return <PetPortrait species={pet.species} coat={parseCoat(pet.coat)} seed={pet.number} className={clsx("w-full", className)} title={`Портрет: ${pet.name}`} bandana={bandana} />;
}

export function PetCard({ pet, shelter }: { pet: Pet; shelter?: Pick<Shelter, "name" | "city"> }) {
  const st = PET_STATUS[pet.status];
  const traits = parseList(pet.character).slice(0, 2);
  return (
    <Link href={`/pets/${pet.slug}`} className="group block">
      <div className="relative">
        <div className="transition-transform duration-700 ease-[var(--ease-spring)] group-hover:-translate-y-1.5">
          <PetArt pet={pet} bandana={pet.status === "available" ? "#c2603a" : pet.status === "reserved" ? "#b08a4a" : "#1f3d33"} />
        </div>
        {pet.status !== "available" && (
          <Chip tone={st.tone} className="absolute top-3 left-1/2 -translate-x-1/2 whitespace-nowrap shadow-soft">{st.label}</Chip>
        )}
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-3">
        <h3 className="font-display text-[30px] leading-none font-semibold text-pine">{pet.name}</h3>
        <span className="text-[11px] font-bold tracking-[0.14em] text-ink-400">{petNo(pet.number)}</span>
      </div>
      <p className="mt-1.5 text-[13.5px] text-ink-500">
        {pet.species === "dog" ? (pet.sex === "f" ? "Собака" : "Пёс") : pet.sex === "f" ? "Кошка" : "Кот"} · {age(pet.ageMonths)} · {SIZE[pet.size].toLowerCase()}
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {traits.map((t) => (
          <Chip key={t} tone="ink" className="!text-[12px]">{t}</Chip>
        ))}
      </div>
      {shelter && (
        <p className="mt-3 flex items-center gap-1 text-[12.5px] text-ink-400">
          <MapPin className="size-3.5" /> {shelter.name}, {CITIES[shelter.city]}
        </p>
      )}
    </Link>
  );
}

export function ShelterCard({ s, pets }: { s: Shelter; pets?: number }) {
  const lvl = trustLevel(s);
  return (
    <Link href={`/shelters/${s.slug}`} className="card group flex flex-col overflow-hidden p-0 transition duration-500 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative h-28 overflow-hidden" style={{ background: `linear-gradient(135deg, hsl(${s.hue} 32% 82%), hsl(${s.hue + 30} 28% 90%))` }}>
        <svg viewBox="0 0 400 112" className="absolute inset-0 h-full w-full opacity-60" preserveAspectRatio="none" aria-hidden>
          {Array.from({ length: 7 }).map((_, i) => (
            <path key={i} d={`M${i * 64 - 10} 112 V 60 A 26 26 0 0 1 ${i * 64 + 42} 60 V 112`} fill="none" stroke="#fbf8f3" strokeWidth="1.4" />
          ))}
        </svg>
        <span className="absolute top-4 left-5 chip bg-paper/90 text-ink-700">{SHELTER_KIND[s.kind]}</span>
        {lvl >= 3 && <span className="absolute top-4 right-5 chip bg-brass text-paper">Проверен {lvl}/4</span>}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-display text-[28px] leading-tight font-semibold text-pine">{s.name}</h3>
        <p className="mt-1 flex items-center gap-1 text-[13px] text-ink-500"><MapPin className="size-3.5" /> {CITIES[s.city]}, {s.district}</p>
        <p className="mt-3 line-clamp-2 text-[14px] leading-relaxed text-ink-700">{s.about}</p>
        <div className="mt-auto flex items-center justify-between pt-5">
          <TrustDots flags={s} />
          <span className="text-[13px] font-semibold text-ink-500">
            {num(s.animalsNow)} {plural(s.animalsNow, "животное", "животных", "животных")}
            {pets !== undefined && <> · {pets} ищут дом</>}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function RequestCard({ r, shelter }: { r: HelpRequest; shelter: Pick<Shelter, "name" | "slug" | "city"> }) {
  const cat = HELP_CATEGORY[r.category];
  const u = URGENCY[r.urgency];
  const left = daysLeft(r.deadline);
  const done = r.status === "done";
  return (
    <Link href={`/help/${r.id}`} className={clsx("card group flex flex-col p-6 transition duration-500 hover:-translate-y-1 hover:shadow-lift", done && "opacity-80")}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-[13px] font-semibold text-ink-700">
          <span className="grid size-9 place-items-center rounded-full bg-linen text-pine"><Icon name={cat.icon} className="size-[18px]" /></span>
          {cat.label}
        </span>
        {done ? <Chip tone="pine">Закрыт ✓</Chip> : <Chip tone={u.tone}>{u.label}</Chip>}
      </div>
      <h3 className="mt-4 text-[18px] leading-snug font-bold text-ink">{r.title}</h3>
      <p className="mt-1 text-[13px] text-ink-500">{shelter.name} · {CITIES[shelter.city]}</p>
      <div className="mt-auto pt-5">
        <div className="mb-2 flex items-baseline justify-between text-[13px]">
          <span className="font-bold text-pine">{num(r.covered)} из {num(r.needed)} {r.unit}</span>
          <span className="text-ink-400">{done ? "выполнено" : left !== null && left >= 0 ? `ещё ${left} ${plural(left, "день", "дня", "дней")}` : ""}</span>
        </div>
        <Progress value={r.covered} goal={r.needed} tone={done ? "pine" : "clay"} />
      </div>
    </Link>
  );
}

export function FundCard({ f, shelter, pet }: { f: Fundraiser; shelter: Pick<Shelter, "name">; pet?: Pet | null }) {
  const p = pct(f.raised, f.goal);
  const closed = f.status === "reported" || f.status === "done";
  return (
    <Link href={`/donate/${f.slug}`} className="card group grid gap-5 p-6 transition duration-500 hover:-translate-y-1 hover:shadow-lift sm:grid-cols-[120px_1fr]">
      <div className="hidden sm:block">
        {pet ? <PetArt pet={pet} /> : (
          <div className="arch grid aspect-[5/6] place-items-center bg-linen">
            <span className="font-display text-[40px] font-semibold text-pine">{p}%</span>
          </div>
        )}
      </div>
      <div className="flex flex-col">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] font-semibold text-ink-500">{shelter.name}</span>
          {closed ? <Chip tone="pine">Отчёт опубликован</Chip> : <Chip tone="brass">Деньги идут напрямую приюту</Chip>}
        </div>
        <h3 className="font-display mt-2 text-[26px] leading-tight font-semibold text-pine">{f.title}</h3>
        <p className="mt-1 text-[13.5px] text-ink-500">{f.purpose}</p>
        <div className="mt-auto pt-4">
          <div className="mb-2 flex items-baseline justify-between">
            <span className="text-[15px] font-bold text-ink">{money(f.raised)}</span>
            <span className="text-[12.5px] text-ink-400">из {money(f.goal)} · {num(f.donors)} {plural(f.donors, "человек", "человека", "человек")}</span>
          </div>
          <Progress value={f.raised} goal={f.goal} tone={closed ? "pine" : "clay"} />
        </div>
      </div>
    </Link>
  );
}

export function OpportunityCard({ o, shelter, score, children }: { o: Opportunity; shelter: Pick<Shelter, "name" | "city">; score?: number; children?: React.ReactNode }) {
  const k = VOLUNTEER_KIND[o.kind];
  const free = o.spots - o.taken;
  return (
    <div className="card flex flex-col p-6">
      <div className="flex items-center justify-between">
        <span className="grid size-11 place-items-center rounded-2xl bg-pine text-brass-300"><Icon name={k.icon} className="size-5" /></span>
        {score !== undefined && <Chip tone={score >= 70 ? "pine" : "ink"}>Совпадение {score}%</Chip>}
      </div>
      <p className="eyebrow mt-5 text-clay">{k.label}</p>
      <h3 className="mt-1.5 text-[18px] leading-snug font-bold">{o.title}</h3>
      <p className="mt-1 text-[13px] text-ink-500">{shelter.name} · {o.remote ? "удалённо" : CITIES[shelter.city]}</p>
      <p className="mt-3 text-[14px] leading-relaxed text-ink-700">{o.details}</p>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] font-semibold text-ink-500">
        <span className="flex items-center gap-1"><Clock className="size-3.5" /> {WHEN[o.when]} · {o.hours} ч</span>
        <span className="flex items-center gap-1"><Users className="size-3.5" /> {free > 0 ? `${free} ${plural(free, "место", "места", "мест")}` : "мест нет"}</span>
      </div>
      {children && <div className="mt-5 border-t border-ink/5 pt-5">{children}</div>}
    </div>
  );
}

export function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-[14px] font-bold text-clay hover:text-clay-700">
      {children} <ArrowUpRight className="size-4" />
    </Link>
  );
}
