/* Festive SVG decorations: thoranam (mango-leaf garland), kolam, sugarcane, sun. */

/* ---------- Thoranam: mango-leaf garland with marigolds ---------- */

const T_W = 1600; // drawing width; the SVG scales to fill and crops evenly at the sides
const ropeY = (x: number) => Math.round((16 + 20 * (1 - Math.pow((x - T_W / 2) / (T_W / 2), 2))) * 10) / 10;

function Marigold({ x, y, r, variant = 0 }: { x: number; y: number; r: number; variant?: number }) {
  const outer = variant ? "#ffb300" : "#ff8a00";
  const outer2 = variant ? "#ffc933" : "#ff9f1a";
  const inner = variant ? "#ffd54f" : "#ffb02e";
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 11})`}>
      <circle r="10.5" fill={variant ? "#e69500" : "#d96a00"} />
      {Array.from({ length: 14 }).map((_, i) => (
        <ellipse key={i} cx="0" cy="-6.6" rx="3.3" ry="4.8" fill={i % 2 ? outer : outer2} transform={`rotate(${i * (360 / 14)})`} />
      ))}
      {Array.from({ length: 10 }).map((_, i) => (
        <ellipse key={`i${i}`} cx="0" cy="-3.6" rx="2.4" ry="3.4" fill={inner} transform={`rotate(${i * 36 + 18})`} />
      ))}
      <circle r="2.2" fill="#b45309" />
      <circle cx="-3" cy="-4" r="2.6" fill="#fff" opacity="0.18" />
    </g>
  );
}

/** One glossy mango leaf hanging from the rope, with midrib and veins. */
function MangoLeaf({ x, y, len, tilt, shade }: { x: number; y: number; len: number; tilt: number; shade: number }) {
  const w = len * 0.17;
  const fill = shade ? "url(#thoranam-leaf-b)" : "url(#thoranam-leaf-a)";
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <g className="origin-top animate-sway" style={{ animationDelay: `${(x % 7) * 0.25}s`, animationDuration: `${3.5 + (x % 5) * 0.4}s` }}>
        <path d={`M0 0 L0 6`} stroke="#5b3a1a" strokeWidth="2" />
        <path
          d={`M0 5 C ${w} ${len * 0.22}, ${w * 1.05} ${len * 0.62}, 0 ${len} C ${-w * 1.05} ${len * 0.62}, ${-w} ${len * 0.22}, 0 5 Z`}
          fill={fill}
          stroke="#0f3d17"
          strokeWidth="0.8"
          filter="url(#thoranam-shadow)"
        />
        <path d={`M0 6 Q ${w * 0.08} ${len * 0.5} 0 ${len - 2}`} stroke="#b7e4a5" strokeWidth="1.3" fill="none" opacity="0.85" />
        <g stroke="#a5d68f" strokeWidth="0.7" opacity="0.6" fill="none">
          {[0.25, 0.4, 0.55, 0.7].map((t) => (
            <g key={t}>
              <path d={`M0 ${len * t} Q ${w * 0.45} ${len * (t - 0.02)} ${w * 0.75} ${len * (t - 0.08)}`} />
              <path d={`M0 ${len * t} Q ${-w * 0.45} ${len * (t - 0.02)} ${-w * 0.75} ${len * (t - 0.08)}`} />
            </g>
          ))}
        </g>
        <path d={`M${-w * 0.45} ${len * 0.2} Q ${-w * 0.7} ${len * 0.45} ${-w * 0.35} ${len * 0.7}`} stroke="#fff" strokeWidth="1.4" opacity="0.22" fill="none" />
      </g>
    </g>
  );
}

/** A string of marigolds hanging down, ending in a bead and tassel. */
function MarigoldStrand({ x, len, count }: { x: number; len: number; count: number }) {
  const y0 = ropeY(x);
  const step = len / count;
  return (
    <g className="origin-top animate-sway" style={{ animationDuration: `${4.5 + (x % 3) * 0.5}s`, transformBox: "view-box", transformOrigin: `${x}px ${y0}px` }}>
      <path d={`M${x} ${y0} L${x} ${y0 + len + 8}`} stroke="#7a4a1f" strokeWidth="1.4" />
      {Array.from({ length: count }).map((_, i) => (
        <Marigold key={i} x={x} y={y0 + 10 + i * step} r={9.5} variant={i % 2} />
      ))}
      <circle cx={x} cy={y0 + len + 12} r="4" fill="#e7004c" />
      <path d={`M${x - 4} ${y0 + len + 15} L${x} ${y0 + len + 30} L${x + 4} ${y0 + len + 15} Z`} fill="#f6b40e" />
    </g>
  );
}

export function Thoranam({ className = "h-[clamp(84px,10.5vw,210px)]" }: { className?: string }) {
  const leaves: { x: number; tilt: number; len: number; shade: number }[] = [];
  for (let i = 0, x = 22; x < T_W; i++, x += 36) {
    leaves.push({ x, tilt: ((i * 37) % 11) - 5, len: 66 + ((i * 13) % 14), shade: i % 2 });
  }
  const strands = [70, 560, 1040, 1530];
  // twisted rope: two strands winding around each other
  const ropeA: string[] = [];
  const ropeB: string[] = [];
  for (let x = 0; x <= T_W; x += 6) {
    ropeA.push(`${x} ${(ropeY(x) + 2.2 * Math.sin(x / 6)).toFixed(1)}`);
    ropeB.push(`${x} ${(ropeY(x) - 2.2 * Math.sin(x / 6)).toFixed(1)}`);
  }
  return (
    <div className={`pointer-events-none absolute inset-x-0 top-0 z-20 overflow-hidden ${className}`} aria-hidden>
      <svg viewBox={`0 0 ${T_W} 210`} preserveAspectRatio="xMidYMin slice" className="h-full w-full">
        <defs>
          <linearGradient id="thoranam-leaf-a" x1="0" x2="1">
            <stop offset="0%" stopColor="#3f9b3c" />
            <stop offset="50%" stopColor="#2c7a2f" />
            <stop offset="100%" stopColor="#17501c" />
          </linearGradient>
          <linearGradient id="thoranam-leaf-b" x1="0" x2="1">
            <stop offset="0%" stopColor="#4cab45" />
            <stop offset="55%" stopColor="#34883a" />
            <stop offset="100%" stopColor="#1d5f22" />
          </linearGradient>
          <filter id="thoranam-shadow" x="-40%" y="-10%" width="180%" height="130%">
            <feDropShadow dx="1.5" dy="3" stdDeviation="2" floodColor="#000" floodOpacity="0.35" />
          </filter>
        </defs>
        {/* hanging marigold strings behind the leaves */}
        {strands.map((x, i) => (
          <MarigoldStrand key={x} x={x} len={i % 2 ? 120 : 150} count={i % 2 ? 6 : 7} />
        ))}
        {/* leaves */}
        {leaves.map((l) => (
          <MangoLeaf key={l.x} x={l.x} y={ropeY(l.x) + 2} len={l.len} tilt={l.tilt} shade={l.shade} />
        ))}
        {/* rope */}
        <polyline points={ropeA.join(" ")} fill="none" stroke="#8a5a2b" strokeWidth="3.4" strokeLinecap="round" />
        <polyline points={ropeB.join(" ")} fill="none" stroke="#c99a4e" strokeWidth="2.4" strokeLinecap="round" />
        {/* marigolds tied along the rope */}
        {leaves
          .filter((_, i) => i % 3 === 1)
          .map((l, i) => (
            <Marigold key={`m${l.x}`} x={l.x + 18} y={ropeY(l.x + 18) + 4} r={12} variant={i % 2} />
          ))}
      </svg>
    </div>
  );
}

/** A traditional dot-and-loop kolam, slowly rotating. */
export function Kolam({ className = "", color = "#fff6e0" }: { className?: string; color?: string }) {
  const dots: [number, number][] = [];
  for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) if (Math.abs(r) + Math.abs(c) <= 3) dots.push([c * 30, r * 30]);
  return (
    <svg viewBox="-110 -110 220 220" className={className} aria-hidden>
      <g fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" opacity="0.9">
        {[0, 45, 90, 135].map((a) => (
          <ellipse key={a} rx="95" ry="38" transform={`rotate(${a})`} />
        ))}
        <circle r="62" />
        <circle r="22" />
        {Array.from({ length: 8 }).map((_, i) => (
          <path key={i} d="M0 -62 C 18 -80, 18 -96, 0 -104 C -18 -96, -18 -80, 0 -62" transform={`rotate(${i * 45})`} />
        ))}
      </g>
      <g fill={color}>
        {dots.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2.6" />
        ))}
      </g>
    </svg>
  );
}

/* ---------- Sugarcane: a tied pair of stalks with arching leaves ---------- */

const r1 = (n: number) => Math.round(n * 10) / 10;

function caneLeaf(x: number, y: number, angle: number, len: number, droop: number, w: number) {
  const a = (angle * Math.PI) / 180;
  const b = ((angle + droop) * Math.PI) / 180;
  const cx = x + Math.cos(a) * len * 0.55;
  const cy = y + Math.sin(a) * len * 0.55;
  const tx = x + Math.cos(b) * len;
  const ty = y + Math.sin(b) * len + len * 0.18 * Math.abs(droop / 90);
  const nx = -Math.sin(a) * w;
  const ny = Math.cos(a) * w;
  return {
    outline: `M${r1(x)} ${r1(y)} Q ${r1(cx + nx)} ${r1(cy + ny)} ${r1(tx)} ${r1(ty)} Q ${r1(cx - nx)} ${r1(cy - ny)} ${r1(x)} ${r1(y)} Z`,
    rib: `M${r1(x)} ${r1(y)} Q ${r1(cx)} ${r1(cy)} ${r1(tx)} ${r1(ty)}`,
  };
}

function CaneStalk({ x, top, bottom, lean, nodes, uid }: { x: number; top: number; bottom: number; lean: number; nodes: number; uid: string }) {
  const seg = (bottom - top) / nodes;
  const at = (y: number) => x + lean * ((bottom - y) / (bottom - top));
  const leaves = [
    { angle: -112, len: 230, droop: -55, w: 26 },
    { angle: -70, len: 240, droop: 60, w: 26 },
    { angle: -135, len: 200, droop: -70, w: 24 },
    { angle: -45, len: 210, droop: 75, w: 24 },
    { angle: -160, len: 165, droop: -60, w: 20 },
    { angle: -20, len: 175, droop: 70, w: 20 },
    { angle: -95, len: 190, droop: -25, w: 22 },
    { angle: -85, len: 170, droop: 30, w: 20 },
    { angle: -90, len: 120, droop: 4, w: 14 },
  ];
  const tx = at(top);
  return (
    <g>
      {/* jointed stalk: each internode is shaded like a cylinder, with a waxy band and a node ring */}
      {Array.from({ length: nodes }).map((_, i) => {
        const y = top + i * seg;
        const green = i < 2;
        const cx = at(y + seg / 2);
        return (
          <g key={i}>
            <rect x={cx - 11} y={y} width="22" height={seg + 1} rx="6" fill={`url(#${uid}-${green ? "cane-green" : "cane"})`} />
            <rect x={cx - 11} y={y + 3} width="22" height="7" fill="#f3e6f5" opacity={green ? 0.15 : 0.28} />
            <ellipse cx={at(y)} cy={y} rx="13" ry="4" fill={green ? "#3c6b1f" : "#3a1238"} />
            <ellipse cx={at(y) - 1} cy={y - 1} rx="10" ry="1.6" fill="#fff" opacity="0.18" />
            <ellipse cx={at(y + 8) + (i % 2 ? 8 : -8)} cy={y + 8} rx="3" ry="4.2" fill={green ? "#6b8e23" : "#6d2a5f"} />
          </g>
        );
      })}
      {/* a dry leaf hanging from a lower node */}
      <path
        d={caneLeaf(at(top + seg * 4), top + seg * 4, 160, 120, -60, 6).outline}
        fill="#a88a4a"
        opacity="0.85"
      />
      {/* crown of long arching leaves */}
      <g className="animate-sway" style={{ transformBox: "view-box", transformOrigin: `${tx}px ${top}px`, animationDuration: "5s" }}>
        {leaves.map((l, i) => {
          const leaf = caneLeaf(tx, top + 4, l.angle, l.len, l.droop, l.w);
          return (
            <g key={i}>
              <path d={leaf.outline} fill={`url(#${uid}-cane-leaf)`} stroke="#1f5a22" strokeWidth="0.8" />
              <path d={leaf.rib} stroke="#c8e6a0" strokeWidth="1.8" fill="none" opacity="0.75" />
            </g>
          );
        })}
      </g>
    </g>
  );
}

export function Sugarcane({ className = "", flip = false }: { className?: string; flip?: boolean }) {
  const uid = flip ? "sc-r" : "sc-l";
  return (
    <svg
      viewBox="-300 -270 600 1130"
      preserveAspectRatio="xMidYMax meet"
      className={className}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
      aria-hidden
    >
      <defs>
        <linearGradient id={`${uid}-cane`} x1="0" x2="1">
          <stop offset="0%" stopColor="#3d0f3a" />
          <stop offset="30%" stopColor="#8e2f78" />
          <stop offset="50%" stopColor="#b54a96" />
          <stop offset="75%" stopColor="#6e1f5e" />
          <stop offset="100%" stopColor="#2e0a2c" />
        </linearGradient>
        <linearGradient id={`${uid}-cane-green`} x1="0" x2="1">
          <stop offset="0%" stopColor="#2f5d17" />
          <stop offset="45%" stopColor="#7cb342" />
          <stop offset="100%" stopColor="#2f5d17" />
        </linearGradient>
        <linearGradient id={`${uid}-cane-leaf`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#7cc95e" />
          <stop offset="50%" stopColor="#3f9a3a" />
          <stop offset="100%" stopColor="#1c5e25" />
        </linearGradient>
      </defs>
      {/* ground shadow */}
      <ellipse cx="0" cy="852" rx="70" ry="8" fill="#000" opacity="0.35" />
      <CaneStalk x={-26} top={40} bottom={850} lean={-34} nodes={11} uid={uid} />
      <CaneStalk x={24} top={0} bottom={850} lean={30} nodes={12} uid={uid} />
      {/* the pair tied together with a marigold string */}
      <g>
        <path d="M-40 560 Q -2 576 36 560" stroke="#d4a84a" strokeWidth="4" fill="none" />
        <path d="M-40 568 Q -2 584 36 568" stroke="#a87a2a" strokeWidth="3" fill="none" />
        <Marigold x={-2} y={580} r={13} />
        <Marigold x={-6} y={603} r={9} variant={1} />
        <Marigold x={3} y={621} r={9} />
      </g>
    </svg>
  );
}

export function Sun({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" className={className} aria-hidden>
      <defs>
        <radialGradient id="sun-g">
          <stop offset="0%" stopColor="#fff2b3" />
          <stop offset="55%" stopColor="#f6b40e" />
          <stop offset="100%" stopColor="#ff7a1a" />
        </radialGradient>
      </defs>
      <g className="animate-spin-slow origin-center">
        {Array.from({ length: 16 }).map((_, i) => (
          <path key={i} d="M0 -96 L7 -62 L-7 -62 Z" fill={i % 2 ? "#ff7a1a" : "#f6b40e"} transform={`rotate(${i * 22.5})`} />
        ))}
      </g>
      <circle r="56" fill="url(#sun-g)" />
    </svg>
  );
}
