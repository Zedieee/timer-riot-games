export type Reading = [number, number, number | null];

export function getSeries(rows: Reading[], days: number, detail: boolean) {
  const hours = days === 7 ? 1 : days === 14 ? 3 : 6;
  const segments: Reading[][] = [];
  for (const row of rows) {
    const prev = segments.at(-1)?.at(-1);
    if (!prev || row[0] - prev[0] > 7200000 || (prev[2] === null) !== (row[2] === null)) segments.push([]);
    segments.at(-1)!.push(row);
  }
  const lines = segments.map((segment) => {
    if (detail) return segment;
    const buckets = new Map<number, Reading>();
    for (const row of segment.slice(1)) buckets.set(Math.floor(row[0] / (hours * 3600000)), row);
    return [segment[0], ...buckets.values()];
  });
  const values = rows.map((r) => r[1]);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const step = Math.max(5, Math.ceil((high - low) / 20) * 5);
  const base = Math.floor(low / 5) * 5 - 5;
  const ticks = Array.from({ length: Math.ceil((high + 5 - base) / step) + 1 }, (_, i) => base + step * i);
  return { rows, hours, lines, points: lines.flat(), low, high, ticks };
}

// Horizontal tangents at the endpoints keep every curve within the two observed values.
export function trace(points: number[][]) {
  let path = 'M' + points[0].join(',');
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i];
    const [px, py] = points[i - 1];
    const dx = (x - px) * 0.35;
    path += 'C' + [px + dx, py, x - dx, y, x, y].join(',');
  }
  return path;
}
