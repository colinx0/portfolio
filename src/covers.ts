/** Project artwork: a field of holes whose size follows a formula. (u, v) run 0 to 1, t is seconds. */
const S = Math.sin;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const nodes = [[0.18, 0.3], [0.5, 0.18], [0.82, 0.36], [0.34, 0.72], [0.7, 0.78]] as const;
const seg = (px: number, py: number, a: readonly number[], b: readonly number[]) => {
  const dx = b[0]! - a[0]!, dy = b[1]! - a[1]!;
  const k = clamp(((px - a[0]!) * dx + (py - a[1]!) * dy) / (dx * dx + dy * dy));
  return Math.hypot(px - a[0]! - k * dx, py - a[1]! - k * dy);
};
const edges = [[0, 1], [1, 2], [0, 3], [3, 4], [2, 4], [1, 3]] as const;

const fields = {
  waves: (u: number, v: number, t: number) => {
    const y = v + 0.09 * S(u * 7 + t * 0.9) + 0.04 * S(u * 15 - t * 1.3);
    const sun = Math.hypot((u - 0.72) * 1.25, v - 0.25) < 0.15 ? 1 : 0;
    return y > 0.5 ? 0.45 + 0.55 * S(y * 34 - t * 1.4) ** 2 * (0.4 + v * 0.6) : Math.max(sun, 0.12);
  },
  network: (u: number, v: number, t: number) => {
    let r = 0.1;
    nodes.forEach((n, i) => {
      if (Math.hypot(u - n[0], v - n[1]) < 0.085 + 0.02 * S(t * 2 + i * 1.4)) r = 1;
    });
    edges.forEach(([a, b], i) => {
      if (seg(u, v, nodes[a]!, nodes[b]!) < 0.022) r = Math.max(r, 0.45 + 0.3 * S(t * 3 + i + u * 12));
    });
    return r;
  },
  spectrum: (u: number, v: number, t: number) => {
    const call = 0.5 + 0.28 * S(u * 9 + t) * S(u * 3.1 + 0.6);
    const d = Math.abs(v - call);
    const echo = Math.abs(v - call + 0.26);
    return Math.max(clamp(1.15 - d * 9), clamp(0.6 - echo * 8), 0.09);
  },
  steps: (u: number, v: number, t: number) => {
    const s = Math.floor(u * 6);
    const top = 0.86 - s * 0.135;
    const lit = Math.floor(t * 2.4) % 6 === s && t > 0;
    return v > top ? (lit ? 1 : 0.5 + s * 0.08) : v > top - 0.07 ? 0.28 : 0.09;
  },
  seats: (u: number, v: number, t: number) => {
    const c = Math.floor(u * 7), r = Math.floor(v * 5);
    const fu = (u * 7) % 1, fv = (v * 5) % 1;
    if (fu < 0.16 || fu > 0.84 || fv < 0.16 || fv > 0.84) return 0.08;
    const h = Math.abs(S(c * 12.99 + r * 78.23) * 43758.5) % 1;
    return h > 0.72 ? 0.62 + 0.38 * S(t * 2.2 + h * 40) : 0.36;
  },
  weave: (u: number, v: number, t: number) => {
    const a = S(u * 26 + t * 0.7), b = S(v * 20 - t * 0.5);
    const over = S(u * 13) * S(v * 10) > 0;
    return clamp(over ? 0.25 + 0.75 * a * a : 0.2 + 0.7 * b * b);
  },
  tree: (u: number, v: number, t: number) => {
    const sway = 0.012 * S(t * 1.2) * (1 - v);
    const x = u + sway;
    if (v > 0.84) return v < 0.95 && Math.abs(u - 0.5) < 0.24 ? 0.85 : 0.08;
    const pads = [[0.36, 0.3, 0.2], [0.64, 0.22, 0.17], [0.74, 0.46, 0.14], [0.24, 0.52, 0.12]] as const;
    let r = Math.abs(x - 0.5 - 0.07 * S(v * 9)) < 0.03 + v * 0.02 && v > 0.25 ? 0.7 : 0.08;
    pads.forEach(([cx, cy, w], i) => {
      const d = Math.hypot((x - cx) / w, (v - cy) / (w * 0.55));
      if (d < 1) r = 0.6 + 0.4 * S(t * 1.5 + i * 2 + u * 14 + v * 9) ** 2;
      else if (seg(x, v, [cx, cy], [0.5, cy + 0.16]) < 0.016) r = Math.max(r, 0.5);
    });
    return r;
  },
  houses: (u: number, v: number, t: number) => {
    const n = 4, i = Math.floor(u * n), x = (u * n) % 1;
    const eave = 0.52 - 0.13 * Math.abs(S(i * 2.3 + 0.8));
    const roof = eave - 0.2 * (1 - Math.abs(x - 0.5) * 2.1);
    if (v > 0.93) return 0.5;
    if (Math.abs(x - 0.5) > 0.44 || v < roof) return 0.08;
    if (v < eave) return 1;
    const wx = Math.abs(Math.abs(x - 0.5) - 0.2) < 0.09, wy = Math.floor((v - eave) * 7) % 2 === 1;
    return wx && wy ? 0.12 + 0.35 * Math.max(0, S(t * 1.6 + i * 2 + Math.floor(v * 7))) : 0.55;
  },
  relay: (u: number, v: number, t: number) => {
    const x = (u - 0.5) * 2, y = (v - 0.5) * 2, d = Math.hypot(x, y);
    const a = Math.atan2(y, x) / 6.2832 + 0.5, n = 6;
    const near = Math.round(a * n) / n;
    const na = (near - 0.5) * 6.2832;
    const node = Math.hypot(x - 0.68 * Math.cos(na), y - 0.68 * S(na)) < 0.19;
    const head = (t * 0.22) % 1, lag = (head - a + 1) % 1;
    const glow = clamp(1 - lag * 2.4);
    if (node) return 0.6 + 0.4 * glow;
    return Math.abs(d - 0.68) < 0.05 ? 0.25 + 0.6 * glow : 0.08;
  },
  shades: (u: number, v: number, t: number) => {
    const x = (u - 0.5) * 2, y = (v - 0.5) * 2, d = Math.hypot(x, y);
    if (d > 0.92) return 0.08;
    const drop = Math.max(0, 0.1 * S(t * 1.3));
    const lens = Math.abs(Math.abs(x) - 0.34) < 0.25 && Math.abs(y + 0.18 - drop) < 0.15;
    if (lens || (Math.abs(y + 0.28 - drop) < 0.045 && Math.abs(x) < 0.85)) return 1;
    if (y > 0.2 && Math.abs(Math.hypot(x, y - 0.05) - 0.5) < 0.075) return 0.05;
    return 0.5;
  },
  face: (u: number, v: number, t: number) => {
    const x = (u - 0.5) * 2, y = (v - 0.5) * 2;
    const d = Math.hypot(x, y);
    if (d > 0.92) return 0.08;
    const blink = t % 4 > 3.82 ? 0.02 : 0.13;
    if (Math.abs(Math.abs(x) - 0.32) < 0.1 && Math.abs(y + 0.2) < blink) return 0.05;
    if (y > 0.16 && Math.abs(Math.hypot(x, y - 0.05) - 0.5) < 0.075) return 0.05;
    return 0.92 - d * 0.25;
  },
};
export type CoverName = keyof typeof fields;

const still = matchMedia("(prefers-reduced-motion: reduce)");

/** Draws one cover. The dots drift while `playing`, and swell under the pointer. */
export class Cover {
  private g: CanvasRenderingContext2D;
  private raf = 0;
  private last = 0;
  private t = 0;
  private playing = false;
  private px = -9;
  private py = -9;
  private swell = 0;

  constructor(private el: HTMLCanvasElement, private name: CoverName) {
    this.g = el.getContext("2d")!;
    new ResizeObserver(() => this.draw()).observe(el);
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      this.px = (e.clientX - r.left) / r.width;
      this.py = (e.clientY - r.top) / r.height;
    });
    el.addEventListener("pointerleave", () => (this.px = -9));
  }

  set(name: CoverName) { this.name = name; this.t = 0; this.draw(); }

  play(on: boolean) {
    if (still.matches) return;
    this.playing = on;
    if (on && !this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  private tick = (now: number) => {
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    this.t += dt;
    this.swell += ((this.px > -1 ? 1 : 0) - this.swell) * 0.15;
    this.draw();
    this.raf = this.playing ? requestAnimationFrame(this.tick) : 0;
  };

  draw() {
    const { el, g } = this;
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.fillStyle = getComputedStyle(el).color;
    const cols = Math.max(12, Math.round(w / Math.min(15, Math.max(8, w / 30))));
    const cell = w / cols;
    const rows = Math.max(1, Math.floor(h / cell));
    const off = (h - rows * cell) / 2;
    const f = fields[this.name];
    g.beginPath();
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const u = (x + 0.5) / cols, v = (y + 0.5) / rows;
        let r = f(u, v, this.t);
        if (this.swell > 0.01) {
          const d = Math.hypot((u - this.px) * w, (v - this.py) * h) / 90;
          if (d < 1) r += (1 - d) * 0.7 * this.swell;
        }
        r = clamp(r) * cell * 0.46;
        if (r < 0.4) continue;
        const cx = (x + 0.5) * cell, cy = off + (y + 0.5) * cell;
        g.moveTo(cx + r, cy);
        g.arc(cx, cy, r, 0, 6.2832);
      }
    g.fill();
  }
}
