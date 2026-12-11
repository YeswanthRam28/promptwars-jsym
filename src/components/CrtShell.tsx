import React, { useEffect, useState } from 'react';
import {
  formatSessionTimer,
  formatSastClock,
  detectSourceOs,
} from '../utils/carouselMath';

export type ActiveRoute =
  | { page: 'home' }
  | { page: 'profile' }
  | { page: 'news-watch' }
  | { page: 'desk' }
  | { page: 'work'; slug: string };

interface CrtShellProps {
  route: ActiveRoute;
  onNavigate: (nextRoute: ActiveRoute, withVhsFlash?: boolean) => void;
  isLoading: boolean;
  displayYear: number;
  ambientGlowColor: string | null;
  vhsBlueFlash: boolean;
  cursorCaption: string | null;
  children: React.ReactNode;
}

export const CrtShell: React.FC<CrtShellProps> = ({
  route,
  onNavigate,
  isLoading,
  displayYear,
  ambientGlowColor,
  vhsBlueFlash,
  cursorCaption,
  children,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [sastTime, setSastTime] = useState<string>(() =>
    formatSastClock(new Date())
  );
  const [isBwMode, setIsBwMode] = useState<boolean>(false);
  const [sourceOs, setSourceOs] = useState<string>('LINUX');
  const [mousePos, setMousePos] = useState<{ x: number; y: number }>({
    x: -100,
    y: -100,
  });

  useEffect(() => {
    if (typeof navigator !== 'undefined') {
      setSourceOs(detectSourceOs(navigator.userAgent));
    }
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setSastTime(formatSastClock(new Date()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    setMousePos({ x: e.clientX, y: e.clientY });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className={`relative w-screen h-screen bg-black p-3 sm:p-5 md:p-6 flex items-center justify-center overflow-hidden ${
        isBwMode ? 'grayscale contrast-125' : ''
      }`}
    >
      {/* Inner Curved CRT Glass Screen */}
      <main
        className="relative w-full h-full rounded-[38px] md:rounded-[52px] bg-[#141416] overflow-hidden crt-bezel-shadow flex flex-col justify-between"
        style={{
          boxShadow:
            'inset 0 0 75px rgba(0,0,0,0.96), inset 0 10px 28px rgba(255,255,255,0.09), inset 0 0 0 2px rgba(255,255,255,0.07), 0 0 0 4px #08080a',
        }}
      >
        {/* Ambient Project Color Glow behind the CRT glass */}
        <div
          className="pointer-events-none absolute inset-0 transition-all duration-700 ease-out z-0"
          style={{
            background: ambientGlowColor
              ? `radial-gradient(65% 60% at 50% 48%, ${ambientGlowColor} 0%, rgba(16, 16, 18, 0.75) 68%, rgba(5, 5, 7, 0.96) 100%)`
              : 'radial-gradient(65% 60% at 50% 48%, rgba(42, 42, 46, 0.32) 0%, rgba(16, 16, 18, 0.85) 68%, rgba(6, 6, 8, 0.98) 100%)',
          }}
        />

        {/* VHS Blue Screen Transition Overlay when inserting/switching tape */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-30 transition-opacity duration-300 ${
            vhsBlueFlash ? 'opacity-95' : 'opacity-0'
          }`}
          style={{
            background:
              'radial-gradient(85% 80% at 50% 50%, #1d39c4 0%, #12248a 72%, #050a2e 100%)',
          }}
        >
          {/* Subtle VHS tracking horizontal scan bar during blue flash */}
          <div className="w-full h-8 bg-white/10 blur-sm animate-pulse mt-24" />
        </div>

        {/* TOP HUD BAR (Hidden while initial 0-100 loading screen is active) */}
        <header
          className={`relative z-40 px-7 sm:px-11 pt-6 sm:pt-8 flex items-start justify-between text-[11px] sm:text-[12px] tracking-[0.06em] uppercase transition-opacity duration-500 ${
            isLoading ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          {/* Left Zone: HOME + Session Timer */}
          <div className="flex items-center gap-12 sm:gap-24 shrink-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ page: 'home' }, false);
              }}
              className="flex items-center gap-1.5 text-[#d4d4d4] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {route.page === 'home' && (
                <span
                  aria-hidden="true"
                  className="inline-block w-2 h-2.5 bg-[#d4d4d4] opacity-85"
                />
              )}
              <span>HOME</span>
            </a>

            <span className="text-[#c8c8c8] tabular-nums whitespace-nowrap shrink-0">
              {formatSessionTimer(elapsedSeconds)}
            </span>
          </div>

          {/* Center Zone: Rainbow Arc Logo + YEAR 2026 */}
          <a
            href="/"
            aria-label={`Arc — home Year ${displayYear}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ page: 'home' }, false);
            }}
            className="flex flex-col items-center group cursor-pointer shrink-0 -mt-1"
          >
            <div className="flex items-center">
              {/* 5 Horizontal Rainbow Stripes */}
              <div className="flex flex-col w-9 sm:w-11 h-5 sm:h-6 justify-between -mr-1.5 skew-x-[-10deg]">
                <span className="block h-[22%] w-full bg-[#3b82b6]" />
                <span className="block h-[22%] w-full bg-[#489e64]" />
                <span className="block h-[22%] w-full bg-[#d6b738]" />
                <span className="block h-[22%] w-full bg-[#df762b]" />
                <span className="block h-[22%] w-full bg-[#d93829]" />
              </div>
              <span
                className="text-[24px] sm:text-[27px] font-extrabold tracking-[-0.04em] text-[#ececec] leading-none normal-case"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Arc
              </span>
            </div>
            <div className="w-full h-[1px] bg-[#a3a3a3]/60 mt-1 mb-1" />
            <div className="w-full flex items-center justify-between text-[9px] tracking-[0.06em] text-[#b8b8b8] tabular-nums">
              <span>YEAR</span>
              <span>{displayYear}</span>
            </div>
          </a>

          {/* Right Zone: Navigation Links (PROFILE, NEWS WATCH, CONTACT) */}
          <nav
            aria-label="Primary"
            className="flex items-center gap-6 sm:gap-10 text-[#d4d4d4] shrink-0"
          >
            <a
              href="/profile"
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ page: 'profile' }, false);
              }}
              className={`flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                route.page === 'profile'
                  ? 'underline underline-offset-4 text-white'
                  : ''
              }`}
            >
              {route.page === 'profile' && (
                <span
                  aria-hidden="true"
                  className="inline-block w-2 h-2.5 bg-[#d4d4d4] opacity-85"
                />
              )}
              <span>PROFILE</span>
            </a>

            <a
              href="/news-watch"
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ page: 'news-watch' }, false);
              }}
              className={`flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                route.page === 'news-watch'
                  ? 'underline underline-offset-4 text-white'
                  : ''
              }`}
            >
              {route.page === 'news-watch' && (
                <span
                  aria-hidden="true"
                  className="inline-block w-2 h-2.5 bg-[#d4d4d4] opacity-85"
                />
              )}
              <span>NEWS WATCH</span>
            </a>

            <a
              href="/desk"
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ page: 'desk' }, false);
              }}
              className={`flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                route.page === 'desk'
                  ? 'underline underline-offset-4 text-white'
                  : ''
              }`}
            >
              {route.page === 'desk' && (
                <span
                  aria-hidden="true"
                  className="inline-block w-2 h-2.5 bg-[#d4d4d4] opacity-85"
                />
              )}
              <span>DESK</span>
            </a>

            <a
              href="mailto:hello@arcmarumo.com"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              CONTACT
            </a>
          </nav>
        </header>

        {/* MAIN VIEWPORT CONTENT */}
        <div className="relative z-20 flex-1 w-full overflow-hidden flex flex-col">
          {children}
        </div>

        {/* BOTTOM HUD BAR (Hidden while initial loading bar is active) */}
        <footer
          className={`relative z-40 px-7 sm:px-11 pb-6 sm:pb-7 flex items-center justify-between text-[11px] sm:text-[12px] tracking-[0.06em] uppercase text-[#b8b8b8] transition-opacity duration-500 ${
            isLoading ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          {/* Left: SAST Clock + B&W Switch */}
          <div className="flex items-center gap-10 sm:gap-20 shrink-0">
            <span className="tabular-nums whitespace-nowrap">{sastTime}</span>

            <button
              type="button"
              role="switch"
              aria-checked={isBwMode}
              onClick={() => setIsBwMode((prev) => !prev)}
              className="hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              B&amp;W{' '}
              <span aria-hidden="true">[{isBwMode ? 'ON' : 'OFF'}]</span>
            </button>
          </div>

          {/* Right: SOURCE: LINUX + EMAIL */}
          <div className="flex items-center gap-10 sm:gap-20 shrink-0">
            <span className="whitespace-nowrap">
              SOURCE: { isLoading ? '—' : sourceOs }
            </span>

            <a
              href="mailto:hello@arcmarumo.com"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              EMAIL
            </a>
          </div>
        </footer>

        {/* CRT Phosphor Scanlines & Curved Glass Reflection Overlays */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-50 crt-scanlines opacity-75"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-50 crt-glare"
        />
      </main>

      {/* Floating Cursor Caption ([Play tape], [Focus], [Pull tape], etc.) */}
      {cursorCaption && !isLoading && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 px-2 py-0.5 text-[11px] tracking-[0.08em] uppercase text-white bg-black/75 border border-white/20 backdrop-blur-xs transition-opacity duration-150"
          style={{
            left: `${mousePos.x + 16}px`,
            top: `${mousePos.y + 16}px`,
          }}
        >
          {cursorCaption}
        </div>
      )}
    </div>
  );
};
