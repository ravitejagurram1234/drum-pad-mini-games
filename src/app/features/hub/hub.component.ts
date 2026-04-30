import {
  ChangeDetectionStrategy,
  Component,
  computed,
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

import { GAMES, GameMeta } from '../../shared/models/game.model';
import { ProgressService } from '../../core/services/progress.service';
import { StatsBadgeComponent } from '../../shared/components/stats-badge/stats-badge.component';

@Component({
  selector: 'app-hub',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, StatsBadgeComponent],
  animations: [
    trigger('cards', [
      transition(':enter', [
        query('.card', [
          style({ opacity: 0, transform: 'translateY(20px)' }),
          stagger(80, [
            animate(
              '350ms cubic-bezier(.2,.8,.2,1)',
              style({ opacity: 1, transform: 'translateY(0)' }),
            ),
          ]),
        ], { optional: true }),
      ]),
    ]),
    trigger('header', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-10px)' }),
        animate(
          '400ms 80ms cubic-bezier(.2,.8,.2,1)',
          style({ opacity: 1, transform: 'translateY(0)' }),
        ),
      ]),
    ]),
  ],
  template: `
    <main class="hub">
      <header class="hub-header" @header>
        <h1>
          <span class="hub-emoji" aria-hidden="true">\uD83E\uDD41</span>
          Drum Pad Mini Games
        </h1>
        <p class="tagline">Three rhythm-training games for aspiring drummers.</p>
      </header>

      <section class="card-grid" @cards>
        @for (game of games; track game.id) {
          <a
            [routerLink]="['/', game.route]"
            class="card"
            [style.--accent]="'var(' + game.accentVar + ')'"
            [style.--accent-glow]="'var(' + game.accentGlowVar + ')'"
          >
            <span class="card-emoji" aria-hidden="true">{{ game.emoji }}</span>
            <h2 class="card-title">{{ game.title }}</h2>
            <p class="card-tagline">{{ game.tagline }}</p>

            @if (stats()[game.id].bestStreak > 0) {
              <div class="card-stats">
                <app-stats-badge label="Best streak" [value]="stats()[game.id].bestStreak" />
                @if (stats()[game.id].totalPlays > 0) {
                  <app-stats-badge label="Plays" [value]="stats()[game.id].totalPlays" />
                }
              </div>
            }

            <span class="card-cta">Play \u2192</span>
          </a>
        }
      </section>

      <footer class="hub-footer">
        <p>Built for rhythm learners. Click a game and start training your timing.</p>
      </footer>
    </main>
  `,
  styleUrl: './hub.component.scss',
})
export class HubComponent {
  private readonly progress = inject(ProgressService);
  readonly games = GAMES;

  readonly stats = computed(() => {
    return Object.fromEntries(
      GAMES.map((g) => [g.id, this.progress.getGameStats(g.id)] as const),
    );
  });

  trackByGame(_: number, game: GameMeta): string {
    return game.id;
  }
}
