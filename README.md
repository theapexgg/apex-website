# THE APEX — play.theapex.gg

Website for The Apex competitive KitPvP network. Vite + React + React Router SPA,
static-hostable (no server runtime required).

## Develop

```bash
npm install
npm run dev       # local dev server
npm run build     # production build -> dist/
npm run preview   # preview the production build
```

Deploy the `dist/` folder to any static host (nginx, Cloudflare Pages, Netlify,
Pterodactyl static file panel, ...). Because this is an SPA, configure the host
to fall back to `index.html` for unknown routes (nginx: `try_files $uri /index.html;`).

## Configuration

All external URLs and season facts live in [`src/config.ts`](src/config.ts):

- `DISCORD_URL`, `STORE_URL`, `VOTE_SITES` — swap the placeholders for the real
  links before launch.
- `API_BASE` — leave empty to use the bundled mock data. Once the `apex-api`
  service is live (see the separate API plan), set it to
  `https://api.theapex.gg` and the leaderboards/profile pages switch to live
  data with no other code changes. While empty, boards render a "Preview" badge
  instead of "Live".
- `SOTW_DATE`, season number, prize pool, map facts.

## Structure

```
index.html            Vite entry (fonts, meta, favicon)
src/
  config.ts           URLs, season facts, API base
  types.ts            Shared data shapes (mirrors future apex-api JSON)
  lib/api.ts          Data access — mock now, real fetch when API_BASE is set
  lib/format.ts       Number/date helpers
  data/               Mock data (players, teams, boards, news, staff)
  components/         Shell (topbar/drawer/footer), boards, search, effects
  pages/              One module per route
  styles/             Design tokens + global styles
_legacy/              The original single-file mock homepage, kept for reference
```

## Routes

`/` home · `/vote` · `/rules` · `/store` · `/news` + `/news/:slug` ·
`/leaderboards` · `/players` + `/players/:name` · `/teams/:tag` · `/map` ·
`/staff` · `/legal/terms` · `/legal/privacy`
