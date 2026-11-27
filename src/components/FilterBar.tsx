import Link from "next/link";
import clsx from "clsx";

/** Фильтры-ссылки: состояние живёт в адресе, ссылкой можно поделиться, работает без JS. */
export type Params = Record<string, string | undefined>;

export function hrefWith(base: string, params: Params, patch: Params) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...params, ...patch })) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}

export function FilterGroup({
  label, name, options, params, base,
}: { label: string; name: string; options: [string, string][]; params: Params; base: string }) {
  const cur = params[name];
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-[12px] font-bold tracking-wider text-ink-400 uppercase">{label}</span>
      <Link href={hrefWith(base, params, { [name]: undefined })} className={clsx("chip transition", !cur ? "bg-pine text-ivory" : "bg-paper text-ink-700 ring-1 ring-ink/10 hover:ring-ink/30")}>
        Все
      </Link>
      {options.map(([v, l]) => (
        <Link key={v} href={hrefWith(base, params, { [name]: cur === v ? undefined : v })} className={clsx("chip transition", cur === v ? "bg-pine text-ivory" : "bg-paper text-ink-700 ring-1 ring-ink/10 hover:ring-ink/30")}>
          {l}
        </Link>
      ))}
    </div>
  );
}

export function Toggle({ label, name, params, base }: { label: string; name: string; params: Params; base: string }) {
  const on = params[name] === "1";
  return (
    <Link href={hrefWith(base, params, { [name]: on ? undefined : "1" })} className={clsx("chip transition", on ? "bg-clay text-white" : "bg-paper text-ink-700 ring-1 ring-ink/10 hover:ring-ink/30")}>
      <span className={clsx("size-3.5 rounded-full ring-1", on ? "bg-white ring-white" : "ring-ink/30")} />
      {label}
    </Link>
  );
}

export function PageHero({ eyebrow, title, text, children, aside }: { eyebrow: string; title: React.ReactNode; text?: string; children?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="container-x grid gap-10 pt-10 pb-10 sm:pt-14 lg:grid-cols-[1.4fr_1fr] lg:items-end">
      <div className="animate-rise">
        <p className="eyebrow flex items-center gap-2 text-clay"><span className="h-px w-8 bg-clay" />{eyebrow}</p>
        <h1 className="font-display mt-5 text-[48px] leading-[0.96] font-semibold text-pine sm:text-[72px]">{title}</h1>
        {text && <p className="mt-5 max-w-2xl text-[16.5px] leading-relaxed text-ink-700">{text}</p>}
        {children}
      </div>
      {aside && <div className="animate-rise [animation-delay:.1s]">{aside}</div>}
    </section>
  );
}
