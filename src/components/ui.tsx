import Link from "next/link";
import clsx from "clsx";
import {
  ArrowRight, BadgeCheck, Box, Brush, Camera, Car, Flag, Footprints, Hammer, HandHeart, House, Megaphone, Pill,
  Soup, Stethoscope, type LucideIcon,
} from "lucide-react";
import { TRUST_LEVELS, trustLevel, type TrustFlags } from "@/lib/catalog";
import { pct } from "@/lib/format";
import { stockCredit } from "@/lib/stock-photos";

const ICONS: Record<string, LucideIcon> = {
  bowl: Soup, pill: Pill, box: Box, car: Car, stethoscope: Stethoscope, hand: HandHeart,
  footprints: Footprints, brush: Brush, camera: Camera, home: House, hammer: Hammer, megaphone: Megaphone, flag: Flag,
};
export function Icon({ name, className }: { name: string; className?: string }) {
  const I = ICONS[name] ?? HandHeart;
  return <I className={className} strokeWidth={1.8} />;
}

/** Латунная печать доверия — круговая надпись и уровень проверки в центре */
export function TrustSeal({ level, size = 88, className }: { level: number; size?: number; className?: string }) {
  const id = `seal-${level}-${size}`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-label={`Уровень проверки ${level} из 4`}>
      <defs>
        <path id={id} d="M50 50 m -36 0 a 36 36 0 1 1 72 0 a 36 36 0 1 1 -72 0" />
      </defs>
      <circle cx="50" cy="50" r="48" fill="#f1e6cf" />
      <circle cx="50" cy="50" r="46" fill="none" stroke="#b08a4a" strokeWidth="1" />
      <circle cx="50" cy="50" r="26" fill="#b08a4a" />
      <circle cx="50" cy="50" r="23" fill="none" stroke="#f1e6cf" strokeWidth="0.8" strokeDasharray="1.5 2.5" />
      <text fontSize="8.6" fontWeight="700" letterSpacing="2.4" fill="#8d6c33" fontFamily="var(--font-manrope), sans-serif">
        <textPath href={`#${id}`}>ПРОВЕРЕНО · PET CARE · ПРОВЕРЕНО · PET CARE ·</textPath>
      </text>
      <text x="50" y="55" textAnchor="middle" fontSize="20" fontWeight="600" fill="#fbf8f3" fontFamily="var(--font-cormorant), serif">
        {level}/4
      </text>
    </svg>
  );
}

export function TrustDots({ flags, className }: { flags: TrustFlags; className?: string }) {
  const lvl = trustLevel(flags);
  return (
    <span className={clsx("inline-flex items-center gap-1.5", className)} title={`Проверка: ${lvl} из 4`}>
      <BadgeCheck className={clsx("size-4", lvl >= 3 ? "text-brass" : "text-ink-400")} strokeWidth={2} />
      {TRUST_LEVELS.map((t) => (
        <span key={t.key} className={clsx("h-1.5 w-4 rounded-full", flags[t.key] ? "bg-brass" : "bg-ink/10")} />
      ))}
    </span>
  );
}

export function Progress({ value, goal, tone = "clay", className }: { value: number; goal: number; tone?: "clay" | "pine" | "brass"; className?: string }) {
  const p = pct(value, goal);
  return (
    <div className={clsx("h-2 w-full overflow-hidden rounded-full bg-ink/[0.07]", className)} role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}>
      <div
        className={clsx("h-full rounded-full transition-[width] duration-1000", tone === "clay" ? "bg-clay" : tone === "pine" ? "bg-pine" : "bg-brass")}
        style={{ width: `${Math.max(p, 3)}%` }}
      />
    </div>
  );
}

const TONES: Record<string, string> = {
  clay: "bg-clay-100 text-clay-700",
  brass: "bg-brass-100 text-brass-700",
  pine: "bg-pine-100 text-pine",
  sage: "bg-sage-100 text-pine-600",
  ink: "bg-ink/[0.06] text-ink-700",
  dark: "bg-pine text-ivory",
};
export function Chip({ tone = "ink", children, className }: { tone?: string; children: React.ReactNode; className?: string }) {
  return <span className={clsx("chip", TONES[tone] ?? TONES.ink, className)}>{children}</span>;
}

/** Метка демо-данных: приюты, питомцы и сборы из стартового набора показывают, как работает платформа */
export function DemoBadge({ className, light }: { className?: string; light?: boolean }) {
  return (
    <span title="Демо-пример: показывает, как работает платформа. Настоящие приюты метки не имеют." className={clsx("chip !text-[11px] tracking-wide uppercase", light ? "bg-ivory/15 text-ivory" : "bg-ink/[0.07] text-ink-500", className)}>
      Пример
    </span>
  );
}

export function SectionHead({
  eyebrow, title, text, href, cta, light, className,
}: { eyebrow?: string; title: React.ReactNode; text?: string; href?: string; cta?: string; light?: boolean; className?: string }) {
  return (
    <div className={clsx("mb-8 flex flex-col gap-4 sm:mb-10 md:flex-row md:items-end md:justify-between", className)}>
      <div className="max-w-2xl">
        {eyebrow && <p className={clsx("eyebrow mb-3", light ? "text-brass-300" : "text-clay")}>{eyebrow}</p>}
        <h2 className={clsx("font-display text-[38px] leading-[1.02] font-semibold sm:text-[52px]", light ? "text-ivory" : "text-pine")}>{title}</h2>
        {text && <p className={clsx("mt-4 text-[16px] leading-relaxed", light ? "text-ivory/70" : "text-ink-500")}>{text}</p>}
      </div>
      {href && (
        <Link href={href} className={clsx("group inline-flex shrink-0 items-center gap-2 text-[14px] font-bold", light ? "text-ivory" : "text-pine")}>
          {cta ?? "Смотреть все"}
          <span className={clsx("grid size-9 place-items-center rounded-full transition group-hover:translate-x-1", light ? "bg-ivory/10" : "bg-pine/[0.07]")}>
            <ArrowRight className="size-4" />
          </span>
        </Link>
      )}
    </div>
  );
}

/** Горизонтальный путь статусов: виден каждому, кто откликнулся, по номеру отслеживания */
export function Steps({ steps, current, failed }: { steps: string[]; current: number; failed?: string }) {
  if (failed)
    return <div className="rounded-2xl bg-clay-50 px-4 py-3 text-[14px] font-semibold text-clay-700 ring-1 ring-clay-200">{failed}</div>;
  return (
    <ol className="grid gap-3" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((s, i) => (
        <li key={s} className="min-w-0">
          <div className={clsx("mb-2 h-1.5 rounded-full", i <= current ? "bg-pine" : "bg-ink/10")} />
          <p className={clsx("text-[12.5px] leading-snug font-semibold", i <= current ? "text-pine" : "text-ink-400")}>{s}</p>
        </li>
      ))}
    </ol>
  );
}

export function Empty({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="card grid place-items-center px-6 py-16 text-center">
      <p className="font-display text-3xl font-semibold text-pine">{title}</p>
      {text && <p className="mt-2 max-w-md text-ink-500">{text}</p>}
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}

export function Stat({ value, label, light }: { value: React.ReactNode; label: string; light?: boolean }) {
  return (
    <div>
      <p className={clsx("font-display text-[44px] leading-none font-semibold", light ? "text-ivory" : "text-pine")}>{value}</p>
      <p className={clsx("mt-2 text-[13px] leading-snug", light ? "text-ivory/60" : "text-ink-500")}>{label}</p>
    </div>
  );
}

/** Подпись под фото-примером с Unsplash: «Пример · фото: автор / Unsplash». Для настоящих фото ничего не рисует. */
export function StockCredit({ src, className }: { src?: string | null; className?: string }) {
  const author = stockCredit(src);
  if (!author) return null;
  return (
    <p className={clsx("mt-2 text-center text-[11px] text-ink-500", className)} title="Фото-пример с Unsplash. Настоящие фото приют загружает в кабинете.">
      <span className="font-bold tracking-wide uppercase">Пример</span> · фото: {author} / Unsplash
    </p>
  );
}
