import React, { useEffect, useRef, useState } from 'react';
import { ARC_PROJECTS, ArcProject } from '../data/projects';
import {
  wrapIndex,
  getCircularOffset,
  computeVhsCardTransform,
} from '../utils/carouselMath';
import { VhsSleeveArt } from './VhsSleeveArt';

interface HomeCarouselViewProps {
  activeIndex: number;
  onChangeIndex: (nextIndex: number) => void;
  onOpenProject: (project: ArcProject) => void;
  onHoverCenterChange: (glowColor: string | null) => void;
  onCursorCaptionChange: (caption: string | null) => void;
}

export const HomeCarouselView: React.FC<HomeCarouselViewProps> = ({
  activeIndex,
  onChangeIndex,
  onOpenProject,
  onHoverCenterChange,
  onCursorCaptionChange,
}) => {
  const [isCenterHovered, setIsCenterHovered] = useState(false);
  const wheelCooldownRef = useRef<number>(0);
  const dragStartXRef = useRef<number | null>(null);
  const total = ARC_PROJECTS.length;
  const activeProject = ARC_PROJECTS[wrapIndex(activeIndex, total)];

  // Keyboard navigation: ArrowLeft, ArrowRight, Enter
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        onChangeIndex(wrapIndex(activeIndex + 1, total));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onChangeIndex(wrapIndex(activeIndex - 1, total));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        onOpenProject(activeProject);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, total, activeProject, onChangeIndex, onOpenProject]);

  // Update ambient CRT glow when hovered or active project changes
  useEffect(() => {
    if (isCenterHovered) {
      onHoverCenterChange(activeProject.glowColor);
    } else {
      onHoverCenterChange(null);
    }
  }, [isCenterHovered, activeProject, onHoverCenterChange]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const now = Date.now();
    if (now - wheelCooldownRef.current < 320) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 14) return;
    wheelCooldownRef.current = now;
    if (delta > 0) {
      onChangeIndex(wrapIndex(activeIndex + 1, total));
    } else {
      onChangeIndex(wrapIndex(activeIndex - 1, total));
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartXRef.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    if (Math.abs(dx) > 45) {
      if (dx < 0) {
        onChangeIndex(wrapIndex(activeIndex + 1, total));
      } else {
        onChangeIndex(wrapIndex(activeIndex - 1, total));
      }
    }
  };

  return (
    <section
      aria-label="Projects"
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="relative flex-1 w-full h-full flex flex-col items-center justify-between overflow-hidden"
    >
      {/* Screen-reader accessibility instructions & live region matching arcmarumo.com */}
      <p className="sr-only">
        Use the left and right arrow keys to move between projects, and Enter to
        open the one in the centre.
      </p>
      <p className="sr-only" aria-live="polite">
        {activeProject.title}, {activeProject.number}, {activeProject.year}
      </p>

      {/* Fanned 5-Card VHS Carousel Stage */}
      <div className="relative flex-1 w-full flex items-center justify-center perspective-[1400px] pt-2">
        {ARC_PROJECTS.map((project, idx) => {
          const offset = getCircularOffset(idx, activeIndex, total);
          const transform = computeVhsCardTransform(offset, isCenterHovered);
          const isCenter = offset === 0;

          return (
            <div
              key={project.id}
              style={{
                transform: `translate3d(${transform.translateX}px, ${transform.translateY}px, 0px) rotate(${transform.rotateDeg}deg) scale(${transform.scale})`,
                opacity: transform.opacity,
                filter: `brightness(${transform.brightness})`,
                zIndex: transform.zIndex,
                transition:
                  'transform 650ms cubic-bezier(0.16, 1, 0.3, 1), filter 500ms ease, opacity 500ms ease',
                pointerEvents: transform.isVisible ? 'auto' : 'none',
              }}
              className="absolute w-[250px] sm:w-[285px] md:w-[300px] aspect-[762/1150] will-change-transform"
            >
              {isCenter ? (
                <a
                  href={`/work/${project.slug}`}
                  aria-label={`Open ${project.title}, ${project.number}, ${project.year}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onCursorCaptionChange(null);
                    onOpenProject(project);
                  }}
                  onMouseEnter={() => {
                    setIsCenterHovered(true);
                    onCursorCaptionChange('[Play tape]');
                  }}
                  onMouseLeave={() => {
                    setIsCenterHovered(false);
                    onCursorCaptionChange(null);
                  }}
                  className="block w-full h-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                  <VhsSleeveArt slug={project.slug} year={project.year} />
                </a>
              ) : (
                <button
                  type="button"
                  aria-label={`Select ${project.title}`}
                  onClick={() => onChangeIndex(idx)}
                  onMouseEnter={() => onCursorCaptionChange(`[${project.title}]`)}
                  onMouseLeave={() => onCursorCaptionChange(null)}
                  className="block w-full h-full cursor-pointer text-left focus:outline-none"
                >
                  <VhsSleeveArt slug={project.slug} year={project.year} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Centered Active Project Details */}
      <div className="relative z-30 flex flex-col items-center text-center px-4 pb-1 max-w-md">
        <h1 className="text-[11px] sm:text-[12px] tracking-[0.08em] uppercase text-[#bdbdbd] mb-1.5 font-normal">
          <a
            href={`/work/${activeProject.slug}`}
            onClick={(e) => {
              e.preventDefault();
              onOpenProject(activeProject);
            }}
            className="hover:text-white transition-colors cursor-pointer"
          >
            {activeProject.title}
          </a>
        </h1>

        <div className="text-[12px] sm:text-[13px] leading-[1.35] tracking-[0.04em] uppercase text-white font-medium max-w-[330px] mb-2 min-h-[36px] flex items-center justify-center">
          {activeProject.headline}
        </div>

        <div className="text-[11px] tracking-[0.06em] uppercase text-[#a1a1a1]">
          {activeProject.servicesLine}
        </div>
      </div>
    </section>
  );
};
