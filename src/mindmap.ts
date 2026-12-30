import type { Row } from "./content";

/**
 * A course as a mind map, punched into the strip: the course is the big hole in the middle, each unit is
 * a hole around it, and rows of perforations lead out to the topics. Picking a unit zooms in on its branch; picking it again zooms out.
 */
interface Spot { x: number; y: number; r: number; unit: number; text: string[]; w: number; h: number; up: boolean; side?: -1 | 1 }
interface View { x: number; y: number; w: number; h: number }

const NS = "http://www.w3.org/2000/svg";
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const LEAF = 8;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

function wrap(text: string, max: number) {
  const out: string[] = [];
  for (const w of text.split(" ")) {
    const cur = out.at(-1);
    if (cur !== undefined && `${cur} ${w}`.length <= max) out[out.length - 1] = `${cur} ${w}`;
    else out.push(w);
  }
  return out;
}
const longest = (lines: string[]) => Math.max(...lines.map((l) => l.length));

/** Leave the parent heading outward, then curve to the child. */
function stem(a: { x: number; y: number }, b: { x: number; y: number }, c: { x: number; y: number }) {
  const dx = a.x - c.x, dy = a.y - c.y, d = Math.hypot(dx, dy);
  const reach = Math.hypot(b.x - a.x, b.y - a.y) * 0.45;
  const q = d < 2 ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : { x: a.x + (dx / d) * reach, y: a.y + (dy / d) * reach };
  return `M${a.x} ${a.y}Q${q.x} ${q.y} ${b.x} ${b.y}`;
}

const lines = (text: string[], y: number, size: number, x = 0) =>
  text.map((t, i) => `<tspan x="${x}" y="${y + (i - (text.length - 1) / 2) * size * 1.12}">${esc(t)}</tspan>`).join("");

export class CourseMap {
  private course: Row | null = null;
  private svg: SVGSVGElement;
  private w = 0;
  private h = 0;
  private view: View = { x: 0, y: 0, w: 1, h: 1 };
  private boxes: View[] = [];
  private picked = -1;
  private raf = 0;

  constructor(private el: HTMLElement, private onpick: (unit: number) => void) {
    this.svg = document.createElementNS(NS, "svg");
    this.svg.setAttribute("role", "group");
    el.append(this.svg);
    new ResizeObserver(() => {
      if (el.clientWidth !== this.w || el.clientHeight !== this.h) this.draw(false);
    }).observe(el);
    const pick = (e: Event) => {
      const g = (e.target as Element).closest<SVGGElement>("[data-unit]");
      this.pick(g ? Number(g.dataset.unit) : -1);
    };
    this.svg.addEventListener("click", pick);
    this.svg.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(e); }
      if (e.key === "Escape") this.pick(-1);
    });
  }

  show(course: Row) {
    this.course = course;
    this.picked = -1;
    this.draw(true);
  }

  private draw(sprout: boolean) {
    const units = this.course?.units;
    const w = (this.w = this.el.clientWidth), h = (this.h = this.el.clientHeight);
    if (!units || !w || !h) return;
    const narrow = w < 480, FONT = narrow ? 14 : 13;
    const mid = { x: w / 2, y: h / 2, r: 52 };
    const R = 44;
    const turn = (2 * Math.PI) / units.length;
    let pillars: Spot[] = [], leaves: Spot[] = [];
    units.forEach((u, n) => {
      const a = (n - 1) * turn;
      const at = (angle: number, fx: number, fy: number) => ({ x: mid.x + Math.cos(angle) * w * fx, y: mid.y + Math.sin(angle) * h * fy });
      pillars.push({ ...at(a, 0.25, 0.27), r: R, unit: n, text: wrap(u.name, 11), w: R * 2 + 8, h: R * 2 + 8, up: false });
      u.topics.forEach((t, k) => {
        const p = at(a + ((k - (u.topics.length - 1) / 2) * turn) / Math.max(3, u.topics.length), 0.42, 0.44);
        const text = wrap(t, 15);
        leaves.push({ ...p, r: LEAF, unit: n, text, w: Math.max(LEAF * 2, longest(text) * FONT * 0.55) + 6, h: LEAF * 2 + text.length * FONT * 1.12 + 7, up: p.y < mid.y });
      });
    });
    // A round map that has to be squeezed ends in a tangle, so use two tidy sides instead.
    if (narrow) {
      // No room for two sides on a phone: the course on top, and a trunk running down through its units.
      Object.assign(mid, { x: 58, y: 44, r: 42 });
      [pillars, leaves] = this.column(units, w, h, FONT);
    } else if (this.settle([...pillars, ...leaves], mid, w, h) > 70) {
      mid.r = 44;
      [pillars, leaves] = this.sides(units, mid, w, h, FONT);
    }

    // The box of a topic holds its dot and its name, so find the dot inside it.
    const dot = (s: Spot) => s.side ? { x: s.x - s.side * (s.w / 2 - LEAF), y: s.y } : ({ x: s.x, y: s.y + (s.up ? s.h / 2 - LEAF - 2 : -s.h / 2 + LEAF + 2) });
    const family = (n: number) => [pillars[n]!, ...leaves.filter((l) => l.unit === n)];
    this.boxes = units.map((_, n) => {
      const f = family(n), pad = 18;
      const x0 = Math.min(...f.map((s) => s.x - s.w / 2)) - pad, x1 = Math.max(...f.map((s) => s.x + s.w / 2)) + pad;
      const y0 = Math.min(...f.map((s) => s.y - s.h / 2)) - pad, y1 = Math.max(...f.map((s) => s.y + s.h / 2)) + pad;
      const k = Math.min(1.9, w / (x1 - x0), h / (y1 - y0));
      return { x: (x0 + x1 - w / k) / 2, y: (y0 + y1 - h / k) / 2, w: w / k, h: h / k };
    });

    const hole = (r: number, rim: number, text: string[]) => {
      const size = Math.min(r * 0.36, (r * 1.62) / (longest(text) * 0.54));
      return `<circle class="rim" style="--r:${r}px"/><circle class="fill" style="--r:${r - rim}px"/>
        <text class="name" font-size="${size}">${lines(text, 0, size)}</text>`;
    };
    const wait = (level: number, n: number) => `--wait:${level * 160 + n * 70}ms`;
    let stems = ""; // drawn first, so they always pass behind the holes
    const branches = units.map((u, n) => {
      const p = pillars[n]!, own = leaves.filter((l) => l.unit === n);
      stems += `<g class="stems" style="${wait(1, n)}">
        <path class="trunk" d="${stem(narrow && n ? pillars[n - 1]! : mid, p, narrow ? p : mid)}"/>${own.map((l) => `<path d="${stem(p, dot(l), mid)}"/>`).join("")}</g>`;
      return `<g class="branch" data-unit="${n}" role="button" tabindex="0" aria-pressed="false" aria-label="${esc(u.name)}: ${esc(u.topics.join(", "))}">
        ${own.map((l) => {
          const d = dot(l), ty = (l.up ? -1 : 1) * (LEAF + 5 + (l.text.length * FONT * 1.12) / 2);
          return `<g class="leaf" transform="translate(${d.x} ${d.y})" style="${wait(2, n)}"><circle class="fill" style="--r:${LEAF}px"/><text font-size="${FONT}"${l.side ? ` style="text-anchor:${l.side > 0 ? "start" : "end"}"` : ""}>${l.side ? lines(l.text, 0, FONT, l.side * (LEAF + 6)) : lines(l.text, ty, FONT)}</text></g>`;
        }).join("")}
        <g class="pillar" transform="translate(${p.x} ${p.y})" style="${wait(1, n)}">${hole(p.r, 4, p.text)}</g>
      </g>`;
    }).join("");
    this.svg.innerHTML = `${stems}${branches}<g class="core" transform="translate(${mid.x} ${mid.y})" style="${wait(0, 0)}">${hole(mid.r, 6, wrap(this.course!.code ?? this.course!.name, 5))}</g>`;
    this.svg.setAttribute("aria-label", `Mind map of ${this.course!.name}. ${this.course!.note}`);
    this.svg.classList.toggle("sprout", sprout);
    this.mark();
    this.look(this.target(), 0);
  }

  /** A unit's hole, a little wider when its name has a long word. */
  private hub(name: string, unit: number, x: number, y: number): Spot {
    const text = wrap(name, 11), r = Math.max(36, longest(text) * 3.5);
    return { x, y, r, unit, text, w: r * 2 + 8, h: r * 2 + 8, up: false };
  }

  private column(units: NonNullable<Row["units"]>, w: number, h: number, font: number): [Spot[], Spot[]] {
    const pillars: Spot[] = [], leaves: Spot[] = [], top = 100, gap = 0.55;
    const row = Math.min(38, (h - top - 6) / (units.reduce((n, u) => n + u.topics.length, 0) + gap * (units.length - 1)));
    let y = top;
    units.forEach((u, unit) => {
      pillars.push(this.hub(u.name, unit, 58, y + (u.topics.length * row) / 2));
      for (const t of u.topics) {
        const text = wrap(t, Math.floor((w - 112 - LEAF * 2 - 6) / (font * 0.55)));
        const bw = LEAF * 2 + 6 + longest(text) * font * 0.55;
        leaves.push({ x: 112 + bw / 2, y: y + row / 2, r: LEAF, unit, text, w: bw, h: Math.max(LEAF * 2, text.length * font * 1.12), up: false, side: 1 });
        y += row;
      }
      y += gap * row;
    });
    return [pillars, leaves];
  }

  /** Units on the left and right of the course, topics listed down the outer edges. */
  private sides(units: NonNullable<Row["units"]>, mid: { x: number; y: number }, w: number, h: number, font: number): [Spot[], Spot[]] {
    const pillars: Spot[] = [], leaves: Spot[] = [], half = Math.ceil(units.length / 2);
    for (const side of [1, -1] as const) {
      // Clockwise from the top, like the round map.
      const mine = units.map((u, unit) => ({ u, unit })).filter(({ unit }) => (unit < half) === (side > 0));
      if (side < 0) mine.reverse();
      const gap = 0.6, rows = mine.reduce((n, { u }) => n + u.topics.length, 0) + gap * (mine.length - 1);
      const row = Math.min(46, (h - 8) / rows);
      let y = mid.y - (rows * row) / 2;
      for (const { u, unit } of mine) {
        const cy = y + (u.topics.length * row) / 2;
        const px = w * (0.215 - 0.03 * Math.abs((cy - mid.y) / (h / 2)));
        const hub = this.hub(u.name, unit, mid.x + side * px, cy);
        pillars.push(hub);
        const from = px + hub.r + 15, room = w / 2 - from - LEAF * 2 - 8;
        for (const t of u.topics) {
          const text = wrap(t, Math.max(9, Math.floor(room / (font * 0.53))));
          const bw = LEAF * 2 + 6 + longest(text) * font * 0.55;
          leaves.push({ x: mid.x + side * (from + bw / 2), y: y + row / 2, r: LEAF, unit, text, w: bw, h: Math.max(LEAF * 2, text.length * font * 1.12), up: false, side });
          y += row;
        }
        y += gap * row;
      }
    }
    return [pillars.sort((a, b) => a.unit - b.unit), leaves];
  }

  /** Nudge overlapping boxes apart until everything has room. Returns how far the worst one had to move. */
  private settle(spots: Spot[], mid: { x: number; y: number; r: number }, w: number, h: number) {
    const core = { x: mid.x, y: mid.y, w: mid.r * 2 + 14, h: mid.r * 2 + 14 };
    const start = spots.map((s) => ({ x: s.x, y: s.y }));
    for (let round = 0; round < 3000; round++) {
      let moved = false;
      const part = (a: View, b: View, both: boolean) => {
        const dx = b.x - a.x, dy = b.y - a.y;
        const ox = (a.w + b.w) / 2 - Math.abs(dx), oy = (a.h + b.h) / 2 - Math.abs(dy);
        if (ox <= 0.2 || oy <= 0.2) return;
        moved = true;
        const share = both ? 0.5 : 1;
        // Now and then push the longer way round, so a crowded group cannot get stuck.
        if (round % 40 > 32 ? ox >= oy : ox < oy) { const m = ox * (dx < 0 ? -1 : 1); b.x += m * share; if (both) a.x -= m * share; }
        else { const m = oy * (dy < 0 ? -1 : 1); b.y += m * share; if (both) a.y -= m * share; }
      };
      for (let i = 0; i < spots.length; i++) {
        part(core, spots[i]!, false);
        for (let j = i + 1; j < spots.length; j++) part(spots[i]!, spots[j]!, true);
      }
      for (const s of spots) {
        s.x = Math.min(w - s.w / 2 - 6, Math.max(s.w / 2 + 6, s.x));
        s.y = Math.min(h - s.h / 2 - 6, Math.max(s.h / 2 + 6, s.y));
      }
      if (!moved) break;
    }
    return Math.max(...spots.map((s, i) => Math.hypot(s.x - start[i]!.x, s.y - start[i]!.y)));
  }

  private pick(n: number) {
    const next = n === this.picked ? -1 : n;
    if (next === this.picked) return;
    this.picked = next;
    this.mark();
    this.look(this.target(), 650);
    // Orange means it is sounding right now.
    if (next >= 0) this.svg.querySelectorAll(`[data-unit="${next}"] .fill`).forEach((c) =>
      c.animate([{ fill: "var(--hit)" }, {}], { duration: 900, easing: "ease-out" }));
    this.onpick(next);
  }
  private target = (): View => this.boxes[this.picked] ?? { x: 0, y: 0, w: this.w, h: this.h };
  private mark() {
    this.svg.classList.toggle("picked", this.picked >= 0);
    this.svg.querySelectorAll(".stems").forEach((g, i) => g.classList.toggle("dim", this.picked >= 0 && i !== this.picked));
    this.svg.querySelectorAll(".branch").forEach((g, i) => g.setAttribute("aria-pressed", String(i === this.picked)));
  }

  /** Zooms by moving the viewBox, which redraws at full sharpness on every frame. */
  private look(to: View, ms: number) {
    cancelAnimationFrame(this.raf);
    const from = this.view, start = performance.now();
    const step = (now: number) => {
      const t = ms && !calm.matches ? Math.min(1, Math.max(0, (now - start) / ms)) : 1;
      const e = 1 - (1 - t) ** 4, mix = (k: keyof View) => from[k] + (to[k] - from[k]) * e;
      this.view = { x: mix("x"), y: mix("y"), w: mix("w"), h: mix("h") };
      this.svg.setAttribute("viewBox", `${this.view.x} ${this.view.y} ${this.view.w} ${this.view.h}`);
      if (t < 1) this.raf = requestAnimationFrame(step);
    };
    step(start);
  }
}
