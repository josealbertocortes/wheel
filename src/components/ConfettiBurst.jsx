import React, { useEffect, useRef } from "react";

export default function ConfettiBurst({ fireKey }) {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    if (!fireKey) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : 260;
      canvas.width = Math.max(1, w);
      canvas.height = Math.max(1, h);
    };

    resize();
    window.addEventListener("resize", resize);

    const W = canvas.width;
    const H = canvas.height;

    // Partículas
    const N = 140;
    const parts = Array.from({ length: N }).map((_, i) => {
      const angle = (Math.PI * 2 * i) / N + (Math.random() - 0.5) * 0.3;
      const speed = 4 + Math.random() * 6;
      return {
        x: W / 2,
        y: H * 0.25,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (4 + Math.random() * 3),
        g: 0.18 + Math.random() * 0.08,
        r: 2 + Math.random() * 3,
        a: 1,
        spin: (Math.random() - 0.5) * 0.2,
      };
    });

    let t0 = performance.now();

    const loop = (t) => {
      const dt = Math.min(33, t - t0);
      t0 = t;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of parts) {
        p.vy += p.g * (dt / 16);
        p.x += p.vx * (dt / 16);
        p.y += p.vy * (dt / 16);
        p.a -= 0.006 * (dt / 16);
        p.r = Math.max(0.5, p.r + p.spin);

        if (p.a <= 0) continue;

        ctx.globalAlpha = Math.max(0, p.a);
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.abs(p.r), 0, Math.PI * 2);
        ctx.fillStyle = `hsl(${Math.floor((p.x / canvas.width) * 360)}, 90%, 55%)`;
        ctx.fill();
      }

      ctx.globalAlpha = 1;

      const alive = parts.some((p) => p.a > 0);
      if (alive) rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("resize", resize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [fireKey]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
      }}
    />
  );
}
