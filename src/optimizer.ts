export type Outcome = {
  path: string;
  hours: number;
  cost: number;
  over: number;
  first: number;
  wait: number;
  fix: number;
  exposure?: number;
  ready: boolean;
  rows: any[];
};

export const deadline = 80;
export function comparable(a: Outcome, x: Outcome) {
  return (
    x.ready &&
    x.hours <= deadline &&
    x.first >= a.first &&
    x.over <= a.over &&
    x.exposure === a.exposure
  );
}
// A path can only win after passing every higher-priority criterion.
// The jury's path is used solely to label a match or display a failed search.
export function optimize<T extends Outcome>(
  jury: T,
  results: Record<string, T>,
) {
  const all = Object.values(results).filter((x) => x.path !== "manual");
  const valid = all.filter((x) => x.ready && x.hours <= deadline);
  const minOver = Math.min(...valid.map((x) => x.over));
  const balanced = valid.filter((x) => x.over === minOver);
  const maxFirst = Math.max(...balanced.map((x) => x.first));
  const quality = balanced.filter((x) => x.first === maxFirst);
  const winner = quality.sort(
    (x, y) =>
      x.cost - y.cost || x.hours - y.hours || x.path.localeCompare(y.path),
  )[0];
  return {
    count: all.length,
    valid: valid.length,
    balanced: balanced.length,
    quality: quality.length,
    plan: winner ?? jury,
    feasible: !!winner,
    matched: winner?.path === jury.path,
  };
}
export function reason(x: Outcome, plan: Outcome) {
  if (!x.ready) return "Не все проверки пройдены";
  if (x.hours > deadline) return "Опоздание";
  if (x.path === plan.path) return "План trAIcker";
  if (x.over > plan.over) return "Выше перегрузка";
  if (x.first < plan.first) return "Больше доработок";
  if (x.cost > plan.cost) return "Дороже";
  return x.hours > plan.hours ? "Дольше" : "Равный результат";
}
