// Graba el recorrido de la app para el video demo.
//   node grabar.mjs horizontal   → panel en escritorio + alumno en celular
//   node grabar.mjs vertical     → todo en pantalla de celular
// Cada escena dura al menos lo que dura su voz (salida/voz/*.wav). Al final
// borra la rutina de ejemplo y da de baja al alumno de ejemplo.
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const BASE = process.env.DEMO_BASE ?? "http://localhost:3100";
const NOMBRE_PRODUCTO = "Plataforma"; // provisorio, igual que en la app
const formato = process.argv[2] === "vertical" ? "vertical" : "horizontal";

const ruta = (relativa) => fileURLToPath(new URL(relativa, import.meta.url));
const salida = ruta(`./salida/${formato}/`);
rmSync(salida, { recursive: true, force: true });
mkdirSync(salida, { recursive: true });

// Duración de cada voz, leída del encabezado del WAV.
const escenas = JSON.parse(readFileSync(ruta("./escenas.json"), "utf8"));
const duracion = {};
for (const { id } of escenas) {
  const wav = readFileSync(ruta(`./salida/voz/${id}.wav`));
  const bytesPorSegundo = wav.readUInt32LE(28);
  const inicioDatos = wav.indexOf("data") + 8;
  duracion[id] = ((wav.length - inicioDatos) / bytesPorSegundo) * 1000;
}

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

// Un cursor visible: las grabaciones de Playwright no muestran el mouse.
const CURSOR = `
  window.addEventListener("DOMContentLoaded", () => {
    const c = document.createElement("div");
    c.style.cssText = "position:fixed;z-index:99999;width:22px;height:22px;margin:-11px 0 0 -11px;" +
      "border-radius:50%;background:rgba(244,196,48,.55);border:2px solid #fff;pointer-events:none;" +
      "transition:transform .12s;left:-50px;top:-50px";
    document.body.appendChild(c);
    addEventListener("mousemove", (e) => { c.style.left = e.clientX + "px"; c.style.top = e.clientY + "px"; }, true);
    addEventListener("mousedown", () => { c.style.transform = "scale(.6)"; }, true);
    addEventListener("mouseup", () => { c.style.transform = ""; }, true);
  });
`;

/** Acciones "humanas" sobre una página: mover el cursor, tocar, escribir. */
function manos(pagina) {
  async function apuntar(elemento) {
    await elemento.scrollIntoViewIfNeeded();
    const caja = await elemento.boundingBox();
    if (caja) {
      await pagina.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2, { steps: 18 });
      await pausa(180);
    }
  }
  return {
    apuntar,
    async tocar(elemento) {
      await apuntar(elemento);
      await elemento.click();
      await pausa(350);
    },
    async escribir(elemento, texto) {
      await apuntar(elemento);
      await elemento.click();
      await elemento.fill("");
      await elemento.pressSequentially(texto, { delay: 38 });
      await pausa(250);
    },
    async elegir(elemento, etiqueta) {
      await apuntar(elemento);
      await elemento.selectOption({ label: etiqueta });
      await pausa(450);
    },
    async desplazar(pixeles, pasos = 24) {
      for (let i = 0; i < pasos; i++) {
        await pagina.mouse.wheel(0, pixeles / pasos);
        await pausa(40);
      }
    },
  };
}

/** Cronómetro de una grabación: registra cuándo empieza y termina cada escena. */
function cronometro() {
  const inicio = Date.now();
  const marcas = [];
  return {
    marcas,
    ahora: () => Date.now() - inicio,
    async escena(id, accion) {
      const t0 = Date.now() - inicio;
      await accion();
      const minimo = duracion[id] + 600;
      const transcurrido = Date.now() - inicio - t0;
      if (transcurrido < minimo) await pausa(minimo - transcurrido);
      marcas.push({ id, inicio: t0, fin: Date.now() - inicio });
      console.log(`  ${id}: ${((Date.now() - inicio - t0) / 1000).toFixed(1)} s (voz ${(duracion[id] / 1000).toFixed(1)} s)`);
    },
  };
}

const navegador = await chromium.launch();
const TAMANOS = {
  escritorio: { viewport: { width: 1280, height: 720 }, video: { width: 1280, height: 720 }, escala: 1 },
  celular: { viewport: { width: 390, height: 780 }, video: { width: 780, height: 1560 }, escala: 2 },
  vertical: { viewport: { width: 432, height: 768 }, video: { width: 1080, height: 1920 }, escala: 2.5 },
};

async function abrir(tipo, carpeta, conSesion) {
  const t = TAMANOS[tipo];
  const contexto = await navegador.newContext({
    viewport: t.viewport,
    deviceScaleFactor: t.escala,
    isMobile: tipo !== "escritorio",
    hasTouch: false,
    locale: "es-AR",
    timezoneId: "America/Argentina/Buenos_Aires",
    storageState: conSesion ? ruta("./.auth/sesion.json") : undefined,
    recordVideo: { dir: salida + carpeta, size: t.video },
  });
  await contexto.addInitScript(CURSOR);
  const pagina = await contexto.newPage();
  pagina.setDefaultTimeout(20_000);
  return { contexto, pagina, reloj: cronometro(), m: manos(pagina) };
}

/** Cierra el contexto y deja el video con un nombre fijo. */
async function cerrar({ contexto }, carpeta, nombre) {
  await contexto.close();
  const [archivo] = readdirSync(salida + carpeta);
  renameSync(`${salida}${carpeta}/${archivo}`, `${salida}${nombre}.webm`);
  rmSync(salida + carpeta, { recursive: true, force: true });
}

const UUID = "[0-9a-f-]{36}";
const estado = {}; // urls y link que se van obteniendo

// ---------- Escenas del entrenador -----------------------------------------

async function inicio({ pagina, m }) {
  await pagina.goto(BASE);
  await pausa(1800);
  await m.apuntar(pagina.getByRole("link", { name: /Probar \d+ días gratis/ }).first());
  await pausa(900);
  await m.desplazar(430);
}

async function alumno({ pagina, m }) {
  await pagina.goto(`${BASE}/panel/alumnos/nuevo`);
  await pagina.getByRole("heading", { name: "Nuevo alumno" }).waitFor();
  await m.escribir(pagina.getByLabel("Nombre", { exact: true }), "Carla");
  await m.escribir(pagina.getByLabel("Apellido", { exact: true }), "Gómez");
  await m.escribir(pagina.getByLabel("Teléfono (WhatsApp)"), "+54 9 11 5555 0100");
  await m.escribir(pagina.getByLabel("Objetivo", { exact: true }), "Bajar 5 kg y ganar fuerza");
  await m.tocar(pagina.getByRole("button", { name: "Guardar alumno" }));
  await pagina.waitForURL(new RegExp(`/panel/alumnos/${UUID}$`));
  estado.alumnoUrl = pagina.url();
  await pagina.getByRole("heading", { name: "Carla Gómez" }).waitFor();
  await pausa(700);
}

async function rutina({ pagina, m }) {
  await m.tocar(pagina.getByRole("link", { name: "Asignar rutina" }));
  await m.escribir(pagina.getByLabel("Nombre de la rutina"), "Planificación de tres días");
  await m.tocar(pagina.getByRole("button", { name: "Crear y editar" }));
  await pagina.waitForURL(new RegExp(`/panel/rutinas/${UUID}$`));
  estado.rutinaUrl = pagina.url();

  await m.tocar(pagina.getByRole("button", { name: "+ Agregar día" }));
  await m.escribir(pagina.getByLabel("Nombre del día 1"), "Día 1: core y glúteos");

  const agregar = pagina.getByRole("button", { name: "+ Agregar ejercicio" });
  // Cada fila del editor: dos selectores (grupo, ejercicio) y cuatro campos
  // (series, repeticiones, descanso, notas), en ese orden.
  const ORDEN = { "Grupo muscular": ["select", 0], "Ejercicio": ["select", 1], "Series": ["input", 0],
    "Repeticiones": ["input", 1], "Descanso (seg)": ["input", 2], "Notas / obs.": ["input", 3] };
  const campo = (etiqueta, fila) => {
    const [tipo, posicion] = ORDEN[etiqueta];
    return pagina.locator("section ol > li").nth(fila).locator(tipo).nth(posicion);
  };

  // Fila 1: se completa entera.
  await m.tocar(agregar);
  await m.elegir(campo("Grupo muscular", 0), "Core");
  await m.elegir(campo("Ejercicio", 0), "Plancha");
  await m.escribir(campo("Repeticiones", 0), '45"');
  await m.escribir(campo("Descanso (seg)", 0), "30");

  // Fila 2: hereda grupo y valores; solo se elige el ejercicio.
  await m.tocar(agregar);
  await pausa(500);
  await m.elegir(campo("Ejercicio", 1), "Plancha lateral");

  // Fila 3: otro grupo.
  await m.tocar(agregar);
  await m.elegir(campo("Grupo muscular", 2), "Glúteos");
  await m.elegir(campo("Ejercicio", 2), "Hip thrust");
  await m.escribir(campo("Repeticiones", 2), "10");
  await m.escribir(campo("Descanso (seg)", 2), "90");
  await m.escribir(campo("Notas / obs.", 2), "20 kg");

  await m.tocar(pagina.getByRole("button", { name: "Guardar", exact: true }));
  await pagina.getByText("Rutina guardada.").waitFor();
  await pausa(600);
}

async function hoja({ pagina, m }) {
  await m.tocar(pagina.getByRole("link", { name: "Ver hoja para el alumno" }));
  await pagina.waitForURL(/\/hoja$/);
  await pagina.getByRole("heading", { name: "Planificación de tres días" }).waitFor();
  await pausa(1500);
  await m.desplazar(260);
}

async function link({ pagina, m }) {
  await pagina.goto(estado.alumnoUrl);
  const acceso = pagina.getByLabel("Link del alumno");
  await acceso.waitFor();
  estado.link = await acceso.inputValue();
  await pagina.getByRole("heading", { name: "Acceso del alumno" }).scrollIntoViewIfNeeded();
  await m.desplazar(140);
  await m.apuntar(pagina.getByRole("button", { name: "Copiar link" }));
  await pausa(900);
  await m.apuntar(pagina.getByRole("link", { name: "Enviar por WhatsApp" }));
  await pausa(900);
}

async function seguimiento({ pagina, m }) {
  await pagina.goto(estado.alumnoUrl);
  const titulo = pagina.getByRole("heading", { name: "Últimos entrenamientos" });
  await titulo.waitFor();
  await titulo.scrollIntoViewIfNeeded();
  await m.desplazar(120);
  await m.apuntar(pagina.getByText("Bien, me costó la última serie"));
}

async function precios({ pagina, m }) {
  await pagina.goto(`${BASE}/#precios`);
  await pagina.getByRole("heading", { name: "Precios" }).waitFor();
  await pausa(900);
  await m.apuntar(pagina.getByRole("heading", { name: "Trimestral" }));
}

async function cierre({ pagina }) {
  await pagina.setContent(`
    <body style="margin:0;height:100vh;display:flex;flex-direction:column;align-items:center;
      justify-content:center;background:#0a0a0a;color:#f2f2f2;font-family:'Segoe UI',sans-serif;text-align:center">
      <div style="font-size:11vmin;font-weight:800;letter-spacing:-.02em">${NOMBRE_PRODUCTO}</div>
      <div style="width:14vmin;height:.9vmin;background:#ef233c;margin:3vmin 0"></div>
      <div style="font-size:4.4vmin;color:#a8a8a8;padding:0 8vmin">Menos planillas, más tiempo para entrenar.</div>
      <div style="font-size:3.4vmin;color:#f2f2f2;margin-top:5vmin">14 días de prueba gratis</div>
    </body>`);
}

// ---------- Escena del alumno ----------------------------------------------

async function celular({ pagina, m }) {
  await pagina.goto(estado.link);
  await pagina.getByRole("heading", { name: "Hola, Carla" }).waitFor();
  await pausa(1300);
  await m.tocar(pagina.getByRole("link", { name: "Entrenar" }).first());
  await pagina.getByRole("button", { name: "Guardar entrenamiento" }).waitFor();
  await pausa(600);
  await m.escribir(pagina.getByLabel("Hip thrust, serie 1, kilos"), "20");
  await m.escribir(pagina.getByLabel("Hip thrust, serie 2, kilos"), "20");
  await m.escribir(pagina.getByLabel("Hip thrust, serie 3, kilos"), "22,5");
  await m.escribir(pagina.getByLabel(/Cómo te sentiste/), "Bien, me costó la última serie");
  await m.tocar(pagina.getByRole("button", { name: "Guardar entrenamiento" }));
  await pagina.waitForURL(/ok=1/);
  await pausa(1500);
  // La segunda vez, el registro ya viene cargado.
  await m.tocar(pagina.getByRole("link", { name: "Entrenar" }).first());
  await m.apuntar(pagina.getByLabel("Hip thrust, serie 1, kilos"));
  await pausa(900);
}

// ---------- Limpieza de los datos de ejemplo --------------------------------

async function limpiar({ pagina }) {
  if (estado.rutinaUrl) {
    await pagina.goto(estado.rutinaUrl);
    await pagina.getByRole("button", { name: "Eliminar rutina" }).click();
    await pagina.getByRole("button", { name: "Sí, eliminar para siempre" }).click();
    await pagina.waitForURL(/\/panel\/rutinas$/);
  }
  await pagina.goto(estado.alumnoUrl);
  await pagina.getByRole("button", { name: "Dar de baja" }).click();
  await pagina.getByText("Está dado de baja").waitFor();
}

// ---------- Recorrido --------------------------------------------------------

const resultado = { formato, videos: {} };
let principal;
try {
  if (formato === "horizontal") {
    principal = await abrir("escritorio", "tmp-escritorio", true);
    const e = principal;
    await e.reloj.escena("01-inicio", () => inicio(e));
    await e.reloj.escena("02-alumno", () => alumno(e));
    await e.reloj.escena("03-rutina", () => rutina(e));
    await e.reloj.escena("04-hoja", () => hoja(e));
    await e.reloj.escena("05-link", () => link(e));

    // El alumno, en un celular aparte. El escritorio queda en pausa y ese
    // tramo se recorta en el montaje.
    const corteDesde = e.reloj.ahora();
    const c = await abrir("celular", "tmp-celular", false);
    await c.reloj.escena("06-celular", () => celular(c));
    await cerrar(c, "tmp-celular", "celular");
    resultado.videos.celular = { marcas: c.reloj.marcas };
    const corteHasta = e.reloj.ahora();

    await e.reloj.escena("07-seguimiento", () => seguimiento(e));
    await e.reloj.escena("08-precios", () => precios(e));
    await e.reloj.escena("09-cierre", () => cierre(e));
    resultado.videos.escritorio = {
      marcas: e.reloj.marcas, corteDesde, corteHasta, fin: e.reloj.ahora(),
    };
  } else {
    principal = await abrir("vertical", "tmp-vertical", true);
    const v = principal;
    await v.reloj.escena("01-inicio", () => inicio(v));
    await v.reloj.escena("02-alumno", () => alumno(v));
    await v.reloj.escena("03-rutina", () => rutina(v));
    await v.reloj.escena("04-hoja", () => hoja(v));
    await v.reloj.escena("05-link", () => link(v));
    await v.reloj.escena("06-celular", () => celular(v));
    await v.reloj.escena("07-seguimiento", () => seguimiento(v));
    await v.reloj.escena("08-precios", () => precios(v));
    await v.reloj.escena("09-cierre", () => cierre(v));
    resultado.videos.vertical = { marcas: v.reloj.marcas, fin: v.reloj.ahora() };
  }
} finally {
  // Pase lo que pase, se intenta no dejar datos de ejemplo en la cuenta.
  if (principal && estado.alumnoUrl) {
    await limpiar(principal).catch((error) =>
      console.error("No se pudieron borrar los datos de ejemplo:", error.message));
  }
  if (principal) {
    await cerrar(principal, formato === "horizontal" ? "tmp-escritorio" : "tmp-vertical",
      formato === "horizontal" ? "escritorio" : "vertical");
  }
  await navegador.close();
}

writeFileSync(`${salida}marcas.json`, JSON.stringify({ ...resultado, duracion }, null, 2));
console.log("Grabación terminada:", salida);
