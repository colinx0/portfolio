# Portfolio: a music box you scroll

The site is one strip of punched card. Scrolling turns the crank, and every hole plays a note as it reaches the comb.

```
npm install
npm run dev      # local preview
npm run build    # type-check and build to dist/
```

- **Your content:** edit `src/content.ts`. Add to `courses` there and a Courses section appears.
- **Real screenshots:** drop images in `public/` and set `image: "/file.jpg"` on a project, or `portrait` in `about`.
- **Colours:** the variables at the top of `src/style.css`.
- **The melody:** `BARS` in `src/tune.ts`.
- **Course algorithms:** `src/algos.ts`. Each course picks one with `demo` in `src/content.ts`.
- **Skill links:** a skill links to a job or project when both list the same technology in `src/content.ts`.
- **How the theme was chosen:** `THEME.md`. How the interactive features were chosen: `UPGRADES.md`.

`dist/` is a static site and works on GitHub Pages, Netlify, Vercel or Cloudflare Pages.

- **Live site:** https://colin-xie.vercel.app. Pushing to `main` redeploys it.
