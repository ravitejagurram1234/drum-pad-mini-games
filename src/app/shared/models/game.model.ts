/**
 * Shared game-id type and labels for the three drum mini-games.
 */

export type GameId = 'name-that-drum' | 'tap-to-beat' | 'echo-pattern';

export interface GameMeta {
  readonly id: GameId;
  readonly title: string;
  readonly tagline: string;
  readonly emoji: string;
  readonly route: string;
  readonly accentVar: string;
  readonly accentGlowVar: string;
}

export const GAMES: readonly GameMeta[] = [
  {
    id: 'name-that-drum',
    title: 'Name That Drum',
    tagline: 'Hear a drum. Pick which one it is.',
    emoji: '\uD83E\uDD41',
    route: 'name-that-drum',
    accentVar: '--color-game-name',
    accentGlowVar: '--color-game-name-glow',
  },
  {
    id: 'tap-to-beat',
    title: 'Tap to the Beat',
    tagline: 'Tap in sync with the metronome.',
    emoji: '\u23F1\uFE0F',
    route: 'tap-to-beat',
    accentVar: '--color-game-tap',
    accentGlowVar: '--color-game-tap-glow',
  },
  {
    id: 'echo-pattern',
    title: 'Echo the Pattern',
    tagline: 'Hear a rhythm. Tap it back.',
    emoji: '\uD83D\uDD01',
    route: 'echo-pattern',
    accentVar: '--color-game-echo',
    accentGlowVar: '--color-game-echo-glow',
  },
];
