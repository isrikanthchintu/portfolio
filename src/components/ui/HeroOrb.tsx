"use client";

import { useTheme } from "@/lib/useTheme";
import { LazyScene } from "@/components/three/LazyScene";
import { OrbFallback } from "./HeroAccents";
import { Parallax } from "./Parallax";

export function HeroOrb() {
  const theme = useTheme();
  return (
    <Parallax distance={120} fade className="size-full">
      <LazyScene
        color={theme === "light" ? "#1e2d4f" : "#8fa8e0"}
        shape="icosahedron"
        speed={1}
        particles={260}
        minWidth="(min-width: 1024px)"
        className="size-full"
        fallback={<OrbFallback />}
      />
    </Parallax>
  );
}
