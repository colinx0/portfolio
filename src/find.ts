import { pluck } from "./audio";
import { esc } from "./render";

/** Search across the whole site. Picking a result sends the strip there. */
export interface Entry { label: string; kind: string; keys?: string[]; go: () => void }

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Higher is better, 0 is no match. `via` is the keyword that matched when the name itself did not. */
function score(e: Entry, q: string): { n: number; via?: string } {
  const name = norm(e.label);
  if (name.startsWith(q)) return { n: 100 };
  if (name.split(/[\s,]+/).some((w) => w.startsWith(q))) return { n: 80 };
  const key = e.keys?.find((k) => norm(k) === q) ?? e.keys?.find((k) => norm(k).split(/[\s,/-]+/).some((w) => w.startsWith(q)) || norm(k).startsWith(q));
  if (key) return { n: norm(key) === q ? 70 : 60, via: key };
  if (q.length > 2 && name.includes(q)) return { n: 40 };
  // Letters in order, so "hhf" still finds Husky Home Finder. Fewer gaps rank higher.
  let at = -1, gaps = 0;
  for (const c of q) {
    const next = name.indexOf(c, at + 1);
    if (next < 0) return { n: 0 };
    if (next > at + 1) gaps++;
    at = next;
  }
  return { n: q.length > 1 ? Math.max(0, 24 - gaps * 4) : 0 };
}

export function setupFind(entries: Entry[]) {
  const box = document.querySelector<HTMLDialogElement>("#find")!;
  const input = box.querySelector<HTMLInputElement>("input")!;
  const list = box.querySelector<HTMLElement>("#find-list")!;
  const none = box.querySelector<HTMLElement>("#find-none")!;
  let hits: Entry[] = [], at = 0;

  const mark = (i: number) => {
    at = i;
    [...list.children].forEach((el, j) => el.setAttribute("aria-selected", String(j === i)));
    if (hits.length) input.setAttribute("aria-activedescendant", `find-${i}`);
    else input.removeAttribute("aria-activedescendant");
  };
  const search = () => {
    const q = norm(input.value.trim());
    const found = q
      ? entries.map((e) => ({ e, ...score(e, q) })).filter((x) => x.n).sort((a, b) => b.n - a.n)
      : entries.map((e) => ({ e, n: 1, via: undefined }));
    // Loose matches only help when nothing better turned up.
    const strong = found.filter((x) => x.n >= 40);
    const top = (q && strong.length ? strong : found).slice(0, 7);
    hits = top.map((x) => x.e);
    list.innerHTML = top.map(({ e, via }, i) =>
      `<li role="option" id="find-${i}" style="--w:${100 - i * 4}%"><span>${esc(e.label)}</span><small>${esc(via ? `${e.kind}: ${via}` : e.kind)}</small></li>`).join("");
    none.hidden = hits.length > 0;
    mark(0);
  };
  const choose = (i: number) => {
    const e = hits[i];
    if (!e) return;
    box.close();
    e.go();
  };
  const show = () => {
    if (box.open || document.querySelector("dialog[open]")) return;
    input.value = "";
    search();
    box.showModal();
  };

  input.addEventListener("input", () => { search(); pluck(Math.min(14, 4 + input.value.length), 0.2); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); choose(at); }
    const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!by || !hits.length) return;
    e.preventDefault();
    mark((at + by + hits.length) % hits.length);
    pluck(12 - at, 0.2);
  });
  const row = (e: Event) => [...list.children].indexOf((e.target as Element).closest("li")!);
  list.addEventListener("pointermove", (e) => { const i = row(e); if (i >= 0 && i !== at) mark(i); });
  list.addEventListener("click", (e) => choose(row(e)));
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  document.querySelector("#find-btn")!.addEventListener("click", show);
  addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      box.open ? box.close() : show();
    }
  });
}
