export interface VhsCardTransform {
  offset: number;
  translateX: number;
  translateY: number;
  rotateDeg: number;
  scale: number;
  opacity: number;
  brightness: number;
  zIndex: number;
  isVisible: boolean;
}

/**
 * Wraps an arbitrary index into [0, total - 1].
 */
export function wrapIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return ((index % total) + total) % total;
}

/**
 * Computes the shortest signed circular offset from `activeIndex` to `itemIndex`
 * within a ring of size `total`. Result is in [-floor(total/2), +floor(total/2)].
 */
export function getCircularOffset(itemIndex: number, activeIndex: number, total: number): number {
  if (total <= 1) return 0;
  const normItem = wrapIndex(itemIndex, total);
  const normActive = wrapIndex(activeIndex, total);
  let diff = normItem - normActive;
  const half = total / 2;
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

/**
 * Computes the 2.5D fanned VHS Home Video sleeve transform matching arcmarumo.com.
 */
export function computeVhsCardTransform(
  offset: number,
  isCenterHovered: boolean = false
): VhsCardTransform {
  const abs = Math.abs(offset);
  const sign = offset < 0 ? -1 : 1;

  if (offset === 0) {
    return {
      offset: 0,
      translateX: 0,
      translateY: isCenterHovered ? -6 : 0,
      rotateDeg: 0,
      scale: isCenterHovered ? 1.025 : 1,
      opacity: 1,
      brightness: 1,
      zIndex: 30,
      isVisible: true,
    };
  }

  if (abs === 1) {
    return {
      offset,
      translateX: sign * 390,
      translateY: 36,
      rotateDeg: sign * 13.5,
      scale: 0.9,
      opacity: 1,
      brightness: isCenterHovered ? 0.34 : 0.48,
      zIndex: 20,
      isVisible: true,
    };
  }

  if (abs === 2) {
    return {
      offset,
      translateX: sign * 745,
      translateY: 136,
      rotateDeg: sign * 25.5,
      scale: 0.84,
      opacity: 0.95,
      brightness: isCenterHovered ? 0.18 : 0.28,
      zIndex: 10,
      isVisible: true,
    };
  }

  return {
    offset,
    translateX: sign * 1060,
    translateY: 260,
    rotateDeg: sign * 35,
    scale: 0.75,
    opacity: 0,
    brightness: 0.1,
    zIndex: 1,
    isVisible: false,
  };
}

/**
 * Computes the tick/dash bar breakdown for the loading bar and horizontal case-study progress bar.
 * Also computes the rolling header year from 2000 -> 2026 during loading.
 */
export function computeTickBarCounts(
  progressPercent: number,
  totalTicks: number = 110
): {
  clampedPercent: number;
  filledBars: number;
  emptyDashes: number;
  rollingYear: number;
} {
  const clampedPercent = Math.max(0, Math.min(100, Math.round(progressPercent)));
  const filledBars = Math.round((clampedPercent / 100) * totalTicks);
  const emptyDashes = Math.max(0, totalTicks - filledBars);
  const rollingYear = 2000 + Math.round((clampedPercent / 100) * 26);

  return {
    clampedPercent,
    filledBars,
    emptyDashes,
    rollingYear,
  };
}

/**
 * Formats elapsed session seconds into HH:MM:SS.
 */
export function formatSessionTimer(elapsedSeconds: number): string {
  const safe = Math.max(0, Math.floor(elapsedSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

/**
 * Formats a Date into South African Standard Time (UTC+2) `HH:MM SAST`.
 */
export function formatSastClock(date: Date): string {
  const utcMs = date.getTime() + date.getTimezoneOffset() * 60000;
  const sastDate = new Date(utcMs + 2 * 3600000);
  const hh = String(sastDate.getHours()).padStart(2, '0');
  const mm = String(sastDate.getMinutes()).padStart(2, '0');
  return `${hh}:${mm} SAST`;
}

/**
 * Detects the client operating system label for the bottom HUD `SOURCE: ...` indicator.
 */
export function detectSourceOs(userAgent: string): string {
  const ua = userAgent.toLowerCase();
  if (ua.includes('linux') && !ua.includes('android')) return 'LINUX';
  if (ua.includes('mac')) return 'MACOS';
  if (ua.includes('win')) return 'WINDOWS';
  if (ua.includes('iphone') || ua.includes('ipad')) return 'IOS';
  if (ua.includes('android')) return 'ANDROID';
  return 'LINUX';
}

/**
 * Computes horizontal curve displacement (in px) for Profile page [ENGAGEMENTS] & [ACHIEVEMENTS]
 * list rows as they scroll past the central VHS sleeve.
 */
export function computeProfileRowCurveOffset(
  rowCenterY: number,
  sleeveCenterY: number,
  sleeveRadiusY: number = 220,
  maxSpreadPx: number = 145
): number {
  const dy = Math.abs(rowCenterY - sleeveCenterY);
  if (dy >= sleeveRadiusY || sleeveRadiusY <= 0) return 0;
  const normalized = dy / sleeveRadiusY; // 0 at center, 1 at edge
  // Smooth cosine bell curve so items curve gracefully around the tape sleeve
  const factor = 0.5 * (1 + Math.cos(normalized * Math.PI));
  return Math.round(factor * maxSpreadPx);
}
