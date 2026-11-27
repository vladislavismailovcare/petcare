/** Знак Pet Care: след лапы, у которого главная подушечка — арка двери. «Каждый след ведёт домой». */
export function Mark({ className, tone = "clay" }: { className?: string; tone?: "clay" | "ivory" | "pine" }) {
  const fill = tone === "ivory" ? "#f7f2ea" : tone === "pine" ? "#1f3d33" : "#c2603a";
  const door = tone === "ivory" ? "#1f3d33" : "#f7f2ea";
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <ellipse cx="9.5" cy="20" rx="4.2" ry="5.2" fill={fill} transform="rotate(-18 9.5 20)" />
      <ellipse cx="18.5" cy="10.5" rx="4.4" ry="5.6" fill={fill} transform="rotate(-6 18.5 10.5)" />
      <ellipse cx="29.5" cy="10.5" rx="4.4" ry="5.6" fill={fill} transform="rotate(6 29.5 10.5)" />
      <ellipse cx="38.5" cy="20" rx="4.2" ry="5.2" fill={fill} transform="rotate(18 38.5 20)" />
      <path d="M12 44 V 33 C 12 25.5 17.4 20 24 20 C 30.6 20 36 25.5 36 33 V 44 Z" fill={fill} />
      <path d="M20 44 V 36 C 20 33.6 21.8 31.8 24 31.8 C 26.2 31.8 28 33.6 28 36 V 44 Z" fill={door} />
    </svg>
  );
}

export function Logo({ tone = "dark", className }: { tone?: "dark" | "light"; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ""}`}>
      <Mark className="size-9" tone={tone === "light" ? "ivory" : "clay"} />
      <span className="leading-none">
        <span className={`font-display block text-[25px] font-semibold tracking-tight ${tone === "light" ? "text-ivory" : "text-pine"}`}>
          Pet<span className="italic font-medium"> Care</span>
        </span>
        <span className={`mt-1 block text-[9px] font-bold tracking-[0.2em] whitespace-nowrap uppercase ${tone === "light" ? "text-ivory/60" : "text-ink-400"}`}>
          помощь, которая видна
        </span>
      </span>
    </span>
  );
}
