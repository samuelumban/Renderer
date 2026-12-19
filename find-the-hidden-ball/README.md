# FIND THE HIDDEN BALL (Remotion)

Satu video = satu level. 1080x1920, 30 fps, 1800 frame (60 dtk). Komposisi: `FindTheHiddenBall`
dengan props `{ level: 'easy'|'medium'|'hard', theme: 'christmas', seed: number, showSafeArea: boolean }`.

- `src/presets.ts` LEVELS + THEMES · `src/theme.ts` font/easing/spring/safe area
- `src/engine.ts` aturan gerak + pelacakan bola (permutasi) · `src/Game.tsx` · `src/Layers.tsx`
- `src/objects/ChristmasCup.tsx` objek cup tema Natal · `scripts/sfx.js` sintesis audio (WAV)

Perintah: `npm install`, `npm run check` (uji aturan gerak, tanpa render), `npm run studio`, `npm run render`.
Default props: medium · christmas · seed 7.
