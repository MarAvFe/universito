// Everything a visitor reads. Facts were checked on the linked es.wikipedia articles on 2026-12-26 (docs/DECISIONS.md).
// palabra + frase: the child's screen. adultos + wiki + credito: the grown-ups' panel.

const NASA = "Dominio público";

export const CONCEPTOS = [
  {
    id: "estrella", nombre: "Estrella", foto: "estrella", pieDeFoto: "Pilares de la Creación",
    credito: `NASA, ESA y Hubble Heritage Team (STScI/AURA). ${NASA}.`,
    adultos: "Las estrellas nacen cuando una nube de gas y polvo se junta por su propia gravedad. Con el dedo, el gas cae más rápido. Cuanto más gas junta una estrella, más caliente es y más cambia su color: las rojas son las más frías y las azules, las más calientes. En la realidad tarda muchísimo más que unos segundos.",
    wiki: [["Formación estelar", "Formación_estelar"], ["Nebulosa", "Nebulosa"]],
  },
  {
    id: "supernova", nombre: "Supernova", foto: "supernova", pieDeFoto: "Nebulosa del Cangrejo",
    credito: `NASA, ESA, J. Hester y A. Loll (Arizona State University). ${NASA}.`,
    adultos: "Cuando una estrella muy grande llega al final de su vida, su centro se hunde y el resto sale disparado: eso es una supernova. Puede quedar una estrella de neutrones, el puntito del centro, o un agujero negro. La foto muestra los restos de una explosión de verdad.",
    wiki: [["Supernova", "Supernova"], ["Nebulosa del Cangrejo", "Nebulosa_del_Cangrejo"]],
  },
  {
    id: "galaxia", nombre: "Galaxia", foto: "galaxia", pieDeFoto: "Galaxia del Remolino",
    credito: `NASA y ESA. ${NASA}.`,
    adultos: "Una galaxia es un conjunto enorme de estrellas, planetas, gas y polvo, unido por la gravedad. Nosotros vivimos en una galaxia espiral, la Vía Láctea. En los brazos brillan las estrellas azules, que viven poco, y las manchas rosadas son nubes de hidrógeno.",
    wiki: [["Galaxia", "Galaxia"], ["Vía Láctea", "Vía_Láctea"]],
  },
  {
    id: "planetas", nombre: "Planetas",
    adultos: "Los ocho planetas giran, cada uno a su manera. Aquí Júpiter es el más rápido, Venus gira al revés y Urano gira acostado, como en la realidad. Los tamaños y las velocidades no están a escala.",
    wiki: [["Sistema solar", "Sistema_solar"]],
  },
  {
    id: "agujero", nombre: "Agujero negro", foto: "agujero", pieDeFoto: "Agujero negro de la galaxia M87",
    credito: "Event Horizon Telescope (recorte). CC BY 4.0.",
    adultos: "Un agujero negro tiene tanta gravedad que ni la luz puede escapar. A su alrededor gira gas muy caliente. El arco de arriba es la parte de atrás del disco: la gravedad dobla la luz y por eso se ve. El dibujo calcula ese camino de la luz. La foto es de un agujero negro de verdad.",
    wiki: [["Agujero negro", "Agujero_negro"]],
  },
];

const planeta = (nombre, adultos, articulo, credito) => ({ nombre, adultos, wiki: [[nombre, articulo]], credito: `${credito}. ${NASA}.`, pieDeFoto: nombre });
export const FICHAS = {
  mercurio: planeta("Mercurio", "Es el planeta más pequeño y el más cercano al Sol. Da una vuelta al Sol en 88 días.", "Mercurio_(planeta)", "NASA/Johns Hopkins APL/Arizona State University/Carnegie Institution of Washington"),
  venus: planeta("Venus", "Tiene la atmósfera más caliente del sistema solar: su superficie está a unos 464 °C. Su aire atrapa el calor. Gira al revés que la Tierra.", "Venus_(planeta)", "NASA/JPL-Caltech"),
  tierra: planeta("Tierra", "Los océanos cubren cerca del 71 % de su superficie. Es el único lugar donde sabemos que hay vida.", "Tierra", "NASA, tripulación del Apolo 17"),
  marte: planeta("Marte", "Es rojo por el óxido de hierro del suelo. Ahí está el monte Olimpo, el volcán más grande que conocemos en el sistema solar.", "Marte_(planeta)", "NASA/USGS"),
  jupiter: planeta("Júpiter", "Es el planeta más grande: su diámetro es 11 veces el de la Tierra. La Gran Mancha Roja es una tormenta más grande que nuestro planeta.", "Júpiter_(planeta)", "NASA, ESA y A. Simon (Goddard Space Flight Center)"),
  saturno: planeta("Saturno", "Sus anillos están hechos sobre todo de pedazos de hielo de agua.", "Saturno_(planeta)", "NASA/JPL/Space Science Institute"),
  urano: planeta("Urano", "Su eje está tan inclinado que gira casi acostado, como una pelota que rueda.", "Urano_(planeta)", "NASA/JPL-Caltech"),
  neptuno: planeta("Neptuno", "Es el planeta más lejano del Sol y el de los vientos más fuertes: hasta 2000 km/h.", "Neptuno_(planeta)", "NASA"),
};

// estado() of each scene -> [big word, short sentence]
export const TEXTOS = {
  nebulosa: ["Nebulosa", "Una nube de gas y polvo. Aquí nacen las estrellas."],
  roja: ["Estrella roja", "¡Nació una estrella!"],
  naranja: ["Estrella naranja", "Con más gas, crece."],
  amarilla: ["Estrella amarilla", "Así es nuestro Sol."],
  blanca: ["Estrella blanca", "Cada vez más caliente."],
  azul: ["Estrella azul", "¡La más caliente de todas!"],
  gigante: ["Supergigante roja", "Una estrella enorme y muy vieja."],
  explosion: ["Supernova", "¡La estrella explotó!"],
  resto: ["Nebulosa", "Esto quedó de la estrella."],
  galaxia: ["Galaxia", "Muchísimas estrellas girando juntas."],
  mercurio: ["Mercurio", "El más pequeño."],
  venus: ["Venus", "El más caliente. ¡Gira al revés!"],
  tierra: ["Tierra", "¡Aquí vivimos!"],
  marte: ["Marte", "El planeta rojo."],
  jupiter: ["Júpiter", "El más grande."],
  saturno: ["Saturno", "Sus anillos son de hielo."],
  urano: ["Urano", "Gira acostado."],
  neptuno: ["Neptuno", "El más lejano y con más viento."],
  agujero: ["Agujero negro", "Ni la luz puede escapar."],
  traga: ["Agujero negro", "¡La estrella se estira y cae!"],
};
