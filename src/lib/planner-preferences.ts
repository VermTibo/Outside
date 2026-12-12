import type { Activity } from './outdoor-planner';

export type PlannerPreferences = { activity: Activity; minutes: 15 | 30 | 60; order: 'Best weather' | 'Soonest' };
export const DEFAULT_PLANNER: PlannerPreferences = { activity: 'Walk', minutes: 30, order: 'Best weather' };

export function restorePlannerPreferences(raw: string | null): PlannerPreferences {
  try {
    const saved = JSON.parse(raw ?? '{}');
    return {
      activity: ['Walk', 'Cycle', 'Errands'].includes(saved?.activity) ? saved.activity : DEFAULT_PLANNER.activity,
      minutes: [15, 30, 60].includes(saved?.minutes) ? saved.minutes : DEFAULT_PLANNER.minutes,
      order: ['Best weather', 'Soonest'].includes(saved?.order) ? saved.order : DEFAULT_PLANNER.order,
    };
  } catch { return { ...DEFAULT_PLANNER }; }
}
