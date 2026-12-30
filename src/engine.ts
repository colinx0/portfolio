import { pluck } from "./audio";
import { LANES, score, toggleEdit } from "./tune";

/**
 * Moves the strip and plays it.
 * Wide screens: scrolling down pulls the strip sideways under a comb on the left.
 * Phones, short windows and reduced motion: the strip scrolls normally under a comb at the top.
 */
interface Hole { at: number; cross: number; deg: number; chord: boolean; el: Element }

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const wide = matchMedia("(min-width: 1160px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const PLAY_SPEED = 170; // px per second
const STEP = 46; // px between steps of the tune
const PX_PER_RAD = 110;
const LEAD = 90; // blank strip before the first note

export class Strip {
  horizontal = false;
  playing = false;
  onplay: (on: boolean) => void = () => {};
  onsection: (id: string) => void = () => {};
  onmove: (dx: number) => void = () => {};

  private track = $("#track");
  private comb = $("#comb");
  private arm = $("#crank .arm");
  private runway = $("#runway");
  private holes: Hole[] = [];
  private tines: HTMLElement[] = [];
  private marks: { id: string; at: number }[] = [];
  private x = 0;
  private passed = 0;
  private line = 0;
  private max = 0;
  private raf = 0;
  private last = 0;
  private auto = 0;
  private glide: { from: number; to: number; t: number; dur: number; then?: () => void } | null = null;
  private band = { pad: 0, lane: 1, short: 0, steps: 0 };
  private lastNote = 0;
  private section = "";
  private size = "";

  constructor() {
    this.layout();
    wide.addEventListener("change", () => this.layout());
    let timer = 0;
    // Phone address bars change the height constantly, so only relayout when the strip itself changed.
    new ResizeObserver(() => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (this.size !== this.measure()) this.layout();
      }, 120);
    }).observe(this.track);
    addEventListener("resize", () => {
      if (this.horizontal) { this.setRunway(); this.wake(); }
    });
    // The listener only wakes the frame loop, which does all the work and sleeps when settled.
    addEventListener("scroll", () => this.wake(), { passive: true });
    const interrupt = () => { this.stop(); this.glide = null; };
    addEventListener("touchstart", (e) => {
      if (!(e.target as Element).closest(".crank, #play-hero")) interrupt();
    }, { passive: true });
    addEventListener("wheel", (e) => {
      if ((e.target as Element).closest("dialog") || e.ctrlKey) return;
      interrupt();
      if (this.horizontal && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        e.preventDefault();
        scrollBy({ top: e.deltaX, behavior: "instant" });
      }
    }, { passive: false });
    addEventListener("keydown", (e) => {
      if ((e.target as Element).closest("input, dialog") || e.altKey || e.ctrlKey || e.metaKey) return;
      if (/^(Arrow|Page|Home|End)/.test(e.key)) interrupt();
      if (!this.horizontal) return;
      const by = { ArrowRight: 160, ArrowLeft: -160 }[e.key];
      if (by) { e.preventDefault(); scrollBy({ top: by, behavior: "instant" }); }
    });
    // Tabbing to something off screen pulls the strip along to it.
    this.track.addEventListener("focusin", (e) => {
      const el = e.target as HTMLElement;
      if (!this.horizontal || !el.matches(":focus-visible")) return;
      const r = el.getBoundingClientRect();
      if (r.left < this.line + 10 || r.right > innerWidth - 20)
        this.glideTo(this.x + r.left - this.line - innerWidth * 0.2, 500);
    });
    document.addEventListener("visibilitychange", () => document.hidden && this.stop());
  }

  private measure = () => `${wide.matches}|${this.track.offsetWidth}|${this.track.offsetHeight}`;

  private setRunway() {
    this.max = this.horizontal
      ? Math.max(0, this.track.offsetLeft + this.track.offsetWidth + 48 - innerWidth)
      : document.documentElement.scrollHeight - innerHeight;
    this.runway.style.height = this.horizontal ? `${this.max + innerHeight}px` : "0";
  }

  layout() {
    const frac = this.max ? this.x / this.max : 0;
    const switched = this.horizontal !== wide.matches;
    this.horizontal = wide.matches;
    const h = this.horizontal;
    document.documentElement.classList.toggle("sideways", h);
    if (!h) this.track.style.transform = "";

    this.drawBand();
    this.setRunway();
    if (!h) this.max = document.documentElement.scrollHeight - innerHeight;
    if (switched && frac) scrollTo({ top: frac * this.max, behavior: "instant" });

    // Comb
    const c = this.comb.getBoundingClientRect();
    this.line = h ? c.right : c.bottom;
    const span = h ? c.height : c.width;
    const n = Math.max(20, Math.round(span / 13));
    this.comb.innerHTML = `<i class="plate"></i>` + "<b></b>".repeat(n);
    this.tines = [...this.comb.querySelectorAll("b")];

    // Every hole, sorted by when it reaches the comb.
    const o = this.track.getBoundingClientRect();
    const base = h ? c.top : c.left;
    this.holes = [...this.track.querySelectorAll("[data-deg]")]
      .filter((el) => !el.closest("#yours"))
      .map((el) => {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const chord = el.hasAttribute("data-chord");
        return {
          at: h ? (chord ? r.left : cx) - o.left : cy - o.top,
          cross: ((h ? cy : cx) - base) / span,
          deg: Number((el as HTMLElement).dataset.deg),
          chord, el,
        };
      })
      .sort((a, b) => a.at - b.at);
    this.marks = [...this.track.querySelectorAll("section")].map((s) => {
      const r = s.getBoundingClientRect();
      return { id: s.id, at: h ? r.left - o.left : r.top - o.top };
    });
    this.x = scrollY;
    this.place();
    this.passed = this.countPassed();
    this.size = this.measure();
  }

  private drawBand() {
    const svg = $<SVGSVGElement>("#band");
    svg.innerHTML = "";
    const r = svg.getBoundingClientRect();
    const long = this.horizontal ? r.width : r.height;
    const short = this.horizontal ? r.height : r.width;
    const pad = short * 0.1;
    const lane = (short - pad * 2) / (LANES - 1);
    const rad = Math.min(lane * 0.62, 6);
    const steps = Math.floor((long - LEAD * 1.5) / STEP);
    this.band = { pad, lane, short, steps };
    // Low notes sit at the bottom of a sideways strip, or on the left of an upright one.
    const across = (deg: number) => (this.horizontal ? short - pad - deg * lane : pad + deg * lane);
    let s = "";
    for (let i = 0; i < LANES; i += 2) {
      const p = across(i).toFixed(1);
      s += this.horizontal
        ? `<line x1="0" x2="${long}" y1="${p}" y2="${p}"/>`
        : `<line y1="0" y2="${long}" x1="${p}" x2="${p}"/>`;
    }
    for (const n of score(steps)) {
      const a = LEAD + n.step * STEP, b = across(n.deg).toFixed(1);
      s += `<circle cx="${this.horizontal ? a : b}" cy="${this.horizontal ? b : a}" r="${rad}" data-deg="${n.deg}"/>`;
    }
    svg.innerHTML = `${s}<circle class="ghost" r="${rad + 2}" cx="-99" cy="-99"/>`;
  }

  get holeCount() { return this.holes.length; }

  /** The place on the music band nearest to a point on the screen. */
  private snap(cx: number, cy: number) {
    const h = this.horizontal, { pad, lane, short, steps } = this.band;
    const r = $("#band").getBoundingClientRect();
    const across = h ? short - pad - (cy - r.top) : cx - r.left - pad;
    const step = Math.round(((h ? cx - r.left : cy - r.top) - LEAD) / STEP);
    if (step < 0 || step >= steps) return null;
    const deg = Math.min(LANES - 1, Math.max(0, Math.round(across / lane)));
    const a = LEAD + step * STEP, b = h ? short - pad - deg * lane : pad + deg * lane;
    const [x, y] = h ? [a, b] : [b, a];
    return { step, deg, x, y, left: r.left + x, top: r.top + y };
  }
  /** Outline the hole that a click would punch or patch. */
  aim(cx: number, cy: number) {
    const s = this.snap(cx, cy), ghost = $("#band .ghost");
    ghost.setAttribute("cx", String(s?.x ?? -99));
    ghost.setAttribute("cy", String(s?.y ?? -99));
  }
  /** Punch a new hole, or patch one that is already there. */
  punchAt(cx: number, cy: number) {
    const s = this.snap(cx, cy);
    if (!s) return null;
    toggleEdit(s.step, s.deg);
    this.layout();
    const near = (a: string | null, b: number) => Math.abs(Number(a) - b) < 0.2;
    const hole = [...document.querySelectorAll<SVGCircleElement>("#band circle[data-deg]")]
      .find((c) => near(c.getAttribute("cx"), s.x) && near(c.getAttribute("cy"), s.y));
    if (!calm.matches) hole?.animate([{ r: "0.001px" }, {}], { duration: 380, easing: "cubic-bezier(0.3, 1.7, 0.5, 1)" });
    return { ...s, added: !!hole };
  }

  /** Strip coordinate currently under the comb. */
  private under = () => this.x + this.line - (this.horizontal ? this.track.offsetLeft : this.trackTop());
  private trackTop = () => this.track.getBoundingClientRect().top + scrollY;

  private countPassed() {
    const u = this.under();
    let lo = 0, hi = this.holes.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.holes[mid]!.at <= u) lo = mid + 1; else hi = mid;
    }
    return lo;
  }

  wake() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    const was = this.x;
    let target = scrollY;

    if (this.glide) {
      const g = this.glide;
      g.t = Math.min(1, g.t + dt / g.dur);
      const e = g.t < 0.5 ? 8 * g.t ** 4 : 1 - (-2 * g.t + 2) ** 4 / 2;
      target = g.from + (g.to - g.from) * e;
      scrollTo({ top: target, behavior: "instant" });
      this.x = target;
      if (g.t === 1) { this.glide = null; g.then?.(); }
    } else if (this.playing) {
      this.auto = Math.min(this.max, this.auto + PLAY_SPEED * dt);
      target = this.auto;
      scrollTo({ top: target, behavior: "instant" });
      this.x = target;
      if (this.auto >= this.max) this.stop();
    } else if (this.horizontal) {
      this.x += (target - this.x) * (1 - Math.exp(-dt * 11));
      if (Math.abs(target - this.x) < 0.3) this.x = target;
    } else this.x = target;

    this.place();
    if (this.x !== was) this.onmove(this.x - was);
    this.sound(now);
    const busy = this.playing || this.glide || this.x !== scrollY;
    this.raf = busy && Math.abs(this.x - scrollY) > 1e-3 || this.playing || this.glide
      ? requestAnimationFrame(this.frame) : 0;
  };

  private place() {
    if (this.horizontal) {
      // Land on whole device pixels so text and holes stay sharp.
      const dpr = devicePixelRatio || 1;
      this.track.style.transform = `translate3d(${-Math.round(this.x * dpr) / dpr}px,0,0)`;
    }
    this.arm.style.transform = `rotate(${this.x / PX_PER_RAD}rad)`;
    const probe = this.under() + (this.horizontal ? innerWidth : innerHeight) * 0.35;
    let id = "top";
    for (const m of this.marks) if (m.at <= probe) id = m.id;
    if (id !== this.section) { this.section = id; this.onsection(id); }
  }

  private sound(now: number) {
    const next = this.countPassed();
    if (next === this.passed) return;
    const hit = this.holes.slice(Math.min(next, this.passed), Math.max(next, this.passed));
    this.passed = next;

    // Light up what was hit. A fast pull can pass hundreds, so cap the work.
    for (const h of hit.slice(-40)) {
      h.el.animate([{ fill: "var(--hit)", backgroundColor: "var(--hit)" }, {}], { duration: 700, easing: "ease-out" });
      const tine = this.tines[Math.min(this.tines.length - 1, Math.max(0, Math.floor(h.cross * this.tines.length)))];
      if (tine && !calm.matches) this.twang(tine);
    }
    if (now - this.lastNote < 28) return;
    this.lastNote = now;
    const degs = new Map<number, boolean>();
    for (const h of hit) degs.set(h.deg, h.chord || degs.get(h.deg) || false);
    const some = [...degs].slice(-5);
    const vel = (this.glide ? 0.22 : 0.5) / Math.sqrt(some.length);
    for (const [d, chord] of some) {
      pluck(d, vel);
      if (chord) { pluck(d + 2, 0.4, 0.05); pluck(d + 4, 0.4, 0.1); }
    }
  }

  private twang(el: HTMLElement) {
    const p = this.horizontal ? (d: number) => `rotate(${d}deg)` : (d: number) => `rotate(${-d}deg)`;
    el.animate([-5, 4, -3, 2, -1, 0].map((d) => ({ transform: p(d) })), { duration: 320 });
  }

  glideTo(pos: number, ms = 0, then?: () => void) {
    this.stop();
    const to = Math.min(this.max, Math.max(0, pos));
    if (calm.matches) { scrollTo({ top: to, behavior: "instant" }); then?.(); return; }
    const dist = Math.abs(to - scrollY);
    this.glide = { from: scrollY, to, t: 0, dur: (ms || Math.min(1700, 600 + dist * 0.18)) / 1000, then };
    this.wake();
  }

  /** Pull the strip along from where it is drawn right now, which can lag behind the scroll position. */
  nudge(px: number) { this.glideTo(this.x + px); }

  /** Travel to one element, then do something once it is in view. */
  visit(el: Element, then: () => void, lead = 0.18) {
    const r = el.getBoundingClientRect();
    this.glideTo(this.x + (this.horizontal ? r.left - this.line - innerWidth * lead : r.top - this.line - 40), 0, then);
  }

  goTo(id: string) {
    const m = this.marks.find((s) => s.id === id);
    if (!m) return;
    const origin = this.horizontal ? this.track.offsetLeft : this.trackTop();
    this.glideTo(id === "top" ? 0 : origin + m.at - this.line - (this.horizontal ? 56 : 0));
  }

  pull(px: number) {
    this.glide = null;
    scrollBy({ top: px, behavior: "instant" });
  }
  crank(rad: number) { this.pull(rad * PX_PER_RAD); }

  start() {
    this.glide = null;
    if (scrollY >= this.max - 4) scrollTo({ top: 0, behavior: "instant" });
    this.auto = this.x = scrollY;
    this.passed = this.countPassed();
    this.playing = true;
    this.onplay(true);
    this.wake();
  }
  stop() {
    if (!this.playing) return;
    this.playing = false;
    this.onplay(false);
  }
  toggle() { this.playing ? this.stop() : this.start(); }
}
