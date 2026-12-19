// LEVELS & THEMES: level dan theme cukup dipilih lewat props.

export type LevelId = 'easy' | 'medium' | 'hard';
export type ThemeId = 'christmas';
export type MoveKind = 'swapH' | 'swapV' | 'swapD' | 'ring' | 'block' | 'double';

export interface Phase {
  /** Mulai berlaku saat progres pengacakan >= from (0..1). */
  from: number;
  weights: Partial<Record<MoveKind, number>>;
}

export interface LevelConfig {
  id: LevelId;
  label: string;
  n: number; // grid n x n
  pitch: number; // jarak antar pusat sel (px)
  size: number; // ukuran objek (px)
  speedStart: number; // frame per gerakan di awal
  speedEnd: number; // frame per gerakan di akhir (tidak boleh < 18)
  colorChange: boolean;
  phases: Phase[];
}

export const LEVELS: Record<LevelId, LevelConfig> = {
  easy: {
    id: 'easy',
    label: 'EASY',
    n: 3,
    pitch: 270,
    size: 205,
    speedStart: 60,
    speedEnd: 38,
    colorChange: false,
    phases: [
      {from: 0, weights: {swapH: 1, swapV: 1}},
      {from: 0.3, weights: {swapH: 3, swapV: 3, swapD: 2.5, ring: 1.4, block: 1}},
    ],
  },
  medium: {
    id: 'medium',
    label: 'MEDIUM',
    n: 4,
    pitch: 200,
    size: 172,
    speedStart: 46,
    speedEnd: 26,
    colorChange: false,
    phases: [
      {from: 0, weights: {swapH: 1, swapV: 1, swapD: 1}},
      {from: 0.3, weights: {swapH: 2, swapV: 2, swapD: 2, ring: 1.6, block: 2}},
    ],
  },
  hard: {
    id: 'hard',
    label: 'HARD',
    n: 5,
    pitch: 170,
    size: 148,
    speedStart: 34,
    speedEnd: 18,
    colorChange: true,
    phases: [
      {from: 0, weights: {swapH: 1, swapV: 1, swapD: 1}},
      {from: 0.12, weights: {swapH: 2, swapV: 2, swapD: 2, ring: 1.4, block: 1.6}},
      {from: 0.35, weights: {swapH: 2, swapV: 2, swapD: 2, ring: 1.4, block: 1.6, double: 2.4}},
    ],
  },
};

export interface Palette {
  body: string;
  bodyLight: string;
  bodyDark: string;
  ribbon: string;
  ribbonDark: string;
  /** warna aksen UI (pill level, bar progres) */
  accent: string;
}

export interface ThemeConfig {
  id: ThemeId;
  label: string;
  /** Jenis objek penutup (komponen di src/objects). */
  objectKind: 'cup';
  /** Nama objek untuk teks: "Di CUP nomor berapa?" */
  objectName: string;
  hiddenName: string;
  paletteA: Palette; // normal
  paletteB: Palette; // setelah ganti warna (Hard)
  bgTop: string;
  bgBottom: string;
  bokeh: string[];
  lights: string[];
  snow: boolean;
  cream: string;
  musicFile: string;
}

export const THEMES: Record<ThemeId, ThemeConfig> = {
  christmas: {
    id: 'christmas',
    label: 'Natal',
    objectKind: 'cup',
    objectName: 'CUP',
    hiddenName: 'BALL',
    paletteA: {
      body: '#8c1535',
      bodyLight: '#b72a4f',
      bodyDark: '#4d0a1d',
      ribbon: '#e9cf8a',
      ribbonDark: '#b8975a',
      accent: '#d92f55',
    },
    paletteB: {
      body: '#0e7a55',
      bodyLight: '#25a877',
      bodyDark: '#064a33',
      ribbon: '#dfe6ee',
      ribbonDark: '#9aa7b6',
      accent: '#1fae7e',
    },
    bgTop: '#3a0a1a',
    bgBottom: '#1c040c',
    bokeh: ['#ff8a5c', '#ffb36b', '#ff5b6e', '#ffd3a1'],
    lights: ['#ffd9a0', '#ff5b6e', '#5fd39a', '#ffb36b'],
    snow: true,
    cream: '#fff1de',
    musicFile: 'audio/music.wav',
  },
};
