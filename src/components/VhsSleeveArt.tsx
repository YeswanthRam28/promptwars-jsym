import React from 'react';
import {
  IMG_REMY_CAR,
  IMG_REFRESH_BLUE,
  IMG_RUMOR_ARTIST,
} from '../data/projects';

interface VhsSleeveArtProps {
  slug: string;
  year: string;
  className?: string;
  weathered?: boolean;
}

/**
 * Renders the top "Arc Home Video" band and bottom "VHS | Year | Reel Emblem" footer
 * plus the custom poster art for each of the 7 VHS sleeves (plus the weathered black Profile sleeve).
 */
export const VhsSleeveArt: React.FC<VhsSleeveArtProps> = ({
  slug,
  year,
  className = '',
  weathered = false,
}) => {
  // Determine theme color for header/footer stamps
  const getStampColor = () => {
    switch (slug) {
      case 'remyshoots':
        return '#e11d24';
      case 'depthfirst':
        return '#7c66dc';
      case 'makereign-academy':
        return '#7c7a52';
      case 'refresh':
        return '#1e40af';
      case 'scza':
        return '#853a1e';
      case 'rumor':
        return '#e5e0d8';
      case 'pollen':
        return '#8c8816';
      case 'profile':
      default:
        return '#d4d4d4';
    }
  };

  const stampColor = getStampColor();

  return (
    <div
      className={`relative w-full h-full bg-[#050505] overflow-hidden select-none flex flex-col justify-between p-3.5 ${className}`}
      style={{
        boxShadow:
          '0 18px 45px rgba(0, 0, 0, 0.92), inset 0 0 0 1px rgba(255, 255, 255, 0.08)',
      }}
    >
      {/* Top "Arc Home Video" Header Band */}
      <div className="relative z-20 pt-0.5">
        <div
          className="w-full h-[1px]"
          style={{ backgroundColor: stampColor, opacity: 0.85 }}
        />
        <div className="py-1.5 flex flex-col items-center justify-center leading-none">
          {/* Mini rainbow Arc mark */}
          <div className="flex items-center gap-[1px] mb-0.5">
            <div className="flex flex-col w-2.5 h-1.5 justify-between">
              <span className="block h-[1px] w-full bg-[#3b82f6]" />
              <span className="block h-[1px] w-full bg-[#22c55e]" />
              <span className="block h-[1px] w-full bg-[#eab308]" />
              <span className="block h-[1px] w-full bg-[#f97316]" />
              <span className="block h-[1px] w-full bg-[#ef4444]" />
            </div>
            <span
              className="text-[7px] font-bold tracking-tight"
              style={{ color: stampColor, fontFamily: 'var(--font-display)' }}
            >
              Arc
            </span>
          </div>
          <span
            className="text-[13px] tracking-tight font-normal"
            style={{
              color: stampColor,
              fontFamily: 'var(--font-serif)',
            }}
          >
            Home Video
          </span>
        </div>
        <div
          className="w-full h-[1px]"
          style={{ backgroundColor: stampColor, opacity: 0.85 }}
        />
      </div>

      {/* Center Artwork Slot per Project */}
      <div className="relative z-10 flex-1 flex flex-col justify-between my-2 overflow-hidden">
        {slug === 'remyshoots' && (
          <div className="w-full h-full flex flex-col justify-between items-center pt-1">
            {/* Red-bordered square photograph */}
            <div
              className="relative w-[82%] aspect-square border border-[#e11d24] overflow-hidden bg-[#140404]"
              style={{ boxShadow: '0 0 18px rgba(225,29,36,0.18)' }}
            >
              <img
                src={IMG_REMY_CAR}
                alt="RemyShoots street photography"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover contrast-125 saturate-150"
                style={{
                  filter: 'sepia(35%) hue-rotate(-35deg) saturate(240%) contrast(125%) brightness(0.85)',
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-red-950/20 pointer-events-none" />
            </div>

            {/* Giant REMY / SHOOTS Serif Stack */}
            <div
              className="w-full text-center flex flex-col items-center justify-end leading-[0.82] pb-1"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              <span className="text-[52px] font-bold tracking-[-0.04em] text-[#e11d24] uppercase">
                REMY
              </span>
              <span
                className="text-[52px] font-bold tracking-[-0.04em] uppercase text-transparent"
                style={{
                  WebkitTextStroke: '1.35px #e11d24',
                }}
              >
                SHOOTS
              </span>
            </div>
          </div>
        )}

        {slug === 'depthfirst' && (
          <div
            className="w-full h-full flex flex-col items-center justify-between leading-[0.78] text-center select-none overflow-hidden py-7"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            <div
              className="text-[96px] font-semibold uppercase tracking-[-0.06em] scale-x-[0.68] scale-y-[1.65] origin-center whitespace-nowrap"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 25% 35%, #2e1fd6 0%, #2e1fd6 28%, #8b75f2 29%, #8b75f2 58%, #2416b5 59%, #2416b5 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              DEPTH
            </div>
            <div
              className="text-[96px] font-semibold uppercase tracking-[-0.06em] scale-x-[0.72] scale-y-[1.65] origin-center whitespace-nowrap"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 65% 45%, #8b75f2 0%, #8b75f2 32%, #291ad4 33%, #291ad4 66%, #8b75f2 67%, #8b75f2 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              FIRST
            </div>
          </div>
        )}

        {slug === 'makereign-academy' && (
          <div
            className="w-full h-full flex flex-col items-center justify-between py-1 text-[#72704a]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {/* Top arched MAKEREIGN */}
            <div className="w-full flex items-start justify-between px-1 leading-none">
              <span className="text-[74px] font-normal leading-[0.75] scale-y-125">
                M
              </span>
              <span className="text-[24px] tracking-[0.04em] uppercase mt-1 font-medium">
                AKEREIG
              </span>
              <span className="text-[74px] font-normal leading-[0.75] scale-y-125">
                N
              </span>
            </div>

            {/* Central Dot-Matrix Silhouette Frame */}
            <div className="relative w-[68%] aspect-square border border-[#72704a]/45 bg-[#080806] overflow-hidden flex items-center justify-center">
              <div
                className="absolute inset-0 opacity-75"
                style={{
                  backgroundImage:
                    'radial-gradient(#72704a 1.1px, transparent 1.1px)',
                  backgroundSize: '4px 4px',
                }}
              />
              <div
                className="relative w-3/4 h-3/4 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle at 60% 42%, rgba(145, 142, 92, 0.55) 0%, rgba(70, 68, 42, 0.25) 48%, rgba(5, 5, 5, 0.92) 76%)',
                }}
              />
            </div>

            {/* Bottom arched ACADEMY */}
            <div className="w-full flex items-end justify-between px-1 leading-none">
              <span className="text-[74px] font-normal leading-[0.75] scale-y-125">
                A
              </span>
              <span className="text-[25px] tracking-[0.04em] uppercase mb-1 font-medium">
                CADEM
              </span>
              <span className="text-[74px] font-normal leading-[0.75] scale-y-125">
                Y
              </span>
            </div>
          </div>
        )}

        {slug === 'refresh' && (
          <div className="w-full h-full grid grid-cols-12 gap-1.5 pt-1 pb-1">
            {/* Left vertical REFRESH serif */}
            <div className="col-span-4 relative flex items-center justify-center overflow-hidden">
              <span
                className="text-[64px] font-bold uppercase tracking-[-0.03em] text-[#1138f7] whitespace-nowrap -rotate-90 select-none"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                REFRESH
              </span>
            </div>
            {/* Right electric-blue studio photograph */}
            <div className="col-span-8 relative h-full overflow-hidden bg-[#030b38] border border-[#1138f7]/40">
              <img
                src={IMG_REFRESH_BLUE}
                alt="Refresh studio overhead"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                style={{
                  filter: 'contrast(135%) saturate(180%) brightness(0.92)',
                }}
              />
              <div className="absolute inset-0 bg-[#0d2ae8]/25 mix-blend-color pointer-events-none" />
            </div>
          </div>
        )}

        {slug === 'scza' && (
          <div
            className="w-full h-full flex flex-col items-center justify-start pt-3 text-center relative overflow-hidden"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            <div className="text-[#78341a] leading-[0.84] tracking-[-0.03em] uppercase font-semibold">
              <div className="text-[48px]">STARTUP</div>
              <div className="text-[48px]">CLUB</div>
              <div className="text-[48px]">ZA</div>
            </div>
            {/* Subtle topographic mountain wave lines in lower half */}
            <svg
              viewBox="0 0 200 100"
              className="w-full h-24 mt-auto opacity-30 stroke-[#78341a] fill-none"
            >
              <path
                d="M0 70 Q 45 35, 95 60 T 200 45"
                strokeWidth="1"
              />
              <path
                d="M0 80 Q 55 48, 105 70 T 200 58"
                strokeWidth="1"
              />
              <path
                d="M0 90 Q 65 60, 115 80 T 200 70"
                strokeWidth="1"
              />
            </svg>
          </div>
        )}

        {slug === 'rumor' && (
          <div className="w-full h-full relative flex flex-col justify-between overflow-hidden">
            {/* Top RUM / OR serif typography */}
            <div
              className="relative z-20 text-[#e5ded4] leading-[0.78] uppercase tracking-[-0.04em] pt-1"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              <div className="text-[68px] font-semibold text-left">RUM</div>
              <div className="text-[68px] font-semibold text-right pr-1">
                OR
              </div>
            </div>

            {/* Bottom stark B&W performer portrait */}
            <div className="absolute inset-x-0 bottom-[-8px] top-[24%] z-10 overflow-hidden pointer-events-none">
              <img
                src={IMG_RUMOR_ARTIST}
                alt="Rumor performer portrait"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top grayscale contrast-150 brightness-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
            </div>
          </div>
        )}

        {slug === 'pollen' && (
          <div
            className="w-full h-full relative flex flex-col items-center justify-between py-2 overflow-hidden text-[#7b7714]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {/* Top rotated POL */}
            <div className="rotate-90 flex items-center text-[56px] font-semibold tracking-[-0.04em] leading-none mt-5">
              <span>P</span>
              <span className="relative inline-flex items-center justify-center mx-0.5">
                O
                <span className="absolute text-[20px] font-normal">*</span>
              </span>
              <span>L</span>
            </div>

            {/* Middle horizontal olive tape band */}
            <div
              className="w-[120%] -mx-4 h-16 bg-[#59560c]/65 border-y border-[#8c8816]/40 backdrop-blur-[1px] shadow-inner"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 45% 50%, rgba(163, 158, 24, 0.35), rgba(35, 34, 6, 0.75))',
              }}
            />

            {/* Bottom rotated LEN */}
            <div className="rotate-90 text-[56px] font-semibold tracking-[-0.04em] leading-none mb-5">
              LEN
            </div>
          </div>
        )}

        {slug === 'profile' && (
          <div className="w-full h-full relative flex flex-col justify-between p-2">
            {/* Small worn silver sticker tag near top-right */}
            <div className="ml-auto mt-3 mr-3 w-7 h-3.5 bg-neutral-700/60 border border-neutral-400/40 rounded-[1px] flex items-center justify-center">
              <span className="text-[6px] text-neutral-300 tracking-tighter">
                ARC-97
              </span>
            </div>
            {/* Distressed diagonal scratch textures */}
            <svg
              viewBox="0 0 200 300"
              className="absolute inset-0 w-full h-full opacity-35 pointer-events-none stroke-neutral-400 fill-none"
            >
              <path d="M22 40 L95 140" strokeWidth="0.4" />
              <path d="M140 70 L65 210" strokeWidth="0.35" />
              <path d="M40 220 L165 160" strokeWidth="0.3" />
              <path d="M15 180 L85 260" strokeWidth="0.4" />
            </svg>
          </div>
        )}
      </div>

      {/* Bottom "VHS | Year | Reel Emblem" Footer */}
      <div className="relative z-20 flex items-center justify-between pt-1">
        {/* Left [VHS] Box Stamp */}
        <div
          className="px-1 py-[1px] border text-[10px] font-bold tracking-tighter leading-none"
          style={{
            borderColor: stampColor,
            color: stampColor,
            fontFamily: 'var(--font-serif)',
          }}
        >
          VHS
        </div>

        {/* Center Year / Date */}
        <span
          className="text-[10px] tracking-tight"
          style={{
            color: stampColor,
            fontFamily: 'var(--font-serif)',
          }}
        >
          {year}
        </span>

        {/* Right Elliptical Film Reel Emblem */}
        <div
          className="w-7 h-3.5 rounded-full border flex items-center justify-center relative"
          style={{ borderColor: stampColor }}
        >
          <div
            className="w-4 h-2.5 rounded-full border flex items-center justify-around px-0.5"
            style={{ borderColor: stampColor }}
          >
            <span
              className="w-1 h-1 rounded-full"
              style={{ backgroundColor: stampColor }}
            />
            <span
              className="w-1 h-1 rounded-full"
              style={{ backgroundColor: stampColor }}
            />
          </div>
        </div>
      </div>

      {/* Distressed VHS Cardboard Edge Wear Overlay */}
      <div
        className={`pointer-events-none absolute inset-0 z-30 ${
          weathered ? 'opacity-90' : 'opacity-45'
        }`}
        style={{
          boxShadow: weathered
            ? 'inset 0 0 0 1.5px rgba(215, 212, 200, 0.55), inset 0 0 16px rgba(180, 175, 165, 0.25)'
            : 'inset 0 0 0 1px rgba(255, 255, 255, 0.14)',
          backgroundImage: weathered
            ? 'radial-gradient(circle at 2% 15%, rgba(255,255,255,0.45) 0%, transparent 4%), radial-gradient(circle at 98% 42%, rgba(255,255,255,0.4) 0%, transparent 5%), radial-gradient(circle at 4% 82%, rgba(255,255,255,0.45) 0%, transparent 5%), radial-gradient(circle at 96% 91%, rgba(255,255,255,0.45) 0%, transparent 6%)'
            : 'none',
        }}
      />
    </div>
  );
};
