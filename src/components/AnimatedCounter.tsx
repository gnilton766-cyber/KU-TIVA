import React, { useEffect, useState } from 'react';

export const AnimatedCounter: React.FC<{ value: number; durationMs?: number }> = ({
  value,
  durationMs = 700,
}) => {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || value === 0) {
      setDisplay(value);
      return;
    }

    let start: number | null = null;
    let rafId = 0;
    const from = 0;

    const tick = (ts: number) => {
      if (start === null) start = ts;
      const progress = Math.min(1, (ts - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs]);

  return <span className="font-mono tabular-nums">{display.toLocaleString('pt-PT')}</span>;
};
