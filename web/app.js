import { CONCEPTOS, FICHAS, TEXTOS } from "./datos.js";
import { ESCENAS, PLANETAS, crearMotor } from "./escenas.js";

const $ = (id) => document.getElementById(id);
const crear = (tag, props) => Object.assign(document.createElement(tag), props);
// ?q=2 pins the drawing resolution (screenshots, tests); otherwise it adapts to the phone.
const motor = crearMotor($("cielo"), Number(new URLSearchParams(location.search).get("q")) || 0);
const chispas = $("chispas").getContext("2d");
let concepto = null, visto = "", puntos = [], reloj = 0, antes = 0, dedo = null, ultimoMov = 0;

const escena = () => concepto && ESCENAS[concepto.id];
const abierto = () => !$("panel").hidden || !$("foto").hidden;

// ---- Screens. The hash is the screen, so Android's back button returns home instead of leaving. ----

function mostrar() {
  concepto = CONCEPTOS.find((c) => "#" + c.id === location.hash) ?? null;
  dedo = null; visto = ""; puntos = [];
  $("foto").hidden = $("panel").hidden = true;
  $("inicio").hidden = !!concepto;
  $("escena").hidden = $("volver").hidden = $("ver-foto").hidden = !concepto;
  $("cielo").hidden = !concepto;
  document.body.classList.toggle("en-escena", !!concepto);
  $("fila").replaceChildren();
  if (!concepto) return;
  const e = escena();
  e.iniciar();
  $("pista").dataset.gesto = e.gesto;
  $("pista").classList.remove("fuera");
  if (concepto.id === "planetas") {
    PLANETAS.forEach((p, i) => {
      const b = crear("button", { onclick: () => { e.elegir(i); marcar(i); } });
      b.append(crear("img", { src: `img/mini-${p.id}.jpg`, alt: FICHAS[p.id].nombre, draggable: false }));
      $("fila").append(b);
    });
    marcar(e.i);
  }
  escribir(); encuadrar();
}
const marcar = (i) => [...$("fila").children].forEach((b, k) => b.setAttribute("aria-pressed", k === i));

// Centre the picture in the space above the words.
function encuadrar() {
  const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio, 2);
  $("chispas").width = w * d; $("chispas").height = h * d; chispas.setTransform(d, 0, 0, d, 0, 0);
  if (!concepto || !motor) return;
  const libre = $("letrero").getBoundingClientRect().top;
  const sube = (h - libre) / 2 / Math.min(w, h);
  motor.centro = [0, Math.min(sube, 0.24)];
  $("pista").style.top = `${h / 2 - motor.centro[1] * Math.min(w, h) + (concepto.id === "galaxia" ? -20 : 10)}px`;
}

function escribir() {
  const clave = escena().estado();
  if (clave === visto) return;
  const primera = !visto;
  visto = clave;
  const poner = () => { if (TEXTOS[visto]) [$("palabra").textContent, $("frase").textContent] = TEXTOS[visto]; $("letrero").classList.remove("cambia"); };
  if (primera) return poner();
  $("letrero").classList.add("cambia");
  setTimeout(poner, 300);
}

// ---- Fingers. Only the first finger drives the scene; every finger leaves sparks. ----

const aEscena = (e) => {
  const w = innerWidth, h = innerHeight, m = Math.min(w, h);
  return [(e.clientX - w / 2) / m - motor.centro[0], (h / 2 - e.clientY) / m - motor.centro[1]];
};
function chispear(e, n) {
  for (let i = 0; i < n && puntos.length < 160; i++) {
    const a = Math.random() * 6.28, v = 12 + Math.random() * 38;
    puntos.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 1, r: 1.5 + Math.random() * 2.5, h: 35 + Math.random() * 190 });
  }
}
$("cielo").addEventListener("pointerdown", (e) => {
  chispear(e, 8);
  if (dedo !== null || !concepto) return;
  dedo = e.pointerId; ultimoMov = e.timeStamp;
  try { $("cielo").setPointerCapture(dedo); } catch { /* the finger is already up */ }
  $("pista").classList.add("fuera");
  escena().tocar(...aEscena(e));
});
$("cielo").addEventListener("pointermove", (e) => {
  if (e.buttons) chispear(e, 1);
  if (e.pointerId !== dedo) return;
  escena().mover(...aEscena(e), (e.timeStamp - ultimoMov) / 1000); ultimoMov = e.timeStamp;
});
const soltar = (e) => { if (e.pointerId === dedo) { dedo = null; escena()?.soltar(); } };
$("cielo").addEventListener("pointerup", soltar);
$("cielo").addEventListener("pointercancel", soltar);
addEventListener("contextmenu", (e) => { if (!e.target.closest("#panel")) e.preventDefault(); });

// ---- Buttons ----

for (const c of CONCEPTOS) {
  const b = crear("button", { onclick: () => { location.hash = c.id; } });
  b.append(crear("img", { src: `img/icono-${c.id}.jpg`, alt: "", draggable: false }), c.nombre);
  $("mundos").append(b);
}
$("volver").onclick = () => { location.hash = ""; };
const ficha = () => (concepto.id === "planetas" ? { ...FICHAS[visto], foto: visto } : concepto);
$("ver-foto").onclick = () => {
  const f = ficha(), img = $("foto").firstElementChild;
  img.src = `img/${f.foto}.jpg`; img.alt = `Foto real: ${f.pieDeFoto}`;
  $("foto").lastElementChild.textContent = `Foto real: ${f.pieDeFoto}`;
  $("foto").hidden = false;
};
$("foto").onclick = () => { $("foto").hidden = true; };

// Grown-ups' panel: a 3-second hold, so links and text stay out of a small child's way.
let espera = 0;
const empezar = () => { if (espera) return; $("adultos").classList.add("mantiene"); espera = setTimeout(() => { cancelar(); abrirPanel(); }, 3000); };
const cancelar = () => { clearTimeout(espera); espera = 0; $("adultos").classList.remove("mantiene"); };
$("adultos").addEventListener("pointerdown", empezar);
for (const t of ["pointerup", "pointerleave", "pointercancel", "blur", "keyup"]) $("adultos").addEventListener(t, cancelar);
$("adultos").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); empezar(); } });

function abrirPanel() {
  const f = concepto ? ficha() : {
    nombre: "Universito", wiki: [["Universo", "Universo"]],
    adultos: "Un juguete para explorar el espacio con el dedo. No se gana ni se pierde. Arriba a la izquierda, la casita vuelve al inicio; la cámara muestra una foto real. En cada mundo, mantené este mismo botón tres segundos para leer más y abrir Wikipedia.",
    credito: "Las fotos son de la NASA, la ESA y el Event Horizon Telescope. Los mapas de los planetas son de Solar System Scope (CC BY 4.0). El crédito de cada foto está en su mundo.",
  };
  $("panel-titulo").textContent = f.nombre;
  $("panel-texto").textContent = f.adultos + (concepto?.id === "planetas" ? " " + concepto.adultos : "");
  $("panel-enlaces").replaceChildren(...f.wiki.map(([texto, articulo]) =>
    crear("a", { href: "https://es.wikipedia.org/wiki/" + encodeURIComponent(articulo), target: "_blank", rel: "noopener", textContent: `Wikipedia: ${texto}` })));
  $("panel-credito").textContent = concepto ? `Foto: ${f.credito}` + (concepto.id === "planetas" ? " Mapa del planeta: Solar System Scope, CC BY 4.0." : "") : f.credito;
  $("panel").hidden = false;
  $("cerrar").focus();
}
$("cerrar").onclick = () => { $("panel").hidden = true; };
addEventListener("keydown", (e) => { if (e.key === "Escape") $("panel").hidden = $("foto").hidden = true; });

// ---- Loop ----

function paso(dt) { reloj += dt; escena().paso(dt); escribir(); }
function pintarChispas(dt) {
  if (!puntos.length) return;
  chispas.clearRect(0, 0, innerWidth, innerHeight);
  puntos = puntos.filter((p) => (p.t -= dt * 1.1) > 0);
  for (const p of puntos) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    chispas.globalAlpha = p.t * 0.8; chispas.fillStyle = `hsl(${p.h} 90% 80%)`;
    chispas.beginPath(); chispas.arc(p.x, p.y, p.r * p.t, 0, 6.3); chispas.fill();
  }
}
function cuadro(ahora) {
  if (!universito.pausa) {
    const real = (ahora - antes) / 1000, dt = Math.min(real, 0.05);
    antes = ahora;
    if (concepto && !abierto()) { if (real < 0.5) motor.medir(real); paso(dt); motor.pintar(concepto.id, reloj); }
    pintarChispas(dt);
  }
  requestAnimationFrame(cuadro);
}

// For tests/run.mjs: stop the clock, advance it by hand and measure the picture.
const universito = window.universito = {
  pausa: false, motor, ESCENAS, CONCEPTOS, FICHAS, TEXTOS, paso,
  escena, estado: () => visto,
  pintar: () => motor.pintar(concepto.id, reloj),
};

if (motor) { addEventListener("hashchange", mostrar); addEventListener("resize", encuadrar); mostrar(); requestAnimationFrame(cuadro); }
else { $("aviso").hidden = false; }
