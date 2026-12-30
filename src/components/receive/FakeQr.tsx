"use client";

import { useMemo } from "react";

/** A QR-looking grid seeded by the address: finder squares in three corners, pattern elsewhere. */
export function FakeQr({ value, size = 200 }: { value: string; size?: number }) {
  const N = 25;
  const cells = useMemo(() => {
    let h = 2166136261;
    for (const ch of value) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const next = () => {
      h ^= h << 13;
      h ^= h >>> 17;
      h ^= h << 5;
      return (h >>> 0) % 100;
    };
    const finder = (r: number, c: number) => {
      for (const [r0, c0] of [
        [0, 0],
        [0, N - 7],
        [N - 7, 0],
      ]) {
        const y = r - r0;
        const x = c - c0;
        if (y >= -1 && y <= 7 && x >= -1 && x <= 7) {
          if (y < 0 || y > 6 || x < 0 || x > 6) return 0; // quiet ring
          return y === 0 || y === 6 || x === 0 || x === 6 || (y >= 2 && y <= 4 && x >= 2 && x <= 4) ? 1 : 0;
        }
      }
      return -1;
    };
    const out: [number, number][] = [];
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        const f = finder(r, c);
        if (f === 1 || (f === -1 && next() < 48)) out.push([r, c]);
      }
    return out;
  }, [value]);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${N} ${N}`} role="img" aria-label="QR code for this address" shapeRendering="crispEdges">
      {cells.map(([r, c]) => (
        <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#000" />
      ))}
    </svg>
  );
}
