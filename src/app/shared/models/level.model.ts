/**
 * Level definitions for all three drum mini-games.
 */

import {
  DrumId,
  DRUMS_BASIC,
  DRUMS_STANDARD,
  DRUMS_EXTENDED,
  DRUMS_FULL,
} from './drum.model';

// ─── Name That Drum ─────────────────────────────────────────────────────────

export type DrumLevelId = 1 | 2 | 3 | 4;

export interface DrumLevel {
  readonly id: DrumLevelId;
  readonly title: string;
  readonly subtitle: string;
  readonly description: string;
  readonly pool: readonly DrumId[];
  readonly choiceCount: number;
  readonly accentVar: string;
}

export const DRUM_LEVELS: readonly DrumLevel[] = [
  {
    id: 1,
    title: 'Core Four',
    subtitle: 'Kick \u00B7 Snare \u00B7 Closed HH \u00B7 Crash',
    description: 'The four foundational drums every beginner learns first.',
    pool: DRUMS_BASIC,
    choiceCount: 4,
    accentVar: '--color-beginner',
  },
  {
    id: 2,
    title: 'Standard Kit',
    subtitle: '+ Open HH \u00B7 Ride',
    description: 'Add the open hi-hat and ride cymbal — two essential cymbal voices.',
    pool: DRUMS_STANDARD,
    choiceCount: 6,
    accentVar: '--color-beginner',
  },
  {
    id: 3,
    title: 'Extended Kit',
    subtitle: '+ High Tom \u00B7 Low Tom',
    description: 'Two toms join the mix. Can you hear the pitch difference?',
    pool: DRUMS_EXTENDED,
    choiceCount: 6,
    accentVar: '--color-intermediate',
  },
  {
    id: 4,
    title: 'Full Kit',
    subtitle: 'All 11 drums',
    description: 'Every drum in the kit including floor tom, mid tom, and splash cymbal.',
    pool: DRUMS_FULL,
    choiceCount: 6,
    accentVar: '--color-expert',
  },
];

export function getDrumLevel(id: DrumLevelId): DrumLevel {
  const level = DRUM_LEVELS.find((l) => l.id === id);
  if (!level) throw new Error(`Unknown drum level id: ${id}`);
  return level;
}

export function isDrumLevelId(value: string | null): value is `${DrumLevelId}` {
  return value === '1' || value === '2' || value === '3' || value === '4';
}

// ─── Tap to the Beat ────────────────────────────────────────────────────────

export type TapLevelId = 1 | 2 | 3;

export interface TapLevel {
  readonly id: TapLevelId;
  readonly title: string;
  readonly subtitle: string;
  readonly description: string;
  readonly bpm: number;
  readonly accentVar: string;
}

export const TAP_LEVELS: readonly TapLevel[] = [
  {
    id: 1,
    title: 'Slow & Steady',
    subtitle: '60 BPM',
    description: 'One beat per second — like a resting heartbeat. Focus on locking in.',
    bpm: 60,
    accentVar: '--color-beginner',
  },
  {
    id: 2,
    title: 'Mid-Tempo',
    subtitle: '90 BPM',
    description: 'A comfortable walking tempo. Stay loose, stay on the click.',
    bpm: 90,
    accentVar: '--color-intermediate',
  },
  {
    id: 3,
    title: 'Up-Tempo',
    subtitle: '120 BPM',
    description: 'Standard pop/rock tempo — two beats per second. Test your reflexes.',
    bpm: 120,
    accentVar: '--color-expert',
  },
];

export function getTapLevel(id: TapLevelId): TapLevel {
  const level = TAP_LEVELS.find((l) => l.id === id);
  if (!level) throw new Error(`Unknown tap level id: ${id}`);
  return level;
}

export function isTapLevelId(value: string | null): value is `${TapLevelId}` {
  return value === '1' || value === '2' || value === '3';
}

// ─── Echo the Pattern ───────────────────────────────────────────────────────

export type EchoLevelId = 1 | 2 | 3;

export interface EchoLevel {
  readonly id: EchoLevelId;
  readonly title: string;
  readonly subtitle: string;
  readonly description: string;
  /** Which drum pads are active at this level. */
  readonly pads: readonly DrumId[];
  readonly accentVar: string;
}

export const ECHO_LEVELS: readonly EchoLevel[] = [
  {
    id: 1,
    title: 'Two Pads',
    subtitle: 'Kick + Snare',
    description: 'Just two sounds to tell apart. Focus on the pattern, not the drums.',
    pads: ['kick', 'snare'],
    accentVar: '--color-beginner',
  },
  {
    id: 2,
    title: 'Three Pads',
    subtitle: 'Kick + Snare + Hi-Hat',
    description: 'A third voice enters. The hi-hat adds a bright contrast.',
    pads: ['kick', 'snare', 'hat-closed'],
    accentVar: '--color-intermediate',
  },
  {
    id: 3,
    title: 'Four Pads',
    subtitle: 'Kick + Snare + Hi-Hat + Tom',
    description: 'Four distinct voices — listen carefully to the timbre of each.',
    pads: ['kick', 'snare', 'hat-closed', 'tom-high'],
    accentVar: '--color-expert',
  },
];

export function getEchoLevel(id: EchoLevelId): EchoLevel {
  const level = ECHO_LEVELS.find((l) => l.id === id);
  if (!level) throw new Error(`Unknown echo level id: ${id}`);
  return level;
}

export function isEchoLevelId(value: string | null): value is `${EchoLevelId}` {
  return value === '1' || value === '2' || value === '3';
}
