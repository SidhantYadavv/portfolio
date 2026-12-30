"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

export type Signal = {
  company: string;
  dates: string;
  /** Month offsets from the start of the axis; `to` is null while ongoing */
  from: number;
  to: number | null;
};

type SignalRowsProps = {
  signals: Signal[];
  /** Absolute month number of the axis start */
  first: number;
  months: number;
};

const NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const LOW = 34;
const HIGH = 6;

/** Work history as logic-analyzer channels: each line is high while the job was active. */
export function SignalRows({ signals, first, months }: SignalRowsProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState(false);
  const [cursor, setCursor] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setDrawn(true);
        io.disconnect();
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const label = (offset: number) => {
    const m = first + offset;
    return `${NAMES[m % 12]} ${Math.floor(m / 12)}`;
  };

  const month = cursor === null ? null : Math.min(months - 1, Math.floor(cursor * months));
  const isHigh = (s: Signal, m: number) => m >= s.from && m < (s.to ?? months);
  const active =
    month === null ? [] : signals.filter((s) => isHigh(s, month));

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    // Every plot shares the same left and right edge, so the first one is enough
    const plot = e.currentTarget.querySelector("[data-plot]");
    if (!plot) return;
    const rect = plot.getBoundingClientRect();
    const u = (e.clientX - rect.left) / rect.width;
    setCursor(u >= 0 && u <= 1 ? u : null);
  };

  const cursorLine = cursor !== null && (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-y-0 w-px bg-screen-text/50"
      style={{ left: `${cursor * 100}%` }}
    />
  );

  return (
    <div className="mb-14 rounded-[12px] bg-panel-2 p-1.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.05),0_24px_48px_-28px_rgb(0_0_0/0.9)] sm:mb-20 sm:p-2">
      <div className="on-screen overflow-hidden rounded-[7px] bg-screen font-mono text-[0.8125rem] text-screen-dim">
        <div className="flex min-h-9 items-center justify-between gap-4 border-b border-white/5 px-3 py-2 text-[0.75rem] sm:px-5">
          <span>
            <span className="text-ch1">Logic</span> High = working there
          </span>
          <span aria-hidden className="tabular text-right text-screen-text max-sm:hidden">
            {month !== null &&
              `${label(month)}: ${active.length ? active.map((s) => s.company).join(" + ") : "idle"}`}
          </span>
        </div>

        <div
          ref={ref}
          onPointerMove={onPointerMove}
          onPointerLeave={() => setCursor(null)}
          className="px-3 pt-3 pb-3 sm:px-5"
        >
          <ul>
            {signals.map((s, i) => {
              const a = (s.from / months) * 100;
              const b = s.to === null ? 100 : (s.to / months) * 100;
              const lit = month !== null && isHigh(s, month);
              const line = `M0 ${s.from === 0 ? HIGH : LOW} ${s.from === 0 ? "" : `H${a} V${HIGH}`} H${b} ${s.to === null ? "" : `V${LOW} H100`}`;
              return (
                <li key={s.company}>
                  <a
                    href={`#role-${i}`}
                    className="group grid items-center rounded-[4px] py-1.5 sm:grid-cols-[15.5rem_1fr] sm:gap-4"
                  >
                    <span
                      className={`leading-tight transition-colors group-hover:text-ch1 ${lit ? "text-ch1" : "text-screen-text"}`}
                    >
                      {s.company}
                      <span className="sr-only">, {s.dates}</span>
                    </span>
                    <span data-plot className="relative block h-10">
                      <svg
                        viewBox="0 0 100 40"
                        preserveAspectRatio="none"
                        aria-hidden
                        className={`absolute inset-0 size-full motion-safe:transition-[clip-path] motion-safe:duration-1000 motion-safe:ease-[var(--ease-out)] ${drawn ? "[clip-path:inset(-10px_0_-10px_0)]" : "motion-safe:[clip-path:inset(-10px_100%_-10px_0)]"}`}
                        style={{ transitionDelay: `${i * 140}ms` }}
                      >
                        <rect
                          x={a}
                          y={HIGH}
                          width={b - a}
                          height={LOW - HIGH}
                          fill="var(--ch1)"
                          className={`transition-[fill-opacity] ${lit ? "[fill-opacity:0.2]" : "[fill-opacity:0.08] group-hover:[fill-opacity:0.2]"}`}
                        />
                        <path
                          d={line}
                          fill="none"
                          stroke="var(--ch1)"
                          strokeOpacity="0.18"
                          strokeWidth="6"
                          vectorEffect="non-scaling-stroke"
                        />
                        <path
                          d={line}
                          fill="none"
                          stroke="var(--ch1)"
                          strokeWidth="1.75"
                          vectorEffect="non-scaling-stroke"
                        />
                      </svg>
                      <span
                        aria-hidden
                        className="absolute inset-y-0 flex items-center justify-center overflow-hidden px-2 whitespace-nowrap text-screen-text max-md:hidden"
                        style={{ left: `${a}%`, width: `${b - a}%` }}
                      >
                        {s.dates}
                      </span>
                      {cursorLine}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>

          <div
            aria-hidden
            className="mt-1 grid text-[0.75rem] sm:grid-cols-[15.5rem_1fr] sm:gap-4"
          >
            <span className="max-sm:hidden" />
            <span className="relative block h-11 border-t border-screen-dim/30">
              {Array.from({ length: months }, (_, m) => {
                const abs = first + m;
                const quarter = abs % 3 === 0;
                return (
                  <span
                    key={m}
                    className="absolute top-0"
                    style={{ left: `${(m / months) * 100}%` }}
                  >
                    <span
                      className={`block w-px bg-screen-dim/50 ${quarter ? "h-2" : "h-1"}`}
                    />
                    <span
                      className={`absolute top-2.5 left-0 leading-none whitespace-nowrap ${quarter ? "" : "max-lg:hidden"}`}
                    >
                      {NAMES[abs % 12]}
                      {(m === 0 || abs % 12 === 0) && (
                        <span className="mt-1 block text-ch1">
                          {Math.floor(abs / 12)}
                        </span>
                      )}
                    </span>
                  </span>
                );
              })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
