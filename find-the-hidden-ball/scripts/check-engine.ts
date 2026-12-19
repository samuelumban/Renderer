// Uji aturan gerak. Jalankan: npm run check  (tidak merender / preview apa pun)
import {buildPlan, TL, MIN_DUR} from '../src/engine';
import {LEVELS, type LevelId} from '../src/presets';

let fail = 0;
const ok = (c: boolean, msg: string) => {
  if (!c) {
    fail++;
    console.log('  GAGAL:', msg);
  }
};

for (const id of ['easy', 'medium', 'hard'] as LevelId[]) {
  const L = LEVELS[id];
  let minRatio = 1;
  let minMoves = 1e9;
  for (let seed = 0; seed < 60; seed++) {
    const plan = buildPlan(id, seed);
    const n = L.n;
    // pelacak permutasi independen
    const slotObj = Array.from({length: n * n}, (_, i) => i);
    let prevEnd = TL.shuffleStart;
    for (const m of plan.moves) {
      ok(m.dur >= MIN_DUR, `${id}/${seed}: durasi ${m.dur} < ${MIN_DUR}`);
      ok(m.start >= prevEnd, `${id}/${seed}: gerakan tumpang tindih`);
      ok(m.start + m.dur <= TL.shuffleEnd, `${id}/${seed}: lewat batas`);
      if (L.colorChange) ok(m.start + m.dur <= TL.ccStart || m.start >= TL.ccEnd, `${id}/${seed}: gerak saat jeda warna`);
      prevEnd = m.start + m.dur;
      const used = new Set<number>();
      const dests = new Set<number>();
      for (const g of m.legs) {
        const dc = Math.abs((g.from % n) - (g.to % n));
        const dr = Math.abs(Math.floor(g.from / n) - Math.floor(g.to / n));
        ok(Math.max(dc, dr) === 1, `${id}/${seed}: lompat sel (${g.from}->${g.to})`);
        ok(!used.has(g.from) && !dests.has(g.to), `${id}/${seed}: sel dipakai dua gerakan`);
        used.add(g.from);
        dests.add(g.to);
      }
      const next = [...slotObj];
      for (const g of m.legs) next[g.to] = slotObj[g.from];
      for (let i = 0; i < next.length; i++) slotObj[i] = next[i];
    }
    ok(slotObj.indexOf(plan.ballObj) === plan.answerSlot, `${id}/${seed}: jawaban salah`);
    const again = buildPlan(id, seed);
    ok(again.answerSlot === plan.answerSlot && again.moves.length === plan.moves.length, `${id}/${seed}: tidak deterministik`);
    if (plan.swapCount) minRatio = Math.min(minRatio, plan.ballSwapCount / plan.swapCount);
    minMoves = Math.min(minMoves, plan.moves.length);
  }
  const p0 = buildPlan(id, 7);
  console.log(`${id}: gerakan(min)=${minMoves}, rasio tukar-bola(min)=${minRatio.toFixed(2)}, contoh seed 7 -> bola #${p0.ballObj + 1}, jawaban #${p0.answerSlot + 1}`);
  ok(minRatio >= 0.55, `${id}: rasio tukar-bola < 55%`);
}
console.log(fail ? `${fail} pelanggaran` : 'SEMUA ATURAN LOLOS');
process.exit(fail ? 1 : 0);
