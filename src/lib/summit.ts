import { addDaysISO, diffDaysISO, phaseForDate } from './planPhases';
import type { PlanPhase } from './types';

/**
 * Geometry and arithmetic for the summit climb. Altitude is always
 * chunks: you stand at the share you have finished, and a dated flag
 * stands where the plan would have you by that date.
 */
export type Point = [number, number];

/** Switchbacks from base camp (first) to the summit (last). */
export const TRAIL: Point[] = [
  [52, 372], [262, 330], [78, 276], [236, 222], [112, 174], [196, 128], [160, 66],
];

export function pointAt(share: number, trail: Point[] = TRAIL): { point: Point; passed: Point[] } {
  const lengths = trail.slice(1).map((p, i) => Math.hypot(p[0] - trail[i][0], p[1] - trail[i][1]));
  let left = Math.min(1, Math.max(0, share)) * lengths.reduce((a, b) => a + b, 0);
  const passed: Point[] = [trail[0]];
  for (let i = 0; i < lengths.length; i += 1) {
    if (left <= lengths[i]) {
      const t = lengths[i] ? left / lengths[i] : 0;
      const point: Point = [
        trail[i][0] + (trail[i + 1][0] - trail[i][0]) * t,
        trail[i][1] + (trail[i + 1][1] - trail[i][1]) * t,
      ];
      return { point, passed: [...passed, point] };
    }
    left -= lengths[i];
    passed.push(trail[i + 1]);
  }
  return { point: trail[trail.length - 1], passed };
}

export interface ScheduleInput {
  today: string;
  phases: PlanPhase[];
  defaultChunksPerDay: number;
}

export function chunksPlannedOn(date: string, input: ScheduleInput): number {
  return phaseForDate(input.phases, date)?.chunksPerDay ?? input.defaultChunksPerDay;
}

/** Share of all chunks finished by the morning of `date`, if the plan is followed. */
export function shareBy(
  date: string,
  input: ScheduleInput & { doneChunks: number; totalChunks: number; doneToday: number },
): number {
  const days = Math.min(730, Math.max(0, diffDaysISO(input.today, date)));
  let chunks = input.doneChunks;
  for (let i = 0; i < days; i += 1) {
    const planned = chunksPlannedOn(addDaysISO(input.today, i), input);
    chunks += i === 0 ? Math.max(0, planned - input.doneToday) : planned;
  }
  return input.totalChunks ? Math.min(1, chunks / input.totalChunks) : 0;
}

/** The Sunday-to-Saturday week holding `today`. */
export function weekOf(today: string): string[] {
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  return Array.from({ length: 7 }, (_, i) => addDaysISO(today, i - weekday));
}

export interface Camp {
  /** Phase numbers standing at this spot, in order. */
  numbers: number[];
  point: Point;
}

/**
 * Short phases can start almost at the same altitude. Camps that would
 * touch share one badge, and a badge that would sit on a flag drops
 * just below it.
 */
export function placeCamps(camps: { number: number; point: Point }[], flags: Point[]): Camp[] {
  const near = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 30;
  const groups: Camp[] = [];
  for (const camp of camps) {
    const last = groups[groups.length - 1];
    if (last && near(last.point, camp.point)) last.numbers.push(camp.number);
    else groups.push({ numbers: [camp.number], point: camp.point });
  }
  return groups.map((group) => {
    const flag = flags.find((f) => near(f, group.point));
    return flag ? { ...group, point: [flag[0], flag[1] + 20] as Point } : group;
  });
}
