"use client";

import { useEffect, useRef, type ReactNode } from "react";

/*
  Turns the hero scope into a solid object. The front panel is real HTML, tilted
  with CSS 3D; the housing behind it is drawn on a canvas using the same
  projection, so the two always line up. The scope turns to face the pointer and
  leans back as it scrolls away.
*/

const PERSPECTIVE = 2400;
const REST = { yaw: 7, pitch: -4 }; // degrees
const MARGIN = 96; // canvas space around the panel for the housing
const RADIUS = 14;

type Vec = readonly [x: number, y: number, z: number];

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Rounded-rectangle outline, clockwise, centred on the origin */
function outline(halfW: number, halfH: number, r: number) {
  const points: { x: number; y: number; nx: number; ny: number }[] = [];
  const corners = [
    [halfW - r, -halfH + r, -90],
    [halfW - r, halfH - r, 0],
    [-halfW + r, halfH - r, 90],
    [-halfW + r, -halfH + r, 180],
  ];
  for (const [cx, cy, from] of corners) {
    for (let i = 0; i <= 6; i++) {
      const a = rad(from + i * 15);
      const nx = Math.cos(a);
      const ny = Math.sin(a);
      points.push({ x: cx + nx * r, y: cy + ny * r, nx, ny });
    }
  }
  return points;
}

/** Housing colour for a face pointing this way; light comes from the upper left */
function shade(nx: number, ny: number, lift = 0) {
  const k = Math.min(1, Math.max(0, 0.42 - ny * 0.46 - nx * 0.2 + lift));
  const mix = (a: number, b: number) => Math.round(a + (b - a) * k);
  return `rgb(${mix(9, 84)} ${mix(12, 95)} ${mix(11, 91)})`;
}

export function ScopeBody({ children }: { children: ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const panel = panelRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!wrap || !panel || !canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let depth = 110;
    let strength = 1; // smaller screens turn less, so the sides never clip
    let yaw = still ? REST.yaw : -16;
    let pitch = still ? REST.pitch : 5;
    let aimYaw = REST.yaw;
    let aimPitch = REST.pitch;
    let raf = 0;
    let last = 0;

    const draw = () => {
      const a = rad(pitch * strength);
      const b = rad(yaw * strength);
      panel.style.transform = `perspective(${PERSPECTIVE}px) rotateX(${a}rad) rotateY(${b}rad)`;
      // Reflections slide across the glass as the scope turns
      panel.style.setProperty("--glare", `${(50 + yaw * 3.2).toFixed(2)}%`);

      const [sa, ca, sb, cb] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b)];
      const ox = w / 2 + MARGIN;
      const oy = h / 2 + MARGIN;
      const project = ([x, y, z]: Vec) => {
        const x1 = x * cb + z * sb;
        const z1 = -x * sb + z * cb;
        const y1 = y * ca - z1 * sa;
        const k = PERSPECTIVE / (PERSPECTIVE - (y * sa + z1 * ca));
        return [ox + x1 * k, oy + y1 * k] as const;
      };
      const fill = (points: Vec[], colour: string) => {
        ctx.beginPath();
        points.forEach((p, i) => {
          const [x, y] = project(p);
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        });
        ctx.closePath();
        ctx.fillStyle = colour;
        ctx.strokeStyle = colour;
        ctx.lineWidth = 0.75;
        ctx.fill();
        ctx.stroke();
      };

      ctx.clearRect(0, 0, w + MARGIN * 2, h + MARGIN * 2);

      // The housing flares towards the back enough to stay visible head-on
      const flareX = (w / 2) * (depth / PERSPECTIVE) + depth * 0.1;
      const flareY = (h / 2) * (depth / PERSPECTIVE) + depth * 0.1;
      const edge = outline(w / 2, h / 2, RADIUS);
      const at = (i: number, t: number): Vec => {
        const p = edge[i % edge.length];
        return [
          p.x * (1 + (flareX * t) / (w / 2)),
          p.y * (1 + (flareY * t) / (h / 2)),
          -depth * t,
        ];
      };

      // Rubber feet, behind everything
      const footY = h / 2 + flareY * 0.6;
      const footH = depth * 0.13;
      for (const side of [-1, 1]) {
        const fx = side * (w / 2 - Math.min(110, w * 0.16));
        const fw = Math.min(38, w * 0.07);
        const z = -depth * 0.35;
        fill(
          [
            [fx - fw, footY - 12, z],
            [fx + fw, footY - 12, z],
            [fx + fw - 5, footY + footH, z],
            [fx - fw + 5, footY + footH, z],
          ],
          "#060808",
        );
      }

      // Back outline first, so no gap can show between the faces
      fill(edge.map((_, i) => at(i, 1)), "#0b0e0d");

      // Each strip runs from a bright front chamfer back to the rear shell
      const bands = [
        { from: 0.96, to: 0.34, lift: 0 },
        { from: 0.34, to: 0.28, lift: -0.3 }, // seam between the two shells
        { from: 0.28, to: 0.05, lift: 0.07 },
        { from: 0.05, to: 0, lift: 0.3 },
      ];
      for (const band of bands) {
        for (let i = 0; i < edge.length; i++) {
          const p = edge[i];
          const q = edge[(i + 1) % edge.length];
          fill(
            [at(i, band.from), at(i + 1, band.from), at(i + 1, band.to), at(i, band.to)],
            shade((p.nx + q.nx) / 2, (p.ny + q.ny) / 2, band.lift),
          );
        }
      }

      // Cooling slots along the top
      const top = (x: number, t: number): Vec => [
        x * (1 + (flareX * t) / (w / 2)),
        -h / 2 - flareY * t,
        -depth * t,
      ];
      const span = Math.min(w * 0.3, 300);
      for (let x = -span; x <= span; x += 20) {
        fill([top(x, 0.46), top(x + 9, 0.46), top(x + 9, 0.86), top(x, 0.86)], "#0a0d0c");
      }
    };

    const frame = (time: number) => {
      const dt = Math.min(0.05, (time - last) / 1000);
      last = time;
      const k = 1 - Math.exp(-dt * 4.5);
      yaw += (aimYaw - yaw) * k;
      pitch += (aimPitch - pitch) * k;
      const settled =
        Math.abs(aimYaw - yaw) + Math.abs(aimPitch - pitch) < 0.01;
      if (settled) {
        yaw = aimYaw;
        pitch = aimPitch;
      }
      draw();
      raf = settled ? 0 : requestAnimationFrame(frame);
    };
    const wake = () => {
      if (still || raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const resize = () => {
      w = wrap.clientWidth;
      h = wrap.clientHeight;
      const phone = w < 640;
      depth = phone ? 56 : 110;
      strength = phone ? 0.5 : w < 1040 ? 0.65 : 1;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round((w + MARGIN * 2) * dpr);
      canvas.height = Math.round((h + MARGIN * 2) * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineJoin = "round";
      draw();
    };

    // Pointer position from the middle of the window, -1 to 1, plus scroll
    let px: number | null = null;
    let py = 0;
    const aim = () => {
      const gone = Math.min(1, window.scrollY / window.innerHeight);
      aimYaw = px === null ? REST.yaw : px * 9;
      aimPitch = (px === null ? REST.pitch : -py * 6 - 1) + gone * 14;
      if (gone < 1) wake();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = (e.clientX / window.innerWidth) * 2 - 1;
      py = (e.clientY / window.innerHeight) * 2 - 1;
      aim();
    };
    const onLeave = () => {
      px = null;
      aim();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();
    if (!still) {
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("scroll", aim, { passive: true });
      document.addEventListener("pointerleave", onLeave);
      wake();
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", aim);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className="relative flex max-h-[54rem] min-h-0 flex-1 flex-col"
    >
      <span aria-hidden className="scope-shadow" />
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute"
        style={{
          top: -MARGIN,
          left: -MARGIN,
          width: `calc(100% + ${MARGIN * 2}px)`,
          height: `calc(100% + ${MARGIN * 2}px)`,
        }}
      />
      <div ref={panelRef} className="scope-panel flex min-h-0 flex-1 flex-col">
        {children}
      </div>
    </div>
  );
}
