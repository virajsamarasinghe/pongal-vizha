/* Fixed shapes for the Pongal pot's foam and boil-over (pot drawn in a 300-wide viewBox, mouth centred at x=150). */

/** y of the front edge of the pot rim at a given x (rim ellipse: cx 150, cy 72, rx 68, ry 18). */
export function rimY(x: number) {
  const t = Math.max(-1, Math.min(1, (x - 150) / 68));
  return 72 + 18 * Math.sqrt(1 - t * t);
}

/** Dome profile: 1 at the centre of the mouth, 0 at the rim edges. */
const dome = (x: number) => Math.max(0, 1 - Math.pow((x - 150) / 66, 2));

/** Overlapping foam puffs forming a lumpy dome: base row along the mouth, then higher rows towards the centre. */
export const FOAM_PUFFS: { x: number; r: number; lift: number }[] = [
  ...[90, 104, 118, 132, 146, 160, 174, 188, 202, 212].map((x, i) => ({ x, r: 12 + (i % 3) * 2.5, lift: 6 + 14 * dome(x) })),
  ...[110, 126, 142, 158, 174, 190].map((x, i) => ({ x, r: 13 + (i % 2) * 3, lift: 16 + 22 * dome(x) })),
  ...[128, 146, 164, 176].map((x, i) => ({ x, r: 12 + (i % 2) * 3, lift: 30 + 20 * dome(x) })),
  { x: 150, r: 13, lift: 54 },
];

/** Small bubbles that appear and pop on the foam surface. */
export const FOAM_POPS: { x: number; r: number; lift: number }[] = [
  { x: 112, r: 3, lift: 30 },
  { x: 136, r: 2.4, lift: 52 },
  { x: 152, r: 3.4, lift: 66 },
  { x: 168, r: 2.6, lift: 50 },
  { x: 188, r: 3, lift: 30 },
  { x: 126, r: 2.2, lift: 40 },
  { x: 176, r: 2.2, lift: 42 },
  { x: 98, r: 2.6, lift: 14 },
  { x: 204, r: 2.4, lift: 14 },
];

export type Drip = { x: number; len: number; w: number; dur: number; delay: number; bend: number; drops: boolean };

/**
 * Trickles of milk down the front of the pot. `bend` makes side trickles follow the
 * pot's outward bulge; `drops` marks the ones that keep dripping.
 */
export const DRIPS: Drip[] = [
  { x: 96, len: 34, w: 9, dur: 2.2, delay: 0.6, drops: false },
  { x: 113, len: 92, w: 11, dur: 3.6, delay: 0.2, drops: true },
  { x: 131, len: 46, w: 9, dur: 2.6, delay: 0.85, drops: false },
  { x: 152, len: 118, w: 12.5, dur: 4.2, delay: 0.35, drops: true },
  { x: 171, len: 40, w: 8.5, dur: 2.4, delay: 1.0, drops: false },
  { x: 188, len: 74, w: 10.5, dur: 3.2, delay: 0.5, drops: false },
  { x: 205, len: 30, w: 8, dur: 2.0, delay: 1.2, drops: true },
].map((d) => ({ ...d, bend: ((d.x - 150) / 62) * 0.3 }));

/**
 * Outline of one trickle as a filled shape: wide where it leaves the rim (merging into the
 * spilled sheet), narrowing to a neck, and ending in a heavy rounded drop. `shine` is a
 * thin highlight line down its left side.
 */
export function dripPath(d: Drip) {
  const top = rimY(d.x) + 1;
  const a = d.w * 0.95; // half-width at the rim
  const b = d.w * 0.46; // half-width of the neck
  const r = d.w * 0.6; // radius of the drop at the end
  const tipX = d.x + d.bend * d.len;
  const tipY = top + d.len;
  const neckY = tipY - r * 0.9;
  const dPath = [
    `M${d.x - a} ${top}`,
    `C ${d.x - a * 0.55} ${top + d.len * 0.3}, ${tipX - b} ${neckY - d.len * 0.35}, ${tipX - b} ${neckY}`,
    `A ${r} ${r} 0 1 0 ${tipX + b} ${neckY}`,
    `C ${tipX + b} ${neckY - d.len * 0.35}, ${d.x + a * 0.55} ${top + d.len * 0.3}, ${d.x + a} ${top}`,
    "Z",
  ].join(" ");
  const sx = -a * 0.35;
  const shine = `M${d.x + sx} ${top + 3} C ${d.x + sx * 0.8} ${top + d.len * 0.35}, ${tipX - b * 0.4} ${neckY - d.len * 0.3}, ${tipX - b * 0.4} ${neckY - 1}`;
  // Centre line from just above the rim to past the drop, used to reveal the trickle as it flows.
  const center = `M${d.x} ${top - 6} C ${d.x} ${top + d.len * 0.35}, ${tipX} ${tipY - d.len * 0.4}, ${tipX} ${tipY + r}`;
  return { d: dPath, shine, center, top, tipX, tipY };
}

/** The sheet of milk spilling over the front rim, with a gently wavy lower edge. */
export const CURTAIN = (() => {
  const xs: number[] = [];
  for (let x = 82; x <= 218; x += 4) xs.push(x);
  const top = xs.map((x) => `${x} ${(rimY(x) - 5).toFixed(1)}`);
  const bottom = [...xs]
    .reverse()
    .map((x) => `${x} ${(rimY(x) + 5 + 2.2 * Math.sin(x / 7) + 1.5 * Math.sin(x / 3.1)).toFixed(1)}`);
  return `M${top.join(" L")} L${bottom.join(" L")} Z`;
})();

/** Foam bulging over the front of the rim, blending the dome into the spilled sheet. */
export const RIM_PUFFS: { x: number; y: number; r: number }[] = Array.from({ length: 12 }, (_, i) => {
  const x = 88 + i * 11.3;
  return { x, y: rimY(x) - 3, r: 7 + ((i * 7) % 4) };
});
