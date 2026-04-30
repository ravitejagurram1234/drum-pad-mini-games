import {
  ChangeDetectionStrategy,
  Component,
  inject,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  trigger,
  transition,
  style,
  animate,
  query,
  stagger,
} from '@angular/animations';

import { TAP_LEVELS } from '../../shared/models/level.model';
import { ProgressService } from '../../core/services/progress.service';
import { StatsBadgeComponent } from '../../shared/components/stats-badge/stats-badge.component';
import { InfoButtonComponent } from '../../shared/components/info-button/info-button.component';

@Component({
  selector: 'app-tap-level-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, StatsBadgeComponent, InfoButtonComponent],
  animations: [
    trigger('cards', [
      transition(':enter', [
        query('.level-card', [
          style({ opacity: 0, transform: 'translateY(16px)' }),
          stagger(70, [
            animate(
              '320ms cubic-bezier(.2,.8,.2,1)',
              style({ opacity: 1, transform: 'translateY(0)' }),
            ),
          ]),
        ], { optional: true }),
      ]),
    ]),
  ],
  template: `
    <div class="page">
      <a routerLink="/" class="back-link">\u2190 All games</a>

      <header class="page-header">
        <h1>
          <span aria-hidden="true">\u23F1\uFE0F</span>
          Tap to the Beat
          <app-info-button
            title="Tap to the Beat"
            [paragraphs]="infoParagraphs"
          />
        </h1>
        <p class="subtitle">Tap in sync with the metronome. Train your internal clock.</p>
      </header>

      <section class="level-grid" @cards>
        @for (level of levels; track level.id) {
          <a
            [routerLink]="['/', 'tap-to-beat', level.id]"
            class="level-card"
            [style.--level-accent]="'var(' + level.accentVar + ')'"
          >
            <div class="level-badge">Level {{ level.id }}</div>
            <div class="level-pool">{{ level.bpm }} BPM</div>
            <h2>{{ level.title }}</h2>
            <p class="level-subtitle">{{ level.subtitle }}</p>
            <p class="level-desc">{{ level.description }}</p>
            @if (getLevelBest(level.id) > 0) {
              <div class="level-stats">
                <app-stats-badge label="Best streak" [value]="getLevelBest(level.id)" />
              </div>
            }
          </a>
        }
      </section>
    </div>
  `,
  styleUrl: './tap-level-select.component.scss',
})
export class TapLevelSelectComponent {
  private readonly progress = inject(ProgressService);
  readonly levels = TAP_LEVELS;

  readonly infoParagraphs: readonly string[] = [
    'A metronome clicks at the chosen BPM. Your job is to tap the big pad exactly on each click.',
    'Each tap is scored by how many milliseconds off you are: green (< 40ms) is perfect, yellow (< 80ms) is close, red is a miss.',
    'A "streak" counts consecutive green (perfect) taps. See how many you can chain together!',
    'Use Space bar or click/tap the pad. The metronome runs for 16 beats per round.',
    'This is the single most important drum skill \u2014 rock-solid timing is the foundation everything else is built on.',
  ];

  getLevelBest(levelId: number): number {
    return this.progress.getTapLevelBest(levelId as 1 | 2 | 3);
  }
}
