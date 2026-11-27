"use client";
import { useMemo, useState } from "react";
import clsx from "clsx";
import type { Opportunity } from "@prisma/client";
import { OpportunityCard } from "./cards";
import { SignupForm } from "./forms";
import { CITIES, SKILLS, VOLUNTEER_KIND, WHEN } from "@/lib/catalog";

type Opp = Opportunity & { shelter: { name: string; city: string } };

/**
 * Подбор по навыкам, времени и месту. Считается прямо в браузере, без отправки данных:
 * навыки 50 баллов, время 30, город 20 (удалённые задачи подходят любому городу).
 */
export function VolunteerMatcher({ list }: { list: Opp[] }) {
  const [skills, setSkills] = useState<string[]>([]);
  const [when, setWhen] = useState<string[]>([]);
  const [city, setCity] = useState<string>("");
  const [kinds, setKinds] = useState<string[]>([]);

  const scored = useMemo(() => {
    return list
      .map((o) => {
        const need: string[] = JSON.parse(o.skills);
        const skillScore = need.length === 0 ? 50 : (need.filter((s) => skills.includes(s)).length / need.length) * 50;
        const whenScore = when.length === 0 || o.when === "flexible" || when.includes(o.when) ? 30 : 0;
        const cityScore = !city || o.remote || o.shelter.city === city ? 20 : 0;
        const kindOk = kinds.length === 0 || kinds.includes(o.kind);
        return { o, score: Math.round(skillScore + whenScore + cityScore), kindOk, full: o.taken >= o.spots };
      })
      .filter((x) => x.kindOk)
      .sort((a, b) => Number(a.full) - Number(b.full) || b.score - a.score);
  }, [list, skills, when, city, kinds]);

  const toggle = (arr: string[], set: (v: string[]) => void, v: string) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const touched = skills.length + when.length + kinds.length > 0 || !!city;

  return (
    <div className="grid gap-8 lg:grid-cols-[340px_1fr]">
      <aside className="card h-fit p-6 lg:sticky lg:top-24">
        <p className="font-display text-[28px] font-semibold text-pine">Что вы умеете?</p>
        <p className="mt-1 text-[13px] text-ink-500">Отметьте — список пересортируется по совпадению.</p>
        <Group title="Навыки">
          {Object.entries(SKILLS).map(([k, v]) => <Pill key={k} on={skills.includes(k)} onClick={() => toggle(skills, setSkills, k)}>{v}</Pill>)}
        </Group>
        <Group title="Когда удобно">
          {Object.entries(WHEN).filter(([k]) => k !== "flexible").map(([k, v]) => <Pill key={k} on={when.includes(k)} onClick={() => toggle(when, setWhen, k)}>{v}</Pill>)}
        </Group>
        <Group title="Город">
          {Object.entries(CITIES).map(([k, v]) => <Pill key={k} on={city === k} onClick={() => setCity(city === k ? "" : k)}>{v}</Pill>)}
        </Group>
        <Group title="Чем хочу помогать">
          {Object.entries(VOLUNTEER_KIND).map(([k, v]) => <Pill key={k} on={kinds.includes(k)} onClick={() => toggle(kinds, setKinds, k)}>{v.label}</Pill>)}
        </Group>
        {touched && <button onClick={() => { setSkills([]); setWhen([]); setCity(""); setKinds([]); }} className="mt-5 text-[13px] font-semibold text-clay">Сбросить</button>}
      </aside>
      <div>
        <p className="mb-5 text-[14px] text-ink-500">{touched ? <>Лучшее совпадение — сверху. Найдено задач: <b className="text-ink">{scored.length}</b></> : <>Все задачи · <b className="text-ink">{scored.length}</b></>}</p>
        <div className="grid gap-5 md:grid-cols-2">
          {scored.map(({ o, score, full }) => (
            <OpportunityCard key={o.id} o={o} shelter={o.shelter} score={touched ? score : undefined}>
              {full ? <p className="text-center text-[13px] font-semibold text-ink-400">Места закончились</p> : <SignupForm opportunityId={o.id} skills={skills.join(",")} />}
            </OpportunityCard>
          ))}
        </div>
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <p className="mb-2 text-[11.5px] font-bold tracking-wider text-ink-400 uppercase">{title}</p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}
function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} className={clsx("chip transition", on ? "bg-pine text-ivory" : "bg-ivory text-ink-700 ring-1 ring-ink/10 hover:ring-ink/30")}>
      {children}
    </button>
  );
}
