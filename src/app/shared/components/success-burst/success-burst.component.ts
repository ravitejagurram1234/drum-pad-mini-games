import {
  ChangeDetectionStrategy,
  Component,
  Input,
  OnInit,
} from '@angular/core';
import {
  trigger,
  transition,
  style,
  animate,
  query,
  stagger,
  keyframes,
} from '@angular/animations';

@Component({
  selector: 'app-success-burst',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('burst', [
      transition(':enter', [
        query('.particle', [
          style({ opacity: 0, transform: 'translate(0, 0) scale(0.4)' }),
          stagger(20, [
            animate(
              '700ms cubic-bezier(.2,.6,.3,1)',
              keyframes([
                style({ opacity: 1, transform: 'translate(0,0) scale(1)', offset: 0.15 }),
                style({ opacity: 1, offset: 0.6 }),
                style({
                  opacity: 0,
                  transform: 'translate(var(--dx), var(--dy)) scale(0.6)',
                  offset: 1,
                }),
              ]),
            ),
          ]),
        ]),
      ]),
    ]),
  ],
  template: `
    <div class="burst-host" @burst>
      @for (p of particles; track $index) {
        <span
          class="particle"
          [style.--dx]="p.dx + 'px'"
          [style.--dy]="p.dy + 'px'"
          [style.background]="p.color"
        ></span>
      }
    </div>
  `,
  styles: [`
    :host {
      position: absolute;
      inset: 0;
      pointer-events: none;
      display: block;
    }
    .burst-host {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 0;
      height: 0;
    }
    .particle {
      position: absolute;
      left: 0;
      top: 0;
      width: 10px;
      height: 10px;
      margin: -5px 0 0 -5px;
      border-radius: 50%;
      box-shadow: 0 0 12px currentColor;
    }
  `],
})
export class SuccessBurstComponent implements OnInit {
  @Input() count = 16;
  @Input() radius = 90;
  @Input() colors: readonly string[] = [
    '#10b981', '#6366f1', '#f59e0b', '#ec4899', '#22d3ee',
  ];

  particles: readonly { dx: number; dy: number; color: string }[] = [];

  ngOnInit(): void {
    this.particles = this.buildParticles();
  }

  private buildParticles(): readonly { dx: number; dy: number; color: string }[] {
    const out: { dx: number; dy: number; color: string }[] = [];
    for (let i = 0; i < this.count; i++) {
      const angle = (i / this.count) * Math.PI * 2;
      const r = this.radius * (0.7 + Math.random() * 0.5);
      out.push({
        dx: Math.cos(angle) * r,
        dy: Math.sin(angle) * r,
        color: this.colors[i % this.colors.length],
      });
    }
    return out;
  }
}
