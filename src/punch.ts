/** Letters as punched holes, five columns by seven rows. Each row is five bits. */
const FONT: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 14], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31], "-": [0, 0, 0, 14, 0, 0, 0],
  "'": [4, 4, 0, 0, 0, 0, 0], ".": [0, 0, 0, 0, 0, 0, 4], " ": [0, 0, 0, 0, 0, 0, 0],
};
/** Any combination of these sounds good together, which matters when a whole letter plays at once. */
const ROW_NOTES = [14, 12, 11, 9, 8, 7, 5];

/** Strip accents, then drop anything the font cannot punch. */
export const punchable = (s: string) =>
  [...s.normalize("NFD").toUpperCase()].filter((c) => c in FONT).join("");

const advance = (ch: string) => (ch === " " ? 3 : 6);

export function punchDots(text: string) {
  const dots: { col: number; row: number; deg: number }[] = [];
  let x = 0;
  for (const ch of punchable(text).trim()) {
    FONT[ch]!.forEach((bits, row) => {
      for (let c = 0; c < 5; c++)
        if (bits & (16 >> c)) dots.push({ col: x + c, row, deg: ROW_NOTES[row]! });
    });
    x += advance(ch);
  }
  return dots;
}

export function punchSvg(text: string, cls = "") {
  const cols = Math.max([...punchable(text).trim()].reduce((n, ch) => n + advance(ch), -1), 5);
  const holes = punchDots(text)
    .map((d) => `<circle cx="${d.col + 0.5}" cy="${d.row + 0.5}" r=".41" data-deg="${d.deg}" style="--i:${d.col}"/>`)
    .join("");
  return `<svg class="punched ${cls}" viewBox="0 0 ${cols} 7" style="--cols:${cols}" aria-hidden="true">${holes}</svg>`;
}
