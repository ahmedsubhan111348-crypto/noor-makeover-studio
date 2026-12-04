import { useEffect, useRef, useState } from 'react';

/**
 * Desktop-only subtle rose-blush ambient cursor follower for light luxury surfaces.
 * Automatically disabled on touch devices and when prefers-reduced-motion is active.
 */
export function LuxuryCursor() {
  const glowRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduced) return;

    setEnabled(true);

    let targetX = -200;
    let targetY = -200;
    let currentX = -200;
    let currentY = -200;
    let hoveringInteractive = false;
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      const el = e.target as HTMLElement | null;
      hoveringInteractive = Boolean(
        el?.closest('a, button, input, select, textarea, [role="button"]'),
      );
    };

    const onLeave = () => {
      targetX = -200;
      targetY = -200;
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.14;
      currentY += (targetY - currentY) * 0.14;

      if (glowRef.current) {
        const scale = hoveringInteractive ? 1.35 : 1;
        glowRef.current.style.transform = `translate3d(${currentX - 150}px, ${currentY - 150}px, 0) scale(${scale})`;
      }
      if (dotRef.current) {
        const dotScale = hoveringInteractive ? 2 : 1;
        dotRef.current.style.transform = `translate3d(${targetX - 3.5}px, ${targetY - 3.5}px, 0) scale(${dotScale})`;
        dotRef.current.style.opacity =
          targetX < 0 ? '0' : hoveringInteractive ? '0.45' : '0.75';
      }

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-30 h-[300px] w-[300px] rounded-full opacity-25 will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(245,162,188,0.55) 0%, rgba(232,62,117,0.16) 40%, rgba(241,107,85,0.08) 62%, transparent 74%)',
        }}
      />
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[90] h-[7px] w-[7px] rounded-full bg-gradient-to-tr from-[#E83E75] to-[#F16B55] will-change-transform opacity-0 transition-opacity duration-200"
      />
    </>
  );
}
