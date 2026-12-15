import { useEffect, useRef } from 'react';

export function MouseEmeraldFollower() {
  const followerRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const targetRef = useRef({ x: -120, y: -120 });
  const currentRef = useRef({ x: -120, y: -120 });
  const hasPositionRef = useRef(false);

  useEffect(() => {
    const el = followerRef.current;
    if (!el || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const finePointerMedia = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');

    const isFeatureEnabled = () => finePointerMedia.matches && !reducedMotionMedia.matches;

    const stopLoop = () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    const hideFollower = () => {
      el.setAttribute('data-visible', 'false');
      hasPositionRef.current = false;
      stopLoop();
    };

    const syncEnabledState = () => {
      const enabled = isFeatureEnabled();
      el.setAttribute('data-enabled', enabled ? 'true' : 'false');
      if (!enabled) {
        hideFollower();
      }
    };

    const step = () => {
      if (!isFeatureEnabled()) {
        hideFollower();
        return;
      }

      const dx = targetRef.current.x - currentRef.current.x;
      const dy = targetRef.current.y - currentRef.current.y;

      if (Math.abs(dx) < 0.2 && Math.abs(dy) < 0.2) {
        currentRef.current.x = targetRef.current.x;
        currentRef.current.y = targetRef.current.y;
        el.style.setProperty('--mw-mx', `${currentRef.current.x.toFixed(1)}px`);
        el.style.setProperty('--mw-my', `${currentRef.current.y.toFixed(1)}px`);
        rafRef.current = null;
        return;
      }

      currentRef.current.x += dx * 0.24;
      currentRef.current.y += dy * 0.24;
      el.style.setProperty('--mw-mx', `${currentRef.current.x.toFixed(1)}px`);
      el.style.setProperty('--mw-my', `${currentRef.current.y.toFixed(1)}px`);
      rafRef.current = window.requestAnimationFrame(step);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!isFeatureEnabled()) return;
      if (event.pointerType && event.pointerType !== 'mouse') {
        hideFollower();
        return;
      }

      targetRef.current.x = event.clientX;
      targetRef.current.y = event.clientY;

      if (!hasPositionRef.current) {
        currentRef.current.x = event.clientX;
        currentRef.current.y = event.clientY;
        el.style.setProperty('--mw-mx', `${event.clientX.toFixed(1)}px`);
        el.style.setProperty('--mw-my', `${event.clientY.toFixed(1)}px`);
        hasPositionRef.current = true;
      }

      el.setAttribute('data-visible', 'true');

      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(step);
      }
    };

    const handleMouseOut = (event: MouseEvent) => {
      if (!event.relatedTarget) {
        hideFollower();
      }
    };

    const handleTouchStart = () => {
      hideFollower();
    };

    syncEnabledState();

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('mouseout', handleMouseOut);
    window.addEventListener('blur', hideFollower);
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.documentElement.addEventListener('mouseleave', hideFollower);
    finePointerMedia.addEventListener('change', syncEnabledState);
    reducedMotionMedia.addEventListener('change', syncEnabledState);

    return () => {
      stopLoop();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('mouseout', handleMouseOut);
      window.removeEventListener('blur', hideFollower);
      window.removeEventListener('touchstart', handleTouchStart);
      document.documentElement.removeEventListener('mouseleave', hideFollower);
      finePointerMedia.removeEventListener('change', syncEnabledState);
      reducedMotionMedia.removeEventListener('change', syncEnabledState);
    };
  }, []);

  return (
    <div
      ref={followerRef}
      data-testid="mouse-emerald-follower"
      data-visible="false"
      data-enabled="false"
      aria-hidden="true"
      className="mw-cursor-follower"
    />
  );
}
