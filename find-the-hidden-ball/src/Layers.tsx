import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {mulberry32} from './engine';
import type {ThemeConfig} from './presets';
import {FONT, H, LAYOUT, SAFE, W} from './theme';

/** Lapisan 1: latar penuh layar (dekorasi boleh di luar safe area). */
export const Background: React.FC<{theme: ThemeConfig}> = ({theme}) => {
  const f = useCurrentFrame();

  const bokeh = useMemo(() => {
    const r = mulberry32(11);
    return Array.from({length: 16}, (_, i) => ({
      x: r() * W,
      y: r() * H,
      rad: 50 + r() * 90,
      color: theme.bokeh[i % theme.bokeh.length],
      ph: r() * 6.28,
      dx: (r() - 0.5) * 0.25,
    }));
  }, [theme]);

  const snow = useMemo(() => {
    const r = mulberry32(5);
    return Array.from({length: 70}, () => ({
      x: r() * W,
      y: r() * H,
      sp: 1.3 + r() * 2.8,
      sz: 3 + r() * 6,
      amp: 10 + r() * 24,
      ph: r() * 6.28,
      op: 0.35 + r() * 0.55,
    }));
  }, []);

  const bulbs = useMemo(() => {
    const out: Array<{x: number; y: number; c: string}> = [];
    const seg = 4;
    for (let s = 0; s < seg; s++) {
      for (let i = 0; i < 6; i++) {
        const t = i / 6;
        const x = (s + t) * (W / seg);
        const y = 22 + Math.sin(t * Math.PI) * 52;
        out.push({x, y, c: theme.lights[(s * 6 + i) % theme.lights.length]});
      }
    }
    return out;
  }, [theme]);

  const sagPath = useMemo(() => {
    let d = `M0 22`;
    const seg = 4;
    for (let s = 0; s < seg; s++) {
      const x0 = s * (W / seg);
      const x1 = (s + 1) * (W / seg);
      d += ` Q${(x0 + x1) / 2} ${22 + 104} ${x1} 22`;
    }
    return d;
  }, []);

  const fir = useMemo(() => {
    const r = mulberry32(21);
    // satu cabang: batang dari (0,0) ke arah (1,-0.62), jarum di kiri-kanan
    const needles: Array<{x: number; y: number; a: number; l: number; c: number}> = [];
    for (let i = 0; i < 40; i++) {
      const t = i / 40;
      const bx = t * 430;
      const by = -t * 270;
      for (const side of [-1, 1]) {
        needles.push({x: bx, y: by, a: side * (38 + r() * 22), l: 46 + (1 - t) * 38 + r() * 14, c: r()});
      }
    }
    return needles;
  }, []);

  const Branch = ({flip}: {flip: boolean}) => (
    <svg
      width={560}
      height={400}
      viewBox="-40 -330 560 400"
      style={{position: 'absolute', bottom: 0, [flip ? 'right' : 'left']: 0, transform: flip ? 'scaleX(-1)' : undefined}}
    >
      <path d="M0 0 L430 -270" stroke="#2b1a10" strokeWidth="9" strokeLinecap="round" />
      {fir.map((n, i) => {
        const ang = (-32 + n.a) * (Math.PI / 180);
        return (
          <line
            key={i}
            x1={n.x}
            y1={n.y}
            x2={n.x + Math.cos(ang) * n.l}
            y2={n.y + Math.sin(ang) * n.l}
            stroke={n.c > 0.5 ? '#14513a' : '#0c3a29'}
            strokeWidth={6}
            strokeLinecap="round"
          />
        );
      })}
      {[60, 150, 250, 330].map((x, i) => (
        <circle key={i} cx={x} cy={-x * 0.62 + (i % 2 ? 22 : -18)} r={9} fill="#d92f55" />
      ))}
    </svg>
  );

  return (
    <AbsoluteFill style={{background: `linear-gradient(180deg, ${theme.bgTop} 0%, ${theme.bgBottom} 100%)`}}>
      {bokeh.map((b, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: b.x + Math.sin(f * 0.01 + b.ph) * 30 + f * b.dx - b.rad,
            top: b.y + Math.cos(f * 0.008 + b.ph) * 24 - b.rad,
            width: b.rad * 2,
            height: b.rad * 2,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${b.color} 0%, transparent 68%)`,
            opacity: 0.1 + 0.1 * (0.5 + 0.5 * Math.sin(f * 0.04 + b.ph)),
          }}
        />
      ))}

      <Branch flip={false} />
      <Branch flip />

      {theme.snow &&
        snow.map((s, i) => {
          const y = ((s.y + f * s.sp) % (H + 40)) - 20;
          const x = s.x + Math.sin(f * 0.03 + s.ph) * s.amp;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                width: s.sz,
                height: s.sz,
                borderRadius: '50%',
                background: '#fff',
                opacity: s.op,
              }}
            />
          );
        })}

      {/* untaian lampu di tepi atas (di luar safe area) */}
      <svg width={W} height={140} style={{position: 'absolute', left: 0, top: 0}}>
        <path d={sagPath} stroke="#120508" strokeWidth={4} fill="none" />
        {bulbs.map((b, i) => {
          const tw = 0.6 + 0.4 * Math.sin(f * 0.14 + i * 1.7);
          return (
            <g key={i}>
              <circle cx={b.x} cy={b.y + 12} r={26} fill={b.c} opacity={0.14 * tw} />
              <ellipse cx={b.x} cy={b.y + 12} rx={8} ry={12} fill={b.c} opacity={0.55 + 0.45 * tw} />
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** Grade warna hangat. */
export const Grade: React.FC = () => (
  <AbsoluteFill
    style={{
      background: 'linear-gradient(180deg, rgba(255,170,100,0.07) 0%, rgba(110,0,40,0.12) 100%)',
      mixBlendMode: 'soft-light',
      pointerEvents: 'none',
    }}
  />
);

const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 0'/></filter><rect width='256' height='256' filter='url(%23n)'/></svg>\")";

export const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        backgroundImage: NOISE,
        backgroundSize: '256px 256px',
        backgroundPosition: `${(f * 53) % 256}px ${(f * 91) % 256}px`,
        opacity: 0.07,
        mixBlendMode: 'overlay',
        pointerEvents: 'none',
      }}
    />
  );
};

export const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{
      background: 'radial-gradient(ellipse 75% 62% at 50% 50%, transparent 55%, rgba(0,0,0,0.55) 100%)',
      pointerEvents: 'none',
    }}
  />
);

/** Garis bantu area aman TikTok (prop showSafeArea). */
export const SafeAreaGuide: React.FC = () => {
  const tint = 'rgba(255,40,40,0.22)';
  const band = (top: number, bottom: number, label: string) => (
    <>
      <div style={{position: 'absolute', left: 0, right: 0, top, height: 0, borderTop: '2px dashed rgba(0,220,255,0.7)'}} />
      <div style={{position: 'absolute', left: 8, top: top + 2, fontFamily: FONT, fontSize: 18, color: 'rgba(0,220,255,0.95)'}}>
        {label} {top}–{bottom}
      </div>
    </>
  );
  return (
    <AbsoluteFill style={{pointerEvents: 'none', zIndex: 50}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: W, height: SAFE.top, background: tint}} />
      <div style={{position: 'absolute', left: 0, top: SAFE.bottom, width: W, height: H - SAFE.bottom, background: tint}} />
      <div style={{position: 'absolute', left: SAFE.right, top: SAFE.top, width: W - SAFE.right, height: SAFE.bottom - SAFE.top, background: tint}} />
      <div style={{position: 'absolute', left: 0, top: SAFE.top, width: SAFE.left, height: SAFE.bottom - SAFE.top, background: tint}} />
      <div
        style={{
          position: 'absolute',
          left: SAFE.left,
          top: SAFE.top,
          width: SAFE.right - SAFE.left,
          height: SAFE.bottom - SAFE.top,
          border: '3px dashed #fff',
          boxSizing: 'border-box',
        }}
      />
      <div style={{position: 'absolute', left: SAFE.centerX, top: SAFE.top, width: 0, height: SAFE.bottom - SAFE.top, borderLeft: '2px dashed rgba(255,255,0,0.8)'}} />
      {band(LAYOUT.titleTop, LAYOUT.titleBottom, 'judul')}
      {band(LAYOUT.pillTop, LAYOUT.pillBottom, 'pill+bar')}
      {band(LAYOUT.gridTop, LAYOUT.gridBottom, 'grid')}
      {band(LAYOUT.hudTop, LAYOUT.hudBottom, 'hud')}
    </AbsoluteFill>
  );
};
