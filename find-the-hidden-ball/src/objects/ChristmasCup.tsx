import React from 'react';
import {FONT, GOLD, mixColor} from '../theme';
import type {Palette} from '../presets';

export interface CupProps {
  uid: string;
  size: number;
  paletteA: Palette;
  paletteB: Palette;
  /** 0 = warna A, 1 = warna B */
  mix: number;
  number?: number;
  numberScale?: number;
  hasBall: boolean;
  ballScale?: number;
  /** naik dari tanah (px) */
  ballRise?: number;
  ballGlow?: number;
  /** cup terangkat (px) dan miring (derajat) */
  lift?: number;
  liftTilt?: number;
  /** goyangan rumbai (derajat) */
  sway?: number;
}

/** Cup terbalik (menutup bola) bergaya Natal: pita + rumbai. Kotak 200x200, dasar di y=178. */
export const ChristmasCup: React.FC<CupProps> = ({
  uid,
  size,
  paletteA,
  paletteB,
  mix,
  number,
  numberScale = 0,
  hasBall,
  ballScale = 1,
  ballRise = 0,
  ballGlow = 0,
  lift = 0,
  liftTilt = 0,
  sway = 0,
}) => {
  const s = size / 200;
  const body = mixColor(paletteA.body, paletteB.body, mix);
  const light = mixColor(paletteA.bodyLight, paletteB.bodyLight, mix);
  const dark = mixColor(paletteA.bodyDark, paletteB.bodyDark, mix);
  const rib = mixColor(paletteA.ribbon, paletteB.ribbon, mix);
  const ribD = mixColor(paletteA.ribbonDark, paletteB.ribbonDark, mix);
  const liftU = lift / s;
  const riseU = ballRise / s;
  const ballR = 25;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      style={{overflow: 'visible', display: 'block'}}
    >
      <defs>
        <linearGradient id={`b${uid}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={dark} />
          <stop offset="0.3" stopColor={light} />
          <stop offset="0.55" stopColor={body} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id={`r${uid}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={ribD} />
          <stop offset="0.35" stopColor={rib} />
          <stop offset="1" stopColor={ribD} />
        </linearGradient>
        <radialGradient id={`g${uid}`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor={GOLD.light} />
          <stop offset="0.5" stopColor={GOLD.mid} />
          <stop offset="1" stopColor={GOLD.dark} />
        </radialGradient>
        <radialGradient id={`h${uid}`}>
          <stop offset="0" stopColor={GOLD.light} stopOpacity="0.85" />
          <stop offset="1" stopColor={GOLD.mid} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* bayangan di lantai */}
      <ellipse cx="100" cy="180" rx="80" ry="11" fill="rgba(0,0,0,0.38)" />

      {/* bola emas (di bawah cup) */}
      {hasBall && (
        <g transform={`translate(100 ${178 - ballR - riseU}) scale(${ballScale})`}>
          {ballGlow > 0 && <circle r={ballR * (2.4 + ballGlow)} fill={`url(#h${uid})`} opacity={Math.min(1, ballGlow)} />}
          <circle r={ballR} fill={`url(#g${uid})`} />
          <ellipse cx="-8" cy="-9" rx="7" ry="4.5" fill="#fffbe0" opacity="0.8" transform="rotate(-30 -8 -9)" />
        </g>
      )}

      {/* cup */}
      <g transform={`translate(0 ${-liftU}) rotate(${liftTilt} 100 178)`}>
        <path d="M24 176 L52 50 Q100 36 148 50 L176 176 Q100 198 24 176 Z" fill={`url(#b${uid})`} />
        {/* sisi dalam alas cup (bagian atas) */}
        <path d="M52 50 Q100 36 148 50 Q100 62 52 50 Z" fill={dark} opacity="0.85" />
        {/* pinggiran bawah */}
        <path d="M24 176 Q100 198 176 176" fill="none" stroke={light} strokeWidth="3" opacity="0.7" />
        {/* pita */}
        <path d="M36.4 120 Q100 136 163.6 120 L158 146 Q100 164 42 146 Z" fill={`url(#r${uid})`} />
        <path d="M36.4 120 Q100 136 163.6 120" fill="none" stroke={ribD} strokeWidth="1.5" opacity="0.6" />
        {/* kilap */}
        <path d="M62 62 L48 150" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.18" />

        {/* nomor */}
        {number !== undefined && numberScale > 0.01 && (
          <g transform={`translate(100 90) scale(${numberScale})`}>
            <circle r="27" fill="#fff4e6" stroke={dark} strokeWidth="3" />
            <text
              y="11"
              textAnchor="middle"
              fontFamily={FONT}
              fontWeight={800}
              fontSize={number > 9 ? 29 : 34}
              fill={dark}
            >
              {number}
            </text>
          </g>
        )}

        {/* rumbai / pompom di atas, bergoyang */}
        <g transform={`rotate(${sway} 100 46)`}>
          <path d="M100 46 L100 38" stroke={ribD} strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="86" cy="32" rx="14" ry="8" fill={rib} transform="rotate(-25 86 32)" />
          <ellipse cx="114" cy="32" rx="14" ry="8" fill={rib} transform="rotate(25 114 32)" />
          <circle cx="100" cy="30" r="8" fill={ribD} />
          <circle cx="100" cy="28" r="6" fill={rib} />
          <path d="M96 36 L90 52 M104 36 L110 52" stroke={rib} strokeWidth="4" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
};
