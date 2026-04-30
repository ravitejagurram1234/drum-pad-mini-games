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

import { ECHO_LEVELS } from '../../shared/models/level.model';
import { ProgressService } from '../../core/services/progress.service';
import { StatsBadgeComponent } from '../../shared/components/stats-badge/stats-badge.component';
import { InfoButtonComponent } from '../../shared/components/info-button/info-button.component';

@Component({
  selector: 'app-echo-level-select',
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
          <span aria-hidden="true">\uD83D\uDD01</span>
          Echo the Pattern
          <app-info-button
            title="Echo the Pattern"
            [paragraphs]="infoParagraphs"
          />
        </h1>
        <p class="subtitle">Listen to a drum pattern, then tap it back from memory.</p>
      </header>

      <section class="level-grid" @cards>
        @for (level of levels; track level.id) {
          <a
            [routerLink]="['/', 'echo-pattern', level.id]"
            class="level-card"
            [style.--level-accent]="'var(' + level.accentVar + ')'"
          >
            <div class="level-badge">Level {{ level.id }}</div>
            <div class="level-pool">{{ level.pads.length }} pads</div>
            <h2>{{ level.title }}</h2>
            <p class="level-subtitle">{{ level.subtitle }}</p>
            <p class="level-desc">{{ level.description }}</p>
            @if (getLevelBest(level.id) > 0) {
              <div class="level-stats">
                <app-stats-badge label="Best length" [value]="getLevelBest(level.id)" />
              </div>
            }
          </a>
        }
      </section>
    </div>
  `,
  styleUrl: './echo-level-select.component.scss',
})
export class EchoLevelSelectComponent {
  private readonly progress = inject(ProgressService);
  readonly levels = ECHO_LEVELS;

  readonly infoParagraphs: readonly string[] = [
    'This is Simon, but with drum pads. The app plays a pattern of drum hits, and you tap them back in the same order.',
    'Each time you get it right, the pattern grows by one more hit.',
    'If you press the wrong pad, you get one second chance to try that note again. Miss twice on the same note and the round ends.',
    'Use keyboard shortcuts A, S, D, F for the pads (left to right) for faster play.',
  ];

  getLevelBest(levelId: number): number {
    return this.progress.getEchoLevelBest(levelId as 1 | 2 | 3);
  }
}
