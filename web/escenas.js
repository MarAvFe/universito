// The five scenes. Each one is a fragment shader plus a small state object:
//   paso(dt)            advance the state
//   tocar/mover/soltar  finger input; x, y are centred, 1 = the screen's short side, y up
//   uniformes()         { A, B, S } handed to the shader
//   estado()            key of the word and sentence to show (textos in datos.js)
// Nothing in a scene can be lost or fail, and brightness only ever changes slowly (see tests: "calma").

const mezcla = (a, b, t) => a + (b - a) * t;
const limitar = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { const t = limitar((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const COMUN = `#version 300 es
precision highp float;
uniform vec2 uR, uC; uniform float uT; uniform vec4 uA, uB, uS[4]; uniform sampler2D uTex, uAnillos;
out vec4 salida;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hash3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
mat2 giro(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a*ruido(p); p = giro(.6)*p*2.03 + 17.; a *= .5; } return v; }
float hebras(vec2 p){ float v = 0., a = .55; for (int i = 0; i < 4; i++){ v += a*pow(1.-abs(2.*ruido(p)-1.), 3.); p = giro(.9)*p*2.1 + 9.; a *= .5; } return v; }
vec3 estrellas(vec2 p){ vec3 c = vec3(0);
  for (int k = 0; k < 3; k++){ float e = 9. + 11.*float(k); vec2 q = p*e + 40.*float(k), i = floor(q), f = fract(q) - .5;
    float n = hash(i); vec2 d = f - .6*(vec2(hash(i+7.), hash(i+13.)) - .5);
    float b = smoothstep(.72, 1., n) * (.8 + .2*sin(uT*(.4+n) + n*60.));
    c += b * mix(vec3(1,.8,.62), vec3(.65,.8,1), hash(i+3.)) * .0016*e/9. / (dot(d,d) + .0012); }
  return c*.55; }
// Gas falling towards the centre: two copies that shrink in turns, so it can flow forever without winding up.
float gas(vec2 p, float fase, out float tono){ float v = 0.; tono = 0.; float r = length(p);
  for (int i = 0; i < 2; i++){ float t = fase + .5*float(i), f = fract(t), w = 1. - abs(2.*f - 1.);
    vec2 q = giro(f*.9/(r+.3))*p*mix(1.6, 3.2, f) + 5.3*float(i) + 3.7*floor(t);
    float a = fbm(q), b = fbm(q*1.3 + 2.6*a + 4.); v += w*fbm(q*1.2 + 1.9*b); tono += w*b; }
  return v; }
// A ball of plasma with a bright edge-to-centre falloff and a soft halo. fin: size of its boiling cells.
vec3 sol(vec2 p, float R, vec3 c, float fin, float halo){ float r = length(p), z = sqrt(max(0., 1. - r*r/(R*R)));
  vec2 q = p/R/(1. + .6*z)*fin; float n = hebras(q*1.5 + vec2(uT*.05, -uT*.04) + .7*fbm(q*1.3 - uT*.05));
  vec3 disco = c*(.95 + .55*z)*(.72 + .75*n) + c*c*(.35 + 1.1*z*z) + .35*z*z*z;
  float rayos = .75 + .5*fbm(normalize(p + 1e-4)*2.4 + uT*.05), x = max(r/R, 1.);
  vec3 luz = c*halo*rayos*(.55*exp(-(x-1.)*2.6) + .22/(x*x));
  return mix(luz, disco, smoothstep(R*1.012, R*.985, r)); }
vec2 punto(){ return (gl_FragCoord.xy - .5*uR)/min(uR.x, uR.y) - uC; }
void fin(vec3 c){ c = 1. - exp(-max(c, 0.)*1.25); c = pow(c, vec3(.92)); salida = vec4(c + (hash(gl_FragCoord.xy) - .5)/255., 1); }
`;

const estrella = {
  gesto: "mantener",
  // A: growth 0..1, infall phase, fade back to gas
  frag: `
vec3 colorDe(float g){ vec3 c = mix(vec3(1.1,.22,.07), vec3(1.15,.5,.16), smoothstep(.2,.4,g));
  c = mix(c, vec3(1.15,.86,.42), smoothstep(.42,.58,g)); c = mix(c, vec3(1.05,1.03,1.), smoothstep(.62,.78,g)); return mix(c, vec3(.5,.74,1.35), smoothstep(.82,.97,g)); }
void main(){ vec2 p = punto(); float r = length(p), g = uA.x, tono, d = gas(p, uA.y, tono);
  float prende = smoothstep(.1, .28, g), R = .035 + .15*g; vec3 c = colorDe(g);
  float nube = smoothstep(.28, .72, d) * mix(1.25, .5, g) * mix(1., smoothstep(R*.9, R + .34, r), prende);
  vec3 rosa = vec3(.95,.24,.36), teal = vec3(.08,.42,.52), oro = vec3(.95,.55,.22);
  vec3 col = mix(teal, rosa, smoothstep(.38,.6,tono)); col = mix(col, oro, smoothstep(.55,.8,d));
  col *= nube*(.35 + 1.1*d); col += col*c*prende*.10/(r*r + .06);
  col += estrellas(p)*(1. - .8*nube);
  col += vec3(1.,.5,.3)*(1.-prende)*(.12 + 1.2*g)*exp(-r*r*60.);
  col = mix(col, vec3(0), prende*smoothstep(R*1.03, R*1.0, r)) + prende*sol(p, R, c, 3.5, 1.1);
  fin(col*uA.z); }`,
  iniciar() { Object.assign(this, { g: 0, fase: 0, vel: 0, dedo: false, velo: 1, renace: false }); },
  tocar() { this.dedo = true; if (this.g >= 1) this.renace = true; },
  mover() {},
  soltar() { this.dedo = false; },
  paso(dt) {
    this.vel += ((this.dedo ? 0.3 : 0.03) - this.vel) * limitar(dt * 2.5);
    this.fase += this.vel * dt;
    // A finished star slowly fades, and the gas comes back for another one.
    if (this.renace) { this.velo -= dt / 1.6; if (this.velo <= 0) { this.velo = 0; this.g = 0; this.renace = false; } return; }
    this.velo = limitar(this.velo + dt / 1.6);
    if (this.dedo) this.g = limitar(this.g + dt / 9);
  },
  uniformes() { return { A: [this.g, this.fase, suave(0, 1, this.velo), 0] }; },
  estado() { const g = this.g; return g < 0.16 ? "nebulosa" : g < 0.32 ? "roja" : g < 0.5 ? "naranja" : g < 0.68 ? "amarilla" : g < 0.88 ? "blanca" : "azul"; },
};

const supernova = {
  gesto: "tocar",
  FIN: 9,
  // A: star radius, star brightness, shell radius, fireball; B: remnant, whiteness, spin, fade
  frag: `
void main(){ vec2 p = punto(); float r = length(p); vec3 col = estrellas(p);
  if (uB.x > .001){ float Rs = uA.z; vec2 q = giro(uB.z)*p/Rs; float a = atan(q.y, q.x);
    float borde = length(q)*vec2(1., 1.).x + .34*(fbm(normalize(q + 1e-4)*1.7 + 3.) - .5) + .10*(fbm(q*5.) - .5);
    vec2 w = q + .5*(vec2(fbm(q*2.2), fbm(q*2.2 + 8.)) - .5);
    float dentro = smoothstep(1., .72, borde), h1 = hebras(w*2.6 + 2.), h2 = hebras(w*4.1 + 11.), n = fbm(w*2.4 + 5.);
    vec3 fil = mix(vec3(1.25,.36,.14), vec3(.95,.82,.30), smoothstep(.35,.6,n)); fil = mix(fil, vec3(.28,.85,.62), smoothstep(.55,.75,n)*.8);
    vec3 neb = fil*(1.5*pow(h1, 2.6) + 1.1*pow(h2, 3.))*(.45 + .9*smoothstep(.2, .85, borde));
    neb += vec3(.22,.42,.95)*(.30 + .5*n)*smoothstep(.95, .05, borde);
    neb = mix(neb, vec3(1.7,.72,.22)*(.35 + 1.3*neb) + vec3(.5,.35,.15)*pow(h1, 2.), uB.y);
    col = col*(1. - .6*dentro*uB.x) + neb*dentro*uB.x;
    col += vec3(.8,.9,1.2)*uB.x*(1.-uB.y)*(.00009/(r*r + .00006)); }
  float bola = exp(-r*r/(.012 + .22*uA.z*uA.z)); col += uA.w*(vec3(1.6,1.25,.8)*bola*1.5 + vec3(1.5,.55,.14)*(.55*exp(-r*r/(.03 + 1.1*uA.z*uA.z)) + .22*exp(-r*3.2)));
  if (uA.y > .001){ vec3 c = mix(vec3(1.2,.27,.08), vec3(1.2,.95,.7), uB.y);
    vec3 s = sol(p, uA.x, c, 1.7, .9); col = mix(col, vec3(0), uA.y*smoothstep(uA.x*1.01, uA.x*.98, r)) + s*uA.y; }
  fin(col*uB.w); }`,
  iniciar() { Object.assign(this, { t: 0, giro: 0, velo: 1, renace: false }); },
  tocar() { if (this.t === 0 && this.velo === 1) this.t = 1e-3; else if (this.t > this.FIN) this.renace = true; },
  mover() {},
  soltar() {},
  paso(dt) {
    this.giro += dt * 0.012;
    if (this.renace) { this.velo -= dt / 1.8; if (this.velo <= 0) Object.assign(this, { velo: 0, t: 0, renace: false }); return; }
    this.velo = limitar(this.velo + dt / 1.8);
    if (this.t > 0) this.t += dt;
  },
  uniformes() {
    const t = this.t, e = Math.max(0, t - 1.5); // 1.5 s of collapse, then the explosion
    const bola = suave(0, 1.3, e) * Math.exp(-Math.max(0, e - 1.3) / 1.7); // rises over 1.3 s so it never flashes
    return {
      A: [mezcla(0.24, 0.085, suave(0, 1.5, t)) * (1 + 0.012 * Math.sin(this.giro * 90)), 1 - suave(0.1, 1.3, e), 0.03 + 0.47 * (1 - Math.exp(-e / 2.4)), bola * 1.15],
      B: [suave(0.4, 2.4, e), suave(0.6, 1.5, t) * (1 - suave(1.2, 5, e)), this.giro, suave(0, 1, this.velo)],
    };
  },
  estado() { return this.t < 1.5 ? "gigante" : this.t < this.FIN ? "explosion" : "resto"; },
};

const galaxia = {
  gesto: "girar",
  // A: rotation, tilt, roll
  frag: `
void main(){ vec2 p = punto(); vec3 col = estrellas(p)*.7; vec2 q = giro(uA.z)*p; float bulbo = length(q*vec2(1., mix(1.25, 1., uA.y)));
  q.y /= uA.y; float r = length(q); vec2 g = giro(uA.x)*q; float a = atan(g.y, g.x);
  vec2 w = g*9.; float n = fbm(w + 2.*fbm(w*.6)), fino = fbm(g*26. + 4.*n);
  float f = 2.*(a - 2.5*log(r + .02)) + 1.9*(n - .5);
  float brazo = pow(.5 + .5*cos(f), 2.2), polvo = pow(.5 + .5*cos(f + 1.05), 5.)*smoothstep(.03,.1,r);
  float disco = exp(-r*6.2)*smoothstep(.56, .34, r);
  vec3 c = mix(vec3(1.1,.80,.5), vec3(.42,.62,1.25), smoothstep(.03, .24, r));
  col += c*disco*(.5 + 5.2*brazo*(.25 + 1.25*fino))*(1. - .72*polvo*smoothstep(.3,.6,fino+.15));
  col += vec3(1.3,.25,.45)*brazo*disco*7.*smoothstep(.54,.80,fbm(g*24. + 30.))*smoothstep(.05,.12,r);
  for (int k = 0; k < 2; k++){ float e = 60. + 55.*float(k); vec2 u = g*e, i = floor(u), d = fract(u) - .5 - .5*(vec2(hash(i), hash(i+5.)) - .5);
    d.y *= uA.y; float h = hash(i + 11.); col += mix(vec3(1,.8,.6), vec3(.7,.85,1.2), hash(i+2.))*smoothstep(.8,1.,h)*(.3 + brazo)*exp(-r*3.4)*smoothstep(.5,.4,r)*.034/(dot(d,d) + .022); }
  col += vec3(1.25,.95,.62)*(.95*exp(-bulbo*17.) + 1.3*exp(-bulbo*bulbo*900.));
  fin(col); }`,
  iniciar() { Object.assign(this, { rot: 0, vel: 0.1, t: 0, dedo: null }); },
  tocar(x, y) { this.dedo = [x, y]; },
  mover(x, y, dt) {
    if (!this.dedo) return;
    const [a, b] = this.dedo, r2 = Math.max(x * x + y * y, 0.02);
    const w = (a * (y - b) - b * (x - a)) / r2 / Math.max(dt, 0.008); // finger's turning speed around the centre
    this.vel = limitar(mezcla(this.vel, -w, 0.25), -2.5, 2.5); this.dedo = [x, y];
  },
  soltar() { this.dedo = null; },
  paso(dt) { this.t += dt; this.vel += (0.1 - this.vel) * limitar(dt * (this.dedo ? 0.2 : 0.5)); this.rot += this.vel * dt; },
  uniformes() { return { A: [this.rot, 0.72 + 0.2 * Math.sin(this.t * 0.12), 0.45, 0] }; },
  estado() { return "galaxia"; },
};

// inclina: real axial tilt in degrees. hacia: how much the pole leans towards us (artistic, shows rings).
// giro: turning speed on screen; the order and direction are real (Jupiter fastest, Venus backwards), the scale is not.
export const PLANETAS = [
  { id: "mercurio", inclina: 0, hacia: 0.05, giro: 0.05, radio: 0.34, aire: [0, 0, 0] },
  { id: "venus", inclina: 3, hacia: 0.05, giro: -0.04, radio: 0.38, aire: [0.9, 0.7, 0.35] },
  { id: "tierra", inclina: 23, hacia: 0.15, giro: 0.16, radio: 0.38, aire: [0.3, 0.6, 1.2] },
  { id: "marte", inclina: 25, hacia: 0.1, giro: 0.155, radio: 0.35, aire: [0.7, 0.35, 0.2] },
  { id: "jupiter", inclina: 3, hacia: 0.08, giro: 0.38, radio: 0.42, aire: [0.45, 0.35, 0.25] },
  { id: "saturno", inclina: 27, hacia: 0.34, giro: 0.35, radio: 0.205, aire: [0.4, 0.35, 0.22], anillos: true },
  { id: "urano", inclina: 98, hacia: 0.2, giro: -0.22, radio: 0.37, aire: [0.35, 0.8, 0.9] },
  { id: "neptuno", inclina: 28, hacia: 0.12, giro: 0.24, radio: 0.37, aire: [0.2, 0.4, 1.2] },
];

const planetas = {
  gesto: "arrastrar",
  // A: spin, radius, rings, fade; B: air colour; S[0]: axis
  frag: `
void main(){ vec2 p = punto(); vec3 col = estrellas(p); float R = uA.y; vec2 q = p/R; float r2 = dot(q, q);
  vec3 N = uS[0].xyz, L = normalize(vec3(-.62, .42, .72)), X = normalize(cross(N, vec3(0,0,1)) + vec3(1e-5,0,0)), Y = cross(N, X);
  float z = r2 < 1. ? sqrt(1. - r2) : -9., aa = 2.5/(R*min(uR.x, uR.y));
  float r = sqrt(r2), fuera = max(r - 1., 0.);
  col += uB.rgb*.5*exp(-fuera*13.)*smoothstep(-.5, .8, dot(vec3(q/max(r,1.), 0.), L)+.25)*smoothstep(.96, .985, r);
  if (r2 < 1.){ vec3 n = vec3(q, z); float lat = asin(clamp(dot(n, N), -1., 1.)), lon = atan(dot(n, Y), dot(n, X)) + uA.x;
    vec2 uv = vec2(lon/6.2831853, .5 - lat/3.14159265);
    // Explicit gradients: atan jumps at the seam and automatic mipmaps would draw a line there.
    vec3 t = textureGrad(uTex, uv, vec2(.18/(R*min(uR.x,uR.y)), 0), vec2(0, .3/(R*min(uR.x,uR.y)))).rgb; t = pow(t, vec3(1.7));
    float luz = smoothstep(-.12, 1., dot(n, L)); float s = 1.;
    if (uA.z > .5){ float k = -dot(n, N)/dot(L, N); if (k > 0.){ float d = length(n + L*k); if (d > 1.24 && d < 2.27) s = 1. - .6*texture(uAnillos, vec2((d-1.24)/1.03, .5)).a; } }
    vec3 c = t*(.035 + 2.1*luz*s); c += uB.rgb*pow(1. - z, 3.)*luz*.9;
    col = mix(col, c, smoothstep(1., 1. - 2.*aa, r)); }
  if (uA.z > .5){ vec3 P = vec3(q, -dot(q, N.xy)/N.z); float d = length(P);
    if (d > 1.24 && d < 2.27 && P.z > z){ vec4 t = texture(uAnillos, vec2((d-1.24)/1.03, .5)); float k = dot(P, L);
      float s = k < 0. ? smoothstep(.96, 1.04, length(P - L*k)) : 1.; col = mix(col, pow(t.rgb, vec3(1.5))*(.08 + 2.3*s), t.a); } }
  fin(col*uA.w); }`,
  iniciar() { Object.assign(this, { i: this.i ?? 2, rot: 0, vel: 0, dedo: null, velo: 0, sigue: null, sale: false }); },
  elegir(i) { if (i !== this.i || this.sale) this.sigue = i; },
  eje() {
    const { inclina, hacia } = PLANETAS[this.i], a = (-inclina * Math.PI) / 180, c = Math.sqrt(1 - hacia * hacia);
    return [Math.sin(-a) * c, Math.cos(a) * c, hacia];
  },
  tocar(x, y) { this.dedo = [x, y]; },
  mover(x, y, dt) {
    if (!this.dedo) return;
    const [ex, ey] = this.eje(), P = PLANETAS[this.i], m = Math.hypot(ex, ey);
    const d = ((x - this.dedo[0]) * ey - (y - this.dedo[1]) * ex) / m / P.radio; // drag across the axis, in radians
    this.rot += d; this.vel = mezcla(this.vel, d / Math.max(dt, 0.008), 0.3); this.dedo = [x, y];
  },
  soltar() { this.dedo = null; },
  paso(dt) {
    // One full fade per change, however fast the buttons are mashed: the last choice waits its turn, so nothing pulses.
    if (this.sigue !== null && this.velo >= 1) this.sale = true;
    if (this.sale) { this.velo -= dt / 1; if (this.velo <= 0) { this.i = this.sigue; Object.assign(this, { velo: 0, sigue: null, sale: false, vel: 0, rot: 0 }); } } else this.velo = limitar(this.velo + dt / 1.1);
    if (this.dedo) { this.vel *= Math.exp(-dt * 6); return; }
    const base = PLANETAS[this.i].giro;
    this.vel += (base - this.vel) * limitar(dt * 0.9);
    this.rot += limitar(this.vel, -6, 6) * dt;
  },
  uniformes() {
    const P = PLANETAS[this.i];
    return { A: [-this.rot, P.radio, P.anillos ? 1 : 0, this.velo], B: [...P.aire, 0], S: [...this.eje(), 0], textura: P.id };
  },
  estado() { return PLANETAS[this.i].id; },
};

const agujero = {
  gesto: "tocar",
  R0: 10.5,
  // A: camera azimuth, camera height; S[i]: star radius, angle, visible, stretch.
  // Light really bends here: each pixel follows a photon's path around a non-rotating black hole (units: horizon = 1).
  frag: `
vec3 cielo(vec3 d){ vec3 c = vec3(0); for (int k = 0; k < 2; k++){ vec3 q = d*(22. + 24.*float(k)), i = floor(q), f = fract(q) - .5; float h = hash3(i);
    c += smoothstep(.86, 1., h)*mix(vec3(1,.8,.62), vec3(.65,.8,1), hash3(i+9.))*.011/(dot(f,f) + .006)*smoothstep(.46, .15, length(f)); }
  float n = fbm(d.xy*3. + d.z*2.); return c*.7 + vec3(.10,.07,.16)*n*n*exp(-8.*d.y*d.y); }
vec4 disco(vec3 h, vec3 v){ float r = length(h.xz), a = atan(h.z, h.x), d = 0.;
  for (int i = 0; i < 2; i++){ float f = fract(uT*.06 + .5*float(i)), w = 1. - abs(2.*f - 1.), b = a - f*17.*pow(r, -1.5)*2.4 + 2.*float(i);
    vec2 u = vec2(cos(b), sin(b))*r; d += w*(.6*fbm(vec2(r*2.6, 1.) + u*.55) + .55*fbm(vec2(r*7., 3.) + u*.3)); }
  float borde = smoothstep(2.5, 3.2, r)*smoothstep(8.2, 4.4, r); d = smoothstep(.28, .85, d)*borde;
  vec3 c = mix(vec3(1.5,1.15,.75), vec3(1.25,.42,.10), smoothstep(2.6, 5.6, r)); c = mix(c, vec3(.6,.10,.03), smoothstep(5., 8., r));
  vec3 vel = normalize(vec3(-h.z, 0, h.x)); float dop = pow(1. - .75*dot(vel, v)/sqrt(r)*1.2, 2.2); // the side turning towards us is brighter
  return vec4(c*d*2.4*dop, d*.85); }
vec3 caidas(vec3 h){ vec3 c = vec3(0); float r = length(h.xz), a = atan(h.z, h.x);
  for (int i = 0; i < 4; i++){ vec4 s = uS[i]; if (s.z < .001) continue; float da = mod(s.y - a + 3.14159265, 6.2831853) - 3.14159265;
    float arco = da*r, cola = da > 0. ? .24*s.w : .24, m = exp(-pow(abs(arco)/cola*.5, 1.4)), an = mix(.40, .16, smoothstep(1., 9., s.w));
    float dr = r - s.x - (da > 0. ? da*.35 : 0.); vec3 t = i == 0 ? vec3(.55,.8,1.4) : i == 1 ? vec3(1.4,1.1,.55) : i == 2 ? vec3(1.4,.55,.4) : vec3(.7,1.3,1.1);
    c += t*s.z*m*(5.*exp(-dr*dr/(an*an)) + .8*exp(-dr*dr/(an*an*9.))); }
  return c; }
void main(){ vec2 p = punto(); float ce = cos(uA.y), se = sin(uA.y); vec3 o = 17.*vec3(ce*cos(uA.x), se, ce*sin(uA.x)), F = -normalize(o), D = normalize(cross(F, vec3(0,1,0))), U = cross(D, F);
  p = giro(.16)*p; vec3 v = normalize(F*.96 + p.x*D + p.y*U), x = o; vec3 cr = cross(x, v); float h2 = dot(cr, cr); vec3 col = vec3(0); float tr = 1.; bool cae = false;
  for (int i = 0; i < 96; i++){ float r = length(x); if (r < 1.02){ cae = true; break; } if (r > 18. && dot(x, v) > 0.) break;
    float dt = .085*r; v += -1.5*h2*x/pow(r, 5.)*dt; vec3 y = x + v*dt;
    if (y.y*x.y < 0.){ vec3 h = mix(x, y, x.y/(x.y - y.y)); float rh = length(h.xz); if (rh < 12. && rh > 1.05){ col += tr*caidas(h); vec4 d = disco(h, normalize(v)); col += tr*d.rgb; tr *= 1. - d.a; } }
    x = y; }
  if (!cae) col += tr*cielo(normalize(v));
  fin(col*.9); }`,
  iniciar() { Object.assign(this, { az: 0.6, metaAz: 0.6, alt: 0.2, metaAlt: 0.2, vaz: 0.02, dedo: null, soles: [null, null, null, null], sig: 0 }); },
  tocar(x, y) {
    this.dedo = [x, y];
    const i = this.soles.findIndex((s) => !s);
    if (i < 0) return;
    // The near side of the orbit is the lower half of the screen.
    this.soles[i] = { r: this.R0, a: this.az + Math.atan2(-x, -y / 0.45), t: 0 };
  },
  mover(x, y) {
    if (!this.dedo) return;
    this.metaAz += (x - this.dedo[0]) * 1.2; this.metaAlt = limitar(this.metaAlt - (y - this.dedo[1]) * 0.8, 0.07, 0.6); this.dedo = [x, y];
  },
  soltar() { this.dedo = null; },
  paso(dt) {
    if (!this.dedo) this.metaAz += this.vaz * dt;
    // Several stars together on the near side light up much of a phone screen; turning them away at once was a jump in brightness.
    this.az += limitar(this.metaAz - this.az, -1.5 * dt, 1.5 * dt);
    this.alt += limitar(this.metaAlt - this.alt, -0.14 * dt, 0.14 * dt); // the disc covers much more screen from above; rise slowly
    this.soles.forEach((s, i) => {
      if (!s) return;
      s.t += dt; s.r -= dt * (0.55 + 5.5 / (s.r * s.r)); s.a += dt * 13 * Math.pow(s.r, -1.5) + dt * 0.25;
      if (s.r < 1.1) this.soles[i] = null;
    });
  },
  uniformes() {
    // Stretch grows as the star gets close: the near side is pulled harder than the far side.
    const S = this.soles.flatMap((s) => (s ? [s.r, s.a % (2 * Math.PI), suave(0, 0.8, s.t) * suave(1.1, 2.2, s.r), 1 + 16 * suave(8, 2.5, s.r)] : [0, 0, 0, 1]));
    return { A: [this.az, this.alt, 0, 0], S };
  },
  estado() { return this.soles.some((s) => s && s.r < 7) ? "traga" : "agujero"; },
};

export const ESCENAS = { estrella, supernova, galaxia, planetas, agujero };

// ---- Renderer ----

export function crearMotor(canvas, calidadFija) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const programas = {}, texturas = {};
  let escala = calidadFija || Math.min(devicePixelRatio, 2), lento = 0, cuadros = 0;

  function compilar(id) {
    const prog = gl.createProgram();
    const vert = "#version 300 es\nvoid main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p*2.-1., 0, 1); }";
    for (const [tipo, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, COMUN + ESCENAS[id].frag]]) {
      const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`${id}: ${gl.getShaderInfoLog(s)}`);
    }
    gl.linkProgram(prog);
    return { prog, u: Object.fromEntries(["uR", "uC", "uT", "uA", "uB", "uS", "uTex", "uAnillos"].map((n) => [n, gl.getUniformLocation(prog, n)])) };
  }
  function textura(nombre, archivo) {
    if (texturas[nombre]) return texturas[nombre].tex;
    const tex = gl.createTexture(), img = new Image();
    texturas[nombre] = { tex, lista: false };
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      texturas[nombre].lista = true;
    };
    img.src = archivo;
    return tex;
  }
  // Android may drop the GPU context while the app is in the background; start clean when it returns.
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => { for (const o of [programas, texturas]) for (const k in o) delete o[k]; });

  return {
    centro: [0, 0],
    listas: () => Object.values(texturas).every((t) => t.lista),
    pintar(id, t) {
      if (gl.isContextLost()) return;
      const w = Math.max(1, Math.round(canvas.clientWidth * escala)), h = Math.max(1, Math.round(canvas.clientHeight * escala));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      const { prog, u } = (programas[id] ??= compilar(id)), v = ESCENAS[id].uniformes();
      gl.useProgram(prog);
      gl.uniform2f(u.uR, w, h); gl.uniform2f(u.uC, ...this.centro); gl.uniform1f(u.uT, t);
      gl.uniform4fv(u.uA, v.A); if (v.B) gl.uniform4fv(u.uB, v.B); if (v.S) gl.uniform4fv(u.uS, v.S);
      if (v.textura) {
        const a = textura("anillos", "img/t-anillos.png"), b = textura(v.textura, `img/t-${v.textura}.jpg`);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, a); gl.uniform1i(u.uAnillos, 1);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, b); gl.uniform1i(u.uTex, 0);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    // Fewer pixels on a slow phone rather than a jerky picture: below about 45 fps, drop a step.
    medir(dt) {
      if (calidadFija) return;
      cuadros++; if (dt > 0.022) lento++;
      if (cuadros < 40) return;
      if (lento > 24 && escala > 0.4) escala *= 0.8;
      cuadros = lento = 0;
    },
    escala: () => escala,
  };
}
