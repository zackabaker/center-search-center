export const DAY = 86400000;
export const monday = (day: number) => day - ((day + 3) % 7);
export const milestones = [1, 4, 8, 12];

// Only the cohort Monday and aggregate counters leave the browser. Local
// stamps deduplicate repeat visits without a cookie or cross-visit ID.
export type Stamps = { first: number; last: number; flags: string[] };
export function advance(old: Stamps | null, day: number) {
  const first = old?.first ?? day;
  const week = monday(day);
  const age = day - first;
  const n = (week - monday(first)) / 7;
  const flags = [...(old?.flags ?? [])];
  const fields: string[] = [];
  if (!old || monday(old.last) < week) fields.push('active');
  if (!old) fields.push('new');
  const once = (key: string) => {
    if (!flags.includes(key)) {
      fields.push(key);
      flags.push(key);
    }
  };
  if (age > 0 && age <= 7) once('d7');
  if (age > 0 && age <= 30) once('d30');
  if (milestones.includes(n)) once(`w${n}`);
  return { state: { first, last: day, flags }, fields };
}
