# 001 — Sync hero text zoom with the portrait tunnel

- **Status**: DONE
- **Commit**: 131a85b
- **Severity**: LOW
- **Category**: 8. Missed opportunities
- **Estimated scope**: 1 source file, 2 small edits

## Problem

The central hero copy already zooms with the tunnel, but currently stops at `1.10×`. The user has revised the requested endpoint to `3.00×`, so the foreground text should travel much farther toward the viewer as the cards approach. The hero's `overflow-hidden` viewport will crop the enlarged copy; this is an intentional part of the stronger zoom and will be most noticeable on mobile.

Current progress and text mapping in `components/sections/HeroSection.tsx:114–132`:

```tsx
const { scrollYProgress } = useScroll({
  target: wrapperRef,
  offset: ["start start", "end end"],
});
const smoothProgress = useSpring(scrollYProgress, {
  stiffness: 80,
  damping: 30,
  restDelta: 0.0001,
});

const frozenProgress = useMotionValue(0.42);
const progress = reduceMotion ? frozenProgress : smoothProgress;
const cueOpacity = useTransform(progress, [0, 0.1], [1, 0]);
const textTransform = useTransform(
  progress,
  (value) => `scale(${1 + value * 0.10})`,
);
```

The center wrapper already applies the MotionValue with a centered origin at `components/sections/HeroSection.tsx:151–154`:

```tsx
<motion.div
  style={{ transform: textTransform, transformOrigin: "center" }}
  className="pointer-events-none flex w-full max-w-[760px] flex-col items-center text-center"
>
```

Tunnel cards use the same `progress` MotionValue for their depth movement at `components/ui/perspective-tunnel-hero.tsx:83–89`:

```tsx
const localProgress = useTransform(progress, [start, end], [0, 1]);
const farZ = stage.isMobile ? -1200 : -1700;
const nearZ = stage.isMobile ? 350 : 500;
const z = useTransform(localProgress, [0, 1], [farZ, nearZ]);
```

## Target

In `components/sections/HeroSection.tsx`, map normal scroll progress linearly from `1.00×` to `3.00×`, using the same smoothed progress as the tunnel cards. For reduced-motion users, keep the existing tunnel's frozen state but hold the text at neutral `scale(1)` so the enlarged copy does not impair reading.

```tsx
const textTransform = useTransform(
  progress,
  (value) => `scale(${1 + value * 2})`,
);
```

Keep the existing center wrapper and classes, but choose the neutral transform when reduced motion is enabled:

```tsx
<motion.div
  style={{
    transform: reduceMotion ? "scale(1)" : textTransform,
    transformOrigin: "center",
  }}
  className="pointer-events-none flex w-full max-w-[760px] flex-col items-center text-center"
>
```

Normal-motion checkpoints: progress `0` → scale `1.00`; `0.5` → `2.00`; `1` → `3.00`. The existing spring (`stiffness: 80`, `damping: 30`, `restDelta: 0.0001`) smooths scroll input. The high final scale intentionally crops copy inside the existing sticky hero viewport, especially on mobile; do not add layout changes to prevent this.

## Repo conventions to follow

- `HeroSection.tsx:8–10` already imports `useTransform` from `framer-motion`.
- `HeroSection.tsx:119–128` is the existing pattern for deriving motion values from the existing spring and selecting reduced-motion behavior.
- `perspective-tunnel-hero.tsx:99–105` builds a full transform string with `useTransform` and applies it directly through `style.transform`; continue using this pattern rather than a `scale` shorthand.
- The reduced-motion preference is SSR-safe through `usePrefersReducedMotion()` in `HeroSection.tsx:16–53`.

## Steps

1. In `components/sections/HeroSection.tsx`, change the `textTransform` mapping from `scale(1 + value * 0.10)` to `scale(1 + value * 2)`.
2. In the existing center wrapper's `style`, select the constant string `scale(1)` when `reduceMotion` is true; otherwise use `textTransform`. Preserve the centered origin and all current classes and children.
3. Confirm normal-motion progress reaches approximately `1.00`, `2.00`, and `3.00` at progress `0`, `0.5`, and `1`; confirm reduced-motion remains at `1.00` during scroll.

## Boundaries

- Do NOT edit `components/ui/perspective-tunnel-hero.tsx`; it is the existing progress reference, not part of this change.
- Do NOT alter hero copy, spacing classes, image assets, card depth/opacity curves, header handoff, scroll duration, or center scrim.
- Do NOT scale or translate the header/navigation, partner strip, scroll cue, watermark, or wide-screen expertise rail.
- Do NOT add dependencies, timers, opacity fades, CSS transitions, new springs, or pointer-driven movement.
- Do NOT prevent the intentional copy crop at large scales; the wrapper must remain centered and clipped by the existing hero viewport.
- If the current wrapper/progress wiring has drifted since commit `131a85b`, STOP and report the mismatch instead of improvising.

## Verification

- **Mechanical**:
  - `npx tsc --noEmit --project tsconfig.json` — expect exit code 0.
  - `npx eslint components/sections/HeroSection.tsx` — expect no errors. Repository-wide lint has pre-existing errors in untouched `ContactSection.tsx` and `SmoothScroll.tsx`; do not expand scope to fix them.
  - `npx next build` — expect a successful production build.
- **Feel check**:
  - At a desktop viewport, scroll slowly through the first hero viewport and reverse direction. The text should grow in sync with the tunnel, without a second lag or jump.
  - After the existing spring settles, inspect computed transform at progress `0`, `0.5`, and `1`: expected scales are approximately `1.00`, `2.00`, and `3.00`.
  - At mobile width, confirm text remains centered. Cropping is expected and intentional as it enlarges; verify it does not cause horizontal page scrolling or block the CTA before the terminal zoom.
  - Enable `prefers-reduced-motion: reduce`, then scroll through the hero. The tunnel remains in its existing frozen arrangement and the text stays at scale `1.00` for legibility.
  - Confirm the CTA remains clickable at the start of the hero and still targets `#projects`.
- **Done when**: Normal-motion text scales from `1.00×` to `3.00×` with the tunnel, reduced-motion text stays at `1.00×`, and the expected crop is confined to the existing hero viewport.
