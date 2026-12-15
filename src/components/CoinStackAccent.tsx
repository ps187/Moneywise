import { useEffect, useRef, useState } from 'react';

export function CoinStackAccent() {
  const [bounceCount, setBounceCount] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const triggerAnimation = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    setBounceCount((c) => c + 1);
    setIsAnimating(true);
    timerRef.current = window.setTimeout(() => {
      setIsAnimating(false);
      timerRef.current = null;
    }, 520);
  };

  return (
    <button
      type="button"
      onClick={triggerAnimation}
      data-testid="decorative-coins-btn"
      data-animating={isAnimating ? 'true' : 'false'}
      aria-label="Decorative coin stack — tap for a gentle bounce"
      title="Tap coins"
      className="group relative inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-emerald-200/80 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/45 text-emerald-700 dark:text-emerald-300 shadow-2xs transition-all duration-200 hover:border-emerald-400 dark:hover:border-emerald-500 hover:bg-emerald-100/75 dark:hover:bg-emerald-950/75 hover:shadow-xs md:hover:-translate-y-0.5 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
    >
      <svg
        key={bounceCount}
        viewBox="0 0 36 36"
        className="h-7 w-7 overflow-visible"
        aria-hidden="true"
      >
        {/* Subtle emerald sparkle dots that pop gently when clicked or peek on hover */}
        <g
          className={
            isAnimating
              ? 'coin-sparkle-pop opacity-100'
              : 'opacity-0 transition-opacity duration-200 group-hover:opacity-85'
          }
        >
          <path
            d="M29.5 6.5 L30.2 8.2 L32 8.9 L30.2 9.6 L29.5 11.3 L28.8 9.6 L27 8.9 L28.8 8.2 Z"
            className="fill-emerald-600 dark:fill-emerald-400"
          />
          <circle
            cx="7"
            cy="10"
            r="1.1"
            className="fill-emerald-500 dark:fill-emerald-300"
          />
        </g>

        {/* Bottom coin */}
        <g className={isAnimating ? 'coin-layer-bottom' : ''}>
          <ellipse
            cx="18"
            cy="26.5"
            rx="10"
            ry="3.6"
            className="fill-amber-200 dark:fill-amber-700/70 stroke-amber-700/75 dark:stroke-amber-400/80"
            strokeWidth="1.25"
          />
          <path
            d="M8 24.2 V26.5 C8 28.5 12.5 30.1 18 30.1 C23.5 30.1 28 28.5 28 26.5 V24.2"
            fill="none"
            className="stroke-amber-700/75 dark:stroke-amber-400/80"
            strokeWidth="1.25"
          />
        </g>

        {/* Middle coin */}
        <g className={isAnimating ? 'coin-layer-mid' : ''}>
          <ellipse
            cx="18"
            cy="21.5"
            rx="10"
            ry="3.6"
            className="fill-amber-100 dark:fill-amber-800/75 stroke-amber-700/75 dark:stroke-amber-400/85"
            strokeWidth="1.25"
          />
          <path
            d="M8 19.2 V21.5 C8 23.5 12.5 25.1 18 25.1 C23.5 25.1 28 23.5 28 21.5 V19.2"
            fill="none"
            className="stroke-amber-700/75 dark:stroke-amber-400/85"
            strokeWidth="1.25"
          />
        </g>

        {/* Top coin with subtle emerald ring & ₹ mark */}
        <g
          className={
            isAnimating
              ? 'coin-layer-top'
              : '[transform-box:fill-box] origin-center transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:-rotate-3'
          }
        >
          <ellipse
            cx="18"
            cy="15.2"
            rx="10"
            ry="4.2"
            className="fill-amber-50 dark:fill-amber-900/90 stroke-emerald-700 dark:stroke-emerald-400"
            strokeWidth="1.4"
          />
          <ellipse
            cx="18"
            cy="15.2"
            rx="7.3"
            ry="2.6"
            fill="none"
            className="stroke-amber-500/60 dark:stroke-amber-400/50"
            strokeWidth="0.9"
          />
          <text
            x="18"
            y="16.9"
            textAnchor="middle"
            fontSize="6.5"
            className="fill-emerald-800 dark:fill-emerald-300 font-sans font-bold"
          >
            ₹
          </text>
        </g>
      </svg>
    </button>
  );
}
