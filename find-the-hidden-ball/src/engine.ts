// Mesin pengacakan: aturan gerak + pelacakan bola lewat permutasi.
// Murni (tanpa React/Remotion) supaya bisa diuji di Node.
import {LEVELS, type LevelId, type MoveKind} from './presets';

export const inOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export function mulberry32(a: number) {
  let s = a >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Garis waktu (frame, 30 fps, total 1800). */
export const TL = {
  liftStart: 10, // objek berisi bola terangkat
  closeStart: 82, // mulai menutup
  closeEnd: 102, // mendarat tertutup (~3,4 dtk)
  shuffleStart: 108,
  shuffleEnd: 1464, // gerakan terakhir harus selesai sebelum ini
  numbersStart: 1470, // nomor muncul (stagger)
  countStart: 1500, // jeda 3 detik: pertanyaan + 3-2-1
  revealStart: 1590,
  openAt: 1632,
  total: 1800,
  ccStart: 780, // Hard: ganti warna (detik ke-26)
  ccEnd: 840, // pengacakan berhenti 2 detik
} as const;

export const MIN_DUR = 18; // aturan 7
export const LAND_FRAMES = 26;

export interface Leg {
  obj: number;
  from: number; // slot
  to: number; // slot
  /** offset lengkung (satuan sel) pada puncak lintasan, tegak lurus arah gerak */
  ox: number;
  oy: number;
}

export interface Move {
  kind: MoveKind;
  start: number;
  dur: number;
  legs: Leg[];
  legOf: Int16Array; // obj -> indeks leg (-1 bila tidak bergerak)
  involvesBall: boolean;
  isSwap: boolean;
}

export interface Plan {
  levelId: LevelId;
  n: number;
  N: number;
  seed: number;
  ballObj: number;
  moves: Move[];
  slotAfter: Int16Array[]; // slotAfter[k][obj]
  answerSlot: number;
  swapCount: number;
  ballSwapCount: number;
}

type Pt = {c: number; r: number};

function ringCells(n: number, ring: number): number[] {
  // searah jarum jam, mulai dari kiri-atas cincin
  const a = ring;
  const b = n - 1 - ring;
  const cells: number[] = [];
  for (let c = a; c <= b; c++) cells.push(a * n + c);
  for (let r = a + 1; r <= b; r++) cells.push(r * n + b);
  for (let c = b - 1; c >= a; c--) cells.push(b * n + c);
  for (let r = b - 1; r >= a + 1; r--) cells.push(r * n + a);
  return cells;
}

export function buildPlan(levelId: LevelId, seed: number): Plan {
  const L = LEVELS[levelId];
  const n = L.n;
  const N = n * n;
  const rnd = mulberry32((Math.imul(seed | 0, 2654435761) ^ 0x9e3779b9) >>> 0);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];

  const slotObj = Array.from({length: N}, (_, i) => i); // slot -> obj
  const objSlot = Array.from({length: N}, (_, i) => i); // obj -> slot
  const ballObj = Math.floor(rnd() * N);

  // batas pusat objek (satuan sel) supaya lengkung tetap di dalam safe box
  const halfW = 0.46 * L.size;
  const cMin = (60 + halfW - 500) / L.pitch + (n - 1) / 2;
  const cMax = n - 1 - cMin;
  const rMin = (430 + 0.5 * L.size - 905) / L.pitch + (n - 1) / 2;
  const rMax = n - 1 - rMin;
  const room = (m: Pt, dx: number, dy: number) => {
    let s = Infinity;
    if (dx > 1e-6) s = Math.min(s, (cMax - m.c) / dx);
    if (dx < -1e-6) s = Math.min(s, (cMin - m.c) / dx);
    if (dy > 1e-6) s = Math.min(s, (rMax - m.r) / dy);
    if (dy < -1e-6) s = Math.min(s, (rMin - m.r) / dy);
    return Math.max(0, s);
  };

  const pt = (slot: number): Pt => ({c: slot % n, r: Math.floor(slot / n)});
  const inb = (c: number, r: number) => c >= 0 && r >= 0 && c < n && r < n;

  const moves: Move[] = [];
  const slotAfter: Int16Array[] = [];
  let swapCount = 0;
  let ballSwapCount = 0;
  let lastKey = '';

  const swapOffsets = (a: number, b: number) => {
    // dua objek bertukar: lintasan melengkung berlawanan arah
    const A = pt(a);
    const B = pt(b);
    const dx = B.c - A.c;
    const dy = B.r - A.r;
    const len = Math.hypot(dx, dy);
    let px = -dy / len;
    let py = dx / len;
    if (rnd() < 0.5) {
      px = -px;
      py = -py;
    }
    const m = {c: (A.c + B.c) / 2, r: (A.r + B.r) / 2};
    const s1 = Math.min(0.42, room(m, px, py));
    const s2 = Math.min(Math.max(0.8 - s1, 0.4), room(m, -px, -py));
    return {
      a: {ox: px * s1, oy: py * s1},
      b: {ox: -px * s2, oy: -py * s2},
    };
  };

  const swapLegs = (a: number, b: number): Leg[] => {
    const o = swapOffsets(a, b);
    return [
      {obj: slotObj[a], from: a, to: b, ...o.a},
      {obj: slotObj[b], from: b, to: a, ...o.b},
    ];
  };

  const neighborOf = (slot: number, kind: 'swapH' | 'swapV' | 'swapD'): number | null => {
    const p = pt(slot);
    const offs: Array<[number, number]> =
      kind === 'swapH'
        ? [[1, 0], [-1, 0]]
        : kind === 'swapV'
          ? [[0, 1], [0, -1]]
          : [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    const ok = offs.filter(([dc, dr]) => inb(p.c + dc, p.r + dr));
    if (!ok.length) return null;
    const [dc, dr] = pick(ok);
    return (p.r + dr) * n + (p.c + dc);
  };

  const makeSwap = (kind: 'swapH' | 'swapV' | 'swapD', forceBall: boolean, avoid: Set<number>) => {
    for (let tries = 0; tries < 40; tries++) {
      const a = forceBall ? objSlot[ballObj] : Math.floor(rnd() * N);
      if (avoid.has(a)) continue;
      const b = neighborOf(a, kind);
      if (b === null || avoid.has(b)) continue;
      const key = `${Math.min(a, b)}-${Math.max(a, b)}`;
      if (key === lastKey && tries < 30) continue;
      return {a, b, key};
    }
    return null;
  };

  const cheb = (s1: number, s2: number) => {
    const p = pt(s1);
    const q = pt(s2);
    return Math.max(Math.abs(p.c - q.c), Math.abs(p.r - q.r));
  };

  const pickKind = (weights: Partial<Record<MoveKind, number>>): MoveKind => {
    const entries = Object.entries(weights) as Array<[MoveKind, number]>;
    const total = entries.reduce((s, [, w]) => s + w, 0);
    let x = rnd() * total;
    for (const [k, w] of entries) {
      x -= w;
      if (x <= 0) return k;
    }
    return entries[0][0];
  };

  const buildMove = (kind: MoveKind): {kind: MoveKind; legs: Leg[]; isSwap: boolean; key?: string} | null => {
    if (kind === 'swapH' || kind === 'swapV' || kind === 'swapD') {
      // aturan 6: >= 55% tukar melibatkan objek berisi bola (dijaga di ~60%+)
      const force = ballSwapCount < 0.62 * (swapCount + 1) || rnd() < 0.3;
      const s = makeSwap(kind, force, new Set());
      if (!s) return null;
      return {kind, legs: swapLegs(s.a, s.b), isSwap: true, key: s.key};
    }
    if (kind === 'double') {
      const kinds: Array<'swapH' | 'swapV' | 'swapD'> = ['swapH', 'swapV', 'swapD'];
      const force = ballSwapCount < 0.62 * (swapCount + 1) || rnd() < 0.3;
      const s1 = makeSwap(pick(kinds), force, new Set());
      if (!s1) return null;
      for (let tries = 0; tries < 60; tries++) {
        const s2 = makeSwap(pick(kinds), false, new Set([s1.a, s1.b]));
        if (!s2) continue;
        // sel berbeda dan cukup berjauhan supaya lintasan tidak bertabrakan
        if ([s1.a, s1.b].some((x) => [s2.a, s2.b].some((y) => cheb(x, y) < 2))) continue;
        return {kind, legs: [...swapLegs(s1.a, s1.b), ...swapLegs(s2.a, s2.b)], isSwap: true, key: s1.key};
      }
      return null;
    }
    // putar: cincin atau blok 2x2
    let cells: number[];
    if (kind === 'block') {
      const r = Math.floor(rnd() * (n - 1));
      const c = Math.floor(rnd() * (n - 1));
      cells = [r * n + c, r * n + c + 1, (r + 1) * n + c + 1, (r + 1) * n + c];
    } else {
      const rings: number[] = [];
      for (let r = 0; n - 2 * r >= 2; r++) rings.push(r);
      cells = ringCells(n, pick(rings));
    }
    const dir = rnd() < 0.5 ? 1 : -1;
    const legs: Leg[] = cells.map((from, i) => ({
      obj: slotObj[from],
      from,
      to: cells[(i + dir + cells.length) % cells.length],
      ox: 0,
      oy: 0,
    }));
    return {kind, legs, isSwap: false};
  };

  let cursor: number = TL.shuffleStart;
  const S = TL.shuffleStart;
  const E = TL.shuffleEnd;
  for (let guard = 0; guard < 400; guard++) {
    if (L.colorChange && cursor >= TL.ccStart && cursor < TL.ccEnd) cursor = TL.ccEnd;
    const p = clamp01((cursor - S) / (E - S));
    const post = L.colorChange && cursor >= TL.ccEnd;
    const dur = Math.max(
      MIN_DUR,
      post ? L.speedEnd : Math.round(L.speedStart + (L.speedEnd - L.speedStart) * inOutCubic(p)),
    );
    if (cursor + dur > E) break;
    if (L.colorChange && cursor < TL.ccStart && cursor + dur > TL.ccStart) {
      cursor = TL.ccEnd;
      continue;
    }

    let phase = L.phases[0];
    for (const ph of L.phases) if (p >= ph.from) phase = ph;

    let built = null as ReturnType<typeof buildMove>;
    for (let t = 0; t < 8 && !built; t++) built = buildMove(pickKind(phase.weights));
    if (!built) {
      cursor += 6;
      continue;
    }

    const legOf = new Int16Array(N).fill(-1);
    built.legs.forEach((leg, i) => (legOf[leg.obj] = i));
    const involvesBall = legOf[ballObj] >= 0;
    if (built.isSwap) {
      swapCount++;
      if (involvesBall) ballSwapCount++;
      lastKey = built.key ?? '';
    }
    // terapkan permutasi
    for (const leg of built.legs) {
      slotObj[leg.to] = leg.obj;
      objSlot[leg.obj] = leg.to;
    }
    moves.push({kind: built.kind, start: cursor, dur, legs: built.legs, legOf, involvesBall, isSwap: built.isSwap});
    slotAfter.push(Int16Array.from(objSlot));
    cursor += dur + Math.round(dur * 0.1);
  }

  return {
    levelId,
    n,
    N,
    seed,
    ballObj,
    moves,
    slotAfter,
    answerSlot: objSlot[ballObj],
    swapCount,
    ballSwapCount,
  };
}

export interface ObjState {
  col: number;
  row: number;
  moving: boolean;
  /** frame sejak mendarat (-1 bila tidak sedang mendarat) */
  landTau: number;
  /** progres gerakan 0..1 */
  t: number;
}

function lastMoveIdx(plan: Plan, f: number): number {
  let lo = 0;
  let hi = plan.moves.length - 1;
  let res = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (plan.moves[mid].start <= f) {
      res = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return res;
}

export function objectState(plan: Plan, obj: number, f: number): ObjState {
  const n = plan.n;
  const k = lastMoveIdx(plan, f);
  let slot = k < 0 ? obj : plan.slotAfter[k][obj];
  let col = slot % n;
  let row = Math.floor(slot / n);
  let moving = false;
  let t = 0;
  let landTau = -1;

  if (k >= 0) {
    const m = plan.moves[k];
    const li = m.legOf[obj];
    if (li >= 0) {
      const leg = m.legs[li];
      const raw = clamp01((f - m.start) / m.dur);
      const e = inOutCubic(raw);
      const a = {c: leg.from % n, r: Math.floor(leg.from / n)};
      const b = {c: leg.to % n, r: Math.floor(leg.to / n)};
      const arc = Math.sin(Math.PI * e);
      col = a.c + (b.c - a.c) * e + leg.ox * arc;
      row = a.r + (b.r - a.r) * e + leg.oy * arc;
      moving = f < m.start + m.dur;
      t = raw;
    }
    for (let j = k; j >= Math.max(0, k - 2); j--) {
      const mj = plan.moves[j];
      if (mj.legOf[obj] >= 0) {
        const tau = f - (mj.start + mj.dur);
        if (tau >= 0 && tau < LAND_FRAMES) landTau = tau;
        break;
      }
    }
  }
  return {col, row, moving, landTau, t};
}
