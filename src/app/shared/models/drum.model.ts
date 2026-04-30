/**
 * Drum identifiers, labels, and emoji for all supported drums.
 */

export type DrumId =
  | 'kick'
  | 'snare'
  | 'hat-closed'
  | 'hat-open'
  | 'crash'
  | 'ride'
  | 'tom-high'
  | 'tom-mid'
  | 'tom-low'
  | 'tom-floor'
  | 'splash';

export interface DrumInfo {
  readonly id: DrumId;
  readonly label: string;
  readonly shortLabel: string;
  readonly emoji: string;
  readonly description: string;
  /** CSS colour used for this drum's pad. */
  readonly color: string;
}

export const ALL_DRUMS: readonly DrumInfo[] = [
  {
    id: 'kick',
    label: 'Kick (Bass Drum)',
    shortLabel: 'Kick',
    emoji: '\uD83E\uDDB6',
    description: 'The deep, punchy thud you feel in your chest. Played with a foot pedal.',
    color: '#ef4444',
  },
  {
    id: 'snare',
    label: 'Snare Drum',
    shortLabel: 'Snare',
    emoji: '\uD83E\uDD41',
    description: 'The sharp, crackling hit with metal wires (snares) buzzing underneath.',
    color: '#f59e0b',
  },
  {
    id: 'hat-closed',
    label: 'Closed Hi-Hat',
    shortLabel: 'Closed HH',
    emoji: '\uD83E\uDD4F',
    description: 'Two cymbals pressed together — a tight, crisp "tick" sound.',
    color: '#22d3ee',
  },
  {
    id: 'hat-open',
    label: 'Open Hi-Hat',
    shortLabel: 'Open HH',
    emoji: '\uD83D\uDD14',
    description: 'The same two cymbals left apart — a sizzling, sustained wash.',
    color: '#06b6d4',
  },
  {
    id: 'crash',
    label: 'Crash Cymbal',
    shortLabel: 'Crash',
    emoji: '\uD83D\uDCA5',
    description: 'A big, explosive cymbal hit that marks transitions and accents.',
    color: '#ec4899',
  },
  {
    id: 'ride',
    label: 'Ride Cymbal',
    shortLabel: 'Ride',
    emoji: '\u2728',
    description: 'A shimmering, sustained cymbal used for steady rhythmic patterns.',
    color: '#a855f7',
  },
  {
    id: 'tom-high',
    label: 'High Tom',
    shortLabel: 'Hi Tom',
    emoji: '\uD83D\uDD3A',
    description: 'The smallest mounted tom — highest pitched of the toms.',
    color: '#84cc16',
  },
  {
    id: 'tom-mid',
    label: 'Mid Tom',
    shortLabel: 'Mid Tom',
    emoji: '\u26AB',
    description: 'The middle-pitched mounted tom — fills and rolls live here.',
    color: '#10b981',
  },
  {
    id: 'tom-low',
    label: 'Low Tom',
    shortLabel: 'Low Tom',
    emoji: '\uD83D\uDD35',
    description: 'The larger mounted tom with a deeper, rounder tone.',
    color: '#6366f1',
  },
  {
    id: 'tom-floor',
    label: 'Floor Tom',
    shortLabel: 'Floor Tom',
    emoji: '\uD83D\uDFE4',
    description: 'The deepest tom, resting on the floor — thunderous low fills.',
    color: '#8b5cf6',
  },
  {
    id: 'splash',
    label: 'Splash Cymbal',
    shortLabel: 'Splash',
    emoji: '\uD83D\uDCA6',
    description: 'A small, quick cymbal — bright and short like a water splash.',
    color: '#14b8a6',
  },
];

export function getDrumInfo(id: DrumId): DrumInfo {
  const info = ALL_DRUMS.find((d) => d.id === id);
  if (!info) throw new Error(`Unknown drum id: ${id}`);
  return info;
}

/** The basic 4-drum starter kit. */
export const DRUMS_BASIC: readonly DrumId[] = ['kick', 'snare', 'hat-closed', 'crash'];
/** 6 drums — add open hi-hat and ride. */
export const DRUMS_STANDARD: readonly DrumId[] = ['kick', 'snare', 'hat-closed', 'hat-open', 'crash', 'ride'];
/** 8 drums — add high tom and low tom. */
export const DRUMS_EXTENDED: readonly DrumId[] = ['kick', 'snare', 'hat-closed', 'hat-open', 'crash', 'ride', 'tom-high', 'tom-low'];
/** Full kit — all 11 drums. */
export const DRUMS_FULL: readonly DrumId[] = ALL_DRUMS.map((d) => d.id);
