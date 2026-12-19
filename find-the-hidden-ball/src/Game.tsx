import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {buildPlan, inOutCubic, objectState, TL} from './engine';
import {Background, Grade, Grain, SafeAreaGuide, Vignette} from './Layers';
import {ChristmasCup} from './objects/ChristmasCup';
import {LEVELS, THEMES, type LevelId, type ThemeId} from './presets';
import {Sparkle} from './Sparkle';
import {clamp01, FONT, GOLD, LAYOUT, mixColor, SAFE, SPRING} from './theme';

export type GameProps = {
  level: LevelId;
  theme: ThemeId;
  seed: number;
  showSafeArea: boolean;
};

const BALL_R = 25; // satuan viewBox cup (200)
const CUP_CENTER = 0.57; // titik tengah visual cup (rasio tinggi)
const GROUND = 0.89; // dasar cup (rasio tinggi)

type Sfx = {at: number; file: string; vol: number; rate?: number};

export const Game: React.FC<GameProps> = ({level = 'medium', theme = 'christmas', seed = 7, showSafeArea = false}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const L = LEVELS[level];
  const T = THEMES[theme];
  const plan = useMemo(() => buildPlan(level, seed), [level, seed]);
  const {n, pitch, size} = L;
  const N = n * n;
  const sp = (frame: number, config: Parameters<typeof spring>[0]['config']) =>
    spring({frame: Math.max(0, frame), fps, config});

  const cx = (col: number) => LAYOUT.gridCenterX + (col - (n - 1) / 2) * pitch;
  const cy = (row: number) => LAYOUT.gridCenterY + (row - (n - 1) / 2) * pitch;

  // ---------- fase ----------
  const revealing = f >= TL.revealStart;
  const dim = clamp01((f - TL.revealStart) / 18);
  const flyT = sp(f - TL.revealStart, SPRING.fly);
  const openS = sp(f - TL.openAt, SPRING.open);
  const riseS = sp(f - TL.openAt - 6, SPRING.lift);
  const answerScale = Math.min(1.75, 300 / size);

  // intro: cup berisi bola terangkat lalu menutup
  const introUp = sp(f - TL.liftStart, SPRING.lift);
  const introClose = inOutCubic(clamp01((f - TL.closeStart) / (TL.closeEnd - TL.closeStart)));
  const introAmt = introUp * (1 - introClose);

  // ganti warna (Hard)
  const accentMix = L.colorChange ? inOutCubic(clamp01((f - (TL.ccStart + 22)) / 18)) : 0;
  const accent = mixColor(T.paletteA.accent, T.paletteB.accent, accentMix);

  // ---------- objek ----------
  const items = Array.from({length: N}, (_, obj) => {
    const st = objectState(plan, obj, f);
    const prev = objectState(plan, obj, f - 1);
    const next = objectState(plan, obj, f + 1);
    const back = objectState(plan, obj, f - 4);
    const vx = (cx(next.col) - cx(prev.col)) / 2;
    const swayRaw = -(cx(st.col) - cx(back.col)) * 0.75;

    const isBall = obj === plan.ballObj;
    let x = cx(st.col);
    let y = cy(st.row);
    let landTau = st.landTau;
    if (isBall && landTau < 0 && !st.moving && f >= TL.closeEnd && f < TL.closeEnd + 26 && plan.moves[0] && f < plan.moves[0].start) {
      landTau = f - TL.closeEnd;
    }

    // nomor muncul stagger
    const slot = Math.round(st.row) * n + Math.round(st.col);
    const numberScale = f >= TL.numbersStart ? sp(f - TL.numbersStart - slot * 1.4, SPRING.pop) : 0;

    // ganti warna bergelombang dari tengah ke luar
    let mix = 0;
    let hop = 0;
    let hopStretch = 0;
    if (L.colorChange) {
      const s0 = objectState(plan, obj, TL.ccStart);
      const d = Math.hypot(s0.col - (n - 1) / 2, s0.row - (n - 1) / 2);
      const flip = TL.ccStart + 8 + d * 9;
      mix = inOutCubic(clamp01((f - flip) / 8));
      const tau = clamp01((f - (flip - 6)) / 22);
      hop = Math.sin(Math.PI * tau) * pitch * 0.2;
      hopStretch = Math.sin(Math.PI * tau) * 0.08;
    }

    let tilt = st.moving ? Math.max(-10, Math.min(10, vx * 1.1)) : 0;
    let sx = 1;
    let sy = 1;
    if (st.moving) {
      sx = 1.04 - 0.02 * Math.sin(Math.PI * st.t);
      sy = 1.04 + 0.05 * Math.sin(Math.PI * st.t);
    }
    let sway = Math.max(-28, Math.min(28, swayRaw)) + 2.2 * Math.sin(f * 0.12 + obj);
    if (landTau >= 0) {
      const a = Math.exp(-landTau / 6);
      const s = 0.15 * a * Math.cos(landTau * 0.5);
      sx *= 1 + s;
      sy *= 1 - s;
      sway += 12 * a * Math.sin(landTau * 0.7 + obj);
    }
    sy *= 1 + hopStretch;

    // lift / bola
    let lift = 0;
    let liftTilt = 0;
    let ballScale = 1;
    let ballRise = 0;
    let ballGlow = 0;
    let scale = 1;
    let opacity = 1;
    if (isBall) {
      lift = size * 0.7 * introAmt;
      liftTilt = -10 * introAmt;
      ballScale = 0.7 + 0.3 * Math.min(1, introUp);
    }

    if (revealing) {
      if (isBall) {
        const cxp = x;
        const cyp = y;
        x = cxp + (LAYOUT.gridCenterX - cxp) * flyT;
        y = cyp + (LAYOUT.gridCenterY - cyp) * flyT;
        scale = 1 + (answerScale - 1) * flyT;
        lift = size * 0.95 * openS;
        liftTilt = -18 * openS;
        ballRise = size * 0.62 * riseS + Math.sin(f * 0.1) * 4 * riseS;
        ballScale = 1 + 0.35 * riseS;
        ballGlow = riseS;
        tilt = 0;
      } else {
        opacity = 1 - 0.78 * dim;
        scale = 1 - 0.06 * dim;
      }
    }

    return {
      obj,
      st,
      x,
      y: y - hop,
      tilt,
      sx: sx * scale,
      sy: sy * scale,
      sway,
      lift,
      liftTilt,
      ballScale,
      ballRise,
      ballGlow,
      opacity,
      mix,
      numberScale,
      isBall,
      scale,
    };
  });

  items.sort((a, b) => {
    const za = (a.isBall && revealing ? 1000 : 0) + (a.st.moving ? 100 : 0) + a.y / 100;
    const zb = (b.isBall && revealing ? 1000 : 0) + (b.st.moving ? 100 : 0) + b.y / 100;
    return za - zb;
  });

  // ---------- kilau bola ----------
  const sparkles: React.ReactNode[] = [];
  const ballItem = items.find((i) => i.isBall)!;
  const groundOf = (it: typeof ballItem) => it.y - CUP_CENTER * size * it.scale + GROUND * size * it.scale;
  if (f >= TL.liftStart + 6 && f < TL.closeStart + 10) {
    const g = groundOf(ballItem);
    const bcy = g - BALL_R * (size / 200) * ballItem.scale;
    const glints: Array<[number, number, number]> = [
      [-0.32, -0.18, 0],
      [0.3, -0.3, 2.1],
      [0.08, 0.02, 4.2],
    ];
    glints.forEach(([ox, oy, ph], i) => {
      const pulse = Math.max(0, Math.sin(f * 0.22 + ph));
      sparkles.push(
        <Sparkle
          key={`g${i}`}
          x={ballItem.x + ox * size}
          y={bcy + oy * size}
          r={size * 0.13 * pulse * introAmt}
          rot={f * 3}
          opacity={pulse * introAmt}
        />,
      );
    });
  }
  if (f >= TL.openAt + 2) {
    const age = f - (TL.openAt + 3);
    const S = size * answerScale;
    const g = LAYOUT.gridCenterY - CUP_CENTER * S + GROUND * S;
    const bx = LAYOUT.gridCenterX;
    const by = g - BALL_R * (S / 200) - S * 0.62 * riseS;
    for (let i = 0; i < 18; i++) {
      const t = clamp01((age - (i % 3)) / 38);
      if (t <= 0 || t >= 1) continue;
      const a = (i / 18) * Math.PI * 2 + 0.3 * (i % 3);
      const dist = S * (0.55 + (i % 4) * 0.2) * (1 - Math.pow(1 - t, 2.2));
      sparkles.push(
        <Sparkle
          key={`p${i}`}
          x={bx + Math.cos(a) * dist}
          y={by + Math.sin(a) * dist}
          r={(S * 0.05 + (i % 3) * 5) * (1 - t * 0.6)}
          rot={age * 7 + i * 20}
          opacity={1 - t}
        />,
      );
    }
    // kilau tetap di sekitar bola
    for (let i = 0; i < 4; i++) {
      const pulse = Math.max(0, Math.sin(f * 0.2 + i * 1.7));
      const a = f * 0.02 + (i / 4) * Math.PI * 2;
      sparkles.push(
        <Sparkle
          key={`s${i}`}
          x={bx + Math.cos(a) * S * 0.28}
          y={by + Math.sin(a) * S * 0.2}
          r={S * 0.06 * pulse * riseS}
          rot={f * 4}
          opacity={pulse * riseS}
        />,
      );
    }
  }

  // ---------- HUD ----------
  const shuffleP = clamp01((f - TL.shuffleStart) / (TL.shuffleEnd - TL.shuffleStart));
  const barFill = f >= TL.shuffleEnd ? 1 : shuffleP;
  const countNum = 3 - Math.floor((f - TL.countStart) / 30);
  const countTau = (f - TL.countStart) % 30;
  const inCount = f >= TL.countStart && f < TL.revealStart;
  const qOpacity = clamp01((f - (TL.countStart - 6)) / 10) * (1 - clamp01((f - TL.revealStart) / 8));
  const hintOpacity =
    f < TL.numbersStart
      ? clamp01(f / 1) * (1 - clamp01((f - (TL.numbersStart - 8)) / 8))
      : clamp01((f - TL.numbersStart - 4) / 8) * (1 - clamp01((f - (TL.countStart - 8)) / 8));
  const hintText =
    f < TL.shuffleStart ? 'Perhatikan bola emasnya!' : f < TL.numbersStart ? 'Ikuti terus bola emasnya…' : 'Di mana bolanya?';
  const ansPop = sp(f - TL.openAt - 8, SPRING.text);
  const ctaOp = clamp01((f - (TL.openAt + 62)) / 14);
  const answerNumber = plan.answerSlot + 1;

  // ---------- audio ----------
  const sfx = useMemo(() => {
    const list: Sfx[] = [];
    list.push({at: TL.liftStart, file: 'audio/sparkle.wav', vol: 0.5});
    list.push({at: TL.closeEnd, file: 'audio/tok.wav', vol: 0.8});
    plan.moves.forEach((m, k) => {
      list.push({at: m.start, file: 'audio/whoosh.wav', vol: 0.32, rate: 0.9 + ((k * 37) % 20) / 100 + (18 / m.dur) * 0.1});
      const toks = Math.min(m.legs.length, 3);
      for (let i = 0; i < toks; i++) {
        list.push({at: m.start + m.dur + i * 2, file: 'audio/tok.wav', vol: 0.7, rate: 0.9 + (((k + i) * 53) % 30) / 100});
      }
    });
    if (L.colorChange) {
      list.push({at: TL.ccStart, file: 'audio/jingle.wav', vol: 0.7});
      list.push({at: TL.ccStart + 4, file: 'audio/ice.wav', vol: 0.6});
    }
    [0, 30, 60].forEach((o) => list.push({at: TL.countStart + o, file: 'audio/tick.wav', vol: 0.8}));
    list.push({at: TL.revealStart, file: 'audio/whoosh.wav', vol: 0.5, rate: 0.8});
    list.push({at: TL.openAt, file: 'audio/chime.wav', vol: 0.8});
    list.push({at: TL.openAt + 2, file: 'audio/sparkle.wav', vol: 0.7});
    return list;
  }, [plan, L.colorChange]);

  const musicVol = (frame: number) => {
    const duck =
      frame < TL.countStart - 10
        ? 1
        : frame < TL.countStart
          ? 1 - 0.7 * ((frame - (TL.countStart - 10)) / 10)
          : frame < TL.revealStart
            ? 0.3
            : frame < TL.revealStart + 24
              ? 0.3 + 0.7 * ((frame - TL.revealStart) / 24)
              : 1;
    const fade = frame > 1740 ? 1 - (frame - 1740) / 60 : 1;
    return 0.4 * duck * Math.max(0, fade);
  };

  const pillText = L.label;

  return (
    <AbsoluteFill style={{background: '#000', fontFamily: FONT, fontWeight: 800}}>
      <Background theme={T} />

      {/* ---- objek ---- */}
      <AbsoluteFill>
        {items.map((it) => (
          <div
            key={it.obj}
            style={{
              position: 'absolute',
              left: it.x - size / 2,
              top: it.y - CUP_CENTER * size,
              width: size,
              height: size,
              opacity: it.opacity,
              transformOrigin: `50% ${GROUND * 100}%`,
              transform: `rotate(${it.tilt}deg) scale(${it.sx}, ${it.sy})`,
              zIndex: Math.round(it.y),
            }}
          >
            <ChristmasCup
              uid={String(it.obj)}
              size={size}
              paletteA={T.paletteA}
              paletteB={T.paletteB}
              mix={it.mix}
              number={it.obj >= 0 ? Math.round(it.st.row) * n + Math.round(it.st.col) + 1 : undefined}
              numberScale={it.numberScale}
              hasBall={it.isBall}
              ballScale={it.ballScale}
              ballRise={it.ballRise}
              ballGlow={it.ballGlow}
              lift={it.lift}
              liftTilt={it.liftTilt}
              sway={it.sway}
            />
          </div>
        ))}
        {sparkles}
      </AbsoluteFill>

      {/* ---- teks / HUD ---- */}
      <div
        style={{
          position: 'absolute',
          left: SAFE.left,
          width: SAFE.right - SAFE.left,
          top: LAYOUT.titleTop,
          height: 70,
          textAlign: 'center',
          fontSize: 70,
          lineHeight: '70px',
          letterSpacing: 4,
          color: T.cream,
          textShadow: '0 4px 14px rgba(0,0,0,0.5)',
        }}
      >
        FIND THE HIDDEN
      </div>
      <div
        style={{
          position: 'absolute',
          left: SAFE.left,
          width: SAFE.right - SAFE.left,
          top: 232,
          height: 88,
          textAlign: 'center',
          fontSize: 120,
          lineHeight: '88px',
          letterSpacing: 10,
        }}
      >
        <span
          style={{
            background: `linear-gradient(100deg, ${GOLD.dark} 0%, ${GOLD.mid} 25%, ${GOLD.light} 45%, ${GOLD.mid} 65%, ${GOLD.dark} 100%)`,
            backgroundSize: '240% 100%',
            backgroundPosition: `${((f * 0.6) % 200) - 50}% 0`,
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
            filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.5))',
          }}
        >
          {T.hiddenName}
        </span>
      </div>

      {/* pill level + bar progres */}
      <div
        style={{
          position: 'absolute',
          left: SAFE.left,
          top: LAYOUT.pillTop,
          width: 210,
          height: LAYOUT.pillBottom - LAYOUT.pillTop,
          borderRadius: 40,
          background: accent,
          color: '#fff',
          fontSize: 32,
          letterSpacing: 3,
          lineHeight: `${LAYOUT.pillBottom - LAYOUT.pillTop}px`,
          textAlign: 'center',
          boxShadow: `0 6px 20px ${accent}66`,
        }}
      >
        {pillText}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 300,
          top: LAYOUT.pillTop + 22,
          width: SAFE.right - 300,
          height: 22,
          borderRadius: 11,
          background: 'rgba(255,255,255,0.16)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${barFill * 100}%`,
            height: '100%',
            borderRadius: 11,
            background: `linear-gradient(90deg, ${accent}, ${mixColor(accent, '#ffffff', 0.45)})`,
          }}
        />
      </div>

      {/* petunjuk */}
      <div
        style={{
          position: 'absolute',
          left: SAFE.left,
          width: SAFE.right - SAFE.left,
          top: 1415,
          textAlign: 'center',
          fontSize: 40,
          color: T.cream,
          opacity: hintOpacity * 0.85,
          letterSpacing: 1,
        }}
      >
        {hintText}
      </div>

      {/* pertanyaan + hitung mundur */}
      {qOpacity > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: SAFE.left,
            width: SAFE.right - SAFE.left,
            top: LAYOUT.hudTop,
            height: 92,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 26,
            opacity: qOpacity,
          }}
        >
          <div style={{position: 'relative', width: 92, height: 92, transform: `scale(${inCount ? 1 + 0.3 * Math.exp(-countTau / 5) : 1})`}}>
            <svg width={92} height={92} viewBox="0 0 92 92" style={{position: 'absolute', inset: 0}}>
              <circle cx={46} cy={46} r={40} fill="rgba(0,0,0,0.35)" stroke="rgba(255,255,255,0.2)" strokeWidth={7} />
              <circle
                cx={46}
                cy={46}
                r={40}
                fill="none"
                stroke={accent}
                strokeWidth={7}
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 40}
                strokeDashoffset={2 * Math.PI * 40 * (inCount ? inOutCubic(countTau / 30) : 1)}
                transform="rotate(-90 46 46)"
              />
            </svg>
            <div style={{position: 'absolute', inset: 0, textAlign: 'center', lineHeight: '92px', fontSize: 54, color: T.cream}}>
              {inCount ? Math.max(1, countNum) : ''}
            </div>
          </div>
          <div style={{fontSize: 44, color: T.cream, textShadow: '0 3px 10px rgba(0,0,0,0.5)'}}>
            Di {T.objectName} nomor berapa?
          </div>
        </div>
      )}

      {/* jawaban + CTA */}
      {f >= TL.openAt + 6 && (
        <>
          <div
            style={{
              position: 'absolute',
              left: SAFE.left,
              width: SAFE.right - SAFE.left,
              top: 1388,
              height: 62,
              textAlign: 'center',
              fontSize: 54,
              lineHeight: '62px',
              letterSpacing: 2,
              transform: `scale(${ansPop})`,
              opacity: clamp01(ansPop * 2),
            }}
          >
            <span
              style={{
                background: `linear-gradient(180deg, ${GOLD.light}, ${GOLD.mid} 55%, ${GOLD.dark})`,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
                filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.55))',
              }}
            >
              JAWABAN: {T.objectName} {answerNumber}
            </span>
          </div>
          <div
            style={{
              position: 'absolute',
              left: SAFE.left,
              width: SAFE.right - SAFE.left,
              top: 1456,
              height: 40,
              textAlign: 'center',
              fontSize: 33,
              lineHeight: '40px',
              color: T.cream,
              opacity: ctaOp,
              transform: `translateY(${(1 - ctaOp) * 12}px)`,
            }}
          >
            Tulis skor fokusmu di komentar!
          </div>
        </>
      )}

      <Grade />
      <Grain />
      <Vignette />
      {showSafeArea && <SafeAreaGuide />}

      {/* ---- audio (disintesis oleh scripts/sfx.js) ---- */}
      <Audio src={staticFile(T.musicFile)} volume={musicVol} />
      {sfx.map((s, i) => (
        <Sequence key={i} from={Math.max(0, s.at - 2)} durationInFrames={110} layout="none">
          <Audio src={staticFile(s.file)} volume={s.vol} playbackRate={s.rate ?? 1} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
