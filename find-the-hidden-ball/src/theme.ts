import {Easing} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Montserrat';

const loaded = loadFont('normal', {weights: ['800'], subsets: ['latin']});

export const FONT = loaded.fontFamily;
export const W = 1080;
export const H = 1920;
export const FPS = 30;
export const DURATION = 1800;

/** Area aman TikTok. Elemen penting wajib di dalam SAFE box. */
export const SAFE = {
  top: 150,
  bottom: 1500,
  left: 60,
  right: 940,
  centerX: 500,
} as const;

/** Tata letak vertikal (px). */
export const LAYOUT = {
  titleTop: 170,
  titleBottom: 320,
  pillTop: 335,
  pillBottom: 400,
  gridTop: 430,
  gridBottom: 1380,
  gridCenterX: 500,
  gridCenterY: 905,
  hudTop: 1390,
  hudBottom: 1490,
} as const;

/** Emas hanya untuk bola, kata BALL, dan jawaban. */
export const GOLD = {
  light: '#fff0b0',
  mid: '#f7c948',
  dark: '#b9821a',
};

export const EASE = {
  inOut: Easing.inOut(Easing.cubic),
  out: Easing.out(Easing.cubic),
  inOutSine: Easing.inOut(Easing.sin),
};

export const SPRING = {
  pop: {damping: 9, stiffness: 190, mass: 0.7},
  lift: {damping: 11, stiffness: 150, mass: 0.8},
  fly: {damping: 17, stiffness: 85, mass: 1},
  open: {damping: 10, stiffness: 110, mass: 0.9},
  text: {damping: 12, stiffness: 140, mass: 0.8},
};

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};

export const mixColor = (a: string, b: string, t: number): string => {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};
