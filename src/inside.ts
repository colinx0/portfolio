import { readout, soundOn, waveform } from "./audio";

/** A panel that shows the site working: the sound as it leaves the speakers, and live counts. */
export function setupInside(counts: () => { holes: number; dots: number }) {
  const panel = document.querySelector<HTMLElement>("#inside")!;
  const btn = document.querySelector<HTMLButtonElement>("#inside-btn")!;
  const canvas = panel.querySelector("canvas")!, g = canvas.getContext("2d")!;
  const cell = (id: string) => panel.querySelector(`[data-read="${id}"]`)!;
  const wave = new Float32Array(2048), COLS = 48;
  let raf = 0, frames = 0, since = 0;

  const draw = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const live = waveform(wave);
    // Start where the wave crosses zero going up, so it stands still instead of sliding past.
    let from = 0;
    if (live) while (from < 1000 && !(wave[from]! <= 0 && wave[from + 1]! > 0)) from++;
    if (from === 1000) from = 0;
    g.fillStyle = getComputedStyle(canvas).color;
    g.beginPath();
    for (let i = 0; i < COLS; i++) {
      const v = live ? Math.max(-1, Math.min(1, wave[from + i * 12]! * 3.2)) : 0;
      const x = ((i + 0.5) / COLS) * w, y = h / 2 - v * (h / 2 - 5), r = 2 + Math.abs(v) * 2;
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, 6.2832);
    }
    g.fill();
  };
  const frame = (now: number) => {
    draw();
    frames++;
    if (now - since > 400) {
      const { waves, note } = readout(), { holes, dots } = counts();
      cell("note").textContent = !soundOn() ? "Sound is off" : note || "Nothing yet";
      cell("waves").textContent = String(waves);
      cell("holes").textContent = holes.toLocaleString("en-US");
      cell("dots").textContent = String(dots);
      cell("fps").textContent = String(Math.round((frames * 1000) / (now - since)));
      since = now;
      frames = 0;
    }
    raf = requestAnimationFrame(frame);
  };
  panel.addEventListener("toggle", (e) => {
    const open = (e as ToggleEvent).newState === "open";
    btn.setAttribute("aria-expanded", String(open));
    cancelAnimationFrame(raf);
    if (open) { since = performance.now(); frames = 0; raf = requestAnimationFrame(frame); }
  });
}
