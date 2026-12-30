import { about, courses, person, projects, roles, skills, type Row } from "./content";
import { punchSvg } from "./punch";
import play from "@phosphor-icons/core/assets/bold/play-bold.svg?raw";
import pause from "@phosphor-icons/core/assets/bold/pause-bold.svg?raw";
import moon from "@phosphor-icons/core/assets/bold/moon-bold.svg?raw";
import sun from "@phosphor-icons/core/assets/bold/sun-bold.svg?raw";
import loud from "@phosphor-icons/core/assets/bold/speaker-high-bold.svg?raw";
import mute from "@phosphor-icons/core/assets/bold/speaker-slash-bold.svg?raw";
import close from "@phosphor-icons/core/assets/bold/x-bold.svg?raw";
import list from "@phosphor-icons/core/assets/bold/list-bold.svg?raw";
import left from "@phosphor-icons/core/assets/bold/arrow-left-bold.svg?raw";
import right from "@phosphor-icons/core/assets/bold/arrow-right-bold.svg?raw";
import search from "@phosphor-icons/core/assets/bold/magnifying-glass-bold.svg?raw";
import pulse from "@phosphor-icons/core/assets/bold/wave-sine-bold.svg?raw";
import save from "@phosphor-icons/core/assets/bold/download-simple-bold.svg?raw";
import again from "@phosphor-icons/core/assets/bold/arrow-clockwise-bold.svg?raw";
import out from "@phosphor-icons/core/assets/bold/arrow-up-right-bold.svg?raw";

const icon = (svg: string, cls = "") => `<span class="icon ${cls}" aria-hidden="true">${svg}</span>`;
export const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const month = (s: string) => {
  if (s === "present") return new Date().getFullYear() * 12 + new Date().getMonth();
  const [y, m] = s.split("-").map(Number);
  return y! * 12 + m! - 1;
};
const pretty = (s: string) =>
  s === "present" ? s : new Date(`${s}-15T12:00`).toLocaleDateString("en-US", { month: "short", year: "numeric" });

const sections = [
  ["projects", "Projects"], ["experience", "Experience"], ["skills", "Skills"],
  ...(courses.length ? [["courses", "Courses"]] : []),
  ["about", "About"], ["contact", "Contact"],
];
const navLinks = () => sections.map(([id, l]) => `<a href="#${id}">${l}</a>`).join("");

const title = (text: string, sub: string) => `
  <div class="title">
    <h2><span class="sr">${text}</span>${punchSvg(text)}</h2>
    <p>${sub}</p>
  </div>`;

export const linksHtml = (links: { label: string; href: string }[]) =>
  links.map((l) => {
    const ext = /^https?:/.test(l.href);
    return `<a class="slot" href="${esc(l.href)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${esc(l.label)}${icon(out)}</a>`;
  }).join("");

function projectCards() {
  return projects.map((p) => `
    <article class="card reveal${p.featured ? " featured" : ""}" id="project-${p.id}">
      <button data-project="${p.id}" aria-haspopup="dialog">
        <span class="cover">${p.image
          ? `<img src="${esc(p.image)}" alt="" loading="lazy">`
          : `<canvas data-cover="${p.cover}"></canvas>`}</span>
        <span class="words">
          <strong>${esc(p.name)}</strong>
          <span class="blurb">${esc(p.blurb)}</span>
        </span>
      </button>
    </article>`).join("");
}

function timeline() {
  // A role with no start date gets a single round hole.
  const span = (r: (typeof roles)[number]) => (r.from ? month(r.to) - month(r.from) + 1 : 0);
  const longest = Math.max(...roles.map(span));
  const notes = [7, 4, 2, 5];
  return `<ol class="timeline" style="--longest:${longest}">${roles.map((r, i) => `
    <li id="role-${i}" tabindex="-1" style="--len:${span(r)}">
      <span class="bar" data-deg="${notes[i % notes.length]}" data-chord></span>
      <h3>${esc(r.title)}</h3>
      <p class="meta">${esc(r.org)}, ${r.from ? `${pretty(r.from)} to ${pretty(r.to)}` : pretty(r.to)}</p>
      <p>${esc(r.summary)}</p>
    </li>`).join("")}</ol>`;
}

const combSection = (id: string, heading: string, sub: string, rows: Row[]) => rows.length ? `
      <section id="${id}">
        ${title(heading, sub)}
        <div class="comb-list reveal${rows.some((r) => r.units) ? " mapped" : ""}" data-comb="${id}">
          <div class="tines">${rows.map((c, i) => `
            <button class="tine" aria-pressed="${i === 0}" style="--w:${100 - (i * 26) / rows.length}%">
              ${c.code ? `<span class="code">${esc(c.code)}</span>` : ""}<span>${esc(c.name)}</span>
            </button>`).join("")}</div>
          ${rows.some((r) => r.units) ? `<div class="map">
            <div class="map-view"><div class="map-host"></div><canvas hidden></canvas></div>
            <div class="map-bar"><p aria-live="polite"></p><div class="row"><button class="round" id="rerun" aria-label="Run it again" title="Run it again" hidden>${icon(again)}</button><button class="slot solid" id="run">${icon(play)}<span></span></button></div></div>
          </div>` : '<div class="course-note" aria-live="polite"></div>'}
        </div>
      </section>` : "";

export const app = () => `
  <a class="skip" href="#projects">Skip to projects</a>
  <header>
    <a class="home" href="#top">${esc(person.first)} ${esc(person.last)}</a>
    <nav class="links" aria-label="Main">${navLinks()}</nav>
    <div class="tools">
      <button class="round" id="find-btn" aria-label="Search" aria-keyshortcuts="Control+K Meta+K" title="Search (Ctrl+K)">${icon(search)}</button>
      <button class="round" id="inside-btn" aria-label="Look inside the box" title="Look inside the box" aria-expanded="false" popovertarget="inside">${icon(pulse)}</button>
      <button class="round" id="sound" aria-label="Sound" aria-pressed="true">${icon(loud, "on")}${icon(mute, "off")}</button>
      <button class="round" id="theme" aria-label="Night mode" aria-pressed="false">${icon(moon, "off")}${icon(sun, "on")}</button>
      <button class="round" id="menu-btn" aria-label="Menu" popovertarget="menu">${icon(list)}</button>
    </div>
    <nav id="menu" popover aria-label="Menu">${navLinks()}</nav>
  </header>

  <div id="inside" popover="manual" role="region" aria-label="Inside the box">
    <canvas aria-hidden="true"></canvas>
    <dl>
      <div><dt>Last note</dt><dd data-read="note"></dd></div>
      <div><dt>Sine waves sounding</dt><dd data-read="waves"></dd></div>
      <div><dt>Holes in the strip</dt><dd data-read="holes"></dd></div>
      <div><dt>Paper dots in the box</dt><dd data-read="dots"></dd></div>
      <div><dt>Frames per second</dt><dd data-read="fps"></dd></div>
    </dl>
    <p>There are no recordings here. Each note is three sine waves. The highest is 6.27 times the pitch, which is how one steel tooth of a music box rings.</p>
    <p>Click or tap the music along the edge to punch your own holes.</p>
  </div>

  <div class="stage">
    <main class="track" id="track">
      <svg class="band" id="band" aria-hidden="true"></svg>

      <section id="top" class="hero">
        <h1><span class="sr">${esc(person.first)} ${esc(person.last)}</span>${punchSvg(person.first)}${punchSvg(person.last)}</h1>
        <div class="pitch">
          <p>${esc(person.intro)}</p>
          <div class="row">
            <button class="slot solid" id="play-hero">${icon(play)}Play it for me</button>
            <a class="slot" href="#projects">See projects</a>
          </div>
        </div>
      </section>

      <section id="projects">
        ${title("Projects", "Apps, tools and research. Open one to read more.")}
        <div class="cards">${projectCards()}</div>
      </section>

      <section id="experience">
        ${title("Experience", "Newest first. Each slot is cut to the length of the job.")}
        ${timeline()}
      </section>

      ${combSection("skills", "Skills", "What I work with. Pluck one.", skills)}
      ${combSection("courses", "Courses", "Pluck one to see what it covers, then run an algorithm from it.", courses)}

      <section id="about">
        ${title("About", "The person turning the crank.")}
        <div class="about reveal">
          <div class="portrait">${about.portrait
            ? `<img src="${esc(about.portrait)}" alt="${esc(person.first)} ${esc(person.last)}">`
            : `<canvas data-cover="face" role="img" aria-label="A smiling face made of punched holes"></canvas>`}</div>
          <div class="bio">
            <p class="lead">${esc(about.text[0]!)}</p>
            <p>${esc(about.text[1]!)}</p>
            <dl>${about.facts.map((s) => `<div><dt>${esc(s.group)}</dt><dd>${esc(s.items)}</dd></div>`).join("")}</dl>
          </div>
        </div>
      </section>

      <section id="contact">
        <div class="title">
          <h2><span class="sr">Contact: say hi</span>${punchSvg("Say hi")}</h2>
          <a class="mail" href="mailto:${esc(person.email)}">${esc(person.email)}</a>
          <div class="row">${linksHtml(person.links)}</div>
        </div>
        <form class="yours reveal" id="yours" autocomplete="off">
          <label for="yourname">Punch your own name and hear how it sounds</label>
          <div class="row">
            <input id="yourname" maxlength="10" spellcheck="false" autocapitalize="characters" aria-describedby="yours-help" />
            <button class="slot solid">${icon(play)}Play</button>
            <button class="slot" type="button" id="save-name">${icon(save)}Save sound</button>
          </div>
          <p id="yours-help" role="status">Up to ten letters, A to Z.</p>
          <div id="yours-out"></div>
        </form>
      </section>
    </main>
  </div>

  <div class="comb" id="comb" aria-hidden="true"></div>
  <div class="tune-bar" id="tune-bar" hidden>
    <button class="slot solid" id="tune-copy">Copy link to my tune</button>
    <button class="slot" id="tune-reset">Reset</button>
  </div>
  <button class="crank" id="crank" aria-label="Play the strip">
    <span class="arm"><span class="knob"></span></span>
    <span class="hub">${icon(play, "off")}${icon(pause, "on")}</span>
  </button>
  <div id="runway"></div>

  <dialog id="find" aria-label="Search">
    <label for="find-input">Search projects, jobs, courses and skills</label>
    <input id="find-input" role="combobox" aria-expanded="true" aria-controls="find-list" aria-autocomplete="list" autocomplete="off" spellcheck="false">
    <ul id="find-list" role="listbox" aria-label="Results"></ul>
    <p id="find-none" role="status" hidden>Nothing matches that. Try a language, a course code or a company.</p>
  </dialog>

  <dialog id="detail" aria-labelledby="d-name">
    <div class="d-cover"><canvas id="d-canvas"></canvas><img id="d-img" alt="" hidden></div>
    <div class="d-words">
      <h2 id="d-name" tabindex="-1"></h2>
      <p class="meta" id="d-meta"></p>
      <div id="d-body"></div>
      <p class="stack" id="d-stack"></p>
      <div class="row" id="d-links"></div>
    </div>
    <div class="d-nav">
      <button class="round" id="d-prev" aria-label="Previous project">${icon(left)}</button>
      <button class="round" id="d-next" aria-label="Next project">${icon(right)}</button>
      <button class="round" id="d-close" aria-label="Close">${icon(close)}</button>
    </div>
  </dialog>`;
