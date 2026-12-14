/* =========================================================
   Vértice 3D · JavaScript (sin librerías)
   1. Utilidades             6. Interfaz y navegación 3D
   2. Mallas (figuras 3D)    7. Ejes, figuras, modos y malla
   3. Dibujo 3D en SVG       8. Atajos y capturas
   4. Tema claro / oscuro    9. Simulador de transformaciones
   5. Menú y progreso       10. Evaluación
   ========================================================= */

/* ---------- 1. UTILIDADES ---------- */
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
const radianes = (grados) => grados * Math.PI / 180;

// Crea un elemento SVG con sus atributos y lo añade al "padre"
function crearSVG(padre, etiqueta, atributos) {
  const elemento = document.createElementNS("http://www.w3.org/2000/svg", etiqueta);
  for (const nombre in atributos) {
    elemento.setAttribute(nombre, atributos[nombre]);
  }
  padre.appendChild(elemento);
  return elemento;
}

/* ---------- 2. MALLAS ----------
   Una malla tiene:
   v = lista de vértices [x, y, z]
   f = lista de caras (cada cara es una lista de índices de vértices)
   Igual que en Blender, el eje Z es la altura.                      */

function crearCubo() {
  return {
    v: [[-1,-1,-1], [1,-1,-1], [1,1,-1], [-1,1,-1],
        [-1,-1, 1], [1,-1, 1], [1,1, 1], [-1,1, 1]],
    f: [[0,3,2,1], [4,5,6,7], [0,1,5,4], [1,2,6,5], [2,3,7,6], [3,0,4,7]]
  };
}

function crearPlano() {
  return { v: [[-1,-1,0], [1,-1,0], [1,1,0], [-1,1,0]], f: [[0,1,2,3]] };
}

// Cilindro y cono: dos anillos (abajo y arriba). El cono tiene radio superior casi 0
function crearCilindro(radioArriba = 1, lados = 20) {
  const v = [], f = [], base = [], tapa = [];
  for (const [z, radio] of [[-1, 1], [1, radioArriba]]) {
    for (let i = 0; i < lados; i++) {
      const a = 2 * Math.PI * i / lados;
      v.push([radio * Math.cos(a), radio * Math.sin(a), z]);
    }
  }
  for (let i = 0; i < lados; i++) {
    const j = (i + 1) % lados;
    f.push([i, j, j + lados, i + lados]);
    base.unshift(i);
    tapa.push(i + lados);
  }
  f.push(base, tapa);
  return { v, f };
}

// Superficie en forma de cuadrícula (se usa para la esfera y el toroide)
function crearSuperficie(columnas, filas, punto, cerrarFilas) {
  const v = [], f = [];
  const totalFilas = cerrarFilas ? filas : filas + 1;
  for (let j = 0; j < totalFilas; j++) {
    for (let i = 0; i < columnas; i++) {
      v.push(punto(i / columnas, j / filas));
    }
  }
  for (let j = 0; j < filas; j++) {
    for (let i = 0; i < columnas; i++) {
      const i2 = (i + 1) % columnas;
      const j2 = (j + 1) % totalFilas;
      f.push([j * columnas + i, j * columnas + i2, j2 * columnas + i2, j2 * columnas + i]);
    }
  }
  return { v, f };
}

function crearEsfera() {
  return crearSuperficie(20, 12, (u, t) => {
    const a = 2 * Math.PI * u;
    const b = Math.PI * t - Math.PI / 2;   // de polo sur a polo norte
    return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
  }, false);
}

function crearToroide() {
  return crearSuperficie(28, 12, (u, t) => {
    const a = 2 * Math.PI * u;
    const b = 2 * Math.PI * t;
    const r = 1 + 0.35 * Math.cos(b);
    return [r * Math.cos(a), r * Math.sin(a), 0.35 * Math.sin(b)];
  }, true);
}

const FIGURAS = {
  cubo: crearCubo,
  esfera: crearEsfera,
  cilindro: () => crearCilindro(1),
  cono: () => crearCilindro(0.001),
  plano: crearPlano,
  toroide: crearToroide
};

// Aplica escala, luego rotación (X, Y, Z) y por último posición
function transformar(malla, { s = [1,1,1], r = [0,0,0], p = [0,0,0] }) {
  const [rx, ry, rz] = r.map(radianes);
  const v = malla.v.map(([x, y, z]) => {
    x *= s[0]; y *= s[1]; z *= s[2];
    [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
    [z, x] = [z * Math.cos(ry) - x * Math.sin(ry), z * Math.sin(ry) + x * Math.cos(ry)];
    [x, y] = [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz)];
    return [x + p[0], y + p[1], z + p[2]];
  });
  return { v, f: malla.f };
}

/* ---------- 3. DIBUJO 3D EN SVG (proyección ortográfica) ---------- */

// Convierte un punto 3D en coordenadas de pantalla según la vista
function proyectar([x, y, z], vista, ancho, alto) {
  const giro = radianes(vista.giro);
  const elev = radianes(vista.elevacion);
  const x1 = x * Math.cos(giro) - y * Math.sin(giro);
  const y1 = x * Math.sin(giro) + y * Math.cos(giro);
  const arriba = z * Math.cos(elev) + y1 * Math.sin(elev);
  const fondo = y1 * Math.cos(elev) - z * Math.sin(elev); // mayor = más lejos
  return {
    x: ancho / 2 + (vista.panX || 0) + x1 * vista.zoom,
    y: alto / 2 + (vista.panY || 0) - arriba * vista.zoom,
    fondo
  };
}

function dibujarLinea(svg, a, b, clase, vista, ancho, alto) {
  const p = proyectar(a, vista, ancho, alto);
  const q = proyectar(b, vista, ancho, alto);
  crearSVG(svg, "line", { x1: p.x, y1: p.y, x2: q.x, y2: q.y, class: clase });
  return q;
}

const listaPuntos = (puntos) => puntos.map((p) => `${p.x},${p.y}`).join(" ");

/* Dibuja una escena completa.
   opciones = { vista, objetos: [{malla, tono, resaltar, fantasma}], rejilla, ejes }
   Los objetos se pintan en el orden de la lista.                                  */
function dibujarEscena(svg, { vista, objetos = [], rejilla = 0, ejes = 0, suelo = 0 }) {
  const [, , ancho, alto] = svg.getAttribute("viewBox").split(" ").map(Number);
  svg.replaceChildren();

  for (let i = -rejilla; rejilla && i <= rejilla; i++) {
    dibujarLinea(svg, [i, -rejilla, suelo], [i, rejilla, suelo], "linea-rejilla", vista, ancho, alto);
    dibujarLinea(svg, [-rejilla, i, suelo], [rejilla, i, suelo], "linea-rejilla", vista, ancho, alto);
  }

  if (ejes) {
    [["x", [1,0,0]], ["y", [0,1,0]], ["z", [0,0,1]]].forEach(([nombre, dir]) => {
      const desde = dir.map((d) => -d * ejes);
      const hasta = dir.map((d) => d * ejes);
      const fin = dibujarLinea(svg, desde, hasta, "linea-" + nombre, vista, ancho, alto);
      const texto = crearSVG(svg, "text", { x: fin.x + 4, y: fin.y - 4, class: "texto-" + nombre });
      texto.textContent = nombre.toUpperCase();
    });
  }

  objetos.forEach((objeto) => dibujarObjeto(svg, objeto, vista, ancho, alto));
}

function dibujarObjeto(svg, { malla, tono = 222, resaltar, fantasma }, vista, ancho, alto) {
  const puntos = malla.v.map((v) => proyectar(v, vista, ancho, alto));

  // Se ordenan las caras de la más lejana a la más cercana
  const caras = malla.f.map((indices) => ({
    puntos: indices.map((i) => puntos[i]),
    fondo: indices.reduce((suma, i) => suma + puntos[i].fondo, 0) / indices.length
  })).sort((a, b) => b.fondo - a.fondo);

  caras.forEach((cara) => {
    const atributos = { points: listaPuntos(cara.puntos) };
    if (fantasma) {
      atributos.class = "fantasma";
    } else {
      // Sombreado sencillo: la orientación de la cara en pantalla cambia su brillo
      const [a, b, c] = cara.puntos;
      const nx = (b.y - a.y) * (c.fondo - a.fondo) * vista.zoom - (b.fondo - a.fondo) * vista.zoom * (c.y - a.y);
      const ny = (b.fondo - a.fondo) * vista.zoom * (c.x - a.x) - (b.x - a.x) * (c.fondo - a.fondo) * vista.zoom;
      const nz = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
      const largo = Math.hypot(nx, ny, nz) || 1;
      const luz = Math.abs(nx * 0.35 + ny * 0.6 + nz * 0.72) / largo;
      atributos.fill = `hsl(${tono}, 62%, ${32 + 38 * Math.min(luz, 1)}%)`;
      atributos.class = resaltar === "objeto" ? "cara seleccionada" : "cara";
      if (resaltar === "caras") atributos.fill = `hsl(32, 95%, ${40 + 30 * Math.min(luz, 1)}%)`;
    }
    crearSVG(svg, "polygon", atributos);

    // Cada cara resalta su contorno; las caras cercanas tapan a las lejanas
    if (resaltar === "aristas") {
      crearSVG(svg, "polygon", { points: atributos.points, class: "arista" });
    }
  });

  // Los vértices se dibujan encima de todo, incluidos los ocultos
  if (resaltar === "vertices") {
    puntos.forEach((p) => crearSVG(svg, "circle", { cx: p.x, cy: p.y, r: 6, class: "vertice" }));
  }
}

const VISTA_BASE = { giro: -35, elevacion: 28 };

/* ---------- 4. TEMA CLARO / OSCURO ---------- */
const botonTema = $("#btn-tema");

function aplicarTema(tema) {
  document.documentElement.dataset.tema = tema;
  const oscuro = tema === "oscuro";
  botonTema.setAttribute("aria-pressed", oscuro);
  botonTema.innerHTML = oscuro ? "☀️ <span>Modo claro</span>" : "🌙 <span>Modo oscuro</span>";
}

// localStorage recuerda la elección; try/catch por si el navegador lo bloquea
let temaGuardado = null;
try { temaGuardado = localStorage.getItem("tema"); } catch (e) { /* sin almacenamiento */ }
const prefiereOscuro = window.matchMedia("(prefers-color-scheme: dark)").matches;
aplicarTema(temaGuardado || (prefiereOscuro ? "oscuro" : "claro"));

botonTema.addEventListener("click", () => {
  const nuevo = document.documentElement.dataset.tema === "oscuro" ? "claro" : "oscuro";
  aplicarTema(nuevo);
  try { localStorage.setItem("tema", nuevo); } catch (e) { /* sin almacenamiento */ }
});

/* ---------- 5. MENÚ Y BARRA DE PROGRESO ---------- */
const menu = $("#menu");
const botonMenu = $("#btn-menu");

function abrirMenu(abrir) {
  menu.classList.toggle("abierto", abrir);
  botonMenu.setAttribute("aria-expanded", abrir);
}
botonMenu.addEventListener("click", () => abrirMenu(!menu.classList.contains("abierto")));
menu.addEventListener("click", (e) => { if (e.target.closest("a")) abrirMenu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") abrirMenu(false); });

function actualizarProgreso() {
  const total = document.documentElement.scrollHeight - window.innerHeight;
  const porcentaje = total > 0 ? Math.min(100, Math.round(window.scrollY / total * 100)) : 0;
  $("#progreso-relleno").style.width = porcentaje + "%";
  $(".progreso").setAttribute("aria-valuenow", porcentaje);

  // Marca en el menú la sección que se está leyendo
  let actual = "inicio";
  $$("main section").forEach((seccion) => {
    if (seccion.getBoundingClientRect().top < window.innerHeight * 0.4) actual = seccion.id;
  });
  if (porcentaje === 100) actual = "creditos";
  menu.querySelectorAll("a").forEach((enlace) => {
    enlace.classList.toggle("actual", enlace.getAttribute("href") === "#" + actual);
  });
}
window.addEventListener("scroll", actualizarProgreso, { passive: true });
window.addEventListener("resize", actualizarProgreso);

/* ---------- 6. INTERFAZ Y NAVEGACIÓN 3D ---------- */
const AREAS = {
  topbar: ["Topbar (barra superior)", "Contiene los menús (File, Edit, Render, Window, Help) y las pestañas de espacios de trabajo: Layout, Modeling, Sculpting, etc."],
  toolbar: ["Toolbar (barra de herramientas)", "Herramientas como Select, Cursor, Move, Rotate y Scale. Se muestra u oculta con T."],
  viewport: ["3D Viewport (Vista 3D)", "Es la ventana principal: aquí ves la escena, seleccionas objetos y modelas."],
  sidebar: ["Sidebar (barra lateral)", "Muestra la posición, rotación, escala y dimensiones del objeto. Se abre con N."],
  outliner: ["Outliner (esquema de la escena)", "Lista todos los elementos: objetos, cámara, luces y colecciones. Permite seleccionarlos, renombrarlos y ocultarlos."],
  properties: ["Properties (propiedades)", "Pestañas para configurar render, escena, objeto, modificadores y materiales."],
  timeline: ["Timeline (línea de tiempo)", "Controla los fotogramas y la reproducción de animaciones."],
  status: ["Status Bar (barra de estado)", "Indica qué hacen los botones del mouse y las teclas en cada momento. ¡Muy útil al empezar!"]
};

$$(".area").forEach((boton) => {
  boton.addEventListener("click", () => {
    $$(".area").forEach((b) => b.classList.remove("activa"));
    boton.classList.add("activa");
    const [titulo, texto] = AREAS[boton.dataset.area];
    $("#area-titulo").textContent = titulo;
    $("#area-texto").textContent = texto;
  });
});

const escenaNav = $("#escena-navegacion");
const VISTA_INICIAL_NAV = { ...VISTA_BASE, zoom: 55, panX: 0, panY: 0 };
let vistaNav = { ...VISTA_INICIAL_NAV };

function dibujarNavegacion() {
  dibujarEscena(escenaNav, {
    vista: vistaNav, rejilla: 4, ejes: 3.5, suelo: -1,
    objetos: [{ malla: crearCubo() }]
  });
}

const limitar = (valor, min, max) => Math.min(max, Math.max(min, valor));
const zoomNav = (factor) => { vistaNav.zoom = limitar(vistaNav.zoom * factor, 20, 150); };
const orbitar = (dx, dy) => {
  vistaNav.giro += dx;
  vistaNav.elevacion = limitar(vistaNav.elevacion + dy, -90, 90);
};

// Arrastre con mouse o dedo: rota; con Shift desplaza
let ultimo = null;
escenaNav.addEventListener("pointerdown", (e) => {
  if (e.button === 1) e.preventDefault();   // evita el autoscroll del botón central
  ultimo = { x: e.clientX, y: e.clientY };
  escenaNav.setPointerCapture(e.pointerId);
  escenaNav.focus({ preventScroll: true });
});
escenaNav.addEventListener("pointermove", (e) => {
  if (!ultimo) return;
  const dx = e.clientX - ultimo.x;
  const dy = e.clientY - ultimo.y;
  ultimo = { x: e.clientX, y: e.clientY };
  if (e.shiftKey) {
    vistaNav.panX += dx;
    vistaNav.panY += dy;
  } else {
    orbitar(dx * 0.5, dy * 0.5);
  }
  dibujarNavegacion();
});
["pointerup", "pointercancel"].forEach((tipo) => escenaNav.addEventListener(tipo, () => { ultimo = null; }));

// La rueda solo hace zoom si el visor está seleccionado, para no bloquear la página
escenaNav.addEventListener("wheel", (e) => {
  if (document.activeElement !== escenaNav) return;
  e.preventDefault();
  zoomNav(e.deltaY < 0 ? 1.1 : 0.9);
  dibujarNavegacion();
}, { passive: false });

escenaNav.addEventListener("keydown", (e) => {
  const acciones = {
    ArrowLeft: () => orbitar(-10, 0),
    ArrowRight: () => orbitar(10, 0),
    ArrowUp: () => orbitar(0, 10),
    ArrowDown: () => orbitar(0, -10),
    "+": () => zoomNav(1.15),
    "-": () => zoomNav(0.87)
  };
  if (!acciones[e.key]) return;
  e.preventDefault();
  acciones[e.key]();
  dibujarNavegacion();
});

$$("[data-nav]").forEach((boton) => {
  boton.addEventListener("click", () => {
    const accion = boton.dataset.nav;
    if (accion === "frontal") Object.assign(vistaNav, { giro: 0, elevacion: 0 });
    if (accion === "derecha") Object.assign(vistaNav, { giro: -90, elevacion: 0 });
    if (accion === "superior") Object.assign(vistaNav, { giro: 0, elevacion: 90 });
    if (accion === "acercar") zoomNav(1.2);
    if (accion === "alejar") zoomNav(0.83);
    if (accion === "reiniciar") vistaNav = { ...VISTA_INICIAL_NAV };
    dibujarNavegacion();
  });
});

/* ---------- 7. BANNER, EJES, FIGURAS, MODOS, MALLA Y MESA ---------- */

// Banner: toroide y cubo que giran lentamente
const escenaBanner = $("#escena-banner");
const vistaBanner = { ...VISTA_BASE, zoom: 58, panY: 10 };

function dibujarBanner() {
  dibujarEscena(escenaBanner, {
    vista: vistaBanner, rejilla: 3, ejes: 2.4, suelo: -1,
    objetos: [
      { malla: transformar(crearCubo(), { s: [0.7,0.7,0.7], p: [0,0,-0.3] }) },
      { malla: transformar(crearToroide(), { s: [0.8,0.8,0.8], p: [0,0,1] }), tono: 32 }
    ]
  });
}
dibujarBanner();
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  setInterval(() => {
    // Solo se anima cuando el banner está a la vista
    if (escenaBanner.getBoundingClientRect().bottom < 0) return;
    vistaBanner.giro += 1;
    dibujarBanner();
  }, 60);
}

// Ejes: punto con líneas guía
function dibujarEjes() {
  const x = Number($("#punto-x").value);
  const y = Number($("#punto-y").value);
  const z = Number($("#punto-z").value);
  const svg = $("#escena-ejes");
  const vista = { ...VISTA_BASE, zoom: 42 };

  dibujarEscena(svg, { vista, rejilla: 4, ejes: 4.5 });
  dibujarLinea(svg, [0,0,0], [x,0,0], "guia", vista, 500, 380);
  dibujarLinea(svg, [x,0,0], [x,y,0], "guia", vista, 500, 380);
  const p = dibujarLinea(svg, [x,y,0], [x,y,z], "guia", vista, 500, 380);
  crearSVG(svg, "circle", { cx: p.x, cy: p.y, r: 8, class: "punto" });
  crearSVG(svg, "text", { x: p.x + 12, y: p.y - 8, fill: "currentColor" }).textContent = "P";
  $("#coordenadas").textContent = `(${x}, ${y}, ${z})`;
}
["#punto-x", "#punto-y", "#punto-z"].forEach((id) => $(id).addEventListener("input", dibujarEjes));

// Objetos básicos
$$("[data-figura]").forEach((svg) => {
  dibujarEscena(svg, {
    vista: { ...VISTA_BASE, zoom: 48 },
    objetos: [{ malla: FIGURAS[svg.dataset.figura]() }]
  });
});

// Transformaciones: antes (punteado) y después (color)
const EJEMPLOS = {
  mover:   { p: [1.8,0,0] },
  rotar:   { r: [0,0,45] },
  escalar: { s: [1.5,1.5,1.5] }
};
$$("[data-transformacion]").forEach((svg) => {
  const cambio = EJEMPLOS[svg.dataset.transformacion];
  dibujarEscena(svg, {
    vista: { ...VISTA_BASE, zoom: 31, panX: svg.dataset.transformacion === "mover" ? -25 : 0 },
    ejes: 2.3,
    objetos: [
      { malla: transformar(crearCubo(), cambio) },
      { malla: crearCubo(), fantasma: true }
    ]
  });
});

// Modos de trabajo
function mostrarModo(modo) {
  dibujarEscena($("#escena-modos"), {
    vista: { ...VISTA_BASE, zoom: 75 }, rejilla: 2, suelo: -1,
    objetos: [{ malla: crearCubo(), resaltar: modo === "objeto" ? "objeto" : "vertices" }]
  });
  $("#texto-modo").textContent = modo === "objeto"
    ? "Object Mode: se selecciona el cubo completo."
    : "Edit Mode: puedes seleccionar y mover cada parte de la malla.";
  $$("[data-modo]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.modo === modo));
}
$$("[data-modo]").forEach((b) => b.addEventListener("click", () => mostrarModo(b.dataset.modo)));

// Componentes de la malla
const TEXTOS_COMPONENTE = {
  vertices: "Vértice: un punto en el espacio. El cubo tiene 8.",
  aristas: "Arista: línea que une dos vértices. El cubo tiene 12.",
  caras: "Cara: superficie delimitada por aristas. El cubo tiene 6."
};
function mostrarComponente(tipo) {
  dibujarEscena($("#escena-malla"), {
    vista: { ...VISTA_BASE, zoom: 75 },
    objetos: [{ malla: crearCubo(), resaltar: tipo }]
  });
  $("#texto-componente").textContent = TEXTOS_COMPONENTE[tipo];
  $$("[data-componente]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.componente === tipo));
}
$$("[data-componente]").forEach((b) => b.addEventListener("click", () => mostrarComponente(b.dataset.componente)));

// Mesa del tutorial: mismas medidas que en los pasos
function dibujarMesa() {
  const pieza = (s, p) => ({ malla: transformar(crearCubo(), { s, p }), tono: 28 });
  const pata = (x, y) => pieza([0.1,0.1,0.7], [x, y, 0.7]);
  dibujarEscena($("#escena-mesa"), {
    vista: { ...VISTA_BASE, zoom: 76, panY: 50 }, rejilla: 2, suelo: 0,
    // Orden de pintado: primero las patas del fondo y al final el tablero
    objetos: [pata(-1.3, 0.8), pata(1.3, 0.8), pata(-1.3, -0.8), pata(1.3, -0.8),
              pieza([1.5,1,0.1], [0,0,1.5])]
  });
}

/* ---------- 8. ATAJOS Y CAPTURAS ---------- */
// [atajo, acción, categoría]  → agrega aquí más filas si lo deseas
const ATAJOS = [
  ["Ctrl + S", "Guardar archivo", "General"],
  ["Ctrl + O", "Abrir archivo", "General"],
  ["Ctrl + Z", "Deshacer", "General"],
  ["Ctrl + Shift + Z", "Rehacer", "General"],
  ["F2", "Renombrar el elemento activo", "General"],
  ["F3", "Buscar comandos en los menús", "General"],
  ["F9", "Ajustar la última operación", "General"],
  ["F12", "Renderizar la imagen", "General"],
  ["Botón central + arrastrar", "Rotar la vista", "Vista"],
  ["Shift + botón central", "Desplazar la vista (pan)", "Vista"],
  ["Rueda del mouse", "Acercar o alejar (zoom)", "Vista"],
  ["Num 1 / Num 3 / Num 7", "Alzado, perfil derecho y planta", "Vista"],
  ["Num 5", "Alternar perspectiva y ortográfica", "Vista"],
  ["Num 0", "Ver desde la cámara", "Vista"],
  ["T", "Mostrar u ocultar la barra de herramientas", "Vista"],
  ["N", "Mostrar u ocultar la barra lateral", "Vista"],
  ["Z", "Menú de modos de visualización (sombreado)", "Vista"],
  ["Shift + A", "Agregar un objeto", "Objeto"],
  ["G", "Mover", "Objeto"],
  ["R", "Rotar", "Objeto"],
  ["S", "Escalar", "Objeto"],
  ["G / R / S y luego X, Y o Z", "Limitar la transformación a un eje", "Objeto"],
  ["Shift + D", "Duplicar", "Objeto"],
  ["Ctrl + J", "Unir objetos seleccionados", "Objeto"],
  ["X o Supr", "Eliminar", "Objeto"],
  ["A", "Seleccionar todo", "Objeto"],
  ["Alt + A", "Deseleccionar todo", "Objeto"],
  ["H / Alt + H", "Ocultar y volver a mostrar", "Objeto"],
  ["Tab", "Cambiar entre Modo Objeto y Modo Edición", "Edición"],
  ["1 / 2 / 3", "Seleccionar vértices, aristas o caras", "Edición"],
  ["E", "Extruir", "Edición"],
  ["I", "Insertar caras (Inset)", "Edición"],
  ["Ctrl + B", "Biselar (Bevel)", "Edición"],
  ["Ctrl + R", "Corte en bucle (Loop Cut)", "Edición"],
  ["F", "Crear arista o cara", "Edición"],
  ["M", "Fusionar vértices (Merge)", "Edición"],
  ["P", "Separar la selección en otro objeto", "Edición"]
];

// Quita tildes y mayúsculas para que "edicion" encuentre "Edición"
const normalizar = (texto) => texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function mostrarAtajos() {
  const busqueda = normalizar($("#buscar-atajo").value.trim());
  const categoria = $("#filtro-categoria").value;
  const visibles = ATAJOS.filter((fila) =>
    (!categoria || fila[2] === categoria) &&
    normalizar(fila.join(" ")).includes(busqueda)
  );

  $("#tabla-atajos").innerHTML = visibles.length
    ? visibles.map(([tecla, accion, cat]) => `<tr><td><kbd>${tecla}</kbd></td><td>${accion}</td><td>${cat}</td></tr>`).join("")
    : '<tr><td colspan="3">No hay resultados. Prueba con otra palabra.</td></tr>';
  $("#contador-atajos").textContent = `${visibles.length} de ${ATAJOS.length} atajos`;
}
$("#buscar-atajo").addEventListener("input", mostrarAtajos);
$("#filtro-categoria").addEventListener("change", mostrarAtajos);

// Capturas: si la imagen existe en img/, reemplaza al recuadro punteado
$$(".captura img").forEach((imagen) => {
  const mostrar = () => imagen.closest(".captura").classList.add("cargada");
  if (imagen.complete && imagen.naturalWidth > 0) mostrar();
  else imagen.addEventListener("load", mostrar);
});

/* ---------- 9. SIMULADOR DE TRANSFORMACIONES ---------- */
const controles = $$("[data-control]");

const RETOS = [
  { p: [2.5,-1.5,0], r: [0,0,0],  s: 1 },
  { p: [0,0,0],      r: [0,0,45], s: 1 },
  { p: [-2,1,1.5],   r: [0,0,30], s: 0.5 }
];

// Lee los deslizadores y devuelve posición, rotación y escala
function leerControles() {
  const val = {};
  controles.forEach((c) => { val[c.dataset.control] = Number(c.value); });
  return { p: [val.px, val.py, val.pz], r: [val.rx, val.ry, val.rz], s: val.s };
}

const cuboTransformado = ({ p, r, s }) => transformar(crearCubo(), { p, r, s: [s,s,s] });

// ¿Cada vértice del objetivo coincide con algún vértice del cubo?
// (así se aceptan giros equivalentes, por ejemplo 45° y -45°)
function verticesCorrectos(cubo, objetivo) {
  return objetivo.v.filter((t) =>
    cubo.v.some((v) => Math.hypot(v[0] - t[0], v[1] - t[1], v[2] - t[2]) < 0.1)
  ).length;
}

// Traduce los controles a la secuencia de teclas de Blender
function textoComandos({ p, r, s }) {
  const ejes = ["X", "Y", "Z"];
  const lista = [];
  if (s !== 1) lista.push(`S ${s}`);
  r.forEach((valor, i) => { if (valor) lista.push(`R ${ejes[i]} ${valor}`); });
  p.forEach((valor, i) => { if (valor) lista.push(`G ${ejes[i]} ${valor}`); });
  return lista.join("  ·  ") || "sin cambios";
}

function actualizarSimulador() {
  const estado = leerControles();
  const cubo = cuboTransformado(estado);
  const reto = $("#reto").value;
  const objetos = [{ malla: cubo }];
  const mensaje = $("#estado-simulador");
  mensaje.className = "aviso";

  if (reto === "") {
    mensaje.textContent = "Modo libre: mueve los controles y observa qué cambia.";
  } else {
    const objetivo = cuboTransformado(RETOS[reto]);
    objetos.push({ malla: objetivo, fantasma: true });
    const aciertos = verticesCorrectos(cubo, objetivo);
    if (aciertos === 8) {
      mensaje.textContent = "✅ ¡Reto superado! El cubo coincide con la silueta.";
      mensaje.classList.add("exito");
    } else {
      // Pista: indica qué transformación todavía no es correcta
      const meta = RETOS[reto];
      const pistas = [];
      if (estado.s !== meta.s) pistas.push("escala (S)");
      if (estado.p.some((v, i) => v !== meta.p[i])) pistas.push("posición (G)");
      if (estado.r.some((v, i) => v !== meta.r[i])) pistas.push("rotación (R)");
      mensaje.textContent = `Vértices en su lugar: ${aciertos} de 8. Revisa: ${pistas.join(", ")}.`;
    }
  }

  dibujarEscena($("#escena-simulador"), {
    vista: { ...VISTA_BASE, zoom: 48, panY: 20 }, rejilla: 5, ejes: 4.5, objetos
  });

  controles.forEach((c) => { c.nextElementSibling.textContent = c.value; });
  $("#comandos").textContent = textoComandos(estado);
}

function reiniciarSimulador() {
  $("#panel-simulador").reset();
  actualizarSimulador();
}

controles.forEach((c) => c.addEventListener("input", actualizarSimulador));
$("#reto").addEventListener("change", reiniciarSimulador);
$("#btn-reiniciar-simulador").addEventListener("click", reiniciarSimulador);

/* ---------- 10. EVALUACIÓN ---------- */
// correcta = posición (empezando en 0) de la respuesta correcta
const PREGUNTAS = [
  { texto: "¿Qué tipo de programa es Blender?",
    opciones: ["Un editor de texto de pago", "Un programa de creación 3D gratuito y de código abierto", "Un navegador web"],
    correcta: 1, explicacion: "Blender es software libre y gratuito para crear contenido 3D (sección 2)." },
  { texto: "¿Qué área muestra la lista de todos los objetos de la escena?",
    opciones: ["Outliner", "Timeline", "Status Bar"],
    correcta: 0, explicacion: "El Outliner organiza objetos, luces, cámaras y colecciones (sección 3)." },
  { texto: "¿Cómo se desplaza (pan) la vista?",
    opciones: ["Ctrl + clic derecho", "Girando la rueda", "Shift + botón central y arrastrar"],
    correcta: 2, explicacion: "Botón central rota; Shift + botón central desplaza; la rueda hace zoom (sección 4)." },
  { texto: "En Blender, el eje Z representa la altura.",
    opciones: ["Verdadero", "Falso"],
    correcta: 0, explicacion: "Blender usa Z como eje vertical; X es el ancho e Y la profundidad (sección 5)." },
  { texto: "¿Qué combinación abre el menú para agregar un objeto?",
    opciones: ["Ctrl + A", "Shift + A", "Alt + A"],
    correcta: 1, explicacion: "Shift + A abre el menú Add; Alt + A deselecciona (secciones 6 y 10)." },
  { texto: "¿Qué tecla se usa para escalar un objeto?",
    opciones: ["G", "R", "S"],
    correcta: 2, explicacion: "G mueve, R rota y S escala (sección 7)." },
  { texto: "La secuencia G, Z, 2, Enter rota el objeto 2 grados.",
    opciones: ["Verdadero", "Falso"],
    correcta: 1, explicacion: "G es mover: desplaza el objeto 2 m en el eje Z. Para rotar se usa R (sección 7)." },
  { texto: "¿Qué tecla cambia entre Modo Objeto y Modo Edición?",
    opciones: ["Tab", "Esc", "Barra espaciadora"],
    correcta: 0, explicacion: "Tab alterna entre Object Mode y Edit Mode (sección 8)." },
  { texto: "¿Cuántos vértices, aristas y caras tiene el cubo?",
    opciones: ["6 vértices, 12 aristas, 8 caras", "8 vértices, 12 aristas, 6 caras", "8 vértices, 6 aristas, 12 caras"],
    correcta: 1, explicacion: "El cubo tiene 8 vértices, 12 aristas y 6 caras (sección 9)." },
  { texto: "Shift + D sirve para duplicar el objeto seleccionado.",
    opciones: ["Verdadero", "Falso"],
    correcta: 0, explicacion: "Shift + D duplica y permite mover la copia de inmediato (secciones 10 y 11)." }
];

const cuestionario = $("#cuestionario");
const aviso = $("#aviso-cuestionario");
const resultado = $("#resultado");

function crearPreguntas() {
  $("#preguntas").innerHTML = PREGUNTAS.map((p, i) => `
    <fieldset class="pregunta">
      <legend>${i + 1}. ${p.texto}</legend>
      ${p.opciones.map((opcion, j) => `
        <label><input type="radio" name="p${i}" value="${j}"> <span>${opcion}</span></label>`).join("")}
      <p class="retro" hidden></p>
    </fieldset>`).join("");
}

function mensajeSegunNota(nota) {
  if (nota >= 9) return "Excelente. Dominas los fundamentos de Blender.";
  if (nota >= 7) return "Muy bien. Has comprendido los principales conceptos.";
  if (nota >= 5) return "Debes reforzar algunos contenidos.";
  return "Revisa los contenidos y vuelve a intentarlo.";
}

cuestionario.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const bloques = $$(".pregunta");
  const respuestas = PREGUNTAS.map((_, i) => cuestionario.querySelector(`input[name="p${i}"]:checked`));

  // 1) Validar que no falte ninguna respuesta
  const faltan = [];
  respuestas.forEach((respuesta, i) => {
    bloques[i].classList.toggle("pendiente", !respuesta);
    if (!respuesta) faltan.push(i + 1);
  });
  if (faltan.length) {
    aviso.textContent = `⚠️ Responde todas las preguntas antes de calificar. Falta: ${faltan.join(", ")}.`;
    aviso.hidden = false;
    bloques[faltan[0] - 1].scrollIntoView({ block: "center" });
    bloques[faltan[0] - 1].querySelector("input").focus({ preventScroll: true });
    return;
  }
  aviso.hidden = true;

  // 2) Corregir cada pregunta y mostrar retroalimentación
  let nota = 0;
  PREGUNTAS.forEach((p, i) => {
    const acierto = Number(respuestas[i].value) === p.correcta;
    if (acierto) nota++;
    bloques[i].classList.add(acierto ? "correcta" : "incorrecta");
    const retro = bloques[i].querySelector(".retro");
    retro.textContent = acierto
      ? "✔ Correcto."
      : `✘ Incorrecto. Respuesta correcta: ${p.opciones[p.correcta]}. ${p.explicacion}`;
    retro.hidden = false;
    bloques[i].querySelectorAll("input").forEach((input) => { input.disabled = true; });
  });
  $("#btn-calificar").disabled = true;

  // 3) Mostrar la calificación final (cada acierto vale 1 punto)
  resultado.innerHTML = `
    <p class="nota-final">${nota} / 10</p>
    <p><strong>${mensajeSegunNota(nota)}</strong></p>
    <p>Aciertos: ${nota} · Errores: ${10 - nota}.${nota < 10 ? " Revisa arriba la explicación de cada error." : ""}</p>`;
  resultado.hidden = false;
  resultado.scrollIntoView({ block: "center" });
  resultado.focus({ preventScroll: true });
});

// Quita la marca de "pendiente" al responder
cuestionario.addEventListener("change", (e) => e.target.closest(".pregunta").classList.remove("pendiente"));

$("#btn-reiniciar-evaluacion").addEventListener("click", () => {
  crearPreguntas();
  aviso.hidden = true;
  resultado.hidden = true;
  $("#btn-calificar").disabled = false;
  $("#evaluacion").scrollIntoView();
});

/* ---------- INICIO ---------- */
dibujarNavegacion();
dibujarEjes();
mostrarModo("objeto");
mostrarComponente("vertices");
dibujarMesa();
mostrarAtajos();
crearPreguntas();
actualizarSimulador();
actualizarProgreso();
