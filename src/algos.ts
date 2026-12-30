import { pluck } from "./audio";

/**
 * One real algorithm per course, shown on a board of punched holes. Nothing is pre-recorded: each demo is a
 * generator that does the work step by step, and yields the notes for that step. It returns its closing line.
 */
type Free = [x: number, y: number, r: number, hot?: boolean];
interface Board { cols: number; rows: number; r: Float32Array; hot: Set<number>; free: Free[] }
interface Demo {
  label: string;
  say: string;
  cols: number;
  rows: number;
  /** Steps per second. */
  rate: number;
  run: (b: Board) => Generator<number[] | undefined, string>;
}

const rand = (n: number) => Math.floor(Math.random() * n);
function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j]!, a[i]!]; }
  return a;
}
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const SMALL = 0.14, BIG = 0.92;

/** Show a list of numbers as columns of holes. */
function bars(b: Board, a: number[], active: number[]) {
  b.hot.clear();
  a.forEach((h, x) => {
    for (let y = 0; y < b.rows; y++) {
      const on = y >= b.rows - h, i = y * b.cols + x;
      b.r[i] = on ? BIG : SMALL;
      if (on && active.includes(x)) b.hot.add(i);
    }
  });
}

export const demos = {
  maze: {
    label: "Solve a maze",
    say: "One recursive function carves the maze. Another explores it, and backs up at every dead end.",
    cols: 41, rows: 21, rate: 75,
    *run(b) {
      const { cols, rows, r } = b, open = new Uint8Array(cols * rows);
      const at = (x: number, y: number) => y * cols + x;
      const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
      r.fill(0.4);
      const dig = (i: number) => { open[i] = 1; r[i] = 0; };
      function* carve(x: number, y: number): Generator<number[]> {
        dig(at(x, y));
        for (const [dx, dy] of shuffle([...dirs])) {
          const nx = x + dx * 2, ny = y + dy * 2;
          if (nx < 1 || ny < 1 || nx >= cols - 1 || ny >= rows - 1 || open[at(nx, ny)]) continue;
          dig(at(x + dx, y + dy));
          b.hot = new Set([at(nx, ny)]);
          yield [14 - Math.floor((ny / rows) * 14)];
          yield* carve(nx, ny);
        }
      }
      yield* carve(1, 1);
      const seen = new Set<number>();
      let path = 0, back = 0;
      function* solve(x: number, y: number): Generator<number[] | undefined, boolean> {
        const i = at(x, y);
        seen.add(i);
        path++;
        r[i] = BIG;
        b.hot = new Set([i]);
        yield [14 - Math.floor((y / rows) * 14)];
        if (x === cols - 2 && y === rows - 2) return true;
        for (const [dx, dy] of dirs) {
          const n = at(x + dx, y + dy);
          if (open[n] && !seen.has(n) && (yield* solve(x + dx, y + dy))) return true;
        }
        r[i] = SMALL;
        path--;
        back++;
        b.hot = new Set([i]);
        yield;
        return false;
      }
      yield* solve(1, 1);
      return `Solved in ${path - 1} steps, after backing out of ${back} wrong ones.`;
    },
  },

  sieve: {
    label: "Find the primes",
    say: "The sieve of Eratosthenes: keep the next number, then cross out all its multiples.",
    cols: 20, rows: 10, rate: 26,
    *run(b) {
      const n = b.cols * b.rows, out = new Uint8Array(n + 1);
      b.r.fill(BIG);
      b.r[0] = SMALL;
      let note = 0;
      for (let p = 2; p * p <= n; p++) {
        if (out[p]) continue;
        for (let m = p * p; m <= n; m += p) {
          if (out[m]) continue;
          out[m] = 1;
          b.r[m - 1] = SMALL;
          b.hot = new Set([p - 1, m - 1]);
          yield [note + (m / p) % 5];
        }
        note += 2;
      }
      return `${range(n + 1).filter((i) => i > 1 && !out[i]).length} primes are left between 1 and ${n}.`;
    },
  },

  galton: {
    label: "Drop some balls",
    say: "Every pin sends a ball left or right with equal chance. Watch the shape that builds up.",
    cols: 25, rows: 27, rate: 17,
    *run(b) {
      const { cols, rows } = b, levels = 11, mid = 12;
      const bins = new Array<number>(cols).fill(0);
      let balls: { k: number; x: number }[] = [], dropped = 0, landed = 0, full = false;
      const pins = () => {
        b.r.fill(0);
        for (let k = 0; k < levels; k++) for (let x = mid - k; x <= mid + k; x += 2) b.r[(k + 1) * cols + x] = 0.24;
        bins.forEach((h, x) => { for (let j = 0; j < h; j++) b.r[(rows - 1 - j) * cols + x] = BIG; });
      };
      for (let t = 0; !full || balls.length; t++) {
        const notes: number[] = [];
        if (!full && t % 2 === 0) { balls.push({ k: 0, x: mid }); dropped++; }
        balls = balls.filter((ball) => {
          if (ball.k < levels) return true;
          bins[ball.x]!++;
          landed++;
          notes.push(Math.round((ball.x / cols) * 14));
          return false;
        });
        // Leave room for the balls still in the air.
        if (Math.max(...bins) >= 10) full = true;
        pins();
        b.hot.clear();
        for (const ball of balls) {
          const i = (ball.k + 1) * cols + ball.x;
          b.r[i] = BIG;
          b.hot.add(i);
          ball.k++;
          ball.x += Math.random() < 0.5 ? -1 : 1;
        }
        yield notes;
      }
      return `${landed} balls, each steered only by chance. The more you drop, the closer it gets to a bell curve.`;
    },
  },

  flag: {
    label: "Sort three sizes",
    say: "One pass, one promise at every step: small stays left, large stays right, unknown is in between.",
    cols: 40, rows: 18, rate: 9,
    *run(b) {
      const a = range(b.cols).map(() => [4, 10, 17][rand(3)]!);
      let lo = 0, mid = 0, hi = a.length - 1, swaps = 0;
      const swap = (i: number, j: number) => { if (i !== j) { [a[i], a[j]] = [a[j]!, a[i]!]; swaps++; } };
      while (mid <= hi) {
        const v = a[mid]!, spots = v === 4 ? [lo, mid] : v === 17 ? [mid, hi] : [mid];
        if (v === 4) swap(lo++, mid++); else if (v === 17) swap(mid, hi--); else mid++;
        bars(b, a, spots);
        yield [v === 4 ? 4 : v === 10 ? 7 : 11];
      }
      return `${a.length} columns sorted in a single pass with ${swaps} swaps.`;
    },
  },

  heapsort: {
    label: "Run heapsort",
    say: "Build a heap, then keep moving the largest value to the end. Taller columns play higher notes.",
    cols: 40, rows: 20, rate: 55,
    *run(b) {
      const a = shuffle(range(b.cols).map((i) => 1 + (i >> 1)));
      let compares = 0;
      const note = (i: number) => Math.round(((a[i]! - 1) / 19) * 14);
      const swap = (i: number, j: number) => { [a[i], a[j]] = [a[j]!, a[i]!]; };
      function* sink(i: number, n: number): Generator<number[]> {
        for (;;) {
          let big = i;
          for (const c of [2 * i + 1, 2 * i + 2]) if (c < n && (compares++, a[c]! > a[big]!)) big = c;
          bars(b, a, [i, big]);
          yield [note(big)];
          if (big === i) return;
          swap(i, big);
          i = big;
        }
      }
      for (let i = (a.length >> 1) - 1; i >= 0; i--) yield* sink(i, a.length);
      for (let end = a.length - 1; end > 0; end--) { swap(0, end); yield* sink(0, end); }
      // A last run up the finished columns.
      for (let i = 0; i < a.length; i++) { bars(b, a, [i]); yield i % 2 ? undefined : [note(i)]; }
      return `${a.length} columns sorted with ${compares} comparisons.`;
    },
  },

  buffer: {
    label: "Pass some items",
    say: "A writer on the left and a reader on the right share ten slots. Each must wait for the other.",
    cols: 30, rows: 18, rate: 8,
    *run(b) {
      const total = 32, size = 10;
      const ring = new Array<boolean>(size).fill(false);
      let sent = 0, got = 0, noRoom = 0, noWork = 0;
      const stack = (side: number, n: number, i: number): Free =>
        [side + (i % 4) * 1.5, 3.5 + Math.floor(i / 4) * 1.6, i < n ? BIG : 0.2];
      while (got < total) {
        // Each side runs in bursts, the way real threads get scheduled.
        const phase = Math.floor((sent + got + noRoom + noWork) / 14) % 2;
        const write = sent < total && Math.random() < (phase ? 0.35 : 0.95);
        const read = Math.random() < (phase ? 0.95 : 0.35);
        const notes: number[] = [], hot: number[] = [];
        if (write) {
          if (sent - got < size) { hot.push(sent % size); ring[sent++ % size] = true; notes.push(9); } else noRoom++;
        }
        if (read) {
          if (sent > got) { hot.push(got % size); ring[got++ % size] = false; notes.push(4); } else noWork++;
        }
        b.free = [
          ...range(total).map((i) => stack(1.5, total - sent, i)),
          ...ring.map((on, i): Free => {
            const a = (i / size) * 2 * Math.PI - Math.PI / 2;
            return [15 + Math.cos(a) * 5, 9 + Math.sin(a) * 5, on ? 1.25 : 0.4, hot.includes(i)];
          }),
          ...range(total).map((i) => stack(24, got, i)),
        ];
        yield notes;
      }
      return `All ${total} crossed in order. The writer waited ${noRoom} times for space, the reader ${noWork} for work.`;
    },
  },

  cache: {
    label: "Test a cache",
    say: "The same 256 numbers, read by row on the left and by column on the right. Large holes are slow misses.",
    cols: 35, rows: 16, rate: 50,
    *run(b) {
      const n = 16, perLine = 8, sets = 8;
      const caches = [new Array<number>(sets).fill(-1), new Array<number>(sets).fill(-1)];
      const hits = [0, 0];
      b.r.fill(0);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) b.r[y * b.cols + x] = b.r[y * b.cols + x + 19] = SMALL;
      for (let t = 0; t < n * n; t++) {
        const notes: number[] = [];
        b.hot.clear();
        for (const side of [0, 1]) {
          const major = Math.floor(t / n), minor = t % n;
          const [row, col] = side ? [minor, major] : [major, minor];
          const line = Math.floor((row * n + col) / perLine), set = line % sets, cache = caches[side]!;
          const hit = cache[set] === line, i = row * b.cols + col + side * 19;
          if (hit) hits[side]!++; else { cache[set] = line; notes.push(side ? 11 : 4); }
          b.r[i] = hit ? 0.42 : BIG;
          b.hot.add(i);
        }
        yield t % 2 ? undefined : notes;
      }
      return `By row, ${hits[0]} of ${n * n} reads were already in the cache. By column, ${hits[1]} were.`;
    },
  },

  align: {
    label: "Compare two strings",
    say: "Two random strings, one along each side. Every hole is a smaller answer reused by its neighbors.",
    cols: 30, rows: 17, rate: 17,
    *run(b) {
      const { cols, rows } = b, letters = () => rand(4);
      const s = range(cols - 1).map(letters), t = range(rows - 1).map(letters);
      const best = new Int16Array(cols * rows), at = (x: number, y: number) => y * cols + x;
      b.r.fill(SMALL);
      for (let d = 2; d <= cols + rows - 2; d++) {
        b.hot.clear();
        for (let y = Math.max(1, d - cols + 1); y <= Math.min(rows - 1, d - 1); y++) {
          const x = d - y, i = at(x, y);
          best[i] = s[x - 1] === t[y - 1] ? best[at(x - 1, y - 1)]! + 1 : Math.max(best[at(x - 1, y)]!, best[at(x, y - 1)]!);
          b.r[i] = 0.14 + 0.42 * (best[i]! / (rows - 1));
          b.hot.add(i);
        }
        yield d % 2 ? undefined : [Math.min(14, Math.round((d / (cols + rows)) * 14))];
      }
      // Walk back through the table to recover the answer itself.
      let x = cols - 1, y = rows - 1;
      while (x && y) {
        const i = at(x, y), match = s[x - 1] === t[y - 1];
        b.hot = new Set([i]);
        b.r[i] = match ? BIG : 0.62;
        yield match ? [Math.min(14, best[i]!)] : undefined;
        if (match) { x--; y--; } else if (best[at(x - 1, y)]! >= best[at(x, y - 1)]!) x--; else y--;
      }
      return `They share a sequence of ${best[at(cols - 1, rows - 1)]} letters. The path shows where.`;
    },
  },

  matrix: {
    label: "Apply a matrix",
    say: "One matrix moves every hole. The large ones lie on its eigenvectors, so they stretch but never turn.",
    cols: 30, rows: 18, rate: 60,
    *run(b) {
      const [p, q, s] = [1.3, 0.5, 0.9]; // the symmetric matrix [[p, q], [q, s]]
      const gap = Math.sqrt((p - s) ** 2 + 4 * q * q), l1 = (p + s + gap) / 2, l2 = (p + s - gap) / 2;
      const len = Math.hypot(q, l1 - p), v = [q / len, (l1 - p) / len] as const;
      const points: Free[] = [];
      for (let y = -4; y <= 4; y++) for (let x = -7; x <= 7; x++) if (x || y) points.push([x, y, 0.3]);
      for (let k = -6; k <= 6; k++) points.push([k * v[0], k * v[1], 0.85]);
      for (let k = -4; k <= 4; k++) if (k) points.push([-k * v[1], k * v[0], 0.85]);
      const frames = 80;
      for (let t = 0; t <= frames * 4; t++) {
        const e = (1 - Math.cos((t / frames) * Math.PI)) / 2;
        const m = [1 + (p - 1) * e, q * e, 1 + (s - 1) * e] as const;
        b.free = points.map(([x, y, r]) => [15 + m[0] * x + m[1] * y, 9 - (m[1] * x + m[2] * y), r]);
        yield t % frames === 0 ? ((t / frames) % 2 ? [4, 8, 11] : [0, 4, 7]) : undefined;
      }
      return `Its eigenvalues are ${l1.toFixed(2)} and ${l2.toFixed(2)}: one direction grows, the other shrinks.`;
    },
  },
} satisfies Record<string, Demo>;
export type DemoName = keyof typeof demos;

const calm = matchMedia("(prefers-reduced-motion: reduce)");

/** Steps a demo and draws its board. Holes ease to their new size instead of jumping. */
export class Runner {
  private g: CanvasRenderingContext2D;
  private demo: Demo | null = null;
  private board!: Board;
  private steps: Generator<number[] | undefined, string> | null = null;
  private shown = new Float32Array(0);
  private raf = 0;
  private last = 0;
  private due = 0;
  private rest = 0;
  private noted = 0;

  constructor(private el: HTMLCanvasElement, private say: (text: string) => void) {
    this.g = el.getContext("2d")!;
    new ResizeObserver(() => this.demo && this.draw(1)).observe(el);
  }

  start(name: DemoName) {
    const d: Demo = (this.demo = demos[name]);
    this.board = { cols: d.cols, rows: d.rows, r: new Float32Array(d.cols * d.rows), hot: new Set(), free: [] };
    this.shown = new Float32Array(d.cols * d.rows);
    this.steps = d.run(this.board);
    this.due = this.rest = 0;
    this.say(d.say);
    if (calm.matches) {
      // No motion wanted, so go straight to the result.
      let s = this.steps.next();
      while (!s.done) s = this.steps.next();
      this.steps = null;
      this.board.hot.clear();
      this.say(`${d.say} ${s.value}`);
      this.draw(1);
      return;
    }
    this.last = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this.frame);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.demo = this.steps = null;
  }

  /** Sizes and colours come from the page, so a theme change needs a redraw. */
  paint() { if (this.demo) this.draw(1); }

  private frame = (now: number) => {
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    if (this.steps) {
      this.due += dt * this.demo!.rate;
      for (; this.due >= 1 && this.steps; this.due--) {
        const s = this.steps.next();
        if (s.done) {
          this.steps = null;
          this.board.hot.clear();
          this.board.free.forEach((f) => (f[3] = false));
          this.say(s.value);
        } else if (s.value?.length && now - this.noted > 45) {
          this.noted = now;
          s.value.slice(0, 3).forEach((n) => pluck(n, 0.3 / Math.sqrt(s.value!.length)));
        }
      }
    } else this.rest += dt;
    this.draw(1 - Math.exp(-dt * 16));
    this.raf = this.rest < 0.6 ? requestAnimationFrame(this.frame) : 0;
  };

  private draw(ease: number) {
    const { el, g, board: b } = this;
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
    }
    const css = getComputedStyle(el), cell = Math.min(w / b.cols, h / b.rows);
    g.setTransform(dpr, 0, 0, dpr, (dpr * (w - cell * b.cols)) / 2, (dpr * (h - cell * b.rows)) / 2);
    g.clearRect(-w, -h, w * 3, h * 3);
    const dots: Free[] = [...b.free];
    for (let i = 0; i < b.r.length; i++) {
      const s = (this.shown[i] = this.shown[i]! + (b.r[i]! - this.shown[i]!) * ease);
      if (s > 0.03) dots.push([(i % b.cols) + 0.5, Math.floor(i / b.cols) + 0.5, s, b.hot.has(i)]);
    }
    for (const hot of [false, true]) {
      g.fillStyle = hot ? css.getPropertyValue("--hit") : css.color;
      g.beginPath();
      for (const [x, y, r, on] of dots) {
        if (!!on !== hot) continue;
        const px = r * cell * 0.46;
        g.moveTo(x * cell + px, y * cell);
        g.arc(x * cell, y * cell, px, 0, 6.2832);
      }
      g.fill();
    }
  }
}
