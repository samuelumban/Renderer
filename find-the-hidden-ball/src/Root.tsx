import React from 'react';
import {Composition} from 'remotion';
import {Game, type GameProps} from './Game';
import {DURATION, FPS, H, W} from './theme';

const defaultProps: GameProps = {
  level: 'medium',
  theme: 'christmas',
  seed: 7,
  showSafeArea: false,
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="FindTheHiddenBall"
    component={Game}
    durationInFrames={DURATION}
    fps={FPS}
    width={W}
    height={H}
    defaultProps={defaultProps}
  />
);
