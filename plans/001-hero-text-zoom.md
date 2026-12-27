# 001 — Sync hero text zoom with the portrait tunnel

- **Status**: TODO
- **Commit**: 9f35eec
- **Severity**: LOW
- **Category**: 8. Missed opportunities
- **Estimated scope**: 1 source file, approximately 10–20 changed lines

## Problem

The perspective cards move from far depth toward the viewer as hero scroll progress advances, but the foreground copy remains at a constant scale. A restrained scale on the central copy can make the text feel part of the same forward-moving scene without making the text itself travel or reducing readability.

The scroll-linked progress and reduced-motion behavior already exist in `components/sections/HeroSection.tsx:114–128`:

```tsx
// components/sections/HeroSection.tsx:114 — current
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
```

The centered copy is currently a static wrapper at `components/sections/HeroSection.tsx:147–177`:

```tsx
// components/sections/HeroSection.tsx:147 — current
<div className="pointer-events-none flex w-full max-w-[760px] flex-col items-center text-center">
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
  {/* Compact expertise list ... */}
</div>
```

By contrast, the tunnel cards derive their depth and opacity from the same progress at `components/ui/perspective-tunnel-hero.tsx:83–89`:

```tsx
// components/ui/perspective-tunnel-hero.tsx:83 — current
const localProgress = useTransform(progress, [start, end], [0, 1]);
const farZ = stage.isMobile ? -1200 : -1700;
const nearZ = stage.isMobile ? 350 : 500;
const z = useTransform(localProgress, [0, 1], [farZ, nearZ]);
const opacity = useTransform(localProgress, [0, 0.18, 0.82, 0.98], [0, 1, 1, 0]);
```

## Target

Use the existing `progress` MotionValue to scale the **center copy wrapper only** from `1.00` at the start of the hero to `1.06` at the end. This keeps the headline, intro, CTA, and compact expertise list moving as one readable unit. Do not fade or translate the text. Keep the wide-screen side expertise rail, top bar, partner strip, watermark, and scroll cue unchanged.

Add a transform MotionValue alongside the existing progress mappings in `HeroSection.tsx`:

```tsx
// target — interpolate a full transform string from the same progress as the cards
const textTransform = useTransform(
  progress,
  (value) => `scale(${1 + value * 0.06})`,
);
```

Convert the existing center wrapper to `motion.div`, apply the mapped transform, and set its origin explicitly:

```tsx
// target — preserve all existing children and classes
<motion.div
  style={{ transform: textTransform, transformOrigin: "center" }}
  className="pointer-events-none flex w-full max-w-[760px] flex-col items-center text-center"
>
  {/* existing NIMISH heading, copy, CTA, and compact expertise list unchanged */}
</motion.div>
```

Expected scale checkpoints: progress `0` → `1.00`; `0.5` → `1.03`; `1` → `1.06`. The existing spring (`stiffness: 80`, `damping: 30`, `restDelta: 0.0001`) continues to smooth scroll input. Because reduced-motion mode passes the fixed `frozenProgress` (`0.42`), the text holds a static `scale(1.0252)` rather than scaling as the user scrolls.

Animate only the `transform` property. Do not add opacity changes, CSS transitions, a new spring, pointer tracking, or new easing tokens; the scale should stay directly synchronized to the same progress value that drives the cards.

## Repo conventions to follow

- `HeroSection.tsx:8–10` already imports `useTransform` from `framer-motion`; no dependency or import changes should be necessary.
- `HeroSection.tsx:119–128` is the existing pattern for deriving motion values from the smoothed progress and respecting reduced motion by switching to a frozen MotionValue.
- `perspective-tunnel-hero.tsx:99–105` builds a full transform string with `useTransform` and applies it directly through `style.transform`. Follow that pattern rather than using Framer Motion `scale` shorthands.
- Global reduced-motion CSS lives at `app/globals.css:210–220`; this plan uses the hero's existing frozen progress so the new zoom does not animate in reduced-motion mode.

## Steps

1. In `components/sections/HeroSection.tsx`, derive `textTransform` from the existing `progress` MotionValue with the exact mapping `scale(1 + value * 0.06)`. Do not create another scroll listener or independent progress source.
2. Change only the central content wrapper at the current lines 147–178 from `div` to `motion.div`; set `style={{ transform: textTransform, transformOrigin: "center" }}`. Keep its class list, copy, descendants, and closing position unchanged.
3. Leave the wide-screen expertise rail and fixed-position hero elements untouched. Confirm reduced-motion uses the already-frozen `progress` value and therefore yields a constant transform while scrolling.

## Boundaries

- Do NOT edit `components/ui/perspective-tunnel-hero.tsx`; it is the reference for the existing transform/progress pattern, not part of this change.
- Do NOT alter hero wording, spacing classes, image assets, card depth/opacity curves, header handoff, scroll duration, or the center scrim.
- Do NOT scale or translate the header/navigation, partner strip, scroll cue, watermark, or wide-screen expertise rail.
- Do NOT add dependencies, timers, entrance animations, opacity fades, or pointer-driven movement.
- Do NOT add CSS transitions on `transform`; progress already runs through the existing spring and a second transition could introduce lag.
- If the cited wrapper or progress wiring has drifted since commit `9f35eec`, STOP and report the mismatch instead of guessing.

## Verification

- **Mechanical**:
  - `npx tsc --noEmit --project tsconfig.json` — expect exit code 0.
  - `npx eslint components/sections/HeroSection.tsx` — expect no errors. The repository-wide lint command had pre-existing errors in untouched `ContactSection.tsx` and `SmoothScroll.tsx` at plan time; do not expand this plan to fix them.
  - `npm run build` — expect a successful production build.
- **Feel check**:
  - At a desktop viewport, slowly scroll the first hero viewport and reverse direction. The copy should grow smoothly with the cards and reverse without a jump; it must not appear to drift or fade.
  - Pause at progress 0, 0.5, and 1. In DevTools, inspect the center wrapper's computed transform: scales should be approximately `1.00`, `1.03`, and `1.06` respectively.
  - Repeat at a 390px-wide mobile viewport. Confirm the copy remains centered, uncut at both edges, and readable over the moving cards.
  - Enable `prefers-reduced-motion: reduce`, then scroll through the hero. The tunnel remains in its existing frozen arrangement and the center text scale remains constant (approximately `1.0252`); there must be no scroll-linked zoom.
  - Confirm the CTA remains clickable and its `#projects` navigation is unchanged.
- **Done when**: The central text's scale follows the same scroll progress as the image tunnel from `1.00` to `1.06`, remains visually readable at desktop and mobile sizes, and is static under reduced motion.
