import {
  ChangeDetectionStrategy,
  Component,
  Input,
  signal,
} from '@angular/core';
import {
  trigger,
  transition,
  style,
  animate,
} from '@angular/animations';

@Component({
  selector: 'app-info-button',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('fade', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('150ms ease-out', style({ opacity: 1 })),
      ]),
      transition(':leave', [
        animate('150ms ease-in', style({ opacity: 0 })),
      ]),
    ]),
    trigger('pop', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(8px) scale(0.96)' }),
        animate(
          '180ms cubic-bezier(.2,.8,.2,1)',
          style({ opacity: 1, transform: 'translateY(0) scale(1)' }),
        ),
      ]),
      transition(':leave', [
        animate(
          '120ms ease-in',
          style({ opacity: 0, transform: 'translateY(8px) scale(0.96)' }),
        ),
      ]),
    ]),
  ],
  template: `
    <button
      type="button"
      class="info-trigger"
      (click)="open()"
      aria-label="What is this game?"
    >
      <span aria-hidden="true">i</span>
    </button>

    @if (isOpen()) {
      <div
        class="info-overlay"
        (click)="close()"
        @fade
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="title"
      >
        <div class="info-modal" @pop (click)="$event.stopPropagation()">
          <header>
            <h2>{{ title }}</h2>
            <button
              type="button"
              class="info-close"
              (click)="close()"
              aria-label="Close"
            >\u00D7</button>
          </header>
          <div class="info-body">
            @for (p of paragraphs; track $index) {
              <p>{{ p }}</p>
            }
          </div>
          <footer>
            <button type="button" class="info-ok" (click)="close()">Got it</button>
          </footer>
        </div>
      </div>
    }
  `,
  styles: [`
    :host { display: inline-block; }

    .info-trigger {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 1px solid var(--color-border-strong);
      background: var(--color-surface-2);
      color: var(--color-text-secondary);
      font-family: var(--font-mono);
      font-weight: 600;
      font-size: 14px;
      line-height: 1;
      cursor: pointer;
      transition: var(--transition-fast);
    }
    .info-trigger:hover {
      border-color: var(--color-accent);
      color: var(--color-accent);
      transform: translateY(-1px);
    }

    .info-overlay {
      position: fixed;
      inset: 0;
      background: rgba(8, 8, 17, 0.7);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 100;
      padding: var(--spacing-md);
    }
    .info-modal {
      background: var(--color-surface);
      border: 1px solid var(--color-border-strong);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-xl);
      max-width: 540px;
      width: 100%;
      max-height: 80vh;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--spacing-lg) var(--spacing-lg) var(--spacing-md);
      border-bottom: 1px solid var(--color-border);
    }
    header h2 {
      font-size: 20px;
      font-weight: 700;
      color: var(--color-text-primary);
    }
    .info-close {
      width: 32px;
      height: 32px;
      border: none;
      background: transparent;
      color: var(--color-text-secondary);
      font-size: 24px;
      line-height: 1;
      cursor: pointer;
      border-radius: var(--radius-sm);
      transition: var(--transition-fast);
    }
    .info-close:hover {
      background: var(--color-surface-2);
      color: var(--color-text-primary);
    }
    .info-body {
      padding: var(--spacing-lg);
      color: var(--color-text-secondary);
    }
    .info-body p { margin-bottom: var(--spacing-md); }
    .info-body p:last-child { margin-bottom: 0; }
    footer {
      padding: var(--spacing-md) var(--spacing-lg);
      border-top: 1px solid var(--color-border);
      display: flex;
      justify-content: flex-end;
    }
    .info-ok {
      padding: 8px 18px;
      border-radius: var(--radius-md);
      border: 1px solid var(--color-accent);
      background: var(--color-accent);
      color: white;
      font-weight: 600;
      cursor: pointer;
      transition: var(--transition-fast);
    }
    .info-ok:hover { background: var(--color-accent-hover); }
  `],
})
export class InfoButtonComponent {
  @Input({ required: true }) title!: string;
  @Input() paragraphs: readonly string[] = [];

  readonly isOpen = signal(false);

  open(): void { this.isOpen.set(true); }
  close(): void { this.isOpen.set(false); }
}
