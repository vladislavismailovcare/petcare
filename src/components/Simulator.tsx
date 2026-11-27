"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AlertTriangle, ArrowRight, CheckCircle2, OctagonAlert, Wallet, Timer, CalendarRange } from "lucide-react";
import { DEFAULT_SIM, simulate, type SimInput } from "@/lib/simulator";
import { PetPortrait } from "./PetPortrait";

const money = (n: number) => `${Math.round(n).toLocaleString("ru-RU")} ₸`;

/** Pet Owner Simulator: всё считается мгновенно, на устройстве. Результат можно приложить к анкете. */
export function Simulator() {
  const [s, setS] = useState<SimInput>(DEFAULT_SIM);
  const r = useMemo(() => simulate(s), [s]);
  const set = <K extends keyof SimInput>(k: K, v: SimInput[K]) => setS((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    try { localStorage.setItem("pc_readiness", String(r.score)); } catch {}
  }, [r.score]);

  const q = new URLSearchParams({ species: r.match.species, ...(r.match.size ? { size: r.match.size } : {}), energy: String(r.match.energy), ...(r.match.firstTime ? { first: "1" } : {}), ...(r.match.kids ? { kids: "1" } : {}) });
  const ring = 2 * Math.PI * 52;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_460px]">
      {/* вопросы */}
      <div className="card grid gap-7 p-6 sm:p-9">
        <Q n="1" title="Кого вы представляете дома?">
          <div className="grid grid-cols-2 gap-3">
            {(["dog", "cat"] as const).map((sp) => (
              <button key={sp} type="button" onClick={() => set("species", sp)} className={clsx("flex items-center gap-3 rounded-3xl p-3 pr-5 ring-1 transition", s.species === sp ? "bg-pine text-ivory ring-pine" : "bg-ivory ring-ink/10")}>
                <span className="w-14"><PetPortrait species={sp} coat={sp === "dog" ? { base: "#b98a5a", light: "#efdcc0", pattern: "blaze", ears: "flop" } : { base: "#c9783f", accent: "#a4592a", pattern: "tabby", eyes: "#9fb04a" }} bandana={null} /></span>
                <span className="font-display text-[24px] font-semibold">{sp === "dog" ? "Собака" : "Кошка"}</span>
              </button>
            ))}
          </div>
          {s.species === "dog" && <Seg value={s.size} onChange={(v) => set("size", v as SimInput["size"])} options={[["s", "Маленькая"], ["m", "Средняя"], ["l", "Крупная"]]} />}
        </Q>
        <Q n="2" title="Где вы живёте?">
          <Seg value={s.home} onChange={(v) => set("home", v as SimInput["home"])} options={[["flat", "Своя квартира"], ["house", "Частный дом"], ["rent", "Съёмное жильё"]]} />
        </Q>
        <Q n="3" title="Сколько часов вас нет дома в будни?" hint={`${s.hoursAway} ч`}>
          <input type="range" min={0} max={14} value={s.hoursAway} onChange={(e) => set("hoursAway", +e.target.value)} className="w-full accent-clay" aria-label="Часов вне дома" />
        </Q>
        <Q n="4" title="Сколько минут в день готовы гулять и играть?" hint={`${s.walkTime} мин`}>
          <input type="range" min={0} max={180} step={10} value={s.walkTime} onChange={(e) => set("walkTime", +e.target.value)} className="w-full accent-clay" aria-label="Минут в день" />
        </Q>
        <Q n="5" title="Сколько готовы тратить в месяц?" hint={money(s.budget)}>
          <input type="range" min={5000} max={100000} step={2500} value={s.budget} onChange={(e) => set("budget", +e.target.value)} className="w-full accent-clay" aria-label="Бюджет в месяц" />
        </Q>
        <Q n="6" title="Аллергия у кого-то в семье?">
          <Seg value={s.allergy} onChange={(v) => set("allergy", v as SimInput["allergy"])} options={[["no", "Нет"], ["unknown", "Не проверяли"], ["yes", "Есть"]]} />
        </Q>
        <Q n="7" title="Опыт с животными">
          <Seg value={s.experience} onChange={(v) => set("experience", v as SimInput["experience"])} options={[["none", "Первый питомец"], ["had", "Был раньше"], ["has", "Есть сейчас"]]} />
        </Q>
        <Q n="8" title="С кем оставите питомца в отпуске?">
          <Seg value={s.vacation} onChange={(v) => set("vacation", v as SimInput["vacation"])} options={[["family", "С семьёй"], ["sitter", "Передержка"], ["nobody", "Пока не с кем"]]} />
        </Q>
        <label className="flex items-center gap-3 text-[14.5px] font-semibold">
          <input type="checkbox" checked={s.kids} onChange={(e) => set("kids", e.target.checked)} className="size-5 accent-clay" /> В семье есть дети до 10 лет
        </label>
      </div>

      {/* результат */}
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="grain overflow-hidden rounded-4xl bg-pine p-7 text-ivory sm:p-8">
          <div className="flex items-center gap-6">
            <svg viewBox="0 0 120 120" className="size-32 shrink-0 -rotate-90" aria-hidden>
              <circle cx="60" cy="60" r="52" fill="none" stroke="rgb(247 242 234 / .1)" strokeWidth="9" />
              <circle cx="60" cy="60" r="52" fill="none" stroke={r.score >= 80 ? "#d8bf8e" : r.score >= 55 ? "#d78560" : "#efc7b2"} strokeWidth="9" strokeLinecap="round" strokeDasharray={ring} strokeDashoffset={ring * (1 - r.score / 100)} className="transition-[stroke-dashoffset] duration-700" />
            </svg>
            <div>
              <p className="font-display text-[64px] leading-none font-semibold">{r.score}<span className="text-[26px] text-ivory/50">/100</span></p>
              <p className="font-display mt-1 text-[26px] text-brass-300 italic">{r.verdict}</p>
            </div>
          </div>
          <p className="mt-5 text-[14px] leading-relaxed text-ivory/75">{r.verdictText}</p>

          <div className="mt-6 grid grid-cols-3 gap-2">
            <Metric icon={Wallet} v={money(r.monthly)} l="в месяц" />
            <Metric icon={Timer} v={`${r.dailyCare} мин`} l="в день" />
            <Metric icon={CalendarRange} v={`${r.lifeYears} лет`} l="вместе" />
          </div>

          <ul className="mt-6 space-y-2.5">
            {r.risks.map((k) => (
              <li key={k.text} className="flex gap-3 rounded-2xl bg-ivory/[0.06] p-3.5">
                {k.level === "ok" ? <CheckCircle2 className="size-5 shrink-0 text-brass-300" /> : k.level === "warn" ? <AlertTriangle className="size-5 shrink-0 text-clay-200" /> : <OctagonAlert className="size-5 shrink-0 text-clay-400" />}
                <span className="text-[13.5px] leading-snug"><b>{k.text}</b><span className="block text-ivory/60">{k.tip}</span></span>
              </li>
            ))}
          </ul>
          <div className="mt-6 grid gap-2">
            {r.score >= 55 ? (
              <Link href={`/pets?${q}`} className="btn-light w-full">Кто мне подходит <ArrowRight className="size-4" /></Link>
            ) : (
              <Link href="/volunteer" className="btn-light w-full">Помочь иначе: волонтёрство <ArrowRight className="size-4" /></Link>
            )}
            <p className="text-center text-[11.5px] text-ivory/50">Результат приложится к анкете, если вы её заполните</p>
          </div>
        </div>
        <details className="card mt-4 p-5 text-[13.5px]">
          <summary className="cursor-pointer font-bold text-pine">Из чего складываются {money(r.monthly)} в месяц</summary>
          <ul className="mt-3 divide-y divide-ink/5">
            {r.breakdown.map((b) => <li key={b.label} className="flex justify-between py-2"><span className="text-ink-500">{b.label}</span><b>{money(b.amount)}</b></li>)}
            <li className="flex justify-between py-2"><span className="text-ink-500">Разово на старте</span><b>{money(r.start)}</b></li>
            <li className="flex justify-between py-2"><span className="text-ink-500">Резерв на непредвиденное</span><b>{money(r.reserve)}</b></li>
            <li className="flex justify-between py-2"><span className="text-ink-500">За всю жизнь (~{r.lifeYears} лет)</span><b className="text-clay">{money(r.lifetime)}</b></li>
          </ul>
          <p className="mt-3 text-[11.5px] text-ink-400">Средние цены по Алматы, 2026. Оценку проверил ветеринар платформы.</p>
        </details>
      </div>
    </div>
  );
}

function Q({ n, title, hint, children }: { n: string; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <p className="text-[16px] font-bold text-ink"><span className="font-display mr-2 text-[20px] text-clay italic">{n}</span>{title}</p>
        {hint && <span className="font-display shrink-0 text-[24px] font-semibold text-pine">{hint}</span>}
      </div>
      <div className="grid gap-3">{children}</div>
    </div>
  );
}

function Seg({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div className="grid gap-1 rounded-2xl bg-ivory p-1 ring-1 ring-ink/5" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }}>
      {options.map(([v, l]) => (
        <button key={v} type="button" onClick={() => onChange(v)} aria-pressed={value === v} className={clsx("rounded-xl px-2 py-2.5 text-[13px] font-semibold transition", value === v ? "bg-paper text-pine shadow-soft" : "text-ink-500 hover:text-ink")}>
          {l}
        </button>
      ))}
    </div>
  );
}

function Metric({ icon: I, v, l }: { icon: typeof Wallet; v: string; l: string }) {
  return (
    <div className="rounded-2xl bg-ivory/[0.07] p-3">
      <I className="size-4 text-brass-300" />
      <p className="mt-2 text-[15px] leading-tight font-bold">{v}</p>
      <p className="text-[11px] text-ivory/55">{l}</p>
    </div>
  );
}
