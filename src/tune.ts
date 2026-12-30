/**
 * The melody punched along the edge of the strip. One bar is eight steps.
 * Each character is a scale degree in hex (7 is the middle home note, e is the top one), dot is a rest.
 */
const BARS: [root: number, melody: string][] = [
  [0, "9.b.e.b."], [5, "c.b.9..."], [3, "a.c.e.c."], [4, "b...8..."],
  [0, "9.b.e.b."], [2, "d.b.9.b."], [3, "c.a.8.a."], [4, "8.9.b..."],
  [5, "e.d.c.9."], [3, "c...a..."], [0, "b.a.9.7."], [4, "8...b..."],
  [3, "a.9.a.c."], [4, "b.a.b.d."], [0, "e...b.9."], [0, "7......."],
];

export const LANES = 15;

/* Visitors can punch and patch holes. Only the changes are kept, and they live in the link as ?tune=... */
const edits = new Set<number>();
const LAST = 6000 * LANES;
export function loadEdits(text: string | null) {
  edits.clear();
  let key = 0;
  for (const part of (text ?? "").split(".").slice(0, 600)) {
    if (!/^[0-9a-z]{1,4}$/.test(part)) continue;
    key += parseInt(part, 36);
    if (key < LAST) edits.add(key);
  }
}
/** Sorted, and stored as the distance from one change to the next, so links stay short. */
export function saveEdits() {
  let last = 0;
  return [...edits].sort((a, b) => a - b).map((k) => { const d = k - last; last = k; return d.toString(36); }).join(".");
}
export function toggleEdit(step: number, deg: number) {
  const k = step * LANES + deg;
  if (!edits.delete(k)) edits.add(k);
}
export const editCount = () => edits.size;

/** The melody with the visitor's changes applied. */
export function score(steps: number) {
  const keys = new Set(tune(steps).map((n) => n.step * LANES + n.deg));
  for (const k of edits) if (k < steps * LANES && !keys.delete(k)) keys.add(k);
  return [...keys].sort((a, b) => a - b).map((k) => ({ step: Math.floor(k / LANES), deg: k % LANES }));
}

export function tune(steps: number) {
  const notes: { step: number; deg: number }[] = [];
  for (let bar = 0; bar * 8 < steps; bar++) {
    const [root, melody] = BARS[bar % BARS.length]!;
    const add = (s: number, deg: number) => {
      const step = bar * 8 + s;
      if (step < steps) notes.push({ step, deg });
    };
    add(0, root);
    add(3, root + 4);
    add(6, root + 2);
    [...melody].forEach((c, s) => c !== "." && add(s, parseInt(c, 16)));
  }
  return notes;
}
