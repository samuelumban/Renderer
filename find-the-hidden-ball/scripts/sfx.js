// Sintesis musik latar + SFX langsung di kode (tanpa unduhan).
// Output: public/audio/*.wav (mono, 16-bit, 44.1 kHz). Jalankan: node scripts/sfx.js
const fs = require('fs');
const path = require('path');

const SR = 44100;
const OUT = path.join(__dirname, '..', 'public', 'audio');
fs.mkdirSync(OUT, {recursive: true});

// ---------- util ----------
let seed = 12345;
const rand = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const mk = (sec) => new Float32Array(Math.ceil(sec * SR));
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function tone(b, t0, freq, dur, amp, partials, decay, attack = 0.003) {
  const i0 = Math.floor(t0 * SR);
  const n = Math.min(b.length - i0, Math.floor(dur * SR));
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const env = Math.min(1, t / attack) * Math.exp(-t / decay);
    let v = 0;
    for (const [r, a] of partials) v += a * Math.sin(2 * Math.PI * freq * r * t);
    b[i0 + i] += v * env * amp;
  }
}

const BOX = [[1, 1], [2, 0.32], [4.1, 0.18], [6.3, 0.08]]; // music box
const BELL = [[1, 1], [2.01, 0.6], [2.76, 0.4], [5.4, 0.25], [8.9, 0.12]];

// noise lewat filter state-variable. mode: 'band' | 'high'
function noise(b, t0, dur, amp, freqFn, q, mode, envFn) {
  const i0 = Math.floor(t0 * SR);
  const n = Math.min(b.length - i0, Math.floor(dur * SR));
  let low = 0;
  let band = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    const fr = freqFn(u);
    const F = 2 * Math.sin((Math.PI * Math.min(fr, SR * 0.4)) / SR);
    const x = rand() * 2 - 1;
    low += F * band;
    const high = x - low - q * band;
    band += F * high;
    b[i0 + i] += (mode === 'high' ? high : band) * envFn(u) * amp;
  }
}

function norm(b, peak = 0.9) {
  let m = 0;
  for (const v of b) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < b.length; i++) b[i] *= peak / m;
  return b;
}

function writeWav(name, b) {
  const data = Buffer.alloc(44 + b.length * 2);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + b.length * 2, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(SR, 24);
  data.writeUInt32LE(SR * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(b.length * 2, 40);
  for (let i = 0; i < b.length; i++) {
    const v = Math.max(-1, Math.min(1, b[i]));
    data.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  fs.writeFileSync(path.join(OUT, name), data);
  console.log('tulis', name, (data.length / 1024).toFixed(0) + ' KB');
}

// ---------- SFX ----------
// whoosh halus
{
  const b = mk(0.5);
  noise(b, 0, 0.5, 1, (u) => 500 + 2200 * Math.sin(Math.PI * u) , 0.55, 'band', (u) => Math.pow(Math.sin(Math.PI * u), 2));
  writeWav('whoosh.wav', norm(b, 0.6));
}
// tok lembut
{
  const b = mk(0.16);
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    const f = 90 + 110 * Math.exp(-t / 0.02);
    b[i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.045);
  }
  noise(b, 0, 0.02, 0.25, () => 1400, 0.8, 'band', (u) => 1 - u);
  writeWav('tok.wav', norm(b, 0.85));
}
// tick hitung mundur
{
  const b = mk(0.2);
  tone(b, 0, 1760, 0.18, 0.7, [[1, 1], [2, 0.3]], 0.035, 0.001);
  tone(b, 0, 880, 0.18, 0.5, [[1, 1]], 0.05, 0.001);
  writeWav('tick.wav', norm(b, 0.8));
}
// chime reveal
{
  const b = mk(2.4);
  [72, 76, 79, 84].forEach((m, i) => tone(b, i * 0.09, mtof(m), 2, 0.5, BELL, 0.7));
  tone(b, 0.4, mtof(88), 1.8, 0.25, BELL, 0.6);
  writeWav('chime.wav', norm(b, 0.85));
}
// sparkle
{
  const b = mk(1.4);
  for (let i = 0; i < 22; i++) {
    const t0 = rand() * 0.9;
    const fr = 3000 + rand() * 4500;
    tone(b, t0, fr, 0.4, 0.3 * (1 - t0 / 1.2), [[1, 1], [2.7, 0.3]], 0.07, 0.001);
  }
  writeWav('sparkle.wav', norm(b, 0.7));
}
// jingle lonceng (ganti warna)
{
  const b = mk(2);
  for (let k = 0; k < 6; k++) {
    noise(b, k * 0.11, 0.18, 0.5, () => 6500, 0.35, 'high', (u) => Math.exp(-u * 5));
  }
  [84, 88, 91, 96].forEach((m, i) => tone(b, i * 0.12, mtof(m), 1.2, 0.35, BELL, 0.45));
  writeWav('jingle.wav', norm(b, 0.8));
}
// whoosh es (ganti warna)
{
  const b = mk(1);
  noise(b, 0, 0.9, 1, (u) => 2500 + 6500 * u, 0.4, 'high', (u) => Math.pow(Math.sin(Math.PI * u), 1.5));
  for (let i = 0; i < 10; i++) tone(b, 0.1 + rand() * 0.6, 4200 + rand() * 4200, 0.3, 0.08, [[1, 1]], 0.09, 0.002);
  writeWav('ice.wav', norm(b, 0.65));
}

// ---------- Musik latar: music box ala "Jingle Bells" (domain publik) ----------
{
  const BPM = 104;
  const beat = 60 / BPM;
  const C = 60;
  // [midi, beats]
  const mel = [
    [64, 1], [64, 1], [64, 2],
    [64, 1], [64, 1], [64, 2],
    [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4],
    [65, 1], [65, 1], [65, 1.5], [65, 0.5],
    [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5],
    [64, 1], [62, 1], [62, 1], [64, 1], [62, 2], [67, 2],
  ];
  const chords = [[0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7], [5, 9, 12], [0, 4, 7], [7, 11, 14], [7, 11, 14]]; // semitone dari C
  const loopBeats = 32;
  const total = 60;
  const b = mk(total + 2);
  for (let loop = 0; loop * loopBeats * beat < total; loop++) {
    const base = loop * loopBeats * beat;
    let t = base;
    const oct = loop % 2 === 1 ? 12 : 0; // putaran genap: oktaf lebih tinggi
    for (const [m, d] of mel) {
      tone(b, t, mtof(m + oct), 1.6, 0.34, BOX, 0.55);
      t += d * beat;
    }
    // iringan: arpeggio lembut + bass
    for (let bar = 0; bar < 8; bar++) {
      const ch = chords[bar];
      for (let e = 0; e < 8; e++) {
        const tt = base + (bar * 4 + e * 0.5) * beat;
        tone(b, tt, mtof(C + 12 + ch[e % 3]), 1.1, 0.1, BOX, 0.35);
      }
      tone(b, base + bar * 4 * beat, mtof(C - 12 + ch[0]), 1.6, 0.2, [[1, 1], [2, 0.15]], 0.9, 0.02);
      tone(b, base + (bar * 4 + 2) * beat, mtof(C - 12 + ch[2]), 1.2, 0.14, [[1, 1], [2, 0.15]], 0.7, 0.02);
    }
  }
  // pad lembut
  for (let bar = 0; bar < Math.ceil(total / (4 * beat)); bar++) {
    const ch = chords[bar % 8];
    for (const semi of ch) tone(b, bar * 4 * beat, mtof(C + semi), 4 * beat, 0.035, [[1, 1], [2, 0.2]], 3, 0.25);
  }
  writeWav('music.wav', norm(b.subarray(0, total * SR), 0.8));
}
