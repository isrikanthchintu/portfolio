"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, type Group } from "three";

export type Shape = "icosahedron" | "torusKnot" | "octahedron";

export interface SceneProps {
  color: string;
  shape: Shape;
  speed: number;
  particles: number;
  active: boolean;
}

function Geometry({ shape }: { shape: Shape }) {
  if (shape === "torusKnot") return <torusKnotGeometry args={[0.8, 0.26, 120, 14]} />;
  if (shape === "octahedron") return <octahedronGeometry args={[1.4, 0]} />;
  return <icosahedronGeometry args={[1.3, 1]} />;
}

function seededRandom(seed: number) {
  let t = seed;
  return () => {
    t += 0x6d2b79f5;
    let n = Math.imul(t ^ (t >>> 15), 1 | t);
    n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

function useDotTexture() {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.beginPath();
      ctx.arc(32, 32, 30, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
    }
    return new CanvasTexture(canvas);
  }, []);
}

function Particles({ count, color }: { count: number; color: string }) {
  const positions = useMemo(() => {
    const random = seededRandom(count);
    const out = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 2.2 + random() * 1.6;
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      out[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      out[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      out[i * 3 + 2] = r * Math.cos(phi);
    }
    return out;
  }, [count]);

  const dot = useDotTexture();

  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.05;
  });

  return (
    <group ref={ref}>
      <points key={count}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.05} map={dot} alphaTest={0.4} color={color} transparent opacity={0.75} sizeAttenuation depthWrite={false} />
      </points>
    </group>
  );
}

function FloatingObject({ color, shape, speed, particles }: Omit<SceneProps, "active">) {
  const group = useRef<Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const r = gl.domElement.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
      pointer.current.x = Math.max(-1.5, Math.min(1.5, nx));
      pointer.current.y = Math.max(-1.5, Math.min(1.5, ny));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [gl]);

  const spin = useRef(0);
  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    spin.current += delta * 0.25 * speed;
    const ease = Math.min(1, delta * 3);
    g.rotation.y += (spin.current + pointer.current.x * 0.8 - g.rotation.y) * ease;
    g.rotation.x += (pointer.current.y * 0.6 - g.rotation.x) * ease;
    g.position.y = Math.sin(state.clock.elapsedTime * 0.8 * speed) * 0.12;
  });

  return (
    <>
      <group ref={group}>
        <mesh>
          <Geometry shape={shape} />
          <meshBasicMaterial color={color} wireframe transparent opacity={0.85} />
        </mesh>
        <mesh scale={0.98}>
          <Geometry shape={shape} />
          <meshBasicMaterial color={color} transparent opacity={0.06} depthWrite={false} />
        </mesh>
      </group>
      <Particles count={particles} color={color} />
    </>
  );
}

export default function Scene({ active, ...props }: SceneProps) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 5.2], fov: 45 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
    >
      <FloatingObject {...props} />
    </Canvas>
  );
}
