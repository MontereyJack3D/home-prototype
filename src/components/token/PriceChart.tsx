"use client";

import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { formatPrice } from "@/lib/format";
import { pointLabel, priceSeries, RANGES, type MarketInfo, type Range } from "@/lib/market";

const W = 358;
const H = 180;
const PAD = 8;

/**
 * Line chart with range tabs. Drag or hover to read the price at a moment;
 * the parent shows it in place of the current price while scrubbing.
 */
export function PriceChart({
  market,
  range,
  onRange,
  onScrub,
  format = formatPrice,
  what = "price",
}: {
  market: MarketInfo;
  range: Range;
  onRange: (r: Range) => void;
  onScrub: (point: { price: number; label: string } | null) => void;
  format?: (n: number) => string;
  /** What the line is, for screen readers. */
  what?: string;
}) {
  const series = useMemo(() => priceSeries(market, range), [market, range]);
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const gradId = useId();

  const min = Math.min(...series);
  const max = Math.max(...series);
  const span = max - min || 1;
  const x = (i: number) => (i / (series.length - 1)) * W;
  const y = (v: number) => PAD + (1 - (v - min) / span) * (H - PAD * 2);
  const path = series.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const up = series[series.length - 1] >= series[0];
  const color = market.stable ? "var(--color-secondary)" : up ? "var(--color-gain)" : "var(--color-loss)";

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const r = svgRef.current!.getBoundingClientRect();
    const i = Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (series.length - 1));
    setHover(i);
    onScrub({ price: series[i], label: pointLabel(range, i) });
  };
  const end = () => {
    setHover(null);
    onScrub(null);
  };

  const last = series.length - 1;
  const dot = hover ?? last;

  return (
    <div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`${market.name}, ${what}, ${range}: from ${format(series[0])} to ${format(series[last])}`}
        className="h-[180px] w-full touch-pan-y select-none"
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={end}
        onPointerUp={(e) => e.pointerType !== "mouse" && end()}
        onPointerCancel={end}
      >
        <defs>
          <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.18" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${path}L${W},${H}L0,${H}Z`} fill={`url(#${gradId})`} />
        <path d={path} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {hover !== null && (
          <line x1={x(hover)} x2={x(hover)} y1={0} y2={H} stroke="var(--color-border)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        )}
      </svg>
      {/* The dot sits outside the stretched SVG so it stays round. */}
      <div className="relative -mt-[180px] h-[180px] pointer-events-none" aria-hidden>
        <span
          className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ left: `${(x(dot) / W) * 100}%`, top: y(series[dot]), backgroundColor: color, boxShadow: `0 0 0 4px color-mix(in oklab, ${color} 25%, transparent)` }}
        />
      </div>

      <div role="tablist" aria-label="Chart range" className="mt-3 flex gap-1">
        {RANGES.map((r) => (
          <button
            key={r}
            type="button"
            role="tab"
            aria-selected={r === range}
            onClick={() => onRange(r)}
            className={`min-h-[44px] min-w-[52px] rounded-pill px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-accent ${
              r === range ? "bg-raised text-fg" : "text-secondary hover:text-fg"
            }`}
          >
            {r}
          </button>
        ))}
      </div>
    </div>
  );
}
