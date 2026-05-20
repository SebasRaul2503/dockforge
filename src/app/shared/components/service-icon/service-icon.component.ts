import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-service-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex h-9 w-9 items-center justify-center rounded-md text-sm font-semibold uppercase"
      [style.backgroundColor]="bgColor()"
      [style.color]="textColor()"
      [attr.aria-hidden]="true"
    >
      {{ initials() }}
    </div>
  `,
})
export class ServiceIconComponent {
  readonly name = input.required<string>();
  readonly accentColor = input<string>('#6366f1');

  readonly initials = computed(() => {
    const segments = this.name().split(/[\s_-]+/).filter(Boolean);
    if (segments.length === 0) {
      return '?';
    }
    if (segments.length === 1) {
      return segments[0]!.slice(0, 2);
    }
    return (segments[0]![0]! + segments[1]![0]!).slice(0, 2);
  });

  readonly bgColor = computed(() => this.withAlpha(this.accentColor(), 0.18));
  readonly textColor = computed(() => this.accentColor());

  private withAlpha(hex: string, alpha: number): string {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) {
      return hex;
    }
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
}
