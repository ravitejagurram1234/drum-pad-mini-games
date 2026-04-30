import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed,
  HostListener,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  trigger,
  transition,
  style,
  animate,
} from '@angular/animations';

import { DrumService } from '../../core/services/drum.service';
import { ProgressService } from '../../core/services/progress.service';
import {
  TapLevel,
  TapLevelId,
  getTapLevel,
  isTapLevelId,
} from '../../shared/models/level.model';
import { StatsBadgeComponent } from '../../shared/components/stats-badge/stats-badge.component';
import { InfoButtonComponent } from '../../shared/components/info-button/info-button.component';

type Phase = 'idle' | 'countdown' | 'playing' | 'done';
type TapGrade = 'perfect' | 'good' | 'miss';

interface TapResult {
  readonly offsetMs: number;
  readonly grade: TapGrade;
}

const PERFECT_THRESHOLD = 40;  // ms
const GOOD_THRESHOLD    = 80;  // ms
const TOTAL_BEATS       = 16;
const COUNTDOWN_BEATS   = 4;

function gradeOffset(ms: number): TapGrade {
  if (ms <= PERFECT_THRESHOLD) return 'perfect';
  if (ms <= GOOD_THRESHOLD)    return 'good';
  return 'miss';
}

@Component({
  selector: 'app-tap-to-beat',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, StatsBadgeComponent, InfoButtonComponent],
  animations: [
    trigger('fadeSlideIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-8px)' }),
        animate('260ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ]),
  ],
  templateUrl: './tap-to-beat.component.html',
  styleUrl: './tap-to-beat.component.scss',
})
export class TapToBeatComponent implements OnInit, OnDestroy {
  private readonly drum     = inject(DrumService);
  private readonly progress = inject(ProgressService);
  private readonly route    = inject(ActivatedRoute);
  private readonly router   = inject(Router);

  // ── Level ──────────────────────────────────────────────────────────────────

  readonly level = signal<TapLevel | null>(null);

  // ── Game state ─────────────────────────────────────────────────────────────

  readonly phase      = signal<Phase>('idle');
  readonly beatIndex  = signal(0);         // 0-based within TOTAL_BEATS
  readonly countdownBeat = signal(0);      // 0-based within countdown
  readonly taps       = signal<TapResult[]>([]);
  readonly lastGrade  = signal<TapGrade | null>(null);
  readonly lastOffsetMs = signal<number | null>(null);
  readonly streak     = signal(0);
  readonly bestStreak = signal(0);
  readonly padFlash   = signal(false);

  // Timing state (not signals — internal only)
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private beatTimestamps: number[] = [];  // performance.now() of each beat
  private tapUsedForBeat: boolean[] = [];

  readonly perfectCount = computed(() => this.taps().filter((t) => t.grade === 'perfect').length);
  readonly goodCount    = computed(() => this.taps().filter((t) => t.grade === 'good').length);
  readonly missCount    = computed(() => this.taps().filter((t) => t.grade === 'miss').length);

  readonly accuracy = computed(() => {
    const t = this.taps();
    if (t.length === 0) return 0;
    return Math.round((this.perfectCount() / t.length) * 100);
  });

  readonly infoParagraphs: readonly string[] = [
    'A metronome clicks at the chosen BPM. Tap the pad exactly on each click.',
    'Green (< 40ms off) = perfect. Yellow (< 80ms) = good. Red = miss.',
    'Streak counts consecutive perfect taps. 16 beats per round.',
    'Press Space or click/tap the big pad.',
  ];

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  ngOnInit(): void {
    const param = this.route.snapshot.paramMap.get('levelId');
    if (!isTapLevelId(param)) {
      this.router.navigate(['/tap-to-beat']);
      return;
    }
    const lvl = getTapLevel(Number(param) as TapLevelId);
    this.level.set(lvl);
    this.bestStreak.set(this.progress.getTapLevelBest(lvl.id));
  }

  ngOnDestroy(): void {
    this.stopMetronome();
    this.drum.suspend();
  }

  // ── Keyboard ──────────────────────────────────────────────────────────────

  @HostListener('window:keydown', ['$event'])
  onKeydown(e: KeyboardEvent): void {
    if (e.repeat) return;
    if (e.key === ' ') {
      e.preventDefault();
      if (this.phase() === 'idle' || this.phase() === 'done') {
        this.startRound();
      } else if (this.phase() === 'playing') {
        this.handleTap();
      }
    }
  }

  // ── Actions ────────────────────────────────────────────────────────────────

  startRound(): void {
    const lvl = this.level();
    if (!lvl) return;

    this.stopMetronome();
    this.taps.set([]);
    this.beatIndex.set(0);
    this.countdownBeat.set(0);
    this.streak.set(0);
    this.lastGrade.set(null);
    this.lastOffsetMs.set(null);
    this.padFlash.set(false);
    this.beatTimestamps = [];
    this.tapUsedForBeat = [];

    // Start with countdown
    this.phase.set('countdown');
    const intervalMs = 60000 / lvl.bpm;
    let countdownIndex = 0;

    // Play first countdown click immediately
    this.drum.playClick(true);
    this.countdownBeat.set(1);

    this.intervalId = setInterval(() => {
      countdownIndex++;

      if (countdownIndex < COUNTDOWN_BEATS) {
        // Still in countdown
        this.drum.playClick(countdownIndex === COUNTDOWN_BEATS - 1);
        this.countdownBeat.set(countdownIndex + 1);
      } else if (countdownIndex === COUNTDOWN_BEATS) {
        // First real beat
        this.phase.set('playing');
        this.countdownBeat.set(0);
        this.onBeat(0);
      } else {
        // Subsequent real beats
        const beatIdx = countdownIndex - COUNTDOWN_BEATS;
        if (beatIdx < TOTAL_BEATS) {
          // Grade previous beat if user didn't tap
          this.gradeMissedBeat(beatIdx - 1);
          this.onBeat(beatIdx);
        } else {
          // Round over
          this.gradeMissedBeat(TOTAL_BEATS - 1);
          this.finishRound();
        }
      }
    }, intervalMs);
  }

  handleTap(): void {
    if (this.phase() !== 'playing') return;

    const now = performance.now();
    const currentBeat = this.beatIndex();

    // Flash the pad
    this.padFlash.set(true);
    setTimeout(() => this.padFlash.set(false), 120);

    // Play a kick on tap
    this.drum.playKick();

    // Find the closest beat timestamp
    if (this.beatTimestamps.length === 0) return;

    // Check current beat and next beat (in case tap is early for next beat)
    let bestOffset = Infinity;
    let bestBeatIdx = -1;

    for (let i = 0; i < this.beatTimestamps.length; i++) {
      const offset = Math.abs(now - this.beatTimestamps[i]);
      if (offset < bestOffset) {
        bestOffset = offset;
        bestBeatIdx = i;
      }
    }

    // Don't double-count a beat
    if (bestBeatIdx >= 0 && !this.tapUsedForBeat[bestBeatIdx]) {
      this.tapUsedForBeat[bestBeatIdx] = true;
      const grade = gradeOffset(bestOffset);
      const result: TapResult = { offsetMs: Math.round(bestOffset), grade };

      this.taps.update((t) => [...t, result]);
      this.lastGrade.set(grade);
      this.lastOffsetMs.set(Math.round(bestOffset));

      if (grade === 'perfect') {
        this.streak.update((s) => s + 1);
        const newStreak = this.streak();
        if (newStreak > this.bestStreak()) this.bestStreak.set(newStreak);
      } else {
        this.streak.set(0);
      }
    }
  }

  onPadClick(): void {
    if (this.phase() === 'idle' || this.phase() === 'done') {
      this.startRound();
    } else if (this.phase() === 'playing') {
      this.handleTap();
    }
  }

  backToLevels(): void {
    this.stopMetronome();
    this.endSession();
    this.router.navigate(['/tap-to-beat']);
  }

  // ── Internal ──────────────────────────────────────────────────────────────

  private onBeat(index: number): void {
    this.beatIndex.set(index);
    const ts = performance.now();
    this.beatTimestamps[index] = ts;
    this.tapUsedForBeat[index] = false;
    this.drum.playClick(index % 4 === 0);
  }

  private gradeMissedBeat(beatIdx: number): void {
    if (beatIdx < 0 || beatIdx >= this.beatTimestamps.length) return;
    if (this.tapUsedForBeat[beatIdx]) return; // already tapped

    // Beat was missed
    this.tapUsedForBeat[beatIdx] = true;
    const result: TapResult = { offsetMs: 999, grade: 'miss' };
    this.taps.update((t) => [...t, result]);
    this.lastGrade.set('miss');
    this.lastOffsetMs.set(null);
    this.streak.set(0);
  }

  private finishRound(): void {
    this.stopMetronome();
    this.phase.set('done');
    this.endSession();
  }

  private endSession(): void {
    const lvl = this.level();
    if (!lvl) return;
    const t = this.taps();
    if (t.length > 0) {
      const perfect = t.filter((r) => r.grade === 'perfect').length;
      this.progress.recordRoundEnd('tap-to-beat', this.bestStreak(), perfect, t.length);
      this.progress.recordTapLevelStreak(lvl.id, this.bestStreak());
    }
  }

  private stopMetronome(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  // ── Template helpers ──────────────────────────────────────────────────────

  levelBest(): number {
    const l = this.level();
    return l ? this.progress.getTapLevelBest(l.id) : 0;
  }

  gradeColor(grade: TapGrade | null): string {
    switch (grade) {
      case 'perfect': return 'var(--color-success)';
      case 'good':    return 'var(--color-warning)';
      case 'miss':    return 'var(--color-error)';
      default:        return 'var(--color-text-muted)';
    }
  }
}
