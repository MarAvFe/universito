// Drives the real page in headless Chrome with real touches; scene time is advanced by hand, so results don't
// depend on how fast this machine draws. Harness borrowed from kid-pomodoro.
// Usage: node tests/run.mjs <chrome> <base_url> <part> [output_dir]   (selftest.sh runs every part at once)
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [chrome, base, part, out] = process.argv.slice(2);
const profile = mkdtempSync(join(tmpdir(), "universito-chrome-"));
const proc = spawn(chrome, ["--headless", "--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--remote-debugging-port=0",
  `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const finish = (code, text) => {
  console.log(text);
  proc.once("exit", () => { try { rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); } catch { /* temp folder */ } process.exit(code); });
  proc.kill();
};
setTimeout(() => finish(1, `FAIL ${part}: timed out`), 110000);
for (const ev of ["uncaughtException", "unhandledRejection"]) process.on(ev, (e) => finish(1, `FAIL ${part}: ${e.message}`));

const wsUrl = await new Promise((r) => { let b = ""; proc.stderr.on("data", (d) => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) r(m[0]); }); });
const page = (await (await fetch(`http://127.0.0.1:${new URL(wsUrl).port}/json/list`)).json()).find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const errors = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  if (m.method === "Network.responseReceived" && m.params.response.status >= 400) errors.push(`${m.params.response.status} ${m.params.response.url}`);
  pending.get(m.id)?.(m); pending.delete(m.id);
});
const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => {
  const r = (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result;
  if (r.exceptionDetails) throw new Error(`${expression.slice(0, 80)}: ${r.exceptionDetails.exception?.description}`);
  return r.result.value;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (cond, what) => { if (!cond) throw new Error(what); };
const eq = (a, b, what) => ok(a === b, `${what}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
for (const d of ["Runtime", "Page", "Network"]) await send(`${d}.enable`);
await send("Emulation.setTouchEmulationEnabled", { enabled: true });
let W, H;
const size = async (w, h, d = 1) => { W = w; H = h; await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: d, mobile: true }); };
await size(412, 860);
const open = async (hash = "", q = 0.4) => {
  await send("Page.navigate", { url: "about:blank" });
  await send("Page.navigate", { url: `${base}?q=${q}${hash && "#" + hash}` });
  for (let i = 0; !(await js("document.readyState === 'complete' && !!window.universito")); i++) { ok(i < 200, "page did not start: " + errors.join()); await sleep(50); }
  await js("universito.pausa = true");
};
const touch = (type, x, y) => send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
const tap = async (x, y) => { await touch("touchStart", x, y); await touch("touchEnd"); };
const center = (sel) => js(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
const tapOn = async (sel) => { await tap(...(await center(sel))); await sleep(80); };
const pasar = (s) => js(`for (let i = 0; i < ${Math.round(s * 30)}; i++) universito.paso(1 / 30)`);
const estado = () => js("universito.estado()");
const visible = (sel) => js(`!!document.querySelector(${JSON.stringify(sel)}).checkVisibility()`);
const texturas = async () => { for (let i = 0; i < 100; i++) { await js("universito.pintar()"); if (await js("universito.motor.listas()")) return; await sleep(50); } throw new Error("textures did not load"); };
const foto = async (name, type = "jpeg") => {
  await sleep(400);
  await js("new Promise((r) => requestAnimationFrame(() => { if (universito.escena()) universito.pintar(); requestAnimationFrame(r); }))");
  writeFileSync(join(out, name), Buffer.from((await send("Page.captureScreenshot", { format: type, ...(type === "jpeg" && { quality: 85 }) })).result.data, "base64"));
};
const IDS = ["estrella", "supernova", "galaxia", "planetas", "agujero"];

const parts = {
  // Every world opens from the home screen, draws something, and Android's back button returns home.
  async mundos() {
    await open();
    eq(await js("document.querySelectorAll('#mundos button').length"), 5, "worlds on the home screen");
    for (const [i, w] of IDS.entries()) {
      await tapOn(`#mundos button:nth-child(${i + 1})`);
      eq(await js("location.hash"), "#" + w, "opened world");
      if (w === "planetas") await texturas();
      await pasar(2);
      const b = await js(BRILLO + "brillo()");
      ok(b.max > 60 && b.media > 1 && b.media < 150, `${w} draws a picture (${JSON.stringify(b)})`);
      await js("history.back()");
      for (let k = 0; k < 40 && !(await visible("#inicio")); k++) await sleep(50);
      ok(await visible("#inicio"), `back returns home from ${w}`);
    }
  },
  async estrella() {
    await open("estrella");
    eq(await estado(), "nebulosa", "starts as gas");
    await touch("touchStart", 200, 300);
    const vistos = new Set();
    for (let i = 0; i < 20; i++) { await pasar(0.5); vistos.add(await estado()); }
    await touch("touchEnd");
    eq([...vistos].join(), "nebulosa,roja,naranja,amarilla,blanca,azul", "colours in order of temperature");
    await pasar(5); eq(await estado(), "azul", "letting go loses nothing");
    await tap(200, 300); await pasar(3); eq(await estado(), "nebulosa", "a new touch starts another star");
    await touch("touchStart", 200, 300); await pasar(3); await touch("touchEnd");
    const g = await js("universito.escena().g"); await pasar(20);
    eq(await js("universito.escena().g"), g, "a half-grown star waits");
  },
  async supernova() {
    await open("supernova");
    await pasar(3); eq(await estado(), "gigante", "waits for a touch");
    await tap(200, 300); await pasar(2); eq(await estado(), "explosion", "touch explodes it");
    await tap(200, 300); await pasar(1); eq(await estado(), "explosion", "touches during the explosion are harmless");
    await pasar(8); eq(await estado(), "resto", "a remnant is left");
    await tap(200, 300); await pasar(4); eq(await estado(), "gigante", "it can be done again");
  },
  async galaxia() {
    await open("galaxia");
    const c = await js("[innerWidth / 2, innerHeight / 2 - universito.motor.centro[1] * innerWidth]");
    for (const s of [1, -1]) {
      await touch("touchStart", c[0] + 120, c[1]);
      for (let i = 1; i <= 12; i++) { await touch("touchMove", c[0] + 120 * Math.cos(i * 0.25), c[1] - s * 120 * Math.sin(i * 0.25)); await sleep(16); }
      const v = await js("universito.escena().vel");
      await touch("touchEnd");
      ok(s * v < -0.2, `the galaxy follows the finger (direction ${s}, speed ${v})`);
      await pasar(20);
      ok(Math.abs((await js("universito.escena().vel")) - 0.1) < 0.02, "it calms down again");
    }
  },
  async planetas() {
    await open("planetas");
    eq(await estado(), "tierra", "starts at home");
    for (let i = 0; i < 8; i++) {
      await tapOn(`#fila button:nth-child(${i + 1})`); await pasar(2.5); await texturas();
      eq(await estado(), await js(`Object.keys(universito.FICHAS)[${i}]`), "chosen planet");
    }
    const giros = {};
    for (const [i, p] of ["venus", "tierra", "jupiter"].entries()) { await tapOn(`#fila button:nth-child(${[2, 3, 5][i]})`); await pasar(4); const a = await js("universito.escena().rot"); await pasar(1); giros[p] = (await js("universito.escena().rot")) - a; }
    ok(giros.venus < 0 && giros.tierra > 0 && giros.jupiter > giros.tierra, `Venus backwards, Jupiter fastest (${JSON.stringify(giros)})`);
    const a = await js("universito.escena().rot");
    await touch("touchStart", 120, 300); for (let x = 140; x <= 280; x += 20) await touch("touchMove", x, 300); await touch("touchEnd");
    ok((await js("universito.escena().rot")) - a > 0.5, "dragging turns the planet with the finger");
  },
  async agujero() {
    await open("agujero");
    await tap(200, 600); await pasar(0.2);
    eq(await js("universito.escena().soles.filter(Boolean).length"), 1, "a touch drops a star");
    let visto = false; for (let i = 0; i < 30; i++) { await pasar(0.5); visto ||= (await estado()) === "traga"; }
    ok(visto, "the words follow the falling star");
    eq(await js("universito.escena().soles.filter(Boolean).length"), 0, "the star falls in");
    // calma-agujero mashes at random and only sometimes hits this: four stars together, then a fast swipe.
    const r = await js(BRILLO + `(() => { const e = universito.escena(); e.alt = e.metaAlt = .5; const a = e.az;
      e.soles = [0, .1, .2, .3].map((d, i) => ({ r: 9 + i * .2, a: a + d, t: 5 }));
      let antes = brillo().media, peor = 0;
      e.tocar(-.5, 0); e.mover(.5, 0); e.soltar();
      for (let i = 0; i < 15; i++) { for (let k = 0; k < 3; k++) universito.paso(1 / 30); const b = brillo().media; peor = Math.max(peor, Math.abs(b - antes) / 2.55); antes = b; }
      return { peor, giro: e.az - a }; })()`);
    ok(r.peor < 2.5, `a swipe past four stars changes brightness slowly (${r.peor.toFixed(2)}% in 0.1 s)`);
    ok(r.giro > 1.1, `and the view still turns with the finger (${r.giro.toFixed(2)})`);
  },
  // Safe to watch: in any world, however a child mashes, the picture's average brightness only drifts. The limit is
  // 1/4 of WCAG's flash threshold (10% of full brightness) between pictures 1/10 s apart.
  ...Object.fromEntries(IDS.map((w) => ["calma-" + w, async () => {
    await open(w, 0.12);
    if (w === "planetas") { for (const p of await js("Object.keys(universito.FICHAS)")) { await js(`universito.escena().elegir(Object.keys(universito.FICHAS).indexOf("${p}"))`); await pasar(1); await texturas(); } }
    const r = await js(BRILLO + `(() => { const e = universito.escena(); let antes = brillo().media, peor = 0, cuando = 0;
      for (let i = 0; i < 300; i++) {
        if (i % 3 === 0) { const x = Math.random() - .5, y = Math.random() - .5; e.tocar(x, y); if (i % 2) { e.mover(-y, x, .03); e.soltar(); } }
        if (e.elegir && i % 7 === 0) e.elegir(Math.floor(Math.random() * 8));
        for (let k = 0; k < 3; k++) universito.paso(1 / 30);
        const b = brillo().media; if (Math.abs(b - antes) > peor) { peor = Math.abs(b - antes); cuando = i / 10; } antes = b; }
      return { peor: peor / 255, cuando }; })()`);
    ok(r.peor < 0.025, `brightness jumps ${(r.peor * 100).toFixed(1)}% in 0.1 s at ${r.cuando} s`);
    return `largest change ${(r.peor * 100).toFixed(2)}%`;
  }])),
  async adultos() {
    await open("saturno-no-existe"); ok(await visible("#inicio"), "an unknown address shows the home screen");
    for (const w of ["", ...IDS]) {
      await open(w);
      const p = await center("#adultos");
      await tap(...p); await sleep(150); ok(!(await visible("#panel")), "a tap does not open the panel");
      await touch("touchStart", ...p); await sleep(3150); await touch("touchEnd"); await sleep(50);
      ok(await visible("#panel"), "a 3-second hold does");
      ok(await js("[...document.querySelectorAll('#panel a')].every((a) => a.href.startsWith('https://es.wikipedia.org/wiki/')) && document.querySelectorAll('#panel a').length > 0"), "Wikipedia links");
      await tapOn("#cerrar"); ok(!(await visible("#panel")), "it closes");
      if (!w) continue;
      await tapOn("#ver-foto"); await sleep(300);
      ok(await js("document.querySelector('#foto img').naturalWidth > 300 && document.querySelector('#foto img').checkVisibility()"), `real photo in ${w}`);
      await tapOn("#foto"); ok(!(await visible("#foto")), "photo closes");
    }
  },
  async pantallas() {
    for (const [w, h] of [[412, 860], [360, 640], [860, 412], [1280, 800]]) {
      await size(w, h);
      for (const m of ["", ...IDS]) {
        await open(m); await sleep(50);
        const malos = await js(`[...document.querySelectorAll("button, #palabra, #frase, h1")].filter((e) => e.checkVisibility()).map((e) => [e, e.getBoundingClientRect()])
          .filter(([e, r]) => r.left < 0 || r.top < 0 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5 || (e.tagName === "BUTTON" && Math.min(r.width, r.height) < 44)).map(([e]) => e.id || e.textContent)`);
        eq(malos.join(), "", `${w}x${h} ${m || "home"}: things off screen or too small to touch`);
        const choca = await js(`(() => { const B = [...document.querySelectorAll("button, h1, #letrero")].filter((e) => e.checkVisibility()).map((e) => [e.id || e.textContent, e.getBoundingClientRect()]);
          return B.flatMap(([a, r], i) => B.slice(i + 1).filter(([, s]) => r.left < s.right - 1 && s.left < r.right - 1 && r.top < s.bottom - 1 && s.top < r.bottom - 1).map(([b]) => a + " / " + b)).join(); })()`);
        eq(choca, "", `${w}x${h} ${m || "home"}: things overlap`);
      }
    }
  },
  // Not tests: pictures for the README and for the home screen's round buttons.
  ...Object.fromEntries(IDS.map((w) => ["fotos-" + w, async () => {
    await size(412, 860, 2); await open(w, 1.5);
    if (w === "planetas") await texturas();
    await js("document.querySelector('#pista').hidden = true");
    const M = { estrella: [["nebulosa", 0], ["roja", 2.2], ["amarilla", 3.2], ["azul", 5]], supernova: [["gigante", 2], ["1", 2.6], ["2", 1], ["3", 2], ["resto", 7]], galaxia: [["", 6]], agujero: [["", 3], ["cae", 3], ["traga", 3.2], ["traga2", 1.2]], planetas: [["tierra", 2]] }[w];
    if (w === "estrella") { await pasar(3); }
    for (const [i, [n, s]] of M.entries()) {
      if (w === "estrella" && i) await touch("touchStart", 200, 300);
      if ((w === "supernova" && i === 1) || (w === "agujero" && i === 1)) await tap(110, 560);
      await pasar(s); if (w === "estrella") await touch("touchEnd");
      await foto(`${w}${n && "-" + n}.jpg`);
    }
    if (w === "planetas") for (const [i, n] of [[4, "jupiter"], [5, "saturno"], [6, "urano"]]) { await tapOn(`#fila button:nth-child(${i + 1})`); await pasar(2); await texturas(); await foto(`${w}-${n}.jpg`); }
  }])),
  async "fotos-inicio"() { await size(412, 860, 2); await open(); await foto("inicio.jpg"); await size(860, 412, 2); await sleep(200); await foto("inicio-horizontal.jpg"); },
};
// Mean and peak brightness of the scene, measured on a small copy.
const BRILLO = `var chico = window.chico ??= Object.assign(document.createElement("canvas"), { width: 48, height: 96 }).getContext("2d", { willReadFrequently: true });
  var brillo = () => { universito.pintar(); chico.drawImage(document.querySelector("#cielo"), 0, 0, 48, 96); const d = chico.getImageData(0, 0, 48, 96).data; let s = 0, m = 0;
    for (let i = 0; i < d.length; i += 4) { const v = .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; s += v; m = Math.max(m, v); } return { media: s / (d.length / 4), max: m }; };`;

{
  const nota = await parts[part]();
  if (errors.length) throw new Error("page errors: " + errors.join(" | "));
  finish(0, `ok ${part}${nota ? ": " + nota : ""}`);
}
