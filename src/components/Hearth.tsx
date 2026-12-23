/*
 * A traditional three-stone hearth (aduppu) for the Pongal pot, drawn in the pot's
 * SVG coordinates (300 wide; pot base around y 250–272). HearthBack goes behind the
 * pot (glow, flames, back stone); HearthFront goes in front (coals, logs, stones).
 */

type Props = { heat: number; id: (name: string) => string };

/** One flame tongue: a teardrop with a leaning, flickering tip. */
function tongue(x: number, base: number, w: number, h: number, lean: number) {
  return [
    `M${x - w / 2} ${base}`,
    `C ${x - w / 2} ${base - h * 0.35}, ${x - w * 0.18 + lean * 0.6} ${base - h * 0.72}, ${x + lean} ${base - h}`,
    `C ${x + w * 0.22 + lean * 0.5} ${base - h * 0.68}, ${x + w / 2} ${base - h * 0.38}, ${x + w / 2} ${base}`,
    "Z",
  ].join(" ");
}

// Flames: under the pot, and taller ones curling up the sides of the pot.
const FLAMES = [
  // tall tongues licking up the sides of the pot
  { x: 76, w: 30, h: 112, lean: -24, dur: 1.05 },
  { x: 226, w: 28, h: 104, lean: 22, dur: 0.95 },
  { x: 92, w: 26, h: 78, lean: -12, dur: 0.8 },
  { x: 209, w: 30, h: 84, lean: 13, dur: 0.88 },
  // the body of the fire under the pot: uneven widths, heights and leans
  { x: 112, w: 34, h: 66, lean: -7, dur: 0.72 },
  { x: 131, w: 24, h: 50, lean: 3, dur: 0.6 },
  { x: 146, w: 38, h: 72, lean: -2, dur: 0.78 },
  { x: 163, w: 26, h: 56, lean: 6, dur: 0.66 },
  { x: 183, w: 34, h: 64, lean: 9, dur: 0.74 },
  { x: 122, w: 18, h: 36, lean: -4, dur: 0.5 },
  { x: 172, w: 18, h: 34, lean: 3, dur: 0.55 },
  { x: 154, w: 16, h: 30, lean: 0, dur: 0.45 },
];
const FLAME_BASE = 304;

/** Irregular field stone outline around a centre. */
function stone(cx: number, cy: number, rx: number, ry: number, seed: number) {
  const pts: string[] = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 0.86 + 0.14 * Math.sin(seed * 3.1 + i * 2.3) + 0.06 * Math.cos(seed + i * 5.7);
    pts.push(`${(cx + Math.cos(a) * rx * k).toFixed(1)} ${(cy + Math.sin(a) * ry * k).toFixed(1)}`);
  }
  // smooth closed shape through the points (quadratic midpoints)
  const p = pts.map((s) => s.split(" ").map(Number));
  let d = "";
  for (let i = 0; i < n; i++) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % n];
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    d += i === 0 ? `M${mx} ${my} ` : `Q${x1} ${y1} ${mx} ${my} `;
  }
  const [x0, y0] = p[0];
  const [x1, y1] = p[1];
  d += `Q${x0} ${y0} ${(x0 + x1) / 2} ${(y0 + y1) / 2} Z`;
  return d;
}

export function HearthDefs({ id }: { id: Props["id"] }) {
  return (
    <>
      <linearGradient id={id("flame-outer")} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stopColor="#ff5a0a" />
        <stop offset="55%" stopColor="#e7261b" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#9b0d1a" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={id("flame-mid")} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stopColor="#ffb21a" />
        <stop offset="70%" stopColor="#ff7a1a" />
        <stop offset="100%" stopColor="#ff5a0a" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={id("flame-core")} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stopColor="#fffbe6" />
        <stop offset="60%" stopColor="#ffe066" />
        <stop offset="100%" stopColor="#ffc233" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={id("fire-light")} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0%" stopColor="#ffb347" stopOpacity="0.85" />
        <stop offset="45%" stopColor="#ff6a1a" stopOpacity="0.35" />
        <stop offset="100%" stopColor="#ff4d00" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={id("stone")} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0%" stopColor="#a99b8c" />
        <stop offset="55%" stopColor="#6f6458" />
        <stop offset="100%" stopColor="#3b332c" />
      </radialGradient>
      <linearGradient id={id("stone-shade")} x1="0" y1="0" x2="0" y2="1">
        <stop offset="55%" stopColor="#000" stopOpacity="0" />
        <stop offset="100%" stopColor="#120c08" stopOpacity="0.65" />
      </linearGradient>
      <linearGradient id={id("bark")} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#7a5232" />
        <stop offset="40%" stopColor="#5a3a22" />
        <stop offset="100%" stopColor="#2e1c10" />
      </linearGradient>
      <radialGradient id={id("log-end")} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0%" stopColor="#e9c99a" />
        <stop offset="70%" stopColor="#c99a62" />
        <stop offset="100%" stopColor="#7a5232" />
      </radialGradient>
      <linearGradient id={id("char")} x1="0" x2="1">
        <stop offset="0%" stopColor="#2a1208" stopOpacity="0" />
        <stop offset="45%" stopColor="#1c0d06" />
        <stop offset="80%" stopColor="#b8320a" />
        <stop offset="100%" stopColor="#ffb02e" />
      </linearGradient>
      <radialGradient id={id("coal")} cx="0.5" cy="0.4" r="0.6">
        <stop offset="0%" stopColor="#ffd36b" />
        <stop offset="40%" stopColor="#ff6a00" />
        <stop offset="100%" stopColor="#4a0f02" />
      </radialGradient>
      <filter id={id("flame-blur")} filterUnits="userSpaceOnUse" x="-60" y="-120" width="420" height="500">
        <feGaussianBlur stdDeviation="4" />
      </filter>
      <filter id={id("smoke-blur")} filterUnits="userSpaceOnUse" x="-60" y="-120" width="420" height="500">
        <feGaussianBlur stdDeviation="6" />
      </filter>
    </>
  );
}

export function HearthBack({ heat, id }: Props) {
  const grow = 0.7 + heat * 0.55;
  return (
    <g>
      {/* warm light pooled on the ground, and the hearth's shadow */}
      <ellipse cx="150" cy="318" rx="150" ry="18" fill="#000" opacity="0.35" />
      <ellipse
        cx="150"
        cy="306"
        rx={110 + heat * 40}
        ry={30 + heat * 10}
        fill={`url(#${id("fire-light")})`}
        style={{ animation: "fire-glow 1.6s ease-in-out infinite" }}
      />

      {/* back stone, mostly hidden behind the pot */}
      <path d={stone(150, 268, 38, 20, 2)} fill={`url(#${id("stone")})`} />

      {/* thin smoke drifting up behind the pot */}
      <g filter={`url(#${id("smoke-blur")})`} opacity="0.35">
        {[0, 1].map((i) => (
          <ellipse
            key={i}
            cx={i ? 232 : 70}
            cy="250"
            rx="12"
            ry="18"
            fill="#9a8f88"
            opacity="0"
            style={{ animation: `smoke-rise 5s ease-out ${i * 2.4}s infinite`, transformBox: "fill-box", transformOrigin: "center" }}
          />
        ))}
      </g>

      {/* one soft glow behind the whole fire, then each tongue: glow, outer, middle and white-hot core */}
      <ellipse
        cx="150"
        cy="286"
        rx={70 + heat * 12}
        ry={22 + heat * 10}
        fill="#ff6a1a"
        opacity="0.55"
        filter={`url(#${id("flame-blur")})`}
        style={{ animation: "fire-glow 1.2s ease-in-out infinite" }}
      />
      {FLAMES.map((f, i) => {
        const h = f.h * grow;
        return (
          <g
            key={i}
            style={{
              transformBox: "fill-box",
              transformOrigin: "50% 100%",
              animation: `flicker-${i % 3} ${f.dur}s ease-in-out ${(i * 0.13) % 0.5}s infinite`,
            }}
          >
            <path d={tongue(f.x, FLAME_BASE, f.w * 1.2, h * 1.05, f.lean)} fill="#ff4a0a" opacity="0.4" filter={`url(#${id("flame-blur")})`} />
            <path d={tongue(f.x, FLAME_BASE, f.w, h, f.lean)} fill={`url(#${id("flame-outer")})`} />
            <path d={tongue(f.x, FLAME_BASE, f.w * 0.68, h * 0.74, f.lean * 0.7)} fill={`url(#${id("flame-mid")})`} />
            <path d={tongue(f.x, FLAME_BASE, f.w * 0.36, h * 0.44, f.lean * 0.4)} fill={`url(#${id("flame-core")})`} />
          </g>
        );
      })}
    </g>
  );
}

/** Firelight on the underside of the pot (render over the pot, clipped to its body). */
export function PotFireLight({ heat, id, clip }: Props & { clip: string }) {
  return (
    <g clipPath={`url(#${clip})`} opacity="0.8">
      <ellipse
        cx="150"
        cy="292"
        rx="130"
        ry={70 + heat * 30}
        fill={`url(#${id("fire-light")})`}
        style={{ animation: "fire-glow 1.3s ease-in-out infinite" }}
      />
    </g>
  );
}

/** A split log pointing into the fire: bark body, charred glowing tip, cut end with rings. */
function Log({ x1, y1, x2, y2, t, id, glowDelay }: { x1: number; y1: number; x2: number; y2: number; t: number; id: Props["id"]; glowDelay: number }) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return (
    <g transform={`translate(${x1} ${y1}) rotate(${ang})`}>
      <ellipse cx={len * 0.5} cy={t * 0.55} rx={len * 0.52} ry={t * 0.35} fill="#000" opacity="0.3" />
      <rect x="0" y={-t / 2} width={len} height={t} rx={t * 0.45} fill={`url(#${id("bark")})`} />
      {/* bark grain */}
      <g stroke="#2a1a0e" strokeWidth="1" opacity="0.55" fill="none" strokeLinecap="round">
        <path d={`M${len * 0.12} ${-t * 0.22} Q ${len * 0.35} ${-t * 0.3} ${len * 0.58} ${-t * 0.18}`} />
        <path d={`M${len * 0.2} ${t * 0.12} Q ${len * 0.45} ${t * 0.02} ${len * 0.7} ${t * 0.16}`} />
        <path d={`M${len * 0.08} ${t * 0.3} L ${len * 0.3} ${t * 0.28}`} />
      </g>
      <path d={`M${len * 0.1} ${-t * 0.36} L ${len * 0.62} ${-t * 0.36}`} stroke="#9a6b42" strokeWidth="1.4" opacity="0.6" strokeLinecap="round" />
      {/* charred, glowing end in the fire */}
      <rect x={len * 0.62} y={-t / 2} width={len * 0.38} height={t} rx={t * 0.45} fill={`url(#${id("char")})`} />
      <ellipse cx={len - t * 0.2} cy="0" rx={t * 0.4} ry={t * 0.35} fill="#ff6a00" opacity="0.22" filter={`url(#${id("flame-blur")})`} style={{ animation: `coal-pulse 1.4s ease-in-out ${glowDelay}s infinite` }} />
      {/* cut end with growth rings */}
      <ellipse cx="0" cy="0" rx={t * 0.28} ry={t * 0.5} fill={`url(#${id("log-end")})`} stroke="#5a3a22" strokeWidth="1.2" />
      <ellipse cx="0" cy="0" rx={t * 0.17} ry={t * 0.32} fill="none" stroke="#a8784a" strokeWidth="0.8" />
      <ellipse cx="0" cy="0" rx={t * 0.08} ry={t * 0.15} fill="none" stroke="#a8784a" strokeWidth="0.8" />
    </g>
  );
}

export function HearthFront({ heat, id }: Props) {
  return (
    <g>
      {/* bed of glowing coals */}
      <ellipse cx="150" cy="304" rx="64" ry="10" fill="#2a0f05" />
      {[
        [112, 303, 9],
        [128, 306, 8],
        [144, 302, 10],
        [160, 306, 9],
        [176, 302, 8],
        [190, 305, 7],
        [136, 309, 6],
        [168, 310, 6],
      ].map(([cx, cy, r], i) => (
        <ellipse
          key={i}
          cx={cx}
          cy={cy}
          rx={r}
          ry={r * 0.6}
          fill={`url(#${id("coal")})`}
          style={{ animation: `coal-pulse ${1.2 + (i % 3) * 0.4}s ease-in-out ${(i * 0.23) % 1}s infinite`, opacity: 0.75 + heat * 0.25 }}
        />
      ))}

      {/* firewood pushed into the fire from both sides and the front */}
      <Log x1={18} y1={318} x2={128} y2={300} t={15} id={id} glowDelay={0} />
      <Log x1={284} y1={316} x2={172} y2={299} t={16} id={id} glowDelay={0.5} />
      <Log x1={92} y1={326} x2={148} y2={306} t={13} id={id} glowDelay={0.9} />

      {/* the two front stones of the hearth, lit warmly on the fire side */}
      {[
        { cx: 76, cy: 288, rx: 34, ry: 26, seed: 1, lightX: 100 },
        { cx: 224, cy: 288, rx: 35, ry: 26, seed: 4, lightX: 200 },
      ].map((s, i) => (
        <g key={i}>
          <ellipse cx={s.cx + 2} cy={s.cy + s.ry * 0.82} rx={s.rx * 1.1} ry="7" fill="#000" opacity="0.5" />
          <path d={stone(s.cx, s.cy, s.rx, s.ry, s.seed)} fill={`url(#${id("stone")})`} />
          {/* darker underside where the stone meets the ground */}
          <path d={stone(s.cx, s.cy, s.rx, s.ry, s.seed)} fill={`url(#${id("stone-shade")})`} />
          {/* firelight on the inner face */}
          <clipPath id={id(`stone-clip-${i}`)}>
            <path d={stone(s.cx, s.cy, s.rx, s.ry, s.seed)} />
          </clipPath>
          <ellipse
            cx={s.lightX + (i ? -4 : 4)}
            cy={s.cy}
            rx={s.rx * 0.6}
            ry={s.ry * 1.1}
            fill={`url(#${id("fire-light")})`}
            opacity={0.35 + heat * 0.3}
            clipPath={`url(#${id(`stone-clip-${i}`)})`}
            style={{ animation: "fire-glow 1.5s ease-in-out infinite" }}
          />
          {/* surface speckles and a top highlight */}
          <g fill="#2e2620" opacity="0.5">
            <circle cx={s.cx - 8} cy={s.cy + 6} r="1.6" />
            <circle cx={s.cx + 6} cy={s.cy - 4} r="1.2" />
            <circle cx={s.cx + 10} cy={s.cy + 9} r="1.4" />
            <circle cx={s.cx - 12} cy={s.cy - 7} r="1" />
          </g>
          <path
            d={`M${s.cx - s.rx * 0.55} ${s.cy - s.ry * 0.55} Q ${s.cx} ${s.cy - s.ry * 0.95} ${s.cx + s.rx * 0.45} ${s.cy - s.ry * 0.6}`}
            stroke="#d6cbbd"
            strokeWidth="2"
            fill="none"
            opacity="0.45"
            strokeLinecap="round"
          />
        </g>
      ))}
    </g>
  );
}
