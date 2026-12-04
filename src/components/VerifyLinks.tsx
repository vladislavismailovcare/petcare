import clsx from "clsx";
import { ExternalLink, Landmark, ReceiptText } from "lucide-react";
import { BIN_CHECK, OFD_CHECK } from "@/lib/verify";

/** «Проверьте сами»: БИН организации или чек ОФД на государственных сайтах, без входа и без нас. */
export function VerifyLinks({ kind, value, tone = "light", className }: { kind: "bin" | "ofd"; value?: string | null; tone?: "light" | "dark"; className?: string }) {
  const list = kind === "bin" ? BIN_CHECK : OFD_CHECK;
  const Icon = kind === "bin" ? Landmark : ReceiptText;
  const dark = tone === "dark";
  return (
    <div className={clsx("rounded-2xl p-4 text-[13px] ring-1", dark ? "bg-ivory/5 text-ivory/80 ring-ivory/10" : "bg-paper text-ink-700 ring-ink/5", className)}>
      <p className={clsx("flex items-center gap-2 font-bold", dark ? "text-ivory" : "text-pine")}>
        <Icon className="size-4 shrink-0" />
        {kind === "bin" ? "Проверьте БИН сами" : "Проверьте чек сами"}
        {value && <span className={clsx("rounded-lg px-2 py-0.5 font-mono text-[12.5px]", dark ? "bg-ivory/10" : "bg-linen")}>{value}</span>}
      </p>
      <p className={clsx("mt-1 text-[12.5px]", dark ? "text-ivory/60" : "text-ink-500")}>
        {kind === "bin" ? "Скопируйте БИН и вставьте в поиск на государственном сайте." : "Введите данные с низа чека: фискальный признак (ФП), сумму и дату. Поддельный чек там не найдётся."}
      </p>
      <ul className="mt-2.5 grid gap-1.5">
        {list.map((l) => (
          <li key={l.href}>
            <a href={l.href} target="_blank" rel="noopener noreferrer" className={clsx("inline-flex items-center gap-1.5 font-semibold underline-offset-4 hover:underline", dark ? "text-brass-300" : "text-clay")}>
              {l.label} <ExternalLink className="size-3.5" />
            </a>
            <span className={dark ? "text-ivory/50" : "text-ink-400"}> · {l.note}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
