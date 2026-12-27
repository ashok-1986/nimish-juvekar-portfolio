"use client";

import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";

const IMAGES = Array.from(
  { length: 6 },
  (_, i) => `/images/tunnel/portrait-${i + 1}.webp`,
);

interface TunnelCardData {
  src: string;
  angleCos: number;
  angleSin: number;
  radiusFactorX: number;
  radiusFactorY: number;
  rotationZ: number;
  index: number;
}

const TUNNEL_CARDS: TunnelCardData[] = IMAGES.map((src, i) => {
  const goldenAngle = i * 137.5 * (Math.PI / 180);
  const radiusFactorX = 0.28 + (i % 3) * 0.08;
  const radiusFactorY = 0.26 + (i % 2) * 0.09;

  return {
    src,
    angleCos: Math.cos(goldenAngle),
    angleSin: Math.sin(goldenAngle),
    radiusFactorX,
    radiusFactorY,
    rotationZ: (i % 2 === 0 ? 1 : -1) * (3 + (i % 5) * 2),
    index: i,
  };
});

const SPRING_CONFIG = { stiffness: 60, damping: 25, mass: 0.5 };

interface StageDimensions {
  width: number;
  height: number;
  isMobile: boolean;
}

function useCameraParallax(enabled: boolean) {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, SPRING_CONFIG);
  const y = useSpring(rawY, SPRING_CONFIG);

  useEffect(() => {
    if (!enabled) return;
    const onMove = (e: PointerEvent) => {
      rawX.set((e.clientX / window.innerWidth - 0.5) * 2);
      rawY.set((e.clientY / window.innerHeight - 0.5) * 2);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [enabled, rawX, rawY]);

  return { x, y };
}

interface TunnelCardProps {
  card: TunnelCardData;
  progress: MotionValue<number>;
  pointer: { x: MotionValue<number>; y: MotionValue<number> };
  total: number;
  stage: StageDimensions;
}

function TunnelCard({ card, progress, pointer, total, stage }: TunnelCardProps) {
  const staggerSpan = 0.55;
  const start = (card.index / total) * (1 - staggerSpan);
  const end = start + staggerSpan;

  const localProgress = useTransform(progress, [start, end], [0, 1]);

  const farZ = stage.isMobile ? -1200 : -1700;
  const nearZ = stage.isMobile ? 350 : 500;
  const z = useTransform(localProgress, [0, 1], [farZ, nearZ]);

  const opacity = useTransform(localProgress, [0, 0.18, 0.82, 0.98], [0, 1, 1, 0]);

  const cardWidth = stage.isMobile
    ? Math.max(130, Math.min(180, stage.width * 0.38))
    : Math.max(180, Math.min(270, stage.width * 0.18));

  const baseX = card.angleCos * (stage.width * card.radiusFactorX);
  const baseY = card.angleSin * (stage.height * card.radiusFactorY);
  const panStrength = stage.isMobile ? 20 : 45;

  const transform = useTransform(
    [z, pointer.x, pointer.y],
    ([currZ, px, py]: number[]) => {
      const offsetX = baseX - px * panStrength;
      const offsetY = baseY - py * panStrength;
      return `translate3d(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px), ${currZ}px) rotateZ(${card.rotationZ}deg)`;
    },
  );

  return (
    <motion.div
      style={{
        width: cardWidth,
        transform,
        opacity,
        zIndex: card.index + 1,
      }}
      className="absolute left-1/2 top-1/2 aspect-[4/5] will-change-transform select-none"
    >
      <div className="relative h-full w-full overflow-hidden rounded-2xl bg-surface shadow-2xl shadow-obsidian/25 ring-1 ring-obsidian/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={card.src}
          alt=""
          draggable={false}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      </div>
    </motion.div>
  );
}

const DESKTOP_SCRIM =
  "radial-gradient(ellipse 46% 54% at 50% 48%, rgba(250,250,250,0.94) 0%, rgba(250,250,250,0.72) 42%, rgba(250,250,250,0) 74%)";
const MOBILE_SCRIM =
  "radial-gradient(ellipse 96% 44% at 50% 50%, rgba(250,250,250,0.95) 0%, rgba(250,250,250,0.8) 48%, rgba(250,250,250,0) 80%)";

export interface PerspectiveTunnelHeroProps {
  /** Scroll-linked progress (0 → 1) that flies the card tunnel past the camera. */
  progress: MotionValue<number>;
  /** Enables pointer-driven camera parallax. Disable for reduced-motion users. */
  pointerParallax?: boolean;
  /** Center content rendered above the tunnel. */
  children?: ReactNode;
}

export default function PerspectiveTunnelHero({
  progress,
  pointerParallax = true,
  children,
}: PerspectiveTunnelHeroProps) {
  const [stage, setStage] = useState<StageDimensions>({
    width: 1440,
    height: 900,
    isMobile: false,
  });

  useEffect(() => {
    const updateDimensions = () => {
      setStage({
        width: window.innerWidth,
        height: window.innerHeight,
        isMobile: window.innerWidth < 768,
      });
    };

    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, []);

  const pointer = useCameraParallax(pointerParallax);

  return (
    <div className="absolute inset-0 overflow-hidden bg-zinc text-obsidian">
      {/* Watermark */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-5 -translate-x-1/2 font-serif text-[15vw] font-bold uppercase leading-none tracking-[-0.02em] text-obsidian/[0.03] select-none"
      >
        NIMISH
      </span>

      {/* Dot grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(#c8d8da_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_72%_72%_at_50%_50%,#000_58%,transparent_100%)] opacity-70"
      />

      {/* Warm brand glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,65,3,0.10)_0%,transparent_68%)]"
      />

      {/* Concentric rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[48vmin] w-[48vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border border-tangerine/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[76vmin] w-[76vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-obsidian/10"
      />

      {/* 3D tunnel cards — isolated 3D context so stacking stays predictable */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{ perspective: stage.isMobile ? "900px" : "1200px" }}
      >
        <div className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
          {TUNNEL_CARDS.map((card, i) => (
            <TunnelCard
              key={i}
              card={card}
              progress={progress}
              pointer={pointer}
              total={TUNNEL_CARDS.length}
              stage={stage}
            />
          ))}
        </div>
      </div>

      {/* Center scrim keeps the typography readable while cards fly past */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20"
        style={{ background: stage.isMobile ? MOBILE_SCRIM : DESKTOP_SCRIM }}
      />

      {/* Center content */}
      <div className="relative z-30 flex h-full w-full items-center justify-center px-5 sm:px-8">
        {children}
      </div>
    </div>
  );
}
