# Developing universito

Plain static files in `web/`, no build step: `datos.js` (every word a visitor reads), `escenas.js` (one shader and one
small state object per world, plus the renderer), `app.js` (screens, touch, buttons, loop), `style.css`, `index.html`.

- Run: `python3 -m http.server -d web`, then `http://localhost:8000/`. `?q=2` pins the drawing resolution.
- Test: `./selftest.sh` must print `SELFTEST PASS`. It drives the page in headless Chrome with real touches. Set
  `CHROME=` to choose the browser. The `calma-*` parts mash each world and fail if the brightness jumps.
- Pictures: `./selftest.sh docs/screenshots`.
- A new world is an entry in `CONCEPTOS` and `TEXTOS` (`datos.js`) and in `ESCENAS` (`escenas.js`).

## Public site

Every push to `main` publishes `web/` at https://marcelloavila.com/universito/ once the self-test passes
(`.github/workflows/pages.yml`). It needs the repo to be public and Settings > Pages > Source set to GitHub Actions.

## Home server (rocket)

Live at `http://rocket:8472/` over Tailscale and `http://192.168.8.250:8472/` at home. The `universito` container on
rocket serves this repo's `web/` folder read-only, so a saved change is live after a reload: nothing to copy or restart.
Work on a branch does not hide it: whatever is checked out is what he plays. Moving this folder breaks the page.
Sessions in `claude-rc` cannot start or stop containers; on rocket itself the page is `docker restart universito`.
