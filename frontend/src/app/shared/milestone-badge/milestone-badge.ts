import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { BadgeCategory, BadgeItem } from '../../core/badges';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';

const RING_RADIUS = 33;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

@Component({
  selector: 'app-milestone-badge',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="badge-item badge-item--{{ item().status }} type-{{ category() }}"
      [attr.aria-label]="ariaText()"
    >
      <svg
        class="badge-medal"
        viewBox="0 0 88 100"
        aria-hidden="true"
        focusable="false"
      >
        <!-- Left & right ribbons -->
        <polygon class="badge-medal__ribbon" points="28,64 16,95 27,89 35,96 42,68" />
        <polygon class="badge-medal__ribbon" points="60,64 72,95 61,89 53,96 46,68" />

        <!-- Outer medal body -->
        <circle class="badge-medal__outer" cx="44" cy="40" r="35" />

        <!-- Progress arc for the next milestone -->
        @if (item().status === 'next') {
          <circle
            class="badge-medal__progress"
            cx="44"
            cy="40"
            [attr.r]="ringRadius"
            [attr.stroke-dasharray]="ringCircumference"
            [attr.stroke-dashoffset]="dashOffset()"
            transform="rotate(-90 44 40)"
          />
        }

        <!-- Inner decorative ring -->
        <circle class="badge-medal__inner-ring" cx="44" cy="40" r="27" />

        <!-- Milestone number -->
        <text
          class="badge-medal__value"
          x="44"
          y="41"
          text-anchor="middle"
          dominant-baseline="central"
        >
          {{ item().label }}
        </text>
      </svg>

      @if (!compact()) {
        <span class="badge-item__caption">
          @if (item().status === 'next') {
            {{ item().current }}/{{ item().value }}
          } @else if (item().status === 'unlocked') {
            ✓ {{ 'badges.unlocked' | t }}
          } @else {
            {{ 'badges.goal' | t: { value: item().label } }}
          }
        </span>
      }
    </div>
  `,
  styles: `
    .type-hours {
      --type-color: var(--color-primary);
      --type-tint: var(--color-primary-tint);
    }

    .badge-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-1);
      text-align: center;
    }

    .badge-medal {
      width: 5.25rem;
      height: 6rem;
      overflow: visible;
    }

    /* Default (locked) state */
    .badge-medal__ribbon {
      fill: var(--color-border);
    }
    .badge-medal__outer {
      fill: var(--color-card);
      stroke: var(--color-border);
      stroke-width: 3;
    }
    .badge-medal__inner-ring {
      fill: none;
      stroke: var(--color-border);
      stroke-width: 2;
    }
    .badge-medal__value {
      fill: var(--color-text-muted);
      font-family: var(--font-body);
      font-weight: 800;
      font-size: 1.2rem;
    }

    /* Unlocked state: full category color + light inner ring */
    .badge-item--unlocked .badge-medal__ribbon {
      fill: var(--type-color);
      filter: brightness(0.88);
    }
    .badge-item--unlocked .badge-medal__outer {
      fill: var(--type-color);
      stroke: var(--type-color);
    }
    .badge-item--unlocked .badge-medal__inner-ring {
      stroke: var(--type-tint);
      stroke-width: 2.5;
    }
    .badge-item--unlocked .badge-medal__value {
      fill: var(--color-on-primary);
    }

    /* Next milestone: tinted medal + animated progress ring */
    .badge-item--next .badge-medal__ribbon {
      fill: var(--type-tint);
      stroke: var(--type-color);
      stroke-width: 1.5;
    }
    .badge-item--next .badge-medal__outer {
      fill: var(--type-tint);
      stroke: var(--color-border);
      stroke-width: 4;
    }
    .badge-item--next .badge-medal__progress {
      fill: none;
      stroke: var(--type-color);
      stroke-width: 4.5;
      stroke-linecap: round;
    }
    .badge-item--next .badge-medal__inner-ring {
      stroke: var(--type-color);
      stroke-opacity: 0.35;
    }
    .badge-item--next .badge-medal__value {
      fill: var(--type-color);
    }

    .badge-item__caption {
      font-size: var(--fs-caption);
      font-weight: 600;
      color: var(--color-text-muted);
    }
    .badge-item--unlocked .badge-item__caption {
      color: var(--type-color);
    }

    /* Compact preview on the profile card */
    :host-context(.badge-preview) .badge-medal {
      width: 3.5rem;
      height: 4rem;
    }
  `,
})
export class MilestoneBadge {
  private readonly i18n = inject(I18n);

  readonly category = input.required<BadgeCategory>();
  readonly item = input.required<BadgeItem>();
  readonly compact = input(false);

  protected readonly ringRadius = RING_RADIUS;
  protected readonly ringCircumference = RING_CIRCUMFERENCE;

  protected readonly dashOffset = computed(() => {
    const { current, value } = this.item();
    const ratio = Math.min(1, Math.max(0.05, current / value));
    return RING_CIRCUMFERENCE * (1 - ratio);
  });

  protected readonly ariaText = computed(() => {
    const it = this.item();
    return it.status === 'unlocked'
      ? this.i18n.t('badges.ariaUnlocked', { value: it.label })
      : this.i18n.t('badges.ariaProgress', { value: it.label, current: it.current });
  });
}
