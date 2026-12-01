"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMediaQuery } from "@/lib/useMediaQuery";
import type { SceneProps } from "./Scene";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

interface LazySceneProps extends Omit<SceneProps, "active"> {
  fallback: ReactNode;
  className?: string;
  minWidth?: string;
}

export function LazyScene({ fallback, className, minWidth = "(min-width: 0px)", ...scene }: LazySceneProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [webgl, setWebgl] = useState(false);
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  const wide = useMediaQuery(minWidth);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: "100px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => setWebgl(hasWebGL()), 0);
    return () => window.clearTimeout(id);
  }, []);

  const render3d = webgl && !reduce && wide;

  return (
    <div ref={ref} className={className}>
      {render3d ? <Scene {...scene} active={inView} /> : fallback}
    </div>
  );
}
