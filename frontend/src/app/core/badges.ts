import { HelpType } from './mock-data';

export type BadgeCategory = HelpType | 'hours';
export type BadgeStatus = 'unlocked' | 'next' | 'locked';

export interface BadgeItem {
  value: number;
  label: string;
  status: BadgeStatus;
  current: number;
}

export interface BadgeGroup {
  category: BadgeCategory;
  current: number;
  badges: BadgeItem[];
}

export const VISIT_BASE_MILESTONES = [1, 5, 10, 20, 50, 100, 250, 500];
export const HOUR_BASE_MILESTONES = [10, 50, 100, 500, 1000];

function expandMilestones(base: number[], current: number, stepAfterMax: number): number[] {
  const milestones = [...base];
  let last = milestones[milestones.length - 1];
  while (current >= last) {
    last += stepAfterMax;
    milestones.push(last);
  }
  return milestones;
}

export function buildBadgeGroup(
  category: BadgeCategory,
  current: number,
  baseMilestones: number[],
  stepAfterMax: number,
  unitSuffix = '',
): BadgeGroup {
  const thresholds = expandMilestones(baseMilestones, current, stepAfterMax);
  let nextAssigned = false;

  const badges: BadgeItem[] = thresholds.map((value) => {
    let status: BadgeStatus;
    if (current >= value) {
      status = 'unlocked';
    } else if (!nextAssigned) {
      status = 'next';
      nextAssigned = true;
    } else {
      status = 'locked';
    }

    return {
      value,
      label: `${value}${unitSuffix}`,
      status,
      current,
    };
  });

  return { category, current, badges };
}

export function durationHours(start: string, end: string): number {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const mins = eh * 60 + em - (sh * 60 + sm);
  return mins > 0 ? Math.round((mins / 60) * 10) / 10 : 0;
}
