import React from 'react';
import {GOLD} from './theme';

/** Bintang 4 sudut berkilau; (x, y) = pusat dalam piksel kanvas. */
export const Sparkle: React.FC<{x: number; y: number; r: number; rot?: number; opacity?: number}> = ({
  x,
  y,
  r,
  rot = 0,
  opacity = 1,
}) => {
  if (r <= 0.5 || opacity <= 0.01) return null;
  return (
    <svg
      width={r * 2}
      height={r * 2}
      viewBox="-1 -1 2 2"
      style={{
        position: 'absolute',
        left: x - r,
        top: y - r,
        opacity,
        transform: `rotate(${rot}deg)`,
        pointerEvents: 'none',
      }}
    >
      <path
        d="M0 -1 Q0.16 -0.16 1 0 Q0.16 0.16 0 1 Q-0.16 0.16 -1 0 Q-0.16 -0.16 0 -1 Z"
        fill={GOLD.light}
        stroke={GOLD.mid}
        strokeWidth="0.06"
      />
    </svg>
  );
};
