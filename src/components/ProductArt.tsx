import type { ProductArt as Kind } from "@/lib/shop";

/**
 * Иллюстрации товаров в одном стиле с портретами питомцев: плоские формы на арке, без обводок.
 * Когда партнёр загрузит фото, оно заменит рисунок.
 */
export function ProductArt({ art, colors, className, title }: { art: Kind; colors: [string, string]; className?: string; title?: string }) {
  const [a, b] = colors;
  const ink = "#1b1b18";
  return (
    <svg viewBox="0 0 200 220" className={className} role="img" aria-label={title}>
      <path d="M0 220 V 100 A 100 100 0 0 1 200 100 V 220 Z" fill={b} opacity="0.35" />
      <ellipse cx="100" cy="196" rx="62" ry="7" fill={ink} opacity="0.08" />
      {art === "jacket" && (
        <g>
          <path d="M48 78 C 60 60, 140 60, 152 78 L 164 150 C 150 160, 140 150, 136 140 L 132 176 H 68 L 64 140 C 60 150, 50 160, 36 150 Z" fill={a} />
          <path d="M70 76 C 80 92, 120 92, 130 76" fill="none" stroke={b} strokeWidth="8" strokeLinecap="round" />
          <rect x="62" y="118" width="76" height="6" rx="3" fill="#f7f2ea" opacity="0.9" />
          <rect x="66" y="150" width="68" height="5" rx="2.5" fill="#f7f2ea" opacity="0.9" />
        </g>
      )}
      {art === "blanket" && (
        <g>
          <path d="M40 92 C 70 70, 130 70, 160 92 L 156 160 C 120 176, 80 176, 44 160 Z" fill={a} />
          <path d="M44 120 C 80 132, 120 132, 156 120" fill="none" stroke={b} strokeWidth="6" />
          <rect x="54" y="148" width="22" height="12" rx="3" fill={b} />
          <rect x="124" y="148" width="22" height="12" rx="3" fill={b} />
        </g>
      )}
      {art === "sweater" && (
        <g>
          <path d="M60 74 H 140 L 166 120 L 148 130 L 140 116 V 176 H 60 V 116 L 52 130 L 34 120 Z" fill={a} />
          <rect x="80" y="62" width="40" height="18" rx="6" fill={b} />
          {[78, 100, 122].map((x) => <path key={x} d={`M${x} 90 c 8 10 -8 20 0 30 c 8 10 -8 20 0 30 c 6 8 0 16 0 16`} fill="none" stroke={b} strokeWidth="4" strokeLinecap="round" />)}
        </g>
      )}
      {art === "boots" && (
        <g>
          {[[52, 70], [104, 82]].map(([x, y]) => (
            <g key={x}>
              <path d={`M${x} ${y} h 34 v 56 c 0 10 8 14 18 14 v 16 h -52 Z`} fill={a} />
              <rect x={x} y={y + 50} width="52" height="8" fill={b} />
              <rect x={x - 2} y={y + 84} width="56" height="8" rx="3" fill={ink} opacity="0.75" />
            </g>
          ))}
        </g>
      )}
      {art === "rope" && (
        <g>
          <path d="M40 150 C 60 110, 90 120, 100 100 S 140 70, 160 60" fill="none" stroke={b} strokeWidth="14" strokeLinecap="round" />
          <path d="M40 150 C 60 110, 90 120, 100 100 S 140 70, 160 60" fill="none" stroke={a} strokeWidth="14" strokeDasharray="6 8" strokeLinecap="round" />
          <circle cx="104" cy="104" r="30" fill={a} />
          <path d="M80 92 C 96 104, 112 104, 128 92" fill="none" stroke={b} strokeWidth="4" />
        </g>
      )}
      {art === "puzzle" && (
        <g>
          <rect x="40" y="96" width="120" height="70" rx="22" fill={a} />
          {[66, 100, 134].map((x) => <circle key={x} cx={x} cy="122" r="12" fill={b} />)}
          {[83, 117].map((x) => <circle key={x} cx={x} cy="146" r="10" fill={b} opacity="0.8" />)}
          <circle cx="100" cy="122" r="5" fill={ink} opacity="0.5" />
        </g>
      )}
      {art === "mouse" && (
        <g>
          {[[70, 130, -10], [128, 140, 12], [98, 100, 0]].map(([x, y, r], i) => (
            <g key={i} transform={`rotate(${r} ${x} ${y})`}>
              <ellipse cx={x} cy={y} rx="28" ry="18" fill={i === 1 ? b : a} />
              <circle cx={x + 18} cy={y - 12} r="8" fill={i === 1 ? b : a} />
              <circle cx={x + 24} cy={y - 2} r="2.5" fill={ink} />
              <path d={`M${x - 28} ${y} c -16 4 -20 18 -10 24`} fill="none" stroke={i === 1 ? b : a} strokeWidth="3" strokeLinecap="round" />
            </g>
          ))}
        </g>
      )}
      {art === "wand" && (
        <g>
          <path d="M50 176 L 132 70" stroke={a} strokeWidth="7" strokeLinecap="round" />
          <path d="M132 70 C 150 60, 150 90, 140 104" fill="none" stroke={ink} strokeWidth="1.5" opacity="0.5" />
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M140 104 q ${-12 + i * 9} 20 ${-4 + i * 6} 44`} fill="none" stroke={i % 2 ? a : b} strokeWidth="9" strokeLinecap="round" />)}
        </g>
      )}
      {art === "bed" && (
        <g>
          <ellipse cx="100" cy="150" rx="74" ry="30" fill={a} />
          <ellipse cx="100" cy="144" rx="56" ry="18" fill={b} />
          <path d="M30 146 C 30 112, 170 112, 170 146" fill="none" stroke={a} strokeWidth="18" strokeLinecap="round" />
        </g>
      )}
      {art === "house" && (
        <g>
          <path d="M48 176 V 120 C 48 70, 152 70, 152 120 V 176 Z" fill={a} />
          <path d="M78 176 V 140 C 78 116, 122 116, 122 140 V 176 Z" fill={b} />
          <path d="M60 104 C 76 86, 124 86, 140 104" fill="none" stroke="#f7f2ea" strokeWidth="3" strokeDasharray="4 6" opacity="0.6" />
        </g>
      )}
      {art === "harness" && (
        <g>
          <path d="M56 86 C 80 70, 120 70, 144 86" fill="none" stroke={a} strokeWidth="14" strokeLinecap="round" />
          <path d="M50 120 C 80 104, 120 104, 150 120" fill="none" stroke={a} strokeWidth="14" strokeLinecap="round" />
          <path d="M54 156 C 82 142, 118 142, 146 156" fill="none" stroke={a} strokeWidth="14" strokeLinecap="round" />
          <path d="M100 76 V 150" stroke={a} strokeWidth="14" />
          <circle cx="100" cy="112" r="10" fill="none" stroke={b} strokeWidth="5" />
          <circle cx="100" cy="148" r="8" fill="none" stroke={b} strokeWidth="5" />
        </g>
      )}
      {art === "tag" && (
        <g>
          <circle cx="100" cy="64" r="12" fill="none" stroke={a} strokeWidth="5" />
          <path d="M100 76 L 100 86" stroke={a} strokeWidth="5" />
          <path d="M60 128 C 60 104, 80 86, 100 86 C 120 86, 140 104, 140 128 C 140 160, 120 176, 100 176 C 80 176, 60 160, 60 128 Z" fill={a} />
          <rect x="78" y="106" width="44" height="44" rx="6" fill="#f7f2ea" />
          {[[82, 110], [104, 110], [82, 132], [96, 124], [110, 136], [114, 116]].map(([x, y], i) => <rect key={i} x={x} y={y} width={i < 3 ? 14 : 6} height={i < 3 ? 14 : 6} rx="1.5" fill={b} />)}
        </g>
      )}
      {art === "scratcher" && (
        <g>
          <rect x="50" y="164" width="100" height="16" rx="5" fill={b} />
          <rect x="82" y="70" width="36" height="96" fill={a} />
          {Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M82 ${78 + i * 10} H 118`} stroke={b} strokeWidth="2.5" opacity="0.7" />)}
          <rect x="62" y="58" width="76" height="14" rx="5" fill={b} />
          <circle cx="132" cy="80" r="7" fill="#c2603a" />
          <path d="M132 72 V 58" stroke="#c2603a" strokeWidth="2" />
        </g>
      )}
      {art === "bowl" && (
        <g>
          {[[72, 1], [128, 0.8]].map(([x, k]) => (
            <g key={x} transform={`translate(${x} 150) scale(${k}) translate(${-x} -150)`}>
              <path d={`M${x - 40} 124 H ${x + 40} L ${x + 30} 168 H ${x - 30} Z`} fill={a} />
              <ellipse cx={x} cy="124" rx="40" ry="10" fill={b} />
              <ellipse cx={x} cy="124" rx="30" ry="6" fill="#f7f2ea" opacity="0.6" />
            </g>
          ))}
        </g>
      )}
      {art === "brush" && (
        <g>
          <rect x="58" y="86" width="96" height="26" rx="6" fill={b} transform="rotate(-18 106 99)" />
          {Array.from({ length: 10 }).map((_, i) => <path key={i} d={`M${66 + i * 9} ${118 - i * 3} v 10`} stroke={b} strokeWidth="3" transform="rotate(-18 106 99)" />)}
          <path d="M98 112 L 70 176" stroke={a} strokeWidth="16" strokeLinecap="round" />
        </g>
      )}
      {art === "ball" && (
        <g>
          <circle cx="100" cy="128" r="46" fill={a} />
          <path d="M60 110 C 84 132, 116 132, 140 110" fill="none" stroke={b} strokeWidth="5" />
          <path d="M62 150 C 84 128, 116 128, 138 150" fill="none" stroke={b} strokeWidth="5" />
          <circle cx="100" cy="128" r="66" fill={a} opacity="0.12" />
        </g>
      )}
    </svg>
  );
}
