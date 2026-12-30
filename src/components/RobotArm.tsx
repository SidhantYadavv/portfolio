"use client";

import { useEffect, useRef } from "react";

/*
  An interactive sketch of the robot arm. The gripper follows the pointer using
  two-link inverse kinematics; a click or tap grabs the nearest block, or lets go.
  Left alone, the arm sorts blocks by itself. All motion is written straight to
  the SVG, so React never re-renders while it runs.
*/

const W = 500;
const H = 281;
const TABLE = 240;
const BLOCK = 26;
const REST = TABLE - BLOCK / 2;
const BASE = { x: 250, y: TABLE - 36 };
const L1 = 102;
const L2 = 94;
const GRIP = 32; // wrist to gripper tip
const REACH = L1 + L2 - 3;
const NEAR = 42;
const BLOCK_COLORS = ["#e5484d", "#6bbf59", "var(--screen-text)"];
const SLOTS = [90, 135, 180, 320, 365, 410];

type Point = { x: number; y: number };
type Block = Point & { v: number };
type Step = { to?: Point; grip?: "close" | "open"; wait?: number };

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** The closest gripper position the arm can actually reach */
function reachable(p: Point): Point {
  const wx = clamp(p.x, 14, W - 14);
  const wy = clamp(p.y, 20, REST) - GRIP;
  let dx = wx - BASE.x;
  const dy = wy - BASE.y;
  if (Math.abs(dx) < 0.01) dx = 0.01;
  const d = Math.hypot(dx, dy);
  const k = clamp(d, NEAR, REACH) / d;
  return { x: BASE.x + dx * k, y: Math.min(REST, BASE.y + dy * k + GRIP) };
}

function solve(tip: Point, side: number) {
  const dx = tip.x - BASE.x;
  const dy = tip.y - GRIP - BASE.y;
  const d = clamp(Math.hypot(dx, dy), 1, L1 + L2 - 0.5);
  const bend = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const a1 = Math.atan2(dy, dx) - side * bend;
  const ex = BASE.x + Math.cos(a1) * L1;
  const ey = BASE.y + Math.sin(a1) * L1;
  return { a1, a2: Math.atan2(tip.y - GRIP - ey, tip.x - ex) };
}

/** Shortest signed turn from one angle to another */
const turn = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

const HOME: Point = { x: 350, y: 120 };
const HOME_POSE = solve(HOME, 1);

function pose(a1: number, a2: number) {
  const elbow = { x: BASE.x + Math.cos(a1) * L1, y: BASE.y + Math.sin(a1) * L1 };
  const wrist = { x: elbow.x + Math.cos(a2) * L2, y: elbow.y + Math.sin(a2) * L2 };
  return { elbow, wrist, tip: { x: wrist.x, y: wrist.y + GRIP } };
}

const START = pose(HOME_POSE.a1, HOME_POSE.a2);
const f = (n: number) => n.toFixed(1);
const linkPath = (a: Point, b: Point) => `M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`;
const gripPath = (open: number) => {
  const h = 14 + open * 7;
  return `M0 0V10M${-h} 10H${h}M${-h} 10V${GRIP + 9}M${h} 10V${GRIP + 9}`;
};
const degrees = (rad: number) =>
  `${String(Math.round((((-rad * 180) / Math.PI) % 360 + 360) % 360)).padStart(3, "0")}°`;

export function RobotArm() {
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const svg = svgRef.current;
    if (!root || !svg) return;

    const all = (name: string) => [
      ...root.querySelectorAll<SVGElement>(`[data-arm="${name}"]`),
    ];
    const upper = all("upper");
    const fore = all("fore");
    const elbowEl = all("elbow")[0];
    const wristEl = all("wrist")[0];
    const fingers = all("fingers");
    const aim = all("aim")[0];
    const blockEls = all("block");
    const readout = root.querySelector("[data-arm-readout]");

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let { a1, a2 } = HOME_POSE;
    let side = 1;
    let target = { ...HOME };
    let tip = START.tip;
    let open = 1;
    let held: number | null = null;
    let wantsGrab = 0; // seconds left to reach a block after a click
    let handsOff = Infinity; // seconds since the visitor last did something
    let queue: Step[] = [];
    let stepTime = 0;
    let raf = 0;
    let running = false;
    let visible = false;
    let last = 0;

    const blocks: Block[] = [SLOTS[0], SLOTS[1], SLOTS[4]].map((x) => ({
      x,
      y: REST,
      v: 0,
    }));

    /** Height a block comes to rest at: the table, or the top of a stack */
    const support = (i: number) => {
      let y = REST;
      blocks.forEach((b, j) => {
        if (j === i || j === held) return;
        if (Math.abs(b.x - blocks[i].x) < BLOCK - 3 && b.y > blocks[i].y + 1) {
          y = Math.min(y, b.y - BLOCK);
        }
      });
      return y;
    };
    const covered = (i: number) =>
      blocks.some(
        (b, j) =>
          j !== i &&
          j !== held &&
          Math.abs(b.x - blocks[i].x) < BLOCK - 3 &&
          b.y < blocks[i].y - 4,
      );

    const grabNear = (range: number) => {
      let best = -1;
      let bestD = range;
      blocks.forEach((b, i) => {
        const d = Math.hypot(b.x - tip.x, b.y - tip.y);
        if (d < bestD && !covered(i)) {
          best = i;
          bestD = d;
        }
      });
      if (best < 0) return false;
      held = best;
      return true;
    };

    const release = () => {
      if (held === null) return;
      const b = blocks[held];
      // Never drop a block onto the arm's own base
      if (Math.abs(b.x - BASE.x) < 40) return;
      const i = held;
      held = null;
      b.v = 0;
      // Let go inside another block: lift out onto the top of it
      for (let n = 0; n < blocks.length; n++) {
        blocks.forEach((o, j) => {
          if (
            j !== i &&
            Math.abs(o.x - b.x) < BLOCK - 3 &&
            Math.abs(o.y - b.y) < BLOCK
          ) {
            b.y = o.y - BLOCK - 0.5;
          }
        });
      }
    };

    /** Unattended: pick a free block and move it to a different slot */
    const planMove = () => {
      const free = blocks.map((_, i) => i).filter((i) => !covered(i));
      const pick = blocks[free[Math.floor(Math.random() * free.length)]];
      const slots = SLOTS.filter((x) => Math.abs(x - pick.x) > BLOCK);
      const x = slots[Math.floor(Math.random() * slots.length)];
      const under = blocks.filter(
        (b) => b !== pick && Math.abs(b.x - x) < BLOCK - 3,
      );
      const y = under.length
        ? Math.min(...under.map((b) => b.y)) - BLOCK
        : REST;
      queue = [
        { to: { x: pick.x, y: 130 } },
        { to: { x: pick.x, y: pick.y } },
        { grip: "close", wait: 0.35 },
        { to: { x: pick.x, y: 120 } },
        { to: { x, y: 120 } },
        { to: { x, y: y - 1 } },
        { grip: "open", wait: 0.3 },
        { to: { x, y: 125 } },
        { wait: 0.8 },
      ];
      stepTime = 0;
    };

    const runQueue = (dt: number) => {
      const step = queue[0];
      if (!step) {
        planMove();
        return;
      }
      if (stepTime === 0) {
        if (step.grip === "close" && !grabNear(20)) {
          queue = [];
          return;
        }
        if (step.grip === "open") release();
      }
      stepTime += dt;
      if (step.to) target = reachable(step.to);
      const arrived =
        !step.to || Math.hypot(tip.x - target.x, tip.y - target.y) < 3;
      if ((arrived && stepTime >= (step.wait ?? 0)) || stepTime > 4) {
        queue.shift();
        stepTime = 0;
      }
    };

    const render = () => {
      const p = pose(a1, a2);
      tip = p.tip;
      if (held !== null) {
        blocks[held].x = tip.x;
        blocks[held].y = tip.y;
      }
      const u = linkPath(BASE, p.elbow);
      const l = linkPath(p.elbow, p.wrist);
      upper.forEach((el) => el.setAttribute("d", u));
      fore.forEach((el) => el.setAttribute("d", l));
      const at = (q: Point) => `translate(${f(q.x)} ${f(q.y)})`;
      elbowEl.setAttribute("transform", at(p.elbow));
      wristEl.setAttribute("transform", at(p.wrist));
      const g = gripPath(open);
      fingers.forEach((el) => el.setAttribute("d", g));
      aim.setAttribute("transform", at(target));
      aim.style.opacity = handsOff < 4 ? "0.7" : "0";
      blockEls.forEach((el, i) => {
        el.setAttribute("transform", at(blocks[i]));
        el.style.setProperty("fill-opacity", i === held ? "0.45" : "0.14");
      });
      if (readout) {
        readout.textContent = `J1 ${degrees(a1)}  J2 ${degrees(a2)}  ${held === null ? "Open" : "Holding"}`;
      }
    };

    const tick = (dt: number) => {
      handsOff += dt;
      const idle = handsOff > 4;
      if (idle && !reduceMotion) runQueue(dt);

      // Swap which way the elbow bends only once clearly past the base
      const dx = target.x - BASE.x;
      if (Math.abs(dx) > 14) side = Math.sign(dx);
      const goal = solve(target, side);
      const k = 1 - Math.exp(-dt * (idle ? 5 : 11));
      const most = dt * (idle ? 2.6 : 7);
      a1 += clamp(turn(a1, goal.a1) * k, -most, most);
      a2 += clamp(turn(a2, goal.a2) * k, -most, most);
      tip = pose(a1, a2).tip;

      if (wantsGrab > 0) {
        wantsGrab -= dt;
        const close = Math.hypot(tip.x - target.x, tip.y - target.y) < 8;
        if (close && grabNear(26)) wantsGrab = 0;
      }

      const wantOpen = held === null && wantsGrab <= 0 ? 1 : held === null ? 0.6 : 0;
      open += (wantOpen - open) * (1 - Math.exp(-dt * 16));

      blocks.forEach((b, i) => {
        if (i === held) return;
        const y = support(i);
        if (b.y < y) {
          b.v += 900 * dt;
          b.y = Math.min(y, b.y + b.v * dt);
        }
        if (b.y >= y) b.v = 0;
      });
      render();
    };

    const frame = (time: number) => {
      tick(Math.min(0.04, (time - last) / 1000));
      last = time;
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (running || !visible || document.hidden) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const takeOver = () => {
      handsOff = 0;
      queue = [];
      stepTime = 0;
    };
    const toScene = (e: PointerEvent): Point => {
      const r = svg.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * W,
        y: ((e.clientY - r.top) / r.height) * H,
      };
    };
    const act = () => {
      if (held !== null) release();
      else wantsGrab = 1.2;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      takeOver();
      target = reachable(toScene(e));
    };
    // Click rather than pointerdown, so scrolling past on a phone never grabs
    const onClick = (e: MouseEvent) => {
      if (e.detail === 0) return; // keyboard
      takeOver();
      target = reachable(toScene(e as PointerEvent));
      if (held !== null) {
        // A tap can land far from the arm: carry the block there, then let go
        const touch = (e as PointerEvent).pointerType === "touch";
        if (touch) {
          handsOff = 4.01;
          queue = [
            { to: { x: target.x, y: Math.min(target.y, 130) } },
            { to: target },
            { grip: "open", wait: 0.3 },
            { wait: 3 },
          ];
          return;
        }
      }
      act();
    };
    const onKey = (e: KeyboardEvent) => {
      const by: Record<string, [number, number]> = {
        ArrowLeft: [-14, 0],
        ArrowRight: [14, 0],
        ArrowUp: [0, -14],
        ArrowDown: [0, 14],
      };
      if (e.key in by) {
        e.preventDefault();
        takeOver();
        const [x, y] = by[e.key];
        target = reachable({ x: target.x + x, y: target.y + y });
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        takeOver();
        act();
      }
    };

    svg.addEventListener("pointermove", onMove);
    svg.addEventListener("click", onClick);
    root.addEventListener("keydown", onKey);
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) start();
        else stop();
      },
      { threshold: 0.2 },
    );
    io.observe(svg);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);
    render();

    return () => {
      stop();
      io.disconnect();
      svg.removeEventListener("pointermove", onMove);
      svg.removeEventListener("click", onClick);
      root.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  /** A glowing outline: soft bloom, bright edge, dark core */
  const link = (name: string, d: string) => (
    <g fill="none" strokeLinecap="round">
      <path data-arm={name} d={d} stroke="var(--ch1)" strokeOpacity="0.12" strokeWidth="26" />
      <path data-arm={name} d={d} stroke="var(--ch1)" strokeWidth="15" />
      <path data-arm={name} d={d} stroke="var(--screen)" strokeWidth="11.5" />
      <path data-arm={name} d={d} stroke="var(--ch1)" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 5" />
    </g>
  );

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      role="group"
      aria-label="Interactive robot arm simulation. Use the arrow keys to move the gripper and Space to grab or release a block."
      className="-outline-offset-2"
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        aria-hidden
        className="block h-auto w-full touch-manipulation select-none"
      >
        {/* Table */}
        <path d={`M20 ${TABLE}H480`} stroke="var(--screen-dim)" strokeOpacity="0.6" strokeWidth="1.5" />
        <path
          d={Array.from({ length: 24 }, (_, i) => `M${20 + i * 20} ${TABLE}v${i % 5 === 0 ? 8 : 4}`).join("")}
          stroke="var(--screen-dim)"
          strokeOpacity="0.4"
        />

        {/* Where the visitor is aiming */}
        <g
          data-arm="aim"
          fill="none"
          stroke="var(--screen-dim)"
          strokeDasharray="3 4"
          className="transition-opacity duration-300"
          style={{ opacity: 0 }}
        >
          <circle r="19" />
        </g>

        {[SLOTS[0], SLOTS[1], SLOTS[4]].map((x, i) => (
          <rect
            key={x}
            data-arm="block"
            x={-BLOCK / 2}
            y={-BLOCK / 2}
            width={BLOCK}
            height={BLOCK}
            rx="3"
            transform={`translate(${x} ${REST})`}
            fill={BLOCK_COLORS[i]}
            fillOpacity="0.14"
            stroke={BLOCK_COLORS[i]}
            strokeWidth="1.75"
          />
        ))}

        {/* Base */}
        <path
          d={`M${BASE.x - 24} ${TABLE}L${BASE.x - 15} ${BASE.y + 6}H${BASE.x + 15}L${BASE.x + 24} ${TABLE}Z`}
          fill="var(--screen-2)"
          stroke="var(--ch1)"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />

        {link("upper", linkPath(BASE, START.elbow))}
        {link("fore", linkPath(START.elbow, START.wrist))}

        <g data-arm="wrist" transform={`translate(${f(START.wrist.x)} ${f(START.wrist.y)})`}>
          <path data-arm="fingers" d={gripPath(1)} fill="none" stroke="var(--ch1)" strokeOpacity="0.14" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          <path data-arm="fingers" d={gripPath(1)} fill="none" stroke="var(--ch1)" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
          <circle r="6" fill="var(--screen)" stroke="var(--ch1)" strokeWidth="1.75" />
        </g>
        <g data-arm="elbow" transform={`translate(${f(START.elbow.x)} ${f(START.elbow.y)})`}>
          <circle r="10" fill="var(--screen)" stroke="var(--ch1)" strokeWidth="1.75" />
          <circle r="2.5" fill="var(--ch1)" />
        </g>
        <g transform={`translate(${BASE.x} ${BASE.y})`}>
          <circle r="13" fill="var(--screen)" stroke="var(--ch1)" strokeWidth="1.75" />
          <circle r="3" fill="var(--ch1)" />
        </g>
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-white/5 px-3 py-2 font-mono text-[0.75rem] text-screen-dim">
        <span className="[@media(pointer:coarse)]:hidden">
          Move to aim, click to grab
        </span>
        <span className="hidden [@media(pointer:coarse)]:inline">
          Tap a block, then tap where to put it
        </span>
        <span aria-hidden data-arm-readout className="tabular whitespace-pre">
          {`J1 ${degrees(HOME_POSE.a1)}  J2 ${degrees(HOME_POSE.a2)}  Open`}
        </span>
      </div>
    </div>
  );
}
