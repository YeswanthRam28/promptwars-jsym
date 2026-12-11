import React, { useEffect, useRef, useState } from 'react';
import {
  ARC_PROJECTS,
  ArcProject,
  NEWS_WATCH_TICKER,
} from '../data/projects';

interface NewsWatchViewProps {
  onOpenProject: (project: ArcProject) => void;
  onCursorCaptionChange: (caption: string | null) => void;
}

interface OrbitCardPosition {
  project: ArcProject;
  x: number;
  y: number;
  z: number;
  scale: number;
  rotateY: number;
  rotateZ: number;
  opacity: number;
  zIndex: number;
}

export const NewsWatchView: React.FC<NewsWatchViewProps> = ({
  onOpenProject,
  onCursorCaptionChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotationRef = useRef<number>(0);
  const velocityRef = useRef<number>(0.0055);
  const isDraggingRef = useRef<boolean>(false);
  const lastXRef = useRef<number>(0);
  const [orbitCards, setOrbitCards] = useState<OrbitCardPosition[]>([]);

  useEffect(() => {
    let rafId = 0;

    const renderFrame = () => {
      rotationRef.current += velocityRef.current;
      // Gently decay any extra spin velocity back to baseline
      velocityRef.current += (0.0055 - velocityRef.current) * 0.04;

      const rot = rotationRef.current;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const width = canvas.width;
          const height = canvas.height;
          const cx = width / 2;
          const cy = height / 2;
          const radius = Math.min(width, height) * 0.31;

          ctx.clearRect(0, 0, width, height);

          // 1. Draw back-facing "NEWS WATCH" ring text (behind the globe, horizontally mirrored)
          drawOrbitingTitleRing(ctx, cx, cy, radius * 1.13, rot, 'back');

          // 2. Draw 3D Wireframe Globe (latitude & longitude circles)
          drawWireframeGlobe(ctx, cx, cy, radius, rot);

          // 3. Draw front-facing "NEWS WATCH" ring text (in front of the globe)
          drawOrbitingTitleRing(ctx, cx, cy, radius * 1.13, rot, 'front');
        }
      }

      // 4. Compute 3D orbit coordinates for floating project screenshot cards
      const total = ARC_PROJECTS.length;
      const nextCards: OrbitCardPosition[] = ARC_PROJECTS.map((proj, idx) => {
        const baseAngle = (idx / total) * Math.PI * 2 + rot * 0.85;
        const orbitRx = 370 + (idx % 2) * 85;
        const orbitRy = 195 + ((idx + 1) % 3) * 45;
        const x = Math.cos(baseAngle) * orbitRx;
        const z = Math.sin(baseAngle); // -1 (far back) to +1 (front)
        const y =
          Math.sin(baseAngle * 1.5 + idx) * orbitRy * 0.72 +
          (idx % 2 === 0 ? -38 : 42);

        const depthNorm = (z + 1) / 2; // 0 back -> 1 front
        const scale = 0.56 + depthNorm * 0.52;
        const opacity = 0.28 + depthNorm * 0.72;
        const rotateY = -Math.sin(baseAngle) * 24;
        const rotateZ = Math.cos(baseAngle) * 8;
        const zIndex = z > 0 ? 30 + Math.round(depthNorm * 10) : 10 + Math.round(depthNorm * 10);

        return {
          project: proj,
          x,
          y,
          z,
          scale,
          rotateY,
          rotateZ,
          opacity,
          zIndex,
        };
      });

      setOrbitCards(nextCards);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    lastXRef.current = e.clientX;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    velocityRef.current = dx * 0.0018;
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    velocityRef.current += delta * 0.00015;
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
      className="relative flex-1 w-full h-full flex flex-col justify-between overflow-hidden"
    >
      {/* Center 3D Globe + Orbiting Project Cards Stage */}
      <section
        aria-label="News Watch"
        className="relative flex-1 w-full flex items-center justify-center overflow-hidden"
      >
        <img
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
          alt="The News Watch globe, its title circling it, with pictures from the projects round it"
          className="sr-only"
        />

        {/* Wireframe Globe & Orbiting "NEWS WATCH" Equator Ring Canvas */}
        <canvas
          ref={canvasRef}
          width={980}
          height={640}
          className="relative z-20 pointer-events-none w-[980px] h-[640px] max-w-full max-h-full"
        />

        {/* Floating Orbiting 3D Project Cards */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center perspective-[1200px]">
          {orbitCards.map((card) => {
            const shot = card.project.shots[0];
            return (
              <button
                key={card.project.id}
                type="button"
                aria-label={`Open ${card.project.title}`}
                onClick={() => {
                  onCursorCaptionChange(null);
                  onOpenProject(card.project);
                }}
                onMouseEnter={() =>
                  onCursorCaptionChange(`[${card.project.title}]`)
                }
                onMouseLeave={() => onCursorCaptionChange(null)}
                style={{
                  transform: `translate3d(${card.x}px, ${card.y}px, 0px) scale(${card.scale}) rotateY(${card.rotateY}deg) rotateZ(${card.rotateZ}deg)`,
                  opacity: card.opacity,
                  zIndex: card.zIndex,
                }}
                className="pointer-events-auto absolute w-[195px] sm:w-[225px] aspect-[16/10] p-2 bg-[#c8d0dc]/90 border border-white/30 shadow-2xl cursor-pointer transition-shadow hover:ring-2 hover:ring-white focus:outline-none"
              >
                <div className="w-full h-full bg-[#111114] overflow-hidden relative">
                  {shot && (
                    <img
                      src={shot.imageUrl}
                      alt={card.project.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <span className="absolute bottom-1.5 left-2 text-[9px] tracking-[0.06em] uppercase text-white font-medium">
                    {card.project.title}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom Award & Funding News Ticker Marquee */}
      <div
        role="marquee"
        aria-label="News"
        className="relative z-40 w-full border-y border-white/15 bg-black/55 py-1.5 mb-2 overflow-hidden"
      >
        <div className="animate-arc-marquee text-[11px] sm:text-[12px] tracking-[0.06em] uppercase text-[#e4e4e4]">
          {[0, 1].map((dup) => (
            <div
              key={dup}
              aria-hidden={dup === 1}
              className="flex items-center shrink-0"
            >
              {NEWS_WATCH_TICKER.map((headline, idx) => (
                <span key={idx} className="inline-flex items-center mx-4">
                  <span>{headline}</span>
                  <span className="ml-6 text-white/60">•</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/**
 * Draws a tilted 3D wireframe globe with latitude and longitude grid lines.
 */
function drawWireframeGlobe(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number
) {
  ctx.save();
  // Dark sphere core so back text is occluded naturally
  const grad = ctx.createRadialGradient(
    cx - radius * 0.2,
    cy - radius * 0.2,
    radius * 0.1,
    cx,
    cy,
    radius
  );
  grad.addColorStop(0, 'rgba(24, 24, 28, 0.92)');
  grad.addColorStop(1, 'rgba(10, 10, 12, 0.96)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(210, 210, 215, 0.22)';
  ctx.lineWidth = 1;

  // Outer sphere silhouette
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  const tiltX = 0.22;
  const numLat = 9;
  const numLon = 14;

  // Latitude rings
  for (let i = 1; i < numLat; i++) {
    const lat = ((i / numLat) - 0.5) * Math.PI;
    const rLat = Math.cos(lat) * radius;
    const yLat = Math.sin(lat) * radius;

    ctx.beginPath();
    for (let s = 0; s <= 48; s++) {
      const theta = (s / 48) * Math.PI * 2;
      const x3d = Math.cos(theta) * rLat;
      const z3d = Math.sin(theta) * rLat;
      const yRot = yLat * Math.cos(tiltX) - z3d * Math.sin(tiltX);
      const px = cx + x3d;
      const py = cy + yRot;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Longitude meridians
  for (let j = 0; j < numLon; j++) {
    const lon = (j / numLon) * Math.PI + rotation;
    ctx.beginPath();
    for (let s = 0; s <= 48; s++) {
      const phi = (s / 48) * Math.PI * 2;
      const x3d = Math.sin(phi) * Math.cos(lon) * radius;
      const y3d = Math.cos(phi) * radius;
      const z3d = Math.sin(phi) * Math.sin(lon) * radius;
      const yRot = y3d * Math.cos(tiltX) - z3d * Math.sin(tiltX);
      const px = cx + x3d;
      const py = cy + yRot;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws the 3D orbiting "NEWS WATCH   NEWS WATCH" text band around the globe equator.
 */
function drawOrbitingTitleRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  ringRadius: number,
  rotation: number,
  pass: 'back' | 'front'
) {
  const phrase = 'NEWS WATCH     NEWS WATCH     ';
  const chars = phrase.split('');
  const total = chars.length;

  ctx.save();
  ctx.font = '600 62px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < total; i++) {
    const ch = chars[i];
    if (ch === ' ') continue;
    // Angle around equator ring
    const angle = (i / total) * Math.PI * 2 - rotation * 1.35;
    const z = Math.cos(angle); // +1 in front, -1 in back
    if (pass === 'front' && z < 0) continue;
    if (pass === 'back' && z >= 0) continue;

    const x = cx + Math.sin(angle) * ringRadius;
    const y = cy + z * 28; // slight equatorial perspective tilt

    const horizScale = Math.max(0.18, Math.abs(z));
    ctx.save();
    ctx.translate(x, y);
    // Back characters appear mirrored and dimmer behind the wireframe globe
    ctx.scale(z >= 0 ? horizScale : -horizScale, 1);
    ctx.fillStyle =
      pass === 'front'
        ? `rgba(242, 242, 242, ${0.45 + Math.abs(z) * 0.55})`
        : `rgba(170, 170, 175, ${0.15 + Math.abs(z) * 0.25})`;
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  }

  ctx.restore();
}
