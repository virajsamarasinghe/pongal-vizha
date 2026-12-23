import { useId } from "react";
import { HearthBack, HearthDefs, HearthFront, PotFireLight } from "./Hearth";
import { CURTAIN, DRIPS, FOAM_POPS, FOAM_PUFFS, RIM_PUFFS, dripPath } from "./potGeometry";

/**
 * The Pongal pot on a wood fire. `heat` (0..1) makes the milk rise and bubble
 * faster as the countdown nears zero; `overflow` makes it boil over (the
 * auspicious "Pongalo Pongal!" moment).
 */
const POT_BODY = "M92 76 C 40 110, 34 210, 80 250 C 120 280, 180 280, 220 250 C 266 210, 260 110, 208 76 Z";

export function PongalPot({ heat = 0.3, overflow = false, className = "" }: { heat?: number; overflow?: boolean; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (name: string) => `${name}-${uid}`;
  const level = overflow ? 0 : 48 - heat * 26; // milk surface y
  const bubbleCount = Math.round(3 + heat * 9) + (overflow ? 4 : 0);
  const speed = 2.4 - heat * 1.4 - (overflow ? 0.4 : 0);
  // Foam builds up gradually once the milk is hot, and is full when it boils over.
  const foam = overflow ? 1 : Math.min(0.8, Math.max(0, (heat - 0.55) / 0.45));
  return (
    <svg viewBox="0 -90 300 420" overflow="visible" className={className} style={{ overflow: "visible" }} aria-label="Pongal pot boiling">
      <defs>
        <linearGradient id={id("pot-body")} x1="0" x2="1">
          <stop offset="0%" stopColor="#7a2d12" />
          <stop offset="45%" stopColor="#c2622f" />
          <stop offset="100%" stopColor="#6b220e" />
        </linearGradient>
        <linearGradient id={id("milk")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#fff1cc" />
        </linearGradient>
        <radialGradient id={id("fire-g")} cy="0.8">
          <stop offset="0%" stopColor="#fff2b3" />
          <stop offset="50%" stopColor="#f6b40e" />
          <stop offset="100%" stopColor="#e7004c" />
        </radialGradient>
        <radialGradient id={id("foam")} cx="0.45" cy="0.35" r="0.75">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="65%" stopColor="#fffaf0" />
          <stop offset="100%" stopColor="#eadbb8" />
        </radialGradient>
        <linearGradient id={id("drip")} x1="0" x2="1">
          <stop offset="0%" stopColor="#e9d9b4" />
          <stop offset="35%" stopColor="#fffdf7" />
          <stop offset="100%" stopColor="#efe1c0" />
        </linearGradient>
        <filter id={id("soft")} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <HearthDefs id={id} />
        <clipPath id={id("pot-clip")}>
          <path d={POT_BODY} />
        </clipPath>
        <clipPath id={id("mouth")}>
          <ellipse cx="150" cy="70" rx="62" ry="16" />
        </clipPath>
      </defs>

      {/* steam: soft, blurred wisps */}
      <g filter={`url(#${id("soft")})`}>
      {Array.from({ length: 3 }).map((_, i) => (
        <ellipse
          key={`s${i}`}
          cx={120 + i * 30}
          cy="40"
          rx="14"
          ry="20"
          fill="#fff6e0"
          opacity="0"
          style={{ animation: `steam ${3 - heat}s ease-out ${i * 0.8}s infinite`, transformBox: "fill-box", transformOrigin: "center" }}
        />
      ))}
      </g>

      {/* hearth behind the pot: firelight, back stone, smoke and flames */}
      <HearthBack heat={heat} id={id} />

      {/* pot body */}
      <path d={POT_BODY} fill={`url(#${id("pot-body")})`} />
      {/* turmeric leaves tied on the neck */}
      <path d="M100 92 Q150 108 200 92" stroke="#2f8f3a" strokeWidth="9" fill="none" />
      <path d="M118 96 C 108 120, 112 140, 122 150 C 128 132, 126 112, 118 96" fill="#2f8f3a" />
      <path d="M182 96 C 192 120, 188 140, 178 150 C 172 132, 174 112, 182 96" fill="#1f6b2a" />
      {/* kolam band on the pot */}
      <g stroke="#fff6e0" strokeWidth="2.4" fill="none" opacity="0.9">
        <path d="M62 180 Q150 210 238 180" />
        <path d="M66 196 Q150 226 234 196" />
      </g>
      <g fill="#fff6e0">
        {Array.from({ length: 9 }).map((_, i) => {
          const x = 78 + i * 18;
          const y = 188 + 14 * (1 - Math.pow((x - 150) / 90, 2));
          return <circle key={i} cx={x} cy={y} r="2.8" />;
        })}
      </g>
      {/* kumkum & sandal dots */}
      <circle cx="150" cy="150" r="9" fill="#f6b40e" />
      <circle cx="150" cy="150" r="4" fill="#e7004c" />

      {/* the fire lights the underside of the pot; coals, firewood and front stones sit in front */}
      <PotFireLight heat={heat} id={id} clip={id("pot-clip")} />
      <HearthFront heat={heat} id={id} />

      {/* rim */}
      <ellipse cx="150" cy="72" rx="68" ry="18" fill="#8a3414" />
      <ellipse cx="150" cy="70" rx="62" ry="16" fill="#3b1406" />

      {/* milk surface, clipped to the pot mouth, with simmering ripples */}
      <g clipPath={`url(#${id("mouth")})`}>
        <rect x="80" y={level + 16} width="140" height="60" fill={`url(#${id("milk")})`} style={{ transition: "y 1s ease" }} />
        {[0, 1, 2].map((i) => (
          <ellipse
            key={`r${i}`}
            cx={122 + i * 26}
            cy={Math.min(78, level + 30)}
            rx="10"
            ry="3"
            fill="none"
            stroke="#e6d3a8"
            strokeWidth="1.2"
            style={{ animation: `ripple ${2.6 - heat}s ease-out ${i * 0.7}s infinite`, transformBox: "fill-box", transformOrigin: "center" }}
          />
        ))}
      </g>

      {/* single bubbles breaking the surface */}
      {Array.from({ length: bubbleCount }).map((_, i) => (
        <circle
          key={i}
          cx={104 + ((i * 37) % 92)}
          cy={Math.min(70, level + 22)}
          r={2.5 + (i % 3) * 1.4}
          fill="#ffffff"
          stroke="#eadbb8"
          strokeWidth="0.8"
          opacity="0"
          style={{ animation: `bubble ${Math.max(0.6, speed)}s ease-out ${(i * 0.23) % 1.6}s infinite` }}
        />
      ))}

      {/* rising foam dome: puffs lift with heat and gently breathe */}
      {foam > 0 && (
        <g key={overflow ? "surge" : "rise"} className={overflow ? "foam-surge" : ""} style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}>
          <ellipse cx="150" cy="74" rx={58 + foam * 8} ry={8 + foam * 4} fill="#d9c49a" opacity={0.35 * foam} />
          {/* foam surface filling the whole mouth, so the dark inside of the pot never shows */}
          <ellipse cx="150" cy="70" rx={61 + foam * 5} ry={15 + foam * 2} fill={`url(#${id("foam")})`} />
          {FOAM_PUFFS.map((p, i) => (
            <g key={i} style={{ transform: `translateY(${-foam * p.lift}px)`, transition: "transform 1.2s ease-out" }}>
              <circle
                cx={p.x}
                cy={70}
                r={p.r * (0.55 + foam * 0.45)}
                fill={`url(#${id("foam")})`}
                style={{
                  animation: `foam-breathe ${1.4 + (i % 4) * 0.35}s ease-in-out ${(i * 0.17) % 1.2}s infinite`,
                  transformBox: "fill-box",
                  transformOrigin: "center",
                  transition: "r 1.2s ease-out",
                }}
              />
            </g>
          ))}
          {/* tiny bubbles popping on the foam */}
          {FOAM_POPS.map((b, i) => (
            <circle
              key={`p${i}`}
              cx={b.x}
              cy={70 - foam * b.lift}
              r={b.r}
              fill="#ffffff"
              stroke="#dcc79c"
              strokeWidth="0.7"
              opacity="0"
              style={{ animation: `foam-pop ${1.1 + (i % 3) * 0.4}s ease-out ${(i * 0.29) % 1.8}s infinite`, transformBox: "fill-box", transformOrigin: "center" }}
            />
          ))}
        </g>
      )}

      {/* boiling over: a sheet of milk spills over the rim and splits into heavy trickles */}
      {overflow && (
        <g>
          <path d={CURTAIN} fill="#d9c49a" opacity="0.55" transform="translate(0 2.5)" />
          <path d={CURTAIN} fill={`url(#${id("drip")})`} />
          {DRIPS.map((d, i) => {
            const shape = dripPath(d);
            return (
              <g key={i} mask={`url(#${id(`dm${i}`)})`}>
                <defs>
                  <mask id={id(`dm${i}`)} maskUnits="userSpaceOnUse" x="0" y="-90" width="300" height="420">
                    {/* a thick round-capped stroke grows along the trickle, so its front edge is rounded like flowing milk */}
                    {[
                      { width: d.w * 1.15, lag: 0 }, // narrow rounded tongue leads
                      { width: d.w * 2.6, lag: d.dur * 0.18 }, // full width follows just behind
                    ].map((m) => (
                      <path
                        key={m.width}
                        d={shape.center}
                        fill="none"
                        stroke="white"
                        strokeWidth={m.width}
                        strokeLinecap="round"
                        pathLength={1}
                        strokeDasharray="1 2"
                        strokeDashoffset="1"
                        style={{ animation: `drip-flow ${d.dur}s cubic-bezier(0.45, 0, 0.8, 0.55) ${d.delay + m.lag}s forwards` }}
                      />
                    ))}
                  </mask>
                </defs>
                {/* soft shadow on the pot, the milk body, then a glossy highlight */}
                <path d={shape.d} fill="#9c6a3a" opacity="0.35" transform="translate(1.5 2)" />
                <path d={shape.d} fill={`url(#${id("drip")})`} />
                <path d={shape.shine} fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth={Math.max(1, d.w * 0.18)} strokeLinecap="round" />
              </g>
            );
          })}
          {/* foam bulging over the front rim */}
          {RIM_PUFFS.map((p, i) => (
            <circle
              key={`rp${i}`}
              cx={p.x}
              cy={p.y}
              r={p.r}
              fill={`url(#${id("foam")})`}
              style={{
                animation: `foam-breathe ${1.5 + (i % 3) * 0.4}s ease-in-out ${(i * 0.21) % 1.2}s infinite`,
                transformBox: "fill-box",
                transformOrigin: "center",
              }}
            />
          ))}
          {/* drops that keep stretching off the longest trickles and falling */}
          {DRIPS.filter((d) => d.drops).map((d, i) => {
            const { tipX, tipY } = dripPath(d);
            return (
              <ellipse
                key={`d${i}`}
                cx={tipX}
                cy={tipY - d.w * 0.2}
                rx={d.w * 0.42}
                ry={d.w * 0.55}
                fill="#fffaf0"
                stroke="#d8c398"
                strokeWidth="0.6"
                opacity="0"
                style={
                  {
                    "--fall": `${282 - tipY}px`,
                    transformBox: "fill-box",
                    transformOrigin: "50% 0",
                    animation: `drop-fall ${1.7 + i * 0.35}s cubic-bezier(0.55, 0, 1, 0.45) ${d.delay + d.dur + 0.2 + i * 0.5}s infinite`,
                  } as React.CSSProperties
                }
              />
            );
          })}
        </g>
      )}
    </svg>
  );
}
