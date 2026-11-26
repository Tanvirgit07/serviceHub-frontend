"use client";

import React, { useEffect, useRef, useState } from "react";
import { BadgeCheck, Briefcase, ShieldCheck, Star } from "lucide-react";

const STATS = [
  { icon: Briefcase, value: 12000, suffix: "+", label: "Jobs completed", note: "across Dhaka" },
  { icon: BadgeCheck, value: 500, suffix: "+", label: "Verified providers", note: "background checked" },
  { icon: Star, value: 4.9, suffix: "/5", label: "Average rating", note: "from 1,200+ reviews", decimals: 1 },
  { icon: ShieldCheck, value: 30, suffix: " days", label: "Service guarantee", note: "on every booking" },
];

function CountUp({ to, decimals = 0, run }: { to: number; decimals?: number; run: boolean }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!run) return;
    const start = performance.now();
    const dur = 1400;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      setN(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, to]);
  return <>{decimals ? n.toFixed(decimals) : Math.round(n).toLocaleString("en-US")}</>;
}

/** Social-proof numbers that count up when scrolled into view. */
export default function StatsBand() {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setRun(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section className="bg-neutral-950 py-12 text-white sm:py-14">
      <div ref={ref} className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-4 lg:gap-6">
          {STATS.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="flex flex-col items-center text-center lg:flex-row lg:items-center lg:gap-4 lg:text-left">
                <span className="mb-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/30 lg:mb-0">
                  <Icon className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                    <CountUp to={s.value} decimals={s.decimals} run={run} />
                    <span className="text-primary">{s.suffix}</span>
                  </p>
                  <p className="text-sm font-semibold">{s.label}</p>
                  <p className="text-xs text-white/60">{s.note}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
