"use client";

import { useRef, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import PerspectiveTunnelHero from "@/components/ui/perspective-tunnel-hero";

const HEADER_HIDE_AT = 44;

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getPrefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getServerSnapshot() {
  return false;
}

function subscribeScrollPastHeader(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  window.addEventListener("resize", onChange);
  return () => {
    window.removeEventListener("scroll", onChange);
    window.removeEventListener("resize", onChange);
  };
}

function getScrollPastHeader() {
  return window.scrollY > HEADER_HIDE_AT;
}

/**
 * SSR-safe reduced-motion detection: the server snapshot (false) is reused for
 * hydration, then React syncs to the real media query after mount.
 */
function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getPrefersReducedMotion,
    getServerSnapshot,
  );
}

/**
 * SSR-safe flag for whether the page has scrolled past the hero top bar.
 */
function useScrollPastHeader() {
  return useSyncExternalStore(
    subscribeScrollPastHeader,
    getScrollPastHeader,
    getServerSnapshot,
  );
}

const HERO_NAV = [
  { href: "#qualifications", label: "Academic" },
  { href: "#freelance", label: "Consultancy" },
  { href: "#experience", label: "Experience" },
  { href: "#contact", label: "Contact" },
] as const;

const EXPERTISE = [
  { label: "Global Strategy", highlight: false },
  { label: "Intelligence-Led Business Systems", highlight: false },
  { label: "Project Management", highlight: true },
  { label: "Academic Research", highlight: false },
] as const;

function PartnerLogo({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`pointer-events-auto cursor-default items-center gap-2 text-obsidian opacity-45 transition-all duration-300 hover:text-tangerine hover:opacity-100 ${className ?? ""}`}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className="shrink-0"
      >
        {children}
      </svg>
      <span className="whitespace-nowrap font-serif text-sm font-bold md:text-base">
        {label}
      </span>
    </div>
  );
}

export default function HeroSection() {
  const wrapperRef = useRef<HTMLElement>(null);
  const reduceMotion = usePrefersReducedMotion();

  // The hero is pinned for the first viewport of scroll; progress drives the tunnel.
  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ["start start", "end end"],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 80,
    damping: 30,
    restDelta: 0.0001,
  });

  // Reduced motion: freeze the tunnel in a mid-flight arrangement instead of animating it.
  const frozenProgress = useMotionValue(0.42);
  const progress = reduceMotion ? frozenProgress : smoothProgress;
  const cueOpacity = useTransform(progress, [0, 0.1], [1, 0]);
  const textTransform = useTransform(
    progress,
    (value) => `scale(${1 + value * 2})`,
  );

  // Hand the top bar off to the site Navbar as soon as scrolling starts so the
  // two headers never stack while the hero is pinned.
  const { scrollY } = useScroll();
  const headerHidden = useScrollPastHeader();
  const headerOpacity = useTransform(scrollY, [12, 48], [1, 0]);

  return (
    <section
      ref={wrapperRef}
      aria-label="Introduction"
      className="hero-tunnel relative h-[200svh] w-full"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        <PerspectiveTunnelHero
          progress={progress}
          pointerParallax={!reduceMotion}
        >
          <motion.div
            style={{
              transform: reduceMotion ? "scale(1)" : textTransform,
              transformOrigin: "center",
            }}
            className="pointer-events-none flex w-full max-w-[760px] flex-col items-center text-center"
          >
            <h1 className="hero-title mb-0 whitespace-nowrap font-serif text-[clamp(4rem,12vw,10rem)] font-bold uppercase leading-none tracking-[-0.03em] text-obsidian">
              NIMISH
            </h1>
            <p className="hero-copy mt-5 max-w-[34ch] font-sans text-base leading-[1.55] text-obsidian/85 sm:mt-6 sm:max-w-[36ch] sm:text-lg md:text-xl">
              Hey there! I&apos;m a Lecturer &amp; Global Project Manager
              specializing in operational strategy and applied business
              frameworks.
            </p>
            <a
              href="#projects"
              className="hero-cta pointer-events-auto mt-5 inline-block font-serif text-sm font-bold uppercase tracking-[0.05em] text-obsidian transition-colors duration-300 hover:text-tangerine sm:mt-6 sm:text-base"
            >
              {"// VIEW RESEARCH →"}
            </a>

            {/* Compact expertise list for viewports without the right rail */}
            <ul className="hero-expertise mt-5 flex max-w-[36ch] flex-wrap items-center justify-center gap-x-2.5 gap-y-1 font-sans text-[12px] leading-snug sm:mt-6 sm:max-w-none sm:text-[14px] min-[1400px]:hidden">
              {EXPERTISE.map((item) => (
                <li
                  key={item.label}
                  className={
                    item.highlight
                      ? "font-semibold text-tangerine"
                      : "text-obsidian/55"
                  }
                >
                  {item.label}
                </li>
              ))}
            </ul>
          </motion.div>
        </PerspectiveTunnelHero>

        {/* Top scrim keeps header legible while cards fly beneath it */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-30 h-24 bg-linear-to-b from-zinc via-zinc/80 to-transparent md:h-32"
        />

        {/* Top bar */}
        <motion.header
          style={{ opacity: headerOpacity }}
          inert={headerHidden}
          className={`hero-header absolute inset-x-0 top-0 z-40 flex items-center justify-between gap-3 px-5 py-5 sm:px-6 md:px-[5%] md:py-8 ${
            headerHidden ? "pointer-events-none" : ""
          }`}
        >
          <div className="whitespace-nowrap font-serif text-base font-bold tracking-[0.05em] text-obsidian sm:text-lg">
            ✻ NIMISH
          </div>

          <nav
            aria-label="Hero"
            className="hidden items-center gap-5 md:flex lg:gap-8"
          >
            {HERO_NAV.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="nav-link font-sans text-sm text-obsidian transition-colors hover:text-tangerine lg:text-base"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <span
              className="relative flex h-2.5 w-2.5 shrink-0"
              aria-hidden="true"
            >
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-green-500" />
            </span>
            <span className="whitespace-nowrap font-sans text-[10.5px] italic text-obsidian sm:text-xs md:text-sm">
              Open for collaborations
            </span>
          </div>
        </motion.header>

        {/* Expertise rail on wide viewports */}
        <div className="hero-rail pointer-events-none absolute right-[4%] top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-2 text-right min-[1400px]:flex">
          {EXPERTISE.map((item) => (
            <span
              key={item.label}
              className={
                item.highlight
                  ? "font-sans text-lg font-semibold text-tangerine xl:text-xl"
                  : "font-sans text-lg text-obsidian/55 xl:text-xl"
              }
            >
              {item.label}
            </span>
          ))}
        </div>

        {/* Bottom scrim keeps scroll cue + partner strip legible */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-32 bg-linear-to-t from-zinc via-zinc/80 to-transparent md:h-40"
        />

        {/* Scroll cue */}
        <motion.div
          style={{ opacity: cueOpacity }}
          className="hero-cue pointer-events-none absolute inset-x-0 bottom-[68px] z-40 hidden flex-col items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.3em] text-muted motion-safe:flex sm:gap-2 sm:text-xs md:bottom-[88px]"
        >
          <span>Scroll to Explore</span>
          <div className="h-5 w-px bg-linear-to-b from-tangerine to-transparent md:h-6" />
        </motion.div>

        {/* Partner strip */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex items-center justify-evenly gap-3 px-4 pb-5 sm:gap-4 md:pb-7">
          <PartnerLogo label="UEL London" className="flex">
            <rect x="2" y="4" width="20" height="16" rx="4" />
          </PartnerLogo>
          <PartnerLogo label="Alchemetryx" className="flex">
            <polygon points="4,20 12,4 20,20" />
          </PartnerLogo>
          <PartnerLogo label="Advance HE" className="hidden sm:flex">
            <circle cx="12" cy="12" r="9" />
          </PartnerLogo>
          <PartnerLogo label="CMI Global" className="hidden md:flex">
            <rect x="3" y="4" width="7" height="16" />
            <rect x="14" y="4" width="7" height="16" />
          </PartnerLogo>
          <PartnerLogo label="CABS" className="hidden lg:flex">
            <path
              d="M2 12 Q7 2 12 12 T22 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </PartnerLogo>
        </div>
      </div>
    </section>
  );
}
