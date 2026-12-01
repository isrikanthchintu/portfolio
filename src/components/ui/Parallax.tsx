"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";

interface ParallaxProps {
  children: ReactNode;
  distance?: number;
  fade?: boolean;
  className?: string;
}

export function Parallax({ children, distance = 80, fade = false, className }: ParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference) and (hover: hover)", () => {
      gsap.to(el, {
        y: distance,
        opacity: fade ? 0.15 : 1,
        ease: "none",
        scrollTrigger: {
          trigger: el.parentElement ?? el,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    });
    return () => mm.revert();
  }, [distance, fade]);

  return (
    <div ref={ref} className={cn("will-change-transform", className)}>
      {children}
    </div>
  );
}
