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
  keyframes,
} from '@angular/animations';

import { DrumService } from '../../core/services/drum.service';
import { ProgressService } from '../../core/services/progress.service';
import {
  EchoLevel,
  EchoLevelId,
  getEchoLevel,
  isEchoLevelId,
} from '../../shared/models/level.model';
import { DrumId, getDrumInfo, DrumInfo } from '../../shared/models/drum.model';
import { StatsBadgeComponent } from '../../shared/components/stats-badge/stats-badge.component';
import { SuccessBurstComponent } from '../../shared/components/success-burst/success-burst.component';
import { InfoButtonComponent } from '../../shared/components/info-button/info-button.component';

type Phase = 'idle' | 'listening' | 'replaying' | 'success' | 'fail';

const GAP_MS         = 480;
const FLASH_MS       = 300;
const SUCCESS_HOLD   = 1400;
const FAIL_HOLD      = 2000;
const HINT_FLASH_MS  = 800;
const PAD_KEYS       = ['a', 's', 'd', 'f'];

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

@Component({
  selector: 'app-echo-pattern',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, StatsBadgeComponent, SuccessBurstComponent, InfoButtonComponent],
  animations: [
    trigger('fadeSlideIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-8px)' }),
        animate('260ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ]),
    trigger('shake', [
      transition('false => true', [
        animate(
          '500ms ease',
          keyframes([
            style({ transform: 'translateX(0)',     offset: 0    }),
            style({ transform: 'translateX(-10px)', offset: 0.15 }),
            style({ transform: 'translateX(10px)',  offset: 0.30 }),
            style({ transform: 'translateX(-8px)',  offset: 0.45 }),
            style({ transform: 'translateX(8px)',   offset: 0.60 }),
            style({ transform: 'translateX(-4px)',  offset: 0.75 }),
            style({ transform: 'translateX(4px)',   offset: 0.88 }),
            style({ transform: 'translateX(0)',     offset: 1    }),
          ]),
        ),
      ]),
    ]),
  ],
  templateUrl: './echo-pattern.component.html',
  styleUrl: './echo-pattern.component.scss',
})
export class EchoPatternComponent implements OnInit, OnDestroy {
  private readonly drum     = inject(DrumService);
  private readonly progress = inject(ProgressService);
  private readonly route    = inject(ActivatedRoute);
  private readonly router   = inject(Router);

  // ── Level ──────────────────────────────────────────────────────────────────

  readonly level = signal<EchoLevel | null>(null);
  readonly pads  = signal<readonly DrumInfo[]>([]);

  // ── Game state ─────────────────────────────────────────────────────────────

  readonly phase         = signal<Phase>('idle');
  readonly sequence      = signal<DrumId[]>([]);
  readonly userIndex     = signal(0);
  readonly retryAvailable = signal(true);

  readonly activeKey  = signal<DrumId | null>(null);
  readonly errorKey   = signal<DrumId | null>(null);
  readonly hintKey    = signal<DrumId | null>(null);
  readonly isShaking  = signal(false);
  readonly showBurst  = signal(false);

  readonly sessionBest  = signal(0);
  readonly patternsCompleted = signal(0);
  readonly lengthReached = signal(0);

  readonly statusLabel = computed<string>(() => {
    switch (this.phase()) {
      case 'idle':      return this.sequence().length === 0
        ? 'Press Start to hear your first pattern.'
        : 'Press Start to try a new round.';
      case 'listening': return 'Listen\u2026';
      case 'replaying': {
        const total = this.sequence().length;
        const pos   = this.userIndex() + 1;
        const retry = this.retryAvailable() ? '' : ' \u2014 last chance';
        return `Your turn: hit ${pos} of ${total}${retry}`;
      }
      case 'success': return 'Nice! Extending the pattern\u2026';
      case 'fail':    return 'Round over. Press Start to try again.';
    }
  });

  readonly canStart    = computed(() => this.phase() === 'idle' || this.phase() === 'fail');
  readonly canReplay   = computed(() => this.phase() === 'replaying');

  readonly infoParagraphs: readonly string[] = [
    'Listen to the drum pattern, then tap the pads in the same order.',
    'Each success adds one more hit to the pattern.',
    'You get one second chance per note if you tap the wrong pad.',
    'Keyboard shortcuts: A, S, D, F map to the pads left-to-right.',
  ];

  // ── Abort / cleanup ────────────────────────────────────────────────────────

  private playbackGen = 0;
  private pendingTimeouts: ReturnType<typeof setTimeout>[] = [];

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  ngOnInit(): void {
    const param = this.route.snapshot.paramMap.get('levelId');
    if (!isEchoLevelId(param)) {
      this.router.navigate(['/echo-pattern']);
      return;
    }
    const lvl = getEchoLevel(Number(param) as EchoLevelId);
    this.level.set(lvl);
    this.pads.set(lvl.pads.map(getDrumInfo));
    this.sessionBest.set(0);
  }

  ngOnDestroy(): void {
    this.playbackGen++;
    this.clearPending();
    this.endSession();
    this.drum.suspend();
  }

  // ── Keyboard ──────────────────────────────────────────────────────────────

  @HostListener('window:keydown', ['$event'])
  onKeydown(e: KeyboardEvent): void {
    if (e.repeat) return;
    const key = e.key.toLowerCase();
    const padIndex = PAD_KEYS.indexOf(key);
    const currentPads = this.pads();
    if (padIndex >= 0 && padIndex < currentPads.length) {
      e.preventDefault();
      this.onPadPress(currentPads[padIndex].id);
    }
    if (key === ' ') {
      e.preventDefault();
      if (this.canStart()) this.start();
      else if (this.canReplay()) this.replaySequence();
    }
  }

  // ── Actions ────────────────────────────────────────────────────────────────

  start(): void {
    const lvl = this.level();
    if (!lvl) return;

    this.playbackGen++;
    this.clearPending();

    this.sequence.set([pickRandom(lvl.pads)]);
    this.userIndex.set(0);
    this.retryAvailable.set(true);
    this.patternsCompleted.set(0);
    this.lengthReached.set(0);
    this.activeKey.set(null);
    this.errorKey.set(null);
    this.hintKey.set(null);
    this.isShaking.set(false);
    this.showBurst.set(false);

    void this.runListenThenReplay();
  }

  replaySequence(): void {
    if (this.phase() !== 'replaying') return;
    this.userIndex.set(0);
    this.retryAvailable.set(true);
    this.errorKey.set(null);
    this.hintKey.set(null);
    void this.runListenThenReplay();
  }

  onPadPress(drumId: DrumId): void {
    const phase = this.phase();

    if (phase !== 'replaying') {
      if (phase === 'idle' || phase === 'fail') {
        this.drum.playDrum(drumId);
        this.flashActive(drumId, 180);
      }
      return;
    }

    const expected = this.sequence()[this.userIndex()];
    if (!expected) return;

    if (drumId === expected) {
      this.onCorrectPress(drumId);
    } else {
      this.onWrongPress(drumId, expected);
    }
  }

  backToLevels(): void {
    this.playbackGen++;
    this.clearPending();
    this.endSession();
    this.router.navigate(['/echo-pattern']);
  }

  // ── Internal game mechanics ────────────────────────────────────────────────

  private async runListenThenReplay(): Promise<void> {
    const gen = ++this.playbackGen;
    this.phase.set('listening');

    await sleep(300);

    const seq = this.sequence();
    for (let i = 0; i < seq.length; i++) {
      if (this.playbackGen !== gen) return;

      const drumId = seq[i];
      this.drum.playDrum(drumId);
      this.activeKey.set(drumId);

      await sleep(FLASH_MS);
      if (this.playbackGen !== gen) return;
      this.activeKey.set(null);

      await sleep(GAP_MS - FLASH_MS);
      if (this.playbackGen !== gen) return;
    }

    await sleep(200);
    if (this.playbackGen !== gen) return;

    this.activeKey.set(null);
    this.userIndex.set(0);
    this.retryAvailable.set(true);
    this.phase.set('replaying');
  }

  private onCorrectPress(drumId: DrumId): void {
    this.drum.playDrum(drumId);
    this.flashActive(drumId, 200);
    this.errorKey.set(null);
    this.hintKey.set(null);
    this.retryAvailable.set(true);

    const nextIndex = this.userIndex() + 1;
    const total     = this.sequence().length;

    if (nextIndex < total) {
      this.userIndex.set(nextIndex);
      return;
    }

    // Full pattern reproduced
    this.userIndex.set(nextIndex);
    this.patternsCompleted.update((v) => v + 1);
    this.lengthReached.set(total);
    this.sessionBest.update((b) => Math.max(b, total));

    this.phase.set('success');
    this.showBurst.set(true);
    this.drum.playSuccessSound();

    const t = setTimeout(() => this.extendAndContinue(), SUCCESS_HOLD);
    this.pendingTimeouts.push(t);
  }

  private onWrongPress(pressed: DrumId, expected: DrumId): void {
    this.drum.playErrorSound();

    if (this.retryAvailable()) {
      this.retryAvailable.set(false);
      this.errorKey.set(pressed);
      this.hintKey.set(expected);

      const t1 = setTimeout(() => {
        if (this.errorKey() === pressed) this.errorKey.set(null);
      }, HINT_FLASH_MS);
      const t2 = setTimeout(() => {
        if (this.hintKey() === expected) this.hintKey.set(null);
      }, HINT_FLASH_MS);
      this.pendingTimeouts.push(t1, t2);
      return;
    }

    // Second miss — round over
    this.endRoundWithFail(pressed, expected);
  }

  private endRoundWithFail(pressed: DrumId, expected: DrumId): void {
    this.playbackGen++;
    this.phase.set('fail');
    this.errorKey.set(pressed);
    this.hintKey.set(expected);
    this.isShaking.set(true);

    const t1 = setTimeout(() => this.isShaking.set(false), 550);
    this.pendingTimeouts.push(t1);

    this.recordRound();

    const t2 = setTimeout(() => {
      this.errorKey.set(null);
      this.hintKey.set(null);
    }, FAIL_HOLD);
    this.pendingTimeouts.push(t2);
  }

  private extendAndContinue(): void {
    this.showBurst.set(false);
    const lvl = this.level();
    if (!lvl) return;

    const nextDrum = pickRandom(lvl.pads);
    this.sequence.update((s) => [...s, nextDrum]);
    this.userIndex.set(0);
    this.retryAvailable.set(true);

    void this.runListenThenReplay();
  }

  private recordRound(): void {
    const lvl = this.level();
    if (!lvl) return;
    this.progress.recordRoundEnd('echo-pattern', this.lengthReached(), this.patternsCompleted(), this.patternsCompleted() > 0 ? 1 : 0);
    this.progress.recordEchoLevelStreak(lvl.id, this.lengthReached());
  }

  private endSession(): void {
    if (this.lengthReached() > 0 || this.patternsCompleted() > 0) {
      this.recordRound();
    }
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  private flashActive(drumId: DrumId, ms: number): void {
    this.activeKey.set(drumId);
    const t = setTimeout(() => {
      if (this.activeKey() === drumId) this.activeKey.set(null);
    }, ms);
    this.pendingTimeouts.push(t);
  }

  private clearPending(): void {
    for (const t of this.pendingTimeouts) clearTimeout(t);
    this.pendingTimeouts = [];
  }

  // ── Template helpers ──────────────────────────────────────────────────────

  padKeyLabel(index: number): string {
    return PAD_KEYS[index]?.toUpperCase() ?? '';
  }

  levelBest(): number {
    const l = this.level();
    return l ? this.progress.getEchoLevelBest(l.id) : 0;
  }
}
