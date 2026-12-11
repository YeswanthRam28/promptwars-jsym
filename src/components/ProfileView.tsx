import React, { useEffect, useRef, useState } from 'react';
import { PROFILE_DATA } from '../data/projects';
import { computeProfileRowCurveOffset } from '../utils/carouselMath';
import { VhsSleeveArt } from './VhsSleeveArt';

interface ProfileViewProps {
  onCursorCaptionChange: (caption: string | null) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  onCursorCaptionChange,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [scrollY, setScrollY] = useState<number>(0);
  const [isTapePulled, setIsTapePulled] = useState<boolean>(false);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const onScroll = () => {
      setScrollY(el.scrollTop);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  // Progress from 0 (initial top state) to 1 (scrolled down where sleeve sits centered)
  const clampProgress = Math.max(0, Math.min(1, scrollY / 300));
  const sleeveScale = 0.36 + clampProgress * 0.64; // 0.36 at top -> 1.0 when scrolled
  const sleeveTopOffset = -215 + clampProgress * 240; // sits cleanly above bio at scroll 0, settles at center

  const handleSectionWheel = (e: React.WheelEvent<HTMLElement>) => {
    if (!scrollContainerRef.current) return;
    scrollContainerRef.current.scrollTop += e.deltaY;
    setScrollY(scrollContainerRef.current.scrollTop);
  };

  // Render 3 repeated cycles so scrolling feels continuous like arcmarumo.com
  const cycles = [0, 1, 2];

  return (
    <section
      aria-label="Profile"
      onWheel={handleSectionWheel}
      className="relative flex-1 w-full h-full overflow-hidden flex items-center justify-center"
    >
      {/* Scrollable Profile Stream */}
      <div
        ref={scrollContainerRef}
        className="relative z-10 w-full h-full overflow-y-auto no-scrollbar px-6 sm:px-14 pt-60 pb-48"
      >
        {cycles.map((cycleIdx) => {
          const isPrimary = cycleIdx === 0;
          return (
            <div
              key={cycleIdx}
              aria-hidden={!isPrimary}
              className="max-w-5xl mx-auto mb-36 flex flex-col items-center"
            >
              {/* Large Editorial Serif Bio */}
              <p
                className="text-[30px] sm:text-[42px] md:text-[46px] leading-[1.03] tracking-[-0.02em] text-[#f0f0f0] text-center max-w-[760px] mb-12 font-normal"
                style={{
                  fontFamily: 'var(--font-serif)',
                  textWrap: 'balance',
                }}
              >
                {PROFILE_DATA.bio}
              </p>

              {/* Two-Column [ENGAGEMENTS] & [ACHIEVEMENTS] that curve around the center VHS sleeve */}
              <div className="w-full grid grid-cols-2 gap-10 sm:gap-16 text-[11px] sm:text-[12px] tracking-[0.06em] uppercase mb-16">
                {/* Left Column: [ENGAGEMENTS] aligned to right edge */}
                <div className="flex flex-col items-end text-right">
                  <h2 className="text-[#9e9e9e] mb-3">[ENGAGEMENTS]</h2>
                  <ul className="space-y-2">
                    {PROFILE_DATA.engagements.map((item, idx) => {
                      const rowVirtualY = cycleIdx * 820 + 260 + idx * 28 - scrollY;
                      const curvePx =
                        clampProgress > 0.15
                          ? computeProfileRowCurveOffset(
                              rowVirtualY,
                              240,
                              210,
                              135 * clampProgress
                            )
                          : 0;
                      return (
                        <li
                          key={item}
                          style={{
                            transform: `translate3d(-${curvePx}px, 0, 0)`,
                            transition: 'transform 120ms linear',
                          }}
                          className="text-[#eaeaea]"
                        >
                          {item}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Right Column: [ACHIEVEMENTS] aligned to left edge */}
                <div className="flex flex-col items-start text-left">
                  <h2 className="text-[#9e9e9e] mb-3">[ACHIEVEMENTS]</h2>
                  <ul className="space-y-2">
                    {PROFILE_DATA.achievements.map((ach, idx) => {
                      const rowVirtualY = cycleIdx * 820 + 260 + idx * 28 - scrollY;
                      const curvePx =
                        clampProgress > 0.15
                          ? computeProfileRowCurveOffset(
                              rowVirtualY,
                              240,
                              220,
                              135 * clampProgress
                            )
                          : 0;
                      return (
                        <li
                          key={ach.label}
                          style={{
                            transform: `translate3d(${curvePx}px, 0, 0)`,
                            transition: 'transform 120ms linear',
                          }}
                          className="text-[#eaeaea]"
                        >
                          {ach.url ? (
                            <a
                              href={ach.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:text-white inline-flex items-center"
                            >
                              <span>{ach.label}[</span>
                              <span aria-hidden="true" className="mx-0.5">
                                ↗
                              </span>
                              <span>]</span>
                            </a>
                          ) : (
                            <span>{ach.label}</span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              {/* Lower Two-Column [HISTORY] & [SOCIALS] flanking the center VHS sleeve */}
              <div className="w-full grid grid-cols-2 gap-36 sm:gap-72 items-start text-[11px] sm:text-[12px] tracking-[0.06em] uppercase pt-6">
                {/* Left: [HISTORY] */}
                <div className="flex flex-col items-end w-full">
                  <h2 className="text-[#9e9e9e] mb-3">[HISTORY]</h2>
                  <ul className="w-full max-w-[330px] space-y-2">
                    {PROFILE_DATA.history.map((h) => (
                      <li
                        key={h.role}
                        className="flex items-center justify-between gap-2 text-[#eaeaea]"
                      >
                        <span className="shrink-0">{h.role}</span>
                        <span
                          aria-hidden="true"
                          className="flex-1 border-b border-dashed border-[#6e6e6e] h-[1px] mx-1"
                        />
                        <span className="shrink-0 tabular-nums">{h.period}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Right: [SOCIALS] */}
                <div className="flex flex-col items-start">
                  <h2 className="text-[#9e9e9e] mb-3">[SOCIALS]</h2>
                  <ul className="space-y-2">
                    {PROFILE_DATA.socials.map((soc) => (
                      <li key={soc.label}>
                        <a
                          href={soc.url}
                          target={
                            soc.url.startsWith('mailto:') ? undefined : '_blank'
                          }
                          rel="noopener noreferrer"
                          className="text-[#eaeaea] hover:text-white inline-flex items-center transition-colors"
                        >
                          <span>{soc.label}[</span>
                          <span aria-hidden="true" className="mx-0.5">
                            ↗
                          </span>
                          <span>]</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Central Floating Weathered VHS Sleeve + Pull-Out Cassette Tape */}
      <div
        style={{
          transform: `translate3d(0px, ${sleeveTopOffset}px, 0px) scale(${sleeveScale})`,
          transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="pointer-events-auto absolute z-30 flex items-center justify-center"
      >
        <div className="relative w-[265px] sm:w-[295px] aspect-[762/1150]">
          {/* Pulled-Out VHS Cassette Credits Card (slides out when clicked) */}
          <div
            aria-hidden={!isTapePulled}
            onClick={() => setIsTapePulled(false)}
            style={{
              transform: isTapePulled
                ? 'translate3d(145px, 0px, 0px) rotate(4deg)'
                : 'translate3d(0px, 0px, 0px) rotate(0deg)',
              transition: 'transform 650ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className="absolute inset-y-3 inset-x-2 z-10 bg-[#0d0d0f] border border-white/25 rounded-xs p-4 flex flex-col justify-between text-[9px] leading-[1.35] tracking-[0.04em] uppercase text-[#d8d8d8] shadow-2xl cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between border-b border-white/20 pb-1.5 mb-2">
                <span
                  className="text-[12px] normal-case"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  Home Video
                </span>
                <span className="text-[8px] px-1.5 py-0.5 bg-white text-black font-bold">
                  Now Playing
                </span>
              </div>

              <div className="mb-2">
                <div className="text-[#8e8e8e] text-[8px]">Starring</div>
                <div>{PROFILE_DATA.tapeCredits.starring}</div>
              </div>

              <div className="mb-2">
                <div className="text-[#8e8e8e] text-[8px]">Honours</div>
                <div className="text-[8px] leading-[1.3]">
                  {PROFILE_DATA.tapeCredits.honours}
                </div>
              </div>

              <div className="mt-2 py-1 px-1.5 border border-white/20 text-white text-center font-medium">
                {PROFILE_DATA.tapeCredits.availability}
              </div>
            </div>

            <div className="pt-2 border-t border-white/15 space-y-1.5">
              <div className="text-[7px] text-[#9a9a9a] leading-[1.25] normal-case">
                {PROFILE_DATA.tapeCredits.legal}
              </div>
              <div className="flex items-center justify-between text-[8px] pt-1">
                <span className="tabular-nums font-semibold">
                  {PROFILE_DATA.tapeCredits.barcode}
                </span>
                <div className="flex items-center gap-1.5 text-[7px] text-[#bdbdbd]">
                  {PROFILE_DATA.tapeCredits.specs.map((sp) => (
                    <span
                      key={sp}
                      className="px-1 border border-white/25"
                    >
                      {sp}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Front Weathered Black VHS Sleeve Button */}
          <button
            type="button"
            aria-label={`Pulls the tape out Home Video ${PROFILE_DATA.tapeDate}`}
            onClick={() => setIsTapePulled((prev) => !prev)}
            onMouseEnter={() =>
              onCursorCaptionChange(
                isTapePulled ? '[Insert tape]' : '[Pull tape]'
              )
            }
            onMouseLeave={() => onCursorCaptionChange(null)}
            style={{
              transform: isTapePulled
                ? 'translate3d(-110px, 0px, 0px) rotate(-3deg)'
                : 'translate3d(0px, 0px, 0px) rotate(0deg)',
              transition: 'transform 650ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className="relative z-20 block w-full h-full cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span className="sr-only">Pulls the tape out</span>
            <VhsSleeveArt
              slug="profile"
              year={PROFILE_DATA.tapeDate}
              weathered
            />
          </button>
        </div>
      </div>
    </section>
  );
};
