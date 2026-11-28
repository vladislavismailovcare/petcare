"use client";
import { useRef, useState } from "react";
import Link from "next/link";

export type Dot = { id: string; x: number; y: number; color: string; href?: string; title?: string; size?: number; ring?: boolean };

/** Стилизованная схема города с точками. В режиме pick нажатие ставит метку и пишет x/y в скрытые поля формы. */
export function StreetMap({ city, dots = [], pick = false, initial, label = "Схема города" }: { city: string; dots?: Dot[]; pick?: boolean; initial?: { x: number; y: number }; label?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [pin, setPin] = useState<{ x: number; y: number } | null>(initial ?? null);
  const [hover, setHover] = useState<Dot | null>(null);

  function place(e: React.MouseEvent<SVGSVGElement>) {
    if (!pick || !ref.current) return;
    const b = ref.current.getBoundingClientRect();
    const x = Math.round(((e.clientX - b.left) / b.width) * 1000) / 10;
    const y = Math.round(((e.clientY - b.top) / b.height) * 1000) / 10;
    setPin({ x: Math.min(98, Math.max(2, x)), y: Math.min(98, Math.max(2, y)) });
  }

  return (
    <div className="relative">
      {pick && (
        <>
          <input type="hidden" name="x" value={pin?.x ?? 50} />
          <input type="hidden" name="y" value={pin?.y ?? 50} />
          {pin && <input type="hidden" name="picked" value="1" />}
        </>
      )}
      <svg
        ref={ref}
        viewBox="0 0 100 70"
        className={pick ? "w-full cursor-crosshair touch-manipulation" : "w-full"}
        role="img"
        aria-label={label}
        onClick={place}
      >
        <rect width="100" height="70" rx="2" fill="#ede4d6" />
        {Array.from({ length: 11 }).map((_, i) => <path key={`v${i}`} d={`M${i * 10} 0 V70`} stroke="#e2d5c1" strokeWidth="0.35" />)}
        {Array.from({ length: 8 }).map((_, i) => <path key={`h${i}`} d={`M0 ${i * 10} H100`} stroke="#e2d5c1" strokeWidth="0.35" />)}
        {city === "almaty" && <path d="M0 70 L 0 62 L 12 54 L 22 60 L 34 50 L 46 58 L 58 48 L 70 57 L 84 46 L 100 55 L 100 70 Z" fill="#dfe8e2" />}
        {city === "astana" && <path d="M-2 40 C 20 34 34 50 52 44 S 82 34 102 42" fill="none" stroke="#c9d6dd" strokeWidth="3" />}
        <path d="M-2 22 C 20 26 30 14 50 20 S 80 30 102 24" fill="none" stroke="#c9d6dd" strokeWidth="1.6" />
        <path d="M8 0 L 60 70" stroke="#f7f2ea" strokeWidth="1.3" />
        <path d="M0 38 H 100" stroke="#f7f2ea" strokeWidth="1.3" />
        <path d="M70 0 L 88 70" stroke="#f7f2ea" strokeWidth="1" />
        {dots.map((d) => {
          const r = d.size ?? 1.3;
          const g = (
            <g key={d.id} onMouseEnter={() => setHover(d)} onMouseLeave={() => setHover(null)} className={d.href ? "cursor-pointer" : undefined}>
              {d.ring && <circle cx={d.x} cy={d.y * 0.7} r={r + 1.6} fill={d.color} opacity="0.22" />}
              <circle cx={d.x} cy={d.y * 0.7} r={r} fill={d.color} stroke="#fbf8f3" strokeWidth="0.35" />
            </g>
          );
          return d.href ? <Link key={d.id} href={d.href} aria-label={d.title}>{g}</Link> : g;
        })}
        {pin && (
          <g transform={`translate(${pin.x} ${pin.y * 0.7})`} pointerEvents="none">
            <circle r="3.4" fill="#c2603a" opacity="0.2" />
            <path d="M0 0 C -3 -3.4 -3.8 -5.2 -3.8 -6.6 A 3.8 3.8 0 0 1 3.8 -6.6 C 3.8 -5.2 3 -3.4 0 0 Z" fill="#c2603a" />
            <circle cy="-6.6" r="1.3" fill="#fbf8f3" />
          </g>
        )}
      </svg>
      {hover?.title && (
        <div className="pointer-events-none absolute top-2 left-2 max-w-[70%] rounded-xl bg-pine px-3 py-2 text-[12px] font-semibold text-ivory shadow-lg">{hover.title}</div>
      )}
      {pick && !pin && <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-[12px] font-bold text-pine/70">Нажмите на схеме, где вы видели животное</p>}
    </div>
  );
}
