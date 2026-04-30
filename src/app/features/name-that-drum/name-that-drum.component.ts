import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed,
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
  DrumLevel,
  DrumLevelId,
  getDrumLevel,
  isDrumLevelId,
} from '../../shared/models/level.model';
import { DrumId, DrumInfo, getDrumInfo } from '../../shared/models/drum.model';
import { StatsBadgeComponent } from '../../shared/components/stats-badge/stats-badge.component';
import { SuccessBurstComponent } from '../../shared/components/success-burst/success-burst.component';
import { InfoButtonComponent } from '../../shared/components/info-button/info-button.component';

type Phase = 'idle' | 'playing' | 'awaiting' | 'reveal-correct' | 'reveal-wrong';

function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

@Component({
  selector: 'app-name-that-drum',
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
  templateUrl: './name-that-drum.component.html',
  styleUrl: './name-that-drum.component.scss',
})
export class NameThatDrumComponent implements OnInit, OnDestroy {
  private readonly drum     = inject(DrumService);
  private readonly progress = inject(ProgressService);
  private readonly route    = inject(ActivatedRoute);
  private readonly router   = inject(Router);

  // ── Level ──────────────────────────────────────────────────────────────────

  readonly level = signal<DrumLevel | null>(null);

  // ── Game state ─────────────────────────────────────────────────────────────

  readonly phase = signal<Phase>('idle');
  readonly target = signal<DrumInfo | null>(null);
  readonly choices = signal<readonly DrumInfo[]>([]);
  readonly picked = signal<DrumInfo | null>(null);

  readonly streak = signal(0);
  readonly bestStreak = signal(0);
  readonly correct = signal(0);
  readonly total = signal(0);
  readonly isShaking = signal(false);
  readonly showBurst = signal(false);

  readonly accuracy = computed(() => {
    const t = this.total();
    return t === 0 ? 0 : Math.round((this.correct() / t) * 100);
  });

  readonly infoParagraphs: readonly string[] = [
    'A drum sound plays automatically. Listen carefully, then pick the matching drum from the grid below.',
    'Hit "Replay" any time to hear the sound again.',
    'A correct pick extends your streak. A wrong pick shows you the right answer and resets the streak.',
  ];

  private pendingTimeouts: ReturnType<typeof setTimeout>[] = [];

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  ngOnInit(): void {
    const param = this.route.snapshot.paramMap.get('levelId');
    if (!isDrumLevelId(param)) {
      this.router.navigate(['/name-that-drum']);
      return;
    }
    const lvl = getDrumLevel(Number(param) as DrumLevelId);
    this.level.set(lvl);
    this.bestStreak.set(this.progress.getDrumLevelBest(lvl.id));
    this.nextRound();
  }

  ngOnDestroy(): void {
    this.clearPending();
    this.endSession();
    this.drum.suspend();
  }

  // ── Actions ────────────────────────────────────────────────────────────────

  replay(): void {
    const t = this.target();
    if (!t) return;
    this.drum.playDrum(t.id);
  }

  pickAnswer(choice: DrumInfo): void {
    if (this.phase() !== 'awaiting') return;

    this.picked.set(choice);
    this.total.update((v) => v + 1);

    if (choice.id === this.target()!.id) {
      this.phase.set('reveal-correct');
      this.streak.update((v) => v + 1);
      this.correct.update((v) => v + 1);
      const newStreak = this.streak();
      if (newStreak > this.bestStreak()) this.bestStreak.set(newStreak);

      this.showBurst.set(true);
      this.drum.playSuccessSound();

      const t = setTimeout(() => {
        this.showBurst.set(false);
        this.nextRound();
      }, 1100);
      this.pendingTimeouts.push(t);
    } else {
      this.phase.set('reveal-wrong');
      this.streak.set(0);
      this.isShaking.set(true);
      this.drum.playErrorSound();

      const t1 = setTimeout(() => this.isShaking.set(false), 550);
      const t2 = setTimeout(() => this.nextRound(), 2200);
      this.pendingTimeouts.push(t1, t2);
    }
  }

  backToLevels(): void {
    this.clearPending();
    this.endSession();
    this.router.navigate(['/name-that-drum']);
  }

  // ── Internal ──────────────────────────────────────────────────────────────

  private nextRound(): void {
    const lvl = this.level();
    if (!lvl) return;

    this.phase.set('playing');
    this.picked.set(null);
    this.showBurst.set(false);
    this.isShaking.set(false);

    // Pick target
    const targetId = pickRandom(lvl.pool);
    const targetInfo = getDrumInfo(targetId);
    this.target.set(targetInfo);

    // Build choices: target + random others
    const pool = lvl.pool.filter((id) => id !== targetId);
    const others = shuffle(pool).slice(0, lvl.choiceCount - 1).map(getDrumInfo);
    this.choices.set(shuffle([targetInfo, ...others]));

    // Play the drum sound after a brief delay
    const t = setTimeout(() => {
      this.drum.playDrum(targetId);
      this.phase.set('awaiting');
    }, 350);
    this.pendingTimeouts.push(t);
  }

  private endSession(): void {
    const lvl = this.level();
    if (!lvl) return;
    if (this.total() > 0) {
      this.progress.recordRoundEnd('name-that-drum', this.bestStreak(), this.correct(), this.total());
      this.progress.recordDrumLevelStreak(lvl.id, this.bestStreak());
    }
  }

  private clearPending(): void {
    for (const t of this.pendingTimeouts) clearTimeout(t);
    this.pendingTimeouts = [];
  }

  // ── Template helpers ──────────────────────────────────────────────────────

  isCorrectChoice(choice: DrumInfo): boolean {
    return (this.phase() === 'reveal-correct' || this.phase() === 'reveal-wrong')
      && choice.id === this.target()?.id;
  }

  isWrongChoice(choice: DrumInfo): boolean {
    return this.phase() === 'reveal-wrong'
      && choice.id === this.picked()?.id
      && choice.id !== this.target()?.id;
  }
}
