import React, { useEffect, useRef, useState } from 'react';
import { ARC_PROJECTS, ArcProject, ProjectShot } from '../data/projects';
import { VhsSleeveArt } from './VhsSleeveArt';
import { TickProgressBar } from './TickProgressBar';

interface WorkCaseStudyViewProps {
  project: ArcProject;
  onSelectProject: (nextProject: ArcProject) => void;
  onCursorCaptionChange: (caption: string | null) => void;
}

export const WorkCaseStudyView: React.FC<WorkCaseStudyViewProps> = ({
  project,
  onSelectProject,
  onCursorCaptionChange,
}) => {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [scrollPercent, setScrollPercent] = useState<number>(12);
  const [zoomedShot, setZoomedShot] = useState<ProjectShot | null>(null);
  const [nextTapeHovered, setNextTapeHovered] = useState<boolean>(false);

  const nextProject =
    ARC_PROJECTS.find((p) => p.slug === project.nextSlug) || ARC_PROJECTS[0];

  // Reset horizontal scroll position when switching projects
  useEffect(() => {
    if (scrollerRef.current) {
      scrollerRef.current.scrollLeft = 0;
      setScrollPercent(12);
    }
    setZoomedShot(null);
  }, [project.slug]);

  // Keyboard support: Escape closes zoomed modal; Left/Right arrows scroll horizontally
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && zoomedShot) {
        setZoomedShot(null);
        return;
      }
      if (!scrollerRef.current) return;
      if (e.key === 'ArrowRight') {
        scrollerRef.current.scrollBy({ left: 340, behavior: 'smooth' });
      } else if (e.key === 'ArrowLeft') {
        scrollerRef.current.scrollBy({ left: -340, behavior: 'smooth' });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [zoomedShot]);

  const updateScrollProgress = () => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) {
      setScrollPercent(100);
      return;
    }
    const raw = (el.scrollLeft / maxScroll) * 88 + 12;
    setScrollPercent(Math.max(12, Math.min(100, Math.round(raw))));
  };

  // Convert vertical wheel scrolling into smooth horizontal timeline playback
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!scrollerRef.current || zoomedShot) return;
    const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    scrollerRef.current.scrollLeft += delta * 1.15;
    updateScrollProgress();
  };

  // Interleave project chapters and shots so the horizontal tape flows like arcmarumo.com
  const timelineBlocks: Array<
    | { type: 'shot'; shot: ProjectShot }
    | {
        type: 'chapter';
        tag: string;
        title: string;
        paragraphs: string[];
      }
  > = [];

  const maxLen = Math.max(project.chapters.length, project.shots.length);
  for (let i = 0; i < maxLen; i++) {
    if (project.shots[i]) {
      timelineBlocks.push({ type: 'shot', shot: project.shots[i] });
    }
    if (project.chapters[i]) {
      timelineBlocks.push({
        type: 'chapter',
        tag: project.chapters[i].tag,
        title: project.chapters[i].title,
        paragraphs: project.chapters[i].paragraphs,
      });
    }
  }

  return (
    <div
      onWheel={handleWheel}
      className="relative flex-1 w-full h-full flex flex-col justify-between overflow-hidden"
    >
      {/* Horizontal Tape Scroller */}
      <div
        ref={scrollerRef}
        onScroll={updateScrollProgress}
        className="flex-1 w-full overflow-x-auto overflow-y-hidden no-scrollbar flex items-center px-7 sm:px-11 gap-16 sm:gap-24"
      >
        {/* PANEL 1: Case Study Intro (Metadata Left + Serif Headline & Lead Right) */}
        <section
          aria-label={project.title}
          className="shrink-0 w-[85vw] max-w-[1160px] h-[72%] grid grid-cols-12 gap-8 items-center"
        >
          {/* Left Metadata Column */}
          <dl className="col-span-4 flex flex-col gap-5 text-[11px] sm:text-[12px] tracking-[0.06em] uppercase">
            <div>
              <dt className="text-[#8e8e8e] mb-1">[CLIENT]</dt>
              <dd className="text-[#ededed]">{project.meta.client}</dd>
            </div>
            <div>
              <dt className="text-[#8e8e8e] mb-1">[YEAR]</dt>
              <dd className="text-[#ededed] tabular-nums">{project.meta.year}</dd>
            </div>
            <div>
              <dt className="text-[#8e8e8e] mb-1">[SERVICES]</dt>
              {project.meta.services.map((srv) => (
                <dd key={srv} className="text-[#ededed]">
                  {srv}
                </dd>
              ))}
            </div>
            {project.meta.results && project.meta.results.length > 0 && (
              <div>
                <dt className="text-[#8e8e8e] mb-1">[RESULTS]</dt>
                {project.meta.results.map((res) => (
                  <dd key={res} className="text-[#ededed]">
                    {res}
                  </dd>
                ))}
              </div>
            )}
          </dl>

          {/* Right Serif Title + Monospace Lead + Visit Live Site */}
          <div className="col-span-8 flex flex-col items-start justify-center pr-6">
            <h1
              className="text-[36px] sm:text-[48px] md:text-[54px] leading-[0.98] tracking-[-0.02em] text-[#f2f2f2] font-normal mb-6"
              style={{
                fontFamily: 'var(--font-serif)',
                textWrap: 'balance',
              }}
            >
              {project.headline}
            </h1>

            <p className="text-[12px] sm:text-[13px] leading-[1.6] tracking-[0.04em] uppercase text-[#c7c7c7] max-w-[580px] mb-7">
              {project.lead}
            </p>

            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center text-[12px] tracking-[0.06em] uppercase text-white hover:text-[#d4d4d4] transition-colors border-b border-white/40 pb-0.5"
              >
                <span>VISIT LIVE SITE[</span>
                <span aria-hidden="true" className="mx-0.5">
                  ↗
                </span>
                <span>]</span>
              </a>
            )}
          </div>
        </section>

        {/* INTERLEAVED MEDIA SHOTS & EDITORIAL CHAPTERS */}
        {timelineBlocks.map((block, index) => {
          if (block.type === 'shot') {
            const { shot } = block;
            return (
              <button
                key={shot.id}
                type="button"
                aria-label={`Zoom into ${shot.title}`}
                onClick={() => {
                  onCursorCaptionChange(null);
                  setZoomedShot(shot);
                }}
                onMouseEnter={() => onCursorCaptionChange('[Focus]')}
                onMouseLeave={() => onCursorCaptionChange(null)}
                className="group relative shrink-0 h-[66%] aspect-[16/10] bg-[#1a1a1d] border border-white/10 overflow-hidden cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <img
                  src={shot.imageUrl}
                  alt={shot.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/15 pointer-events-none" />
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[10px] tracking-[0.06em] uppercase text-[#d8d8d8]">
                  <span>{shot.title}</span>
                  <span className="text-white/75 group-hover:text-white">
                    [FOCUS]
                  </span>
                </div>
              </button>
            );
          }

          return (
            <section
              key={`${block.tag}-${index}`}
              aria-label={block.tag.replace(/[\[\]]/g, '')}
              className="shrink-0 w-[390px] sm:w-[440px] flex flex-col justify-center"
            >
              <p className="text-[11px] sm:text-[12px] tracking-[0.06em] uppercase text-[#a3a3a3] mb-5">
                {block.tag.toUpperCase()}
              </p>

              <h2
                className="text-[32px] sm:text-[38px] leading-[0.98] tracking-[-0.02em] text-[#f2f2f2] font-normal mb-5"
                style={{
                  fontFamily: 'var(--font-serif)',
                  textWrap: 'balance',
                }}
              >
                {block.title}
              </h2>

              <div className="space-y-4">
                {block.paragraphs.map((pText, pIdx) => (
                  <p
                    key={pIdx}
                    className="text-[11px] sm:text-[12px] leading-[1.55] tracking-[0.04em] uppercase text-[#c4c4c4]"
                  >
                    {pText}
                  </p>
                ))}
              </div>
            </section>
          );
        })}

        {/* FINAL PANEL: [Next tape] Interactive VHS Sleeve */}
        <section
          aria-label="Next project"
          className="shrink-0 pr-16 flex flex-col items-center justify-center"
        >
          <p className="text-[11px] sm:text-[12px] tracking-[0.06em] uppercase text-[#c8c8c8] mb-4 flex items-center gap-2">
            <span className="text-[#8e8e8e]">[NEXT TAPE]</span>
            <span>{nextProject.title}</span>
          </p>

          <a
            href={`/work/${nextProject.slug}`}
            aria-label={`Next: ${nextProject.title}`}
            onClick={(e) => {
              e.preventDefault();
              onCursorCaptionChange(null);
              onSelectProject(nextProject);
            }}
            onMouseEnter={() => {
              setNextTapeHovered(true);
              onCursorCaptionChange('[Play tape]');
            }}
            onMouseLeave={() => {
              setNextTapeHovered(false);
              onCursorCaptionChange(null);
            }}
            className="relative w-[220px] sm:w-[245px] aspect-[762/1150] cursor-pointer group"
          >
            {/* Inner black VHS cassette that peeks out of the top when hovered */}
            <div
              aria-hidden="true"
              className={`absolute inset-x-3 top-0 h-[92%] bg-[#0c0c0e] border border-white/15 rounded-t-xs transition-transform duration-500 ease-out flex flex-col items-center justify-start pt-3 ${
                nextTapeHovered ? '-translate-y-8' : 'translate-y-0'
              }`}
            >
              <div className="w-3/4 h-4 bg-[#e5e5e5] text-black text-[8px] font-bold tracking-wider uppercase flex items-center justify-center">
                {nextProject.title} · VHS
              </div>
            </div>

            {/* Front VHS Sleeve */}
            <div className="relative z-10 w-full h-full transition-transform duration-500 group-hover:scale-[1.02]">
              <VhsSleeveArt
                slug={nextProject.slug}
                year={nextProject.year}
                weathered
              />
            </div>
          </a>
        </section>
      </div>

      {/* Bottom Horizontal Tick/Dash Timeline Progress Bar */}
      <div className="px-7 sm:px-11 pb-4 pt-2">
        <TickProgressBar
          progressPercent={scrollPercent}
          totalTicks={116}
          showLabels={false}
        />
      </div>

      {/* Fullscreen CRT Lightbox Zoom Modal when a project shot is clicked */}
      {zoomedShot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomedShot.title}
          onClick={() => setZoomedShot(null)}
          className="absolute inset-0 z-50 bg-black/92 backdrop-blur-xs flex flex-col items-center justify-center p-8 cursor-pointer"
        >
          <div className="relative max-w-4xl w-full max-h-[78%] border border-white/20 bg-[#0b0b0d] overflow-hidden shadow-2xl">
            <img
              src={zoomedShot.imageUrl}
              alt={zoomedShot.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="mt-4 flex items-center justify-between w-full max-w-4xl text-[11px] tracking-[0.06em] uppercase text-[#d4d4d4]">
            <span>
              {zoomedShot.title} — {zoomedShot.caption}
            </span>
            <button
              type="button"
              onClick={() => setZoomedShot(null)}
              className="text-white hover:underline cursor-pointer"
            >
              [CLOSE ESC]
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
