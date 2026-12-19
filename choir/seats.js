// Sized from the actual guest list. Keep a central aisle in the two front rows.
export const pitch = 0.65,
  depth = 0.78,
  rise = 0.47,
  tilt = 0.36;
export function arrange(ids) {
  if (!ids.length || ids.length > 100 || new Set(ids).size !== ids.length) throw Error('roster');
  const rows = Math.max(1, Math.round(Math.sqrt(ids.length * 0.5)));
  const counts = Array(rows).fill(0);
  for (const _ of ids) {
    const weight = counts.map((n, r) => n + (r < 2 ? 2 : 0) - r * 0.52);
    counts[weight.indexOf(Math.min(...weight))]++;
  }
  if (rows > 2) {
    // Keep pairs either side of the owner. An odd guest sits in a full row.
    for (let r = 0; r < 2; r++)
      if (counts[r] % 2) {
        if (counts[r] + 2 < counts[2]) {
          counts[r]++;
          counts[2]--;
        } else {
          counts[r]--;
          counts[2]++;
        }
      }
    counts.sort((a, b) => a - b);
  }
  let index = 0,
    edge = 0;
  const seats = [];
  for (const [row, count] of counts.entries()) {
    const aisle = row < 2;
    for (let j = 0; j < count; j++) {
      // Split an odd pair of rows to opposite sides. Spread small choirs around the podium.
      const col = j - (count - 1) / 2 + (aisle && count % 2 ? (row === 0 ? 0.5 : -0.5) : 0);
      const side = col < 0 ? -1 : 1;
      const gap = aisle && ids.length <= 14 ? 1.45 : 1.05;
      const x = pitch * (col + (aisle ? side * gap : 0));
      edge = Math.max(edge, Math.abs(x));
      const id = ids[index++];
      const y = row * rise + 0.21,
        z = -row * depth - 0.28 + x * x * 0.014;
      const delay = 0.18 + Math.abs(x) * 0.21 + (row % 3) * 0.11 + (id % 5) * 0.053;
      seats.push({ id, x, y, z, row, side, delay, duration: 1.36 - 0.12 * Math.abs(x) + 0.04 * (id % 6) });
    }
  }
  return { seats, counts, rows, edge };
}
