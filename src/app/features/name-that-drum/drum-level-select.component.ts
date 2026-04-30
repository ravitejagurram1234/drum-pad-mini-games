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

import { DRUM_LEVELS } from '../../shared/models/level.model';
import { ProgressService } from '../../core/services/progress.service';
import { StatsBadgeComponent } from '../../shared/components/stats-badge/stats-badge.component';
import { InfoButtonComponent } from '../../shared/components/info-button/info-button.component';

@Component({
  selector: 'app-drum-level-select',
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
          <span aria-hidden="true">\uD83E\uDD41</span>
          Name That Drum
          <app-info-button
            title="Name That Drum"
            [paragraphs]="infoParagraphs"
          />
        </h1>
        <p class="subtitle">Hear a single drum hit, then pick the right name from the grid.</p>
      </header>

      <section class="level-grid" @cards>
        @for (level of levels; track level.id) {
          <a
            [routerLink]="['/', 'name-that-drum', level.id]"
            class="level-card"
            [style.--level-accent]="'var(' + level.accentVar + ')'"
          >
            <div class="level-badge">Level {{ level.id }}</div>
            <div class="level-pool">{{ level.pool.length }} drums</div>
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
  styleUrl: './drum-level-select.component.scss',
})
export class DrumLevelSelectComponent {
  private readonly progress = inject(ProgressService);

  readonly levels = DRUM_LEVELS;

  readonly infoParagraphs: readonly string[] = [
    'You\'ll hear a single drum hit. Your job is to identify which drum made that sound from the multiple-choice grid.',
    'Each level adds more drums to the pool, making identification harder.',
    'Level 1 starts with just four core sounds: kick, snare, closed hi-hat, and crash. By level 4 you\'re identifying all 11 drums in a full kit.',
    'Tip: focus on the pitch and timbre. Kicks are deep and thumpy, snares are crackly, cymbals shimmer, and toms sweep downward in pitch.',
  ];

  getLevelBest(levelId: number): number {
    return this.progress.getDrumLevelBest(levelId as 1 | 2 | 3 | 4);
  }
}
