// tools/render-carols.py 的喵聲時長，以半個 unit 計，負數是換氣。每首只記一段。
const songs = [
  { start: 0, unit: 0.323, repeats: 2, beat: 0.646, lengths: [
    1, 1, 2, 2, 2, 4, -2, 1, 1, 2, 2, 2, 2, 4, -2, 2, 2, 2, 2, 2, 4, -2, 2, 2,
    2, 2, 2, 4, 2, 2, 2, 2, 2, 2, 4, -2, 2, 2, 2, 2, 2, 4, -2, 2, 2, 2, 2, 2,
    2, 2, 2, 2, 2, 2, 2, 2, 6, -2, 2, 2, 4, 2, 2, 4, 2, 2, 3, 1, 6, -2, 2, 2,
    3, 1, 2, 2, 2, 1, 1, 2, 2, 2, 2, 2, 6, 2, 2, 4, 2, 2, 4, 2, 2, 3, 1, 6,
    -2, 2, 2, 3, 1, 2, 2, 2, 1, 1, 2, 2, 2, 2, 6, -2,
  ] },
  { start: 84.268, unit: 0.589, repeats: 3, beat: 0.589, lengths: [
    3, 1, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 3, 1, 2, 2, 2, -2, 3, 1, 2, 2, 2, 2,
    2, 2, 1, 1, 1, 1, 3, 1, 2, 2, 4, 3, 1, 2, 2, 3, 1, 2, 2, 2, 1, 1, 2, 2,
    2, 2, 3, -1, 3, 1, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 3, 1, 2, 2, 2, -2,
  ] },
  { start: 198.936, unit: 0.684, repeats: 2, beat: 1.026, lengths: [
    3, 1, 2, 6, 3, 1, 2, 6, 4, 2, 6, 4, 2, 6, 4, 2, 3, 1, 2, 3, 1, 2, 6, 4,
    2, 3, 1, 2, 3, 1, 2, 6, 4, 2, 3, 1, 2, 6, 4, -2, 2, 2, 2, 3, 1, 2, 12,
  ] },
];
for (const song of songs) song.length = song.lengths.reduce((n, v) => n + Math.abs(v), 0);

export function carolPose(seconds) {
  const song = seconds >= songs[2].start ? songs[2] : seconds >= songs[1].start ? songs[1] : songs[0];
  const t = seconds - song.start - .14;
  const pulse = Math.PI * t / song.beat;
  const ticks = 2 * t / song.unit;
  if (ticks >= 0 && ticks < song.length * song.repeats) {
    let pos = ticks % song.length;
    for (const span of song.lengths) {
      if (pos < Math.abs(span)) {
        const mouth = span > 0 ? Math.sin(Math.PI * pos / span) ** .46 : 0;
        return { mouth, pulse, singing: true };
      }
      pos -= Math.abs(span);
    }
  }
  return { mouth: 0, pulse, singing: false };
}
