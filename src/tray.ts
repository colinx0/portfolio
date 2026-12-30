/**
 * The paper dots left over from punching. They fall into the box under the strip, pile up against
 * each other and the crank, and shuffle when the strip moves. Position-based physics on one canvas.
 */
interface Dot { x: number; y: number; px: number; py: number; r: number; spin: number }
const MAX = 150, GRAVITY = 2100, DT = 1 / 120;
const calm = matchMedia("(prefers-reduced-motion: reduce)");

export class Tray {
  private el = document.createElement("canvas");
  private g = this.el.getContext("2d")!;
  private dots: Dot[] = [];
  private raf = 0;
  private last = 0;
  private spare = 0;
  private awake = 0;
  private ink = "";
  private paper = "";
  private wall = { x: 0, y: 0, r: 0 };

  /** `boxed` says whether there is a box to land in. Without one, dots fall off the screen. */
  constructor(private crank: HTMLElement, private boxed: () => boolean) {
    this.el.className = "tray";
    this.el.setAttribute("aria-hidden", "true");
    crank.before(this.el);
    addEventListener("resize", () => { this.fit(); this.wake(2); });
    this.fit();
  }

  get count() { return this.dots.length; }

  private fit() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.el.width = innerWidth * dpr;
    this.el.height = innerHeight * dpr;
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = this.crank.getBoundingClientRect();
    this.wall = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
    this.paint();
  }

  paint() {
    const css = getComputedStyle(document.documentElement);
    this.paper = css.getPropertyValue("--paper");
    this.ink = css.getPropertyValue("--ground");
    this.draw();
  }

  /** Let `n` dots go from one spot. `kick` throws them outward first. */
  drop(x: number, y: number, n = 1, r = 5, kick = 1) {
    if (calm.matches) return;
    for (let i = 0; i < n; i++) {
      const vx = (Math.random() - 0.5) * 340 * kick, vy = -(80 + Math.random() * 330) * kick;
      const jx = x + (Math.random() - 0.5) * 8 * n ** 0.5, jy = y + (Math.random() - 0.5) * 8;
      this.dots.push({ x: jx, y: jy, px: jx - vx * DT, py: jy - vy * DT, r, spin: Math.random() * 6 });
    }
    if (this.dots.length > MAX) this.dots.splice(0, this.dots.length - MAX);
    this.wake(5);
  }

  /** The strip moved by `dx` pixels: give the settled dots a small shake. */
  stir(dx: number) {
    if (!this.dots.length || !this.boxed() || Math.abs(dx) < 3) return;
    const force = Math.min(1.1, Math.abs(dx) * 0.035);
    for (const d of this.dots) {
      if (d.y < innerHeight - 60 || Math.random() > 0.12) continue;
      d.py += Math.random() * force;
      d.px += (Math.random() - 0.5) * force;
    }
    this.wake(1.2);
  }

  private wake(seconds: number) {
    this.awake = Math.max(this.awake, seconds);
    if (this.raf || !this.dots.length) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    const dt = Math.min((now - this.last) / 1000, 0.04);
    this.last = now;
    this.awake -= dt;
    for (this.spare += dt; this.spare >= DT; this.spare -= DT) this.step();
    this.draw();
    this.raf = this.awake > 0 && this.dots.length ? requestAnimationFrame(this.frame) : 0;
  };

  private step() {
    const boxed = this.boxed(), floor = innerHeight, wide = innerWidth, w = this.wall;
    for (const d of this.dots) {
      const vx = (d.x - d.px) * 0.995, vy = (d.y - d.py) * 0.995;
      d.px = d.x;
      d.py = d.y;
      d.x += vx;
      d.y += vy + GRAVITY * DT * DT;
      d.spin += Math.abs(vy) * 0.06;
    }
    if (!boxed) { this.dots = this.dots.filter((d) => d.y < floor + 20); return; }
    // Sorting by x means each dot only has to look at its close neighbours.
    this.dots.sort((a, b) => a.x - b.x);
    for (let i = 0; i < this.dots.length; i++) {
      const a = this.dots[i]!;
      for (let j = i + 1; j < this.dots.length; j++) {
        const b = this.dots[j]!, min = a.r + b.r;
        if (b.x - a.x > 16) break;
        const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
        // Only settled dots collide. Falling ones pass each other, as thin paper does.
        if (dist >= min || Math.min(a.y, b.y) < floor - 90) continue;
        const push = ((min - dist) / (dist || 1)) * 0.45, ox = (dx || 0.1) * push, oy = dy * push;
        a.x -= ox; a.y -= oy;
        b.x += ox; b.y += oy;
      }
    }
    for (const d of this.dots) {
      const cx = d.x - w.x, cy = d.y - w.y, c = Math.hypot(cx, cy);
      if (c < w.r + d.r && d.y > w.y - w.r * 0.9) { const k = (w.r + d.r) / (c || 1); d.x = w.x + cx * k; d.y = w.y + cy * k; }
      d.x = Math.min(wide - d.r, Math.max(d.r, d.x));
      if (d.y > floor - d.r) {
        const vy = d.y - d.py;
        d.y = floor - d.r;
        d.py = d.y + vy * 0.22; // a small bounce
        d.px = d.x - (d.x - d.px) * 0.8; // floor friction
      }
    }
  }

  private draw() {
    const { g } = this;
    g.clearRect(0, 0, innerWidth, innerHeight);
    g.fillStyle = this.paper;
    g.strokeStyle = this.ink;
    g.lineWidth = 1;
    for (const d of this.dots) {
      // Flutter while falling, lie flat once still.
      const speed = Math.min(1, Math.hypot(d.x - d.px, d.y - d.py) / 2);
      g.beginPath();
      g.ellipse(d.x, d.y, d.r, d.r * (1 - speed * (1 - Math.max(0.3, Math.abs(Math.cos(d.spin))))), d.spin * 0.3, 0, 6.2832);
      g.fill();
      g.stroke();
    }
  }
}
