# Decisions

Format: reading taken — reason — how to change.

## Setup (2026-12-26)
- **Template:** `single-file-web-tool` from the `new-project` skill. — Matches the kind of project. — Delete or replace any file it added that the project doesn't need.
- **Made for a child of about 3 to 6, with a parent nearby.** — The age was asked but not answered; "very small children". — Words and hints in `web/datos.js`.
- **Five worlds: estrella, supernova, galaxia, planetas, agujero negro.** — "Maybe 3 to 5 concepts". — Remove an entry from `CONCEPTOS`.
- **The name Universito.** — Invented; nothing was asked. — `web/index.html`, `web/manifest.webmanifest`, `web/app.js`, folder.
- **A web page, not the Godot kid-game template.** — The target is a phone browser. `kid-game` rules still apply.
- **Scenes are drawn live by the GPU, with a real photo one tap away.** — Drawings react to the finger; photos show it is real. — Photos in `web/img/`.
- **Wikipedia links sit behind a 3-second hold.** — A small child would land on a wall of text. — The `espera` timer in `web/app.js`.
- **Star colour follows the gas gathered: red, orange, yellow, white, blue.** — That is the real order of temperature. A real star does not climb through them. — `colorDe` in `web/escenas.js`.
- **The supernova takes about 9 seconds and never flashes.** — Kid-game rule, although a real one is a burst. — `FIN` and `uniformes()` of `supernova`.
- **Planets share a similar size on screen; turning speeds keep only the real order and direction.** — Real scale would leave most of them invisible or still. The grown-ups' panel says so. — `PLANETAS`.
- **Changing planet takes about 2 seconds.** — Faster fades pulsed when the buttons were mashed. — `velo` in `planetas`.
- **The black hole's view turns at most 1.5 radians per second.** — Turning at once broke the brightness limit in 5 of 30 fixed random runs (worst 2.9%); at 1.5 none did (worst 1.7%), at 3 it came within 0.1 of it. — The `1.5` in `paso` of `agujero`; `tests/run.mjs` checks it.

## Publishing (2026-12-27)
- **Every push to `main` goes to the public site; rocket shows the working folder.** — Same setup as curious-for-speed, and changes can be tried at home first. — `.github/workflows/pages.yml`.

## Facts (2026-12-26)
- Checked on es.wikipedia: Supernova, Galaxia, Vía Láctea, Agujero negro, Secuencia principal, Formación estelar, Anillos de Saturno and the planets' articles. "Sobre todo hielo de agua" for Saturn's rings: NASA, science.nasa.gov/mission/cassini/science/rings.
