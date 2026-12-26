# Developing universito

Plain static files in `web/`, no build step: `datos.js` (every word a visitor reads), `escenas.js` (one shader and one
small state object per world, plus the renderer), `app.js` (screens, touch, buttons, loop), `style.css`, `index.html`.

- Run: `python3 -m http.server -d web`, then `http://localhost:8000/`. `?q=2` pins the drawing resolution.
- Test: `./selftest.sh` must print `SELFTEST PASS`. It drives the page in headless Chrome with real touches. Set
  `CHROME=` to choose the browser. The `calma-*` parts mash each world and fail if the brightness jumps.
- Pictures: `./selftest.sh docs/screenshots`.
- A new world is an entry in `CONCEPTOS` and `TEXTOS` (`datos.js`) and in `ESCENAS` (`escenas.js`).

## Home server (rocket)

Not deployed yet. On rocket, with this repo inside its `claude-rc` container:

```
docker cp claude-rc:/home/node/projects/universito/web/. ~/universito
docker run -d --name universito --restart unless-stopped -p 8472:80 -v ~/universito:/usr/share/nginx/html:ro nginx:alpine
```

To update, repeat only the first line. Address: `http://192.168.8.250:8472/` at home, `http://rocket:8472/` over Tailscale.
