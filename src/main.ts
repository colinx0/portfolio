import "@fontsource-variable/familjen-grotesk";
import "./style.css";
import { demos, Runner } from "./algos";
import { arpeggio, pluck, punch, setSound, soundOn, toWav, unlock, type Note } from "./audio";
import { courses, person, projects, roles, skills, type Row } from "./content";
import { Cover, type CoverName } from "./covers";
import { Strip } from "./engine";
import { setupFind, type Entry } from "./find";
import { setupInside } from "./inside";
import { punchable, punchDots, punchSvg } from "./punch";
import { CourseMap } from "./mindmap";
import { app, esc, linksHtml } from "./render";
import { Tray } from "./tray";
import { editCount, loadEdits, saveEdits } from "./tune";

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;

$("#app").innerHTML = app();
history.scrollRestoration = "manual";

/** Run a DOM change inside a view transition when the browser has them. */
function transition(change: () => void) {
  if (!document.startViewTransition || calm.matches) { change(); return null; }
  return document.startViewTransition(change);
}

loadEdits(new URLSearchParams(location.search).get("tune"));
const strip = new Strip();
const tray = new Tray($("#crank"), () => strip.horizontal);
strip.onmove = (dx) => tray.stir(dx);
setupInside(() => ({ holes: strip.holeCount, dots: tray.count }));
// Text widths change once the real font arrives.
void document.fonts.ready.then(() => {
  strip.layout();
  if (location.hash.length > 1) strip.goTo(location.hash.slice(1));
});

/* Covers ---------------------------------------------------------------- */
const covers: Cover[] = [];
for (const el of $$<HTMLCanvasElement>("canvas[data-cover]")) {
  const cover = new Cover(el, el.dataset.cover as CoverName);
  covers.push(cover);
  const host = el.closest("button") ?? el;
  host.addEventListener("pointerenter", () => cover.play(true));
  host.addEventListener("pointerleave", () => cover.play(false));
  host.addEventListener("focus", () => cover.play(true));
  host.addEventListener("blur", () => cover.play(false));
}

/* Things appear as they are fed in -------------------------------------- */
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); }
}, { threshold: 0.15 });
$$(".punched, .reveal, .timeline li").forEach((el) => seen.observe(el));

// Punching the name leaves its paper dots behind.
if (scrollY < 50 && location.hash.length < 2) void document.fonts.ready.then(() => {
  for (const c of $$<SVGCircleElement>(".hero .punched circle"))
    setTimeout(() => {
      const r = c.getBoundingClientRect(), size = c.ownerSVGElement!.getBoundingClientRect().height / 7;
      tray.drop(r.left + r.width / 2, r.top + r.height / 2, 1, Math.min(7, size * 0.41), 0.25);
    }, 120 + Number(c.style.getPropertyValue("--i")) * 16);
});

/* Press feedback: a punch sound, and the cut-out paper dots fall away ---- */
function chads(x: number, y: number, host: Element) {
  if (calm.matches) return;
  const layer = host.closest("dialog");
  if (!layer) { tray.drop(x, y, 9); return; }
  // An open dialog sits above everything else, so its dots live inside it and fade.
  for (let i = 0; i < 9; i++) {
    const d = document.createElement("i");
    d.className = "chad";
    d.style.left = `${x}px`;
    d.style.top = `${y}px`;
    layer.append(d);
    const dx = (Math.random() - 0.5) * 130, up = 20 + Math.random() * 60;
    d.animate([
      { transform: "translate(0,0) scale(.4)", easing: "cubic-bezier(.2,.7,.4,1)" },
      { transform: `translate(${dx * 0.6}px,${-up}px) rotateX(200deg)`, offset: 0.3, easing: "cubic-bezier(.5,0,.9,.6)" },
      { transform: `translate(${dx}px,${160 + Math.random() * 120}px) rotateX(720deg)`, opacity: 0 },
    ], { duration: 800 + Math.random() * 500 }).finished.finally(() => d.remove());
  }
}
addEventListener("pointerdown", unlock);
addEventListener("keydown", unlock);
document.addEventListener("click", (e) => {
  unlock();
  const el = (e.target as Element).closest("button, a");
  if (!el || el.matches(".tine")) return;
  punch(el.matches(".links a, .home") ? 0.5 : 1);
  if (el.matches(".slot")) {
    const r = el.getBoundingClientRect();
    chads(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2, el);
  }
});

/* Navigation ------------------------------------------------------------ */
document.addEventListener("click", (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const id = a.hash.slice(1);
  if (!id) return; // filler link
  const menu = $("#menu");
  if (menu.matches(":popover-open")) menu.hidePopover();
  history.pushState(null, "", `#${id}`);
  strip.goTo(id);
  if (a.matches(".skip")) $<HTMLElement>(`#${id} button`).focus({ preventScroll: true });
});
addEventListener("popstate", () => strip.goTo(location.hash.slice(1) || "top"));
strip.onsection = (id) =>
  $$("nav a").forEach((a) =>
    a.getAttribute("href") === `#${id}` ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));

/* Crank ----------------------------------------------------------------- */
const crank = $<HTMLButtonElement>("#crank");
strip.onplay = (on) => {
  crank.classList.toggle("playing", on);
  crank.setAttribute("aria-label", on ? "Pause the strip" : "Play the strip");
};
let turning: number | null = null;
let turned = 0;
const angle = (e: PointerEvent) => {
  const r = crank.getBoundingClientRect();
  return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
};
crank.addEventListener("pointerdown", (e) => {
  turning = angle(e);
  turned = 0;
  crank.setPointerCapture(e.pointerId);
});
crank.addEventListener("pointermove", (e) => {
  if (turning === null) return;
  const a = angle(e);
  const d = Math.atan2(Math.sin(a - turning), Math.cos(a - turning));
  turning = a;
  turned += Math.abs(d);
  if (turned > 0.15) { strip.stop(); strip.crank(d); }
});
const release = () => (turning = null);
crank.addEventListener("pointerup", release);
crank.addEventListener("pointercancel", release);
crank.addEventListener("click", (e) => {
  // A drag also ends in a click; keyboard clicks have detail 0.
  if (e.detail && turned > 0.15) return;
  strip.toggle();
});
$("#play-hero").addEventListener("click", () => strip.start());

/* Pull the strip by hand (mouse only, so text stays selectable elsewhere) */
let grab: number | null = null;
let dragged = 0;
const band = $("#band");
band.addEventListener("pointerdown", (e) => {
  if (!strip.horizontal || (e as PointerEvent).pointerType !== "mouse") return;
  strip.stop();
  grab = (e as PointerEvent).clientX;
  dragged = 0;
  band.setPointerCapture((e as PointerEvent).pointerId);
});
band.addEventListener("pointermove", (e) => {
  const { clientX, clientY, pointerType } = e as PointerEvent;
  if (pointerType === "mouse") strip.aim(clientX, clientY);
  if (grab === null) return;
  dragged += Math.abs(clientX - grab);
  strip.pull(grab - (e as PointerEvent).clientX);
  grab = (e as PointerEvent).clientX;
});
band.addEventListener("pointerup", () => (grab = null));
band.addEventListener("pointercancel", () => (grab = null));
band.addEventListener("pointerleave", () => strip.aim(-999, -999));

/* A click on the music punches a hole, and the tune is kept in the address --- */
const tuneBar = $("#tune-bar"), tuneCopy = $("#tune-copy");
const copyLabel = tuneCopy.textContent!;
const showTune = () => {
  tuneBar.hidden = !editCount();
  tuneCopy.textContent = copyLabel;
  const url = new URL(location.href);
  if (editCount()) url.searchParams.set("tune", saveEdits()); else url.searchParams.delete("tune");
  history.replaceState(history.state, "", url);
};
if (editCount()) showTune();
band.addEventListener("click", (e) => {
  if (dragged > 5) { dragged = 0; return; }
  strip.stop();
  const hit = strip.punchAt((e as MouseEvent).clientX, (e as MouseEvent).clientY);
  if (!hit) return;
  punch(0.8);
  if (hit.added) { pluck(hit.deg, 0.6, 0.06); tray.drop(hit.left, hit.top, 1, 6, 0.5); }
  showTune();
});
tuneCopy.addEventListener("click", async () => {
  const url = new URL(location.href);
  url.hash = "";
  try {
    await navigator.clipboard.writeText(url.href);
    tuneCopy.textContent = "Link copied";
  } catch { tuneCopy.textContent = "Copy it from the address bar"; }
  setTimeout(() => (tuneCopy.textContent = copyLabel), 2500);
});
$("#tune-reset").addEventListener("click", () => { loadEdits(null); strip.layout(); showTune(); });

/* Sound and theme ------------------------------------------------------- */
const soundBtn = $("#sound");
const showSound = () => soundBtn.setAttribute("aria-pressed", String(soundOn()));
showSound();
soundBtn.addEventListener("click", () => {
  setSound(!soundOn());
  showSound();
  if (soundOn()) setTimeout(() => arpeggio([7, 9, 11]), 60);
});

const themeBtn = $("#theme");
const showTheme = () => {
  const night = root.dataset.theme === "night";
  themeBtn.setAttribute("aria-pressed", String(night));
  $('meta[name="theme-color"]').setAttribute("content", night ? "#081511" : "#0d4536");
  covers.forEach((c) => c.draw());
  tray.paint();
  runner?.paint();
};
let runner: Runner | null = null;
showTheme();
themeBtn.addEventListener("click", () => {
  const night = root.dataset.theme !== "night";
  const r = themeBtn.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  arpeggio(night ? [9, 7, 4, 2] : [4, 7, 9, 11], 0.08);
  root.classList.add("theming");
  const vt = transition(() => {
    root.dataset.theme = night ? "night" : "day";
    showTheme();
  });
  try { localStorage.setItem("theme", night ? "night" : "day"); } catch { /* storage blocked */ }
  if (!vt) { root.classList.remove("theming"); return; }
  // The new theme is punched through from the button.
  void vt.ready.then(() =>
    root.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)`] },
      { duration: 750, easing: "cubic-bezier(.7,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
    )).catch(() => {});
  void vt.finished.finally(() => root.classList.remove("theming"));
});

/* Project detail -------------------------------------------------------- */
const dialog = $<HTMLDialogElement>("#detail");
const dCanvas = $<HTMLCanvasElement>("#d-canvas");
const dImg = $<HTMLImageElement>("#d-img");
const dCover = new Cover(dCanvas, "waves");
covers.push(dCover);
let current = 0;
const cardCover = (i: number) => $(`[data-project="${projects[i]!.id}"] .cover`);

function fill(i: number) {
  current = i;
  const p = projects[i]!;
  $("#d-name").textContent = p.name;
  $("#d-meta").textContent = `${p.kind}, ${p.year}`;
  $("#d-body").innerHTML = p.body.map((t) => `<p>${esc(t)}</p>`).join("");
  $("#d-stack").textContent = p.stack.join(", ");
  $("#d-links").innerHTML = linksHtml(p.links);
  dImg.hidden = !p.image;
  dCanvas.hidden = !!p.image;
  if (p.image) dImg.src = p.image; else dCover.set(p.cover);
}

function open(i: number) {
  strip.stop();
  const from = cardCover(i);
  from.style.viewTransitionName = "cover";
  arpeggio([4, 7, 9, 12]);
  transition(() => {
    from.style.viewTransitionName = "";
    fill(i);
    dialog.showModal();
    $("#d-name").focus();
    dCover.draw();
  });
  dCover.play(true);
}
function shut() {
  if (!dialog.open) return;
  const to = cardCover(current);
  arpeggio([12, 9, 7, 4], 0.05, 0.3);
  const vt = transition(() => {
    dialog.close();
    to.style.viewTransitionName = "cover";
  });
  const done = () => (to.style.viewTransitionName = "");
  vt ? void vt.finished.finally(done) : done();
}
function step(by: number) {
  root.dataset.dir = by > 0 ? "next" : "prev";
  pluck(by > 0 ? 9 : 7);
  const vt = transition(() => fill((current + by + projects.length) % projects.length));
  const done = () => delete root.dataset.dir;
  vt ? void vt.finished.finally(done) : done();
}
$$("[data-project]").forEach((b, i) => b.addEventListener("click", () => open(i)));
$("#d-close").addEventListener("click", shut);
$("#d-prev").addEventListener("click", () => step(-1));
$("#d-next").addEventListener("click", () => step(1));
dialog.addEventListener("cancel", (e) => { e.preventDefault(); shut(); });
dialog.addEventListener("click", (e) => { if (e.target === dialog) shut(); });
dialog.addEventListener("close", () => {
  dCover.play(false);
  $<HTMLElement>(`[data-project="${projects[current]!.id}"]`).focus({ preventScroll: true });
});
dialog.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") step(1);
  if (e.key === "ArrowLeft") step(-1);
});

/* Skills and courses: rows you can pluck -------------------------------- */
const rowsFor: Record<string, Row[]> = { skills, courses };

/** Pull the strip to something, then point it out. */
function visit(el: HTMLElement, focus: HTMLElement = el, lead?: number) {
  strip.visit(el, () => {
    focus.focus({ preventScroll: true });
    el.animate([{ outline: "4px solid var(--hit)", outlineOffset: "10px" }, { outline: "4px solid transparent", outlineOffset: "10px" }], { duration: 1600, easing: "ease-in" });
    arpeggio([4, 7, 11], 0.08);
  }, lead);
}
/** Choose a row in a comb and bring it, and what it shows, into view. */
function toRow(comb: string, i: number) {
  const t = $$(`[data-comb="${comb}"] .tine`)[i]!;
  t.click();
  visit(t, t, 0.04);
}
const toProject = (id: string) => visit($(`#project-${id}`), $(`#project-${id} button`));
const toRole = (i: number) => visit($(`#role-${i}`));

/** Work whose listed stack shares a term with a skill's note. Nothing is guessed. */
function usedIn(row: Row) {
  const terms = new Set(row.note.replace(/\.$/, "").split(/,\s*|\s+and\s+/).map((t) => t.toLowerCase()));
  const uses = (stack?: string[]) => stack?.some((s) => terms.has(s.toLowerCase()));
  return [
    ...roles.flatMap((r, i) => (uses(r.stack) ? [{ label: r.org, to: `role:${i}` }] : [])),
    ...projects.flatMap((p) => (uses(p.stack) ? [{ label: p.name, to: `project:${p.id}` }] : [])),
  ];
}
document.addEventListener("click", (e) => {
  const to = (e.target as Element).closest<HTMLElement>("[data-visit]")?.dataset.visit?.split(":");
  if (to) to[0] === "role" ? toRole(Number(to[1])) : toProject(to[1]!);
});
for (const comb of $$("[data-comb]")) {
  const rows = rowsFor[comb.dataset.comb!]!;
  const note = comb.querySelector(".course-note");
  const map = comb.querySelector<HTMLElement>(".map");
  const list = comb.querySelector<HTMLElement>(".tines")!;
  const tines = [...comb.querySelectorAll<HTMLElement>(".tine")];
  const host = map?.querySelector<HTMLElement>(".map-host"), board = map?.querySelector("canvas");
  const say = map?.querySelector(".map-bar p"), run = map?.querySelector<HTMLElement>("#run");
  const chart = host && new CourseMap(host, (unit) => unit < 0 ? pluck(4, 0.3) : arpeggio([unit, unit + 2, unit + 4], 0.09));
  let shown = 0, running = false;
  if (board && say) runner = new Runner(board, (text) => (say.textContent = text));
  const flip = (on: boolean) => {
    if (!map || !runner) return;
    const row = rows[shown]!;
    running = on;
    host!.hidden = on;
    board!.hidden = !on;
    map.classList.toggle("running", on);
    run!.hidden = !row.demo;
    run!.querySelector("span:last-child")!.textContent = on ? "Back to the map" : row.demo ? demos[row.demo].label : "";
    run!.classList.toggle("back", on);
    $("#rerun").hidden = !on;
    if (on) { strip.stop(); runner.start(row.demo!); } else { runner.stop(); say!.textContent = row.note; }
  };
  run?.addEventListener("click", () => flip(!running));
  if (run) $("#rerun").addEventListener("click", () => flip(true));
  /** Beside the list on the sideways strip. On an upright one it opens under the chosen row. */
  const seat = () => {
    if (!map) return;
    if (strip.horizontal) { if (map.parentElement !== comb) comb.append(map); }
    else if (tines[shown]!.nextElementSibling !== map) tines[shown]!.after(map);
  };
  const show = (i: number) => {
    shown = i;
    if (note) {
      const work = usedIn(rows[i]!);
      note.innerHTML = `<h3>${esc(rows[i]!.name)}</h3><p>${esc(rows[i]!.note)}</p>${work.length
        ? `<p class="used">Where I used it</p><div class="row">${work.map((w) => `<button class="slot" data-visit="${w.to}">${esc(w.label)}</button>`).join("")}</div>` : ""}`;
    }
    tines.forEach((t, j) => t.setAttribute("aria-pressed", String(i === j)));
    seat();
    flip(false);
    chart?.show(rows[i]!);
  };
  if (map) new ResizeObserver(seat).observe(document.documentElement);
  const strum = (i: number, vel: number) => {
    pluck((i + 3) % 15, vel);
    if (!calm.matches)
      tines[i]!.animate([-1.6, 1.3, -0.9, 0.6, -0.3, 0].map((d) => ({ transform: `rotate(${d}deg)` })), { duration: 420 });
  };
  show(0);
  tines.forEach((t, i) => {
    t.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && strum(i, 0.25));
    t.addEventListener("click", () => {
      strum(i, 0.7);
      const before = t.getBoundingClientRect().top;
      show(i);
      if (!map) return;
      strip.stop();
      if (strip.horizontal) {
        // Pull the strip just far enough to bring the whole map into view.
        const over = map.getBoundingClientRect().right + 28 - innerWidth;
        const room = list.getBoundingClientRect().left - 90;
        if (over > 0 && room > 0) strip.nudge(Math.min(over, room));
      } else scrollBy({ top: t.getBoundingClientRect().top - before, behavior: "instant" });
    });
  });
}

/* Punch your own name --------------------------------------------------- */
const input = $<HTMLInputElement>("#yourname");
const outBox = $("#yours-out");
const help = $("#yours-help");
const hint = help.textContent!;
const drawName = (text: string) => {
  outBox.innerHTML = punchSvg(text, "in");
};
drawName("You");
let before = 0;
input.addEventListener("input", () => {
  const clean = punchable(input.value).trim();
  drawName(clean || "You");
  if (clean.length > before) {
    punch(0.6);
    const r = outBox.querySelector("svg")!.getBoundingClientRect();
    tray.drop(r.right - r.height * 0.35, r.top + r.height / 2, 7, 6, 0.4);
  }
  before = clean.length;
  help.textContent = input.value && !clean ? "The punch only knows A to Z, so try those letters." : hint;
});
/** The notes of the name as it is played: one column of holes every 120 ms. */
function nameNotes(): Note[] {
  const dots = punchDots(punchable(input.value).trim() || "You");
  const inCol = new Map<number, number>();
  for (const d of dots) inCol.set(d.col, (inCol.get(d.col) ?? 0) + 1);
  return dots.map((d) => ({ deg: d.deg, at: 0.02 + d.col * 0.12, vel: 0.5 / Math.sqrt(inCol.get(d.col)!) }));
}
$<HTMLButtonElement>("#save-name").addEventListener("click", async (e) => {
  const btn = e.currentTarget as HTMLButtonElement, name = punchable(input.value).trim() || "you";
  btn.disabled = true;
  try {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(await toWav(nameNotes()));
    a.download = `${name.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "") || "name"}-music-box.wav`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    help.textContent = `Saved as ${a.download}.`;
  } catch { help.textContent = "This browser could not make the sound file."; }
  btn.disabled = false;
});
let timers: number[] = [];
$("#yours").addEventListener("submit", (e) => {
  e.preventDefault();
  strip.stop();
  timers.forEach(clearTimeout);
  timers = [];
  const dots = punchDots(punchable(input.value).trim() || "You");
  const els = [...outBox.querySelectorAll("circle")];
  const cols = Math.max(...dots.map((d) => d.col)) + 1;
  for (let c = 0; c < cols; c++)
    timers.push(window.setTimeout(() => {
      const here = dots.flatMap((d, i) => (d.col === c ? [i] : []));
      here.forEach((i) => {
        els[i]?.animate([{ fill: "var(--hit)" }, {}], { duration: 600 });
        pluck(dots[i]!.deg, 0.5 / Math.sqrt(here.length));
      });
    }, 60 + c * 120));
});

/* Search ---------------------------------------------------------------- */
const press = (sel: string) => () => $<HTMLElement>(sel).click();
const entries: Entry[] = [
  { label: "Play the strip", kind: "Action", keys: ["music", "autoplay"], go: () => strip.start() },
  { label: "Look inside the box", kind: "Action", keys: ["how it works", "audio", "waveform"], go: press("#inside-btn") },
  { label: "Switch day or night", kind: "Action", keys: ["dark mode", "light mode", "theme"], go: press("#theme") },
  { label: "Punch your name", kind: "Action", keys: ["sound", "wav"], go: () => visit($("#yours"), input) },
  ...projects.map((p): Entry => ({ label: p.name, kind: "Project", keys: p.stack, go: () => toProject(p.id) })),
  ...roles.map((r, i): Entry => ({ label: `${r.title}, ${r.org}`, kind: "Experience", keys: [r.org === "Amazon Web Services" ? "AWS" : r.org, ...(r.stack ?? [])], go: () => toRole(i) })),
  ...courses.map((c, i): Entry => ({
    label: c.code ? `${c.code}, ${c.name}` : c.name, kind: "Course",
    keys: c.units?.flatMap((u) => [u.name, ...u.topics]) ?? [],
    go: () => toRow("courses", i),
  })),
  ...skills.map((s, i): Entry => ({
    label: s.name, kind: "Skill", keys: s.note.replace(/\.$/, "").split(/,\s*|\s+and\s+/),
    go: () => toRow("skills", i),
  })),
  { label: "Contact", kind: "Section", keys: ["email", ...person.links.map((l) => l.label)], go: () => strip.goTo("contact") },
  { label: "About", kind: "Section", keys: ["education", "school"], go: () => strip.goTo("about") },
];
setupFind(entries);
