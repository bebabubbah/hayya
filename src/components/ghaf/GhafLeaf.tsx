import { cx } from "@/lib/format";

// A ghaf leaf drawn as it really grows: bipinnate, with two feathery pinnae of small
// grey-green leaflets on a short stalk. Points are precomputed so rendering stays pure.

type P = [number, number];
const bez = (a: P, c: P, b: P, t: number): P => [
  (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
  (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1],
];
const tan = (a: P, c: P, b: P, t: number): P => [2 * (1 - t) * (c[0] - a[0]) + 2 * t * (b[0] - c[0]), 2 * (1 - t) * (c[1] - a[1]) + 2 * t * (b[1] - c[1])];

const fork: P = [20, 22];
const pinnae: { c: P; e: P }[] = [
  { c: [13, 14], e: [9, 2.5] },
  { c: [27, 14], e: [31, 2.5] },
];

const r2 = (n: number) => Math.round(n * 100) / 100;

const leaflets = pinnae.flatMap((p) =>
  Array.from({ length: 9 }, (_, i) => {
    const t = 0.12 + i * 0.1;
    const [x, y] = bez(fork, p.c, p.e, t);
    const [dx, dy] = tan(fork, p.c, p.e, t);
    const len = Math.hypot(dx, dy);
    const nx = -dy / len;
    const ny = dx / len;
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    const size = 1 - i * 0.045;
    return [1, -1].map((side) => ({
      cx: r2(x + nx * side * 2.5 * size),
      cy: r2(y + ny * side * 2.5 * size),
      rx: r2(2.5 * size),
      ry: r2(0.95 * size),
      rot: r2(ang + side * 62),
    }));
  }).flat(),
);

export function GhafLeaf({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cx("overflow-visible", className)} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <g stroke="#5d6a3b" strokeWidth="0.7" fill="none" strokeLinecap="round">
        <path d={`M20 38 Q20.4 30 ${fork[0]} ${fork[1]}`} />
        {pinnae.map((p, i) => (
          <path key={i} d={`M${fork[0]} ${fork[1]} Q${p.c[0]} ${p.c[1]} ${p.e[0]} ${p.e[1]}`} />
        ))}
      </g>
      {leaflets.map((l, i) => (
        <ellipse key={i} cx={l.cx} cy={l.cy} rx={l.rx} ry={l.ry} transform={`rotate(${l.rot} ${l.cx} ${l.cy})`} fill={i % 3 === 0 ? "#8b9862" : i % 3 === 1 ? "#7d8a55" : "#96a26d"} stroke="#5d6a3b" strokeWidth="0.25" />
      ))}
    </svg>
  );
}
