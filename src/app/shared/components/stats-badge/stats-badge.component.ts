import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-stats-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="badge">
      <span class="label">{{ label }}</span>
      <span class="value">{{ value }}</span>
    </span>
  `,
  styles: [`
    :host { display: inline-flex; }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: var(--radius-full);
      background: var(--color-surface-2);
      border: 1px solid var(--color-border);
      font-size: 12px;
      line-height: 1.4;
    }
    .label {
      color: var(--color-text-muted);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      font-weight: 500;
    }
    .value {
      color: var(--color-text-primary);
      font-family: var(--font-mono);
      font-weight: 600;
    }
  `],
})
export class StatsBadgeComponent {
  @Input({ required: true }) label!: string;
  @Input({ required: true }) value!: string | number;
}
