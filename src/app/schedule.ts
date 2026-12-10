// Schedules roadmap steps from their typical durations and dependencies.
import { DEFAULT_STEP_DURATION_MONTHS, stepSchedule } from './roadmap-content/step-schedule';

export interface ScheduledStep {
  title: string;
  dateStart: Date;
  dateEnd: Date;
}

const DAYS_PER_MONTH = 30.44;
const DAY_MS = 24 * 3600 * 1000;

export function addDays(date: Date, days: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  result.setDate(result.getDate() + Math.round(days));
  return result;
}

export function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  result.setMonth(result.getMonth() + months);
  return result;
}

/** Dependencies of a step that are part of the given set of steps. */
export function activeDependencies(title: string, titles: string[]): string[] {
  return (stepSchedule[title]?.dependsOn || []).filter(dep => dep !== title && titles.includes(dep));
}

/**
 * Places every step as early as its dependencies allow (dependencies only count when both steps are
 * in the list). If the result runs past `end`, the whole schedule is compressed proportionally to fit.
 */
export function scheduleSteps(titles: string[], start: Date, end: Date, pace = 1): ScheduledStep[] {
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const offsets: { [title: string]: { start: number, end: number } } = {};
  const visiting = new Set<string>();

  const place = (title: string): { start: number, end: number } => {
    if (offsets[title]) {
      return offsets[title];
    }
    if (visiting.has(title)) {
      // Dependency cycle: start the step without waiting.
      return { start: 0, end: 0 };
    }
    visiting.add(title);
    const begin = activeDependencies(title, titles).reduce((latest, dep) => Math.max(latest, place(dep).end), 0);
    const months = (stepSchedule[title]?.durationMonths ?? DEFAULT_STEP_DURATION_MONTHS) * pace;
    offsets[title] = { start: begin, end: begin + Math.max(months * DAYS_PER_MONTH, 7) };
    visiting.delete(title);
    return offsets[title];
  };
  titles.forEach(place);

  const totalDays = Math.max(...titles.map(title => offsets[title].end), 1);
  const availableDays = Math.max((end.getTime() - startDay.getTime()) / DAY_MS, 7);
  const scale = totalDays > availableDays ? availableDays / totalDays : 1;

  return titles.map(title => {
    const dateStart = addDays(startDay, offsets[title].start * scale);
    const dateEnd = addDays(startDay, offsets[title].end * scale - 1);
    return { title, dateStart, dateEnd: dateEnd < dateStart ? dateStart : dateEnd };
  });
}
