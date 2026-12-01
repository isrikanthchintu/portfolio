"use client";

import { useEffect, useRef, useState } from "react";

const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ/<>_-";

export function ScrambleText({ text, className }: { text: string; className?: string }) {
  const [display, setDisplay] = useState(text);
  const frame = useRef(0);

  const run = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    cancelAnimationFrame(frame.current);
    const start = performance.now();
    const duration = 700;
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const settled = Math.floor(p * text.length);
      setDisplay(
        text
          .split("")
          .map((ch, i) => (ch === " " || i < settled ? ch : glyphs[Math.floor(Math.random() * glyphs.length)]))
          .join(""),
      );
      if (p < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    const t = setTimeout(run, 900);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(frame.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <span className={className} onPointerEnter={run} aria-label={text}>
      <span aria-hidden="true">{display}</span>
    </span>
  );
}
