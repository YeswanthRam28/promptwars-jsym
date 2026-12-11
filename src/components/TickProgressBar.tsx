import React from 'react';
import { computeTickBarCounts } from '../utils/carouselMath';

interface TickProgressBarProps {
  progressPercent: number;
  totalTicks?: number;
  showLabels?: boolean;
  labelText?: string;
  className?: string;
}

/**
 * Renders the signature arcmarumo.com tick/dash progress bar:
 * `||||||||||||||||||||||||||||||||||||||||||| - - - - - - - - - - -`
 */
export const TickProgressBar: React.FC<TickProgressBarProps> = ({
  progressPercent,
  totalTicks = 116,
  showLabels = false,
  labelText = 'LOADING',
  className = '',
}) => {
  const { clampedPercent, filledBars } = computeTickBarCounts(
    progressPercent,
    totalTicks
  );

  return (
    <div className={`w-full select-none ${className}`}>
      {showLabels && (
        <div className="flex items-center justify-between text-[11px] tracking-[0.06em] text-[#b5b5b5] mb-2 uppercase tabular-nums">
          <span>{labelText}</span>
          <span>{clampedPercent}</span>
        </div>
      )}

      <div
        className="w-full flex items-center justify-between h-3 overflow-hidden"
        aria-hidden="true"
      >
        {Array.from({ length: totalTicks }).map((_, idx) => {
          const isFilled = idx < filledBars;
          return isFilled ? (
            <span
              key={idx}
              className="inline-block w-[1.5px] h-2.5 bg-[#cfcfcf] shrink-0"
            />
          ) : (
            <span
              key={idx}
              className="inline-block w-[5px] h-[1px] bg-[#8a8a8a] shrink-0 mx-[1px]"
            />
          );
        })}
      </div>
    </div>
  );
};
