export type Side = 1 | 2;
export type Spot = 0 | Side;
export type Point = readonly [number, number];
export type Edge = readonly [number, number];

export const opponent = (side: Side): Side => side === 1 ? 2 : 1;

export function neighbors(points: readonly Point[], edges: readonly Edge[]) {
  const result: number[][] = points.map(() => []);
  for (const [from,to] of edges) {
    result[from].push(to);
    result[to].push(from);
  }
  return result;
}
