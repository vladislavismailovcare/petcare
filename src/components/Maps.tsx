import Link from "next/link";
import { CITIES } from "@/lib/catalog";

/** Стилизованные схемы: без внешних карт, работают офлайн и в фирменной палитре. */

const CITY_POS: Record<string, [number, number]> = { astana: [56, 20], karaganda: [61, 31], almaty: [72, 52], shymkent: [44, 55] };

export function CountryMap({ counts }: { counts: Record<string, number> }) {
  return (
    <svg viewBox="0 0 100 66" className="w-full" role="img" aria-label="Схема приютов по городам Казахстана">
      <path
        d="M6 26 C 9 18 16 14 24 15 C 30 9 40 8 47 9 C 54 5 63 6 70 9 C 78 8 86 12 92 18 C 96 24 95 31 90 35 C 92 41 88 47 83 49 C 82 55 76 58 69 58 C 62 61 53 61 46 60 C 39 62 31 58 27 53 C 20 53 15 48 14 42 C 8 40 4 33 6 26 Z"
        fill="#ede4d6" stroke="#b08a4a" strokeWidth="0.35" strokeDasharray="1 1.2"
      />
      <path d="M20 40 C 30 36 40 44 52 40 S 74 36 86 30" fill="none" stroke="#dfe8e2" strokeWidth="1.2" />
      {Object.entries(CITY_POS).map(([k, [x, y]]) => {
        const n = counts[k] ?? 0;
        return (
          <Link key={k} href={`/shelters?city=${k}`}>
            <g className="cursor-pointer">
              <circle cx={x} cy={y} r={2.2 + n * 0.9} fill="#c2603a" opacity="0.18" />
              <circle cx={x} cy={y} r="1.6" fill={n ? "#c2603a" : "#8d8b82"} />
              <text x={x + 3} y={y - 1} fontSize="3.2" fontWeight="700" fill="#1f3d33" fontFamily="var(--font-manrope)">{CITIES[k]}</text>
              <text x={x + 3} y={y + 3} fontSize="2.4" fill="#6b6a62" fontFamily="var(--font-manrope)">{n} {n === 1 ? "приют" : n > 1 && n < 5 ? "приюта" : "приютов"}</text>
            </g>
          </Link>
        );
      })}
    </svg>
  );
}

export function CityMap({ city, points, active, base = "/shelters", label = "приютов" }: { city: string; points: { slug: string; name: string; x: number; y: number }[]; active?: string; base?: string; label?: string }) {
  return (
    <svg viewBox="0 0 100 70" className="w-full" role="img" aria-label={`Схема ${label}: ${CITIES[city]}`}>
      <rect width="100" height="70" fill="#ede4d6" />
      {/* сетка улиц */}
      {Array.from({ length: 11 }).map((_, i) => <path key={`v${i}`} d={`M${i * 10} 0 V70`} stroke="#e2d5c1" strokeWidth="0.4" />)}
      {Array.from({ length: 8 }).map((_, i) => <path key={`h${i}`} d={`M0 ${i * 10} H100`} stroke="#e2d5c1" strokeWidth="0.4" />)}
      {city === "almaty" && <path d="M0 70 L 0 62 L 12 54 L 22 60 L 34 50 L 46 58 L 58 48 L 70 57 L 84 46 L 100 55 L 100 70 Z" fill="#dfe8e2" />}
      <path d="M-2 22 C 20 26 30 14 50 20 S 80 30 102 24" fill="none" stroke="#c9d6dd" strokeWidth="2" />
      <path d="M8 0 L 60 70" stroke="#f7f2ea" strokeWidth="1.4" />
      <path d="M0 38 H 100" stroke="#f7f2ea" strokeWidth="1.4" />
      {points.map((p) => {
        const on = p.slug === active;
        return (
          <Link key={p.slug} href={`${base}/${p.slug}`}>
            <g transform={`translate(${p.x} ${p.y * 0.7})`}>
              <path d="M0 0 C -3.6 -4 -4.6 -6.2 -4.6 -8 A 4.6 4.6 0 0 1 4.6 -8 C 4.6 -6.2 3.6 -4 0 0 Z" fill={on ? "#c2603a" : "#1f3d33"} />
              <circle cy="-8" r="1.6" fill="#f7f2ea" />
              <rect x="5.5" y="-11.5" width={p.name.length * 1.55 + 3} height="5" rx="2.5" fill="#fbf8f3" opacity="0.95" />
              <text x="7" y="-8" fontSize="2.8" fontWeight="700" fill="#1f3d33" fontFamily="var(--font-manrope)">{p.name}</text>
            </g>
          </Link>
        );
      })}
    </svg>
  );
}
