/**
 * Иллюстрированный портрет питомца в арке — фирменный приём Pet Care.
 * Арка — это дверной проём дома, куда животное ещё не попало. Пока приют не загрузил фото,
 * портрет собирается из параметров окраса, поэтому у каждого животного своё узнаваемое лицо,
 * а каталог выглядит цельным, а не как набор случайных снимков.
 */
import { useId } from "react";

export type Coat = {
  base: string; // основной цвет шерсти
  accent?: string; // пятна, маска, полосы
  light?: string; // морда, грудка
  pattern?: "solid" | "mask" | "blaze" | "tabby" | "tuxedo" | "patch" | "points";
  ears?: "up" | "flop" | "semi";
  eyes?: string; // цвет глаз кошки
  bg?: string; // фон арки
};

const BG = ["#dfe8e2", "#efc7b2", "#f1e6cf", "#e4ebe0", "#e2d5c1", "#d9e2ea"];

export function parseCoat(s: string): Coat {
  try {
    return JSON.parse(s) as Coat;
  } catch {
    return { base: "#b98a5a" };
  }
}

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  const r = c((n >> 16) & 255), g = c((n >> 8) & 255), b = c(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

export function PetPortrait({
  species,
  coat,
  seed = 0,
  className,
  bandana = "#c2603a",
  frame = true,
  title,
}: {
  species: string;
  coat: Coat;
  seed?: number;
  className?: string;
  bandana?: string | null;
  frame?: boolean;
  title?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const bg = coat.bg ?? BG[seed % BG.length];
  return (
    <svg viewBox="0 0 200 240" className={className} role="img" aria-label={title ?? "Портрет питомца"}>
      <defs>
        <clipPath id={`a${uid}`}>
          {frame ? <path d="M0 100 A100 100 0 0 1 200 100 V240 H0 Z" /> : <rect width="200" height="240" />}
        </clipPath>
        <radialGradient id={`g${uid}`} cx="50%" cy="38%" r="70%">
          <stop offset="0%" stopColor={shade(bg, 0.06)} />
          <stop offset="100%" stopColor={shade(bg, -0.05)} />
        </radialGradient>
      </defs>
      <g clipPath={`url(#a${uid})`}>
        <rect width="200" height="240" fill={`url(#g${uid})`} />
        {/* солнце-ореол за головой: тёплый свет дома */}
        <circle cx="100" cy="112" r="74" fill={shade(bg, 0.07)} />
        <circle cx="100" cy="112" r="74" fill="none" stroke={shade(bg, -0.1)} strokeWidth="0.8" strokeDasharray="2 5" />
        {species === "cat" ? <Cat coat={coat} uid={uid} bandana={bandana} /> : <Dog coat={coat} bandana={bandana} />}
      </g>
    </svg>
  );
}

const INK = "#1d1a17";

function Dog({ coat, bandana }: { coat: Coat; bandana: string | null }) {
  const base = coat.base;
  const dark = shade(base, -0.12);
  const accent = coat.accent ?? dark;
  const light = coat.light ?? shade(base, 0.22);
  const ears = coat.ears ?? "flop";
  const p = coat.pattern ?? "solid";
  return (
    <g>
      {/* плечи и грудь */}
      <path d="M22 240 C 30 188 62 172 100 172 C 138 172 170 188 178 240 Z" fill={dark} />
      {(p === "tuxedo" || p === "blaze" || p === "points") && <path d="M74 240 C 76 205 86 184 100 184 C 114 184 124 205 126 240 Z" fill={light} />}
      {/* шея */}
      <path d="M68 150 C 70 182 130 182 132 150 L 136 196 C 120 206 80 206 64 196 Z" fill={base} />

      {/* уши за головой */}
      {ears === "up" && (
        <g fill={p === "points" ? accent : dark}>
          <path d="M52 92 C 48 64 56 40 66 30 C 78 44 88 62 90 80 Z" />
          <path d="M148 92 C 152 64 144 40 134 30 C 122 44 112 62 110 80 Z" />
          <path d="M60 84 C 58 66 62 52 67 44 C 74 54 80 66 82 78 Z" fill={shade(light, -0.05)} opacity="0.65" />
          <path d="M140 84 C 142 66 138 52 133 44 C 126 54 120 66 118 78 Z" fill={shade(light, -0.05)} opacity="0.65" />
        </g>
      )}
      {ears === "semi" && (
        <g fill={dark}>
          <path d="M52 96 C 48 72 56 52 70 44 C 82 52 88 66 88 82 Z" />
          <path d="M148 96 C 152 72 144 52 130 44 C 118 52 112 66 112 82 Z" />
          <path d="M70 44 C 62 52 58 62 60 70 L 76 58 Z" fill={shade(dark, -0.08)} />
          <path d="M130 44 C 138 52 142 62 140 70 L 124 58 Z" fill={shade(dark, -0.08)} />
        </g>
      )}

      {/* голова */}
      <path d="M100 64 C 136 64 152 92 152 120 C 152 150 132 170 100 170 C 68 170 48 150 48 120 C 48 92 64 64 100 64 Z" fill={base} />

      {/* окрас */}
      {p === "mask" && <path d="M58 104 C 60 88 74 82 86 88 C 92 100 90 116 82 124 C 70 126 58 118 58 104 Z" fill={accent} />}
      {p === "patch" && <path d="M114 72 C 134 70 150 88 150 108 C 140 116 124 114 116 104 C 110 94 108 80 114 72 Z" fill={accent} />}
      {p === "points" && (
        <g fill={accent}>
          <path d="M60 104 C 62 92 72 88 82 92 C 84 102 80 110 74 112 C 66 113 60 110 60 104 Z" opacity="0.9" />
          <path d="M140 104 C 138 92 128 88 118 92 C 116 102 120 110 126 112 C 134 113 140 110 140 104 Z" opacity="0.9" />
        </g>
      )}
      {(p === "blaze" || p === "tuxedo") && <path d="M94 66 C 96 62 104 62 106 66 L 112 128 L 88 128 Z" fill={light} />}

      {/* морда */}
      <path d="M100 118 C 124 118 134 134 134 148 C 134 162 120 170 100 170 C 80 170 66 162 66 148 C 66 134 76 118 100 118 Z" fill={light} />

      {/* висячие уши поверх головы */}
      {ears === "flop" && (
        <g fill={p === "points" || p === "mask" ? accent : dark}>
          <path d="M60 78 C 44 80 34 104 36 134 C 38 150 50 156 58 148 C 66 132 70 104 72 86 C 70 80 66 77 60 78 Z" />
          <path d="M140 78 C 156 80 166 104 164 134 C 162 150 150 156 142 148 C 134 132 130 104 128 86 C 130 80 134 77 140 78 Z" />
        </g>
      )}

      {/* брови-точки */}
      <ellipse cx="80" cy="99" rx="5" ry="3" fill={shade(light, 0.04)} opacity="0.9" />
      <ellipse cx="120" cy="99" rx="5" ry="3" fill={shade(light, 0.04)} opacity="0.9" />
      {/* глаза */}
      <g>
        <ellipse cx="80" cy="112" rx="6.2" ry="6.8" fill={INK} />
        <ellipse cx="120" cy="112" rx="6.2" ry="6.8" fill={INK} />
        <circle cx="82.2" cy="109.6" r="2" fill="#fff" />
        <circle cx="122.2" cy="109.6" r="2" fill="#fff" />
      </g>
      {/* нос и рот */}
      <path d="M89 134 C 89 128 111 128 111 134 C 111 141 104 145 100 145 C 96 145 89 141 89 134 Z" fill={INK} />
      <ellipse cx="96" cy="132" rx="3" ry="1.6" fill="#fff" opacity="0.35" />
      <path d="M100 145 V 152 M 100 152 C 96 158 88 158 85 153 M 100 152 C 104 158 112 158 115 153" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M95 156 C 96 164 104 164 105 156 Z" fill="#d9776a" />

      {/* бандана «ищу дом» */}
      {bandana && (
        <g>
          <path d="M62 180 C 80 190 120 190 138 180 L 132 196 C 120 216 80 216 68 196 Z" fill={bandana} />
          <path d="M84 198 L 100 228 L 116 198 Z" fill={shade(bandana, -0.08)} />
          <circle cx="100" cy="200" r="3" fill="#f7f2ea" opacity="0.85" />
          <path d="M70 188 C 86 196 114 196 130 188" stroke="#f7f2ea" strokeWidth="1.2" strokeDasharray="1.5 3.5" fill="none" opacity="0.7" />
        </g>
      )}
    </g>
  );
}

function Cat({ coat, uid, bandana }: { coat: Coat; uid: string; bandana: string | null }) {
  const base = coat.base;
  const dark = shade(base, -0.14);
  const accent = coat.accent ?? dark;
  const light = coat.light ?? shade(base, 0.25);
  const p = coat.pattern ?? "solid";
  const eye = coat.eyes ?? "#c9a43a";
  return (
    <g>
      {/* туловище */}
      <path d="M30 240 C 36 196 66 180 100 180 C 134 180 164 196 170 240 Z" fill={dark} />
      {(p === "tuxedo" || p === "points") && <path d="M76 240 C 78 210 88 192 100 192 C 112 192 122 210 124 240 Z" fill={light} />}
      <path d="M72 160 C 74 188 126 188 128 160 L 132 200 C 118 210 82 210 68 200 Z" fill={base} />

      {/* уши */}
      <path d="M50 108 C 46 84 50 58 58 42 C 74 50 90 66 96 80 Z" fill={p === "points" ? accent : base} />
      <path d="M150 108 C 154 84 150 58 142 42 C 126 50 110 66 104 80 Z" fill={p === "points" ? accent : base} />
      <path d="M58 98 C 56 82 58 66 62 56 C 72 62 80 72 84 82 Z" fill="#e8a79a" opacity="0.75" />
      <path d="M142 98 C 144 82 142 66 138 56 C 128 62 120 72 116 82 Z" fill="#e8a79a" opacity="0.75" />

      {/* голова */}
      <path d="M100 74 C 140 74 158 100 158 128 C 158 156 136 174 100 174 C 64 174 42 156 42 128 C 42 100 60 74 100 74 Z" fill={base} />
      <clipPath id={`h${uid}`}>
        <path d="M100 74 C 140 74 158 100 158 128 C 158 156 136 174 100 174 C 64 174 42 156 42 128 C 42 100 60 74 100 74 Z" />
      </clipPath>
      <g clipPath={`url(#h${uid})`}>
        {p === "tabby" && (
          <g stroke={accent} strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.9">
            <path d="M100 76 V 96" />
            <path d="M88 78 C 90 86 90 92 88 98" />
            <path d="M112 78 C 110 86 110 92 112 98" />
            <path d="M42 120 C 52 122 58 126 62 132" />
            <path d="M44 136 C 52 138 56 142 58 148" />
            <path d="M158 120 C 148 122 142 126 138 132" />
            <path d="M156 136 C 148 138 144 142 142 148" />
          </g>
        )}
        {p === "patch" && <path d="M40 70 C 70 66 98 80 98 104 C 98 120 80 130 60 128 C 46 126 38 110 40 70 Z" fill={accent} />}
        {p === "mask" && <path d="M40 70 H 160 V 108 C 140 98 120 104 100 116 C 80 104 60 98 40 108 Z" fill={accent} />}
        {p === "points" && <ellipse cx="100" cy="146" rx="40" ry="30" fill={accent} opacity="0.85" />}
        {(p === "tuxedo" || p === "blaze") && <path d="M100 96 C 116 112 130 130 132 150 C 130 170 70 170 68 150 C 70 130 84 112 100 96 Z" fill={light} />}
      </g>

      {/* щёки */}
      {p !== "tuxedo" && p !== "blaze" && <path d="M72 150 C 72 134 128 134 128 150 C 128 166 72 166 72 150 Z" fill={light} opacity={p === "points" ? 0.25 : 0.95} />}

      {/* глаза */}
      <g>
        <path d="M66 120 C 70 108 88 108 92 120 C 88 130 70 130 66 120 Z" fill={eye} />
        <path d="M108 120 C 112 108 130 108 134 120 C 130 130 112 130 108 120 Z" fill={eye} />
        <ellipse cx="79" cy="120" rx="2.6" ry="7.5" fill={INK} />
        <ellipse cx="121" cy="120" rx="2.6" ry="7.5" fill={INK} />
        <circle cx="82.5" cy="116" r="1.8" fill="#fff" />
        <circle cx="124.5" cy="116" r="1.8" fill="#fff" />
        <path d="M66 120 C 70 108 88 108 92 120" stroke={INK} strokeWidth="2" fill="none" />
        <path d="M108 120 C 112 108 130 108 134 120" stroke={INK} strokeWidth="2" fill="none" />
      </g>
      {/* нос, рот, усы */}
      <path d="M94 140 H 106 L 100 147 Z" fill="#d98a86" stroke="#b9645f" strokeWidth="1" strokeLinejoin="round" />
      <path d="M100 147 V 151 M 100 151 C 97 156 91 156 89 152 M 100 151 C 103 156 109 156 111 152" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
      <g stroke={shade(light, 0.1)} strokeWidth="1.3" strokeLinecap="round" opacity="0.9">
        <path d="M80 146 L 46 140" />
        <path d="M80 151 L 48 154" />
        <path d="M120 146 L 154 140" />
        <path d="M120 151 L 152 154" />
      </g>

      {bandana && (
        <g>
          <path d="M70 186 C 86 194 114 194 130 186 L 128 196 C 112 204 88 204 72 196 Z" fill={bandana} />
          <circle cx="100" cy="206" r="7" fill="#d8bf8e" stroke="#8d6c33" strokeWidth="1.4" />
          <path d="M97 205 h6 M 100 202 v6" stroke="#8d6c33" strokeWidth="1.2" />
        </g>
      )}
    </g>
  );
}
