// Abre una ventana para que el entrenador inicie sesión a mano y guarda la
// sesión para la grabación. La contraseña nunca pasa por este script.
// La sesión queda en .auth/ (ignorada por git) y se borra al terminar el video.
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const BASE = process.env.DEMO_BASE ?? "http://localhost:3100";

const carpeta = fileURLToPath(new URL("./.auth/", import.meta.url));
mkdirSync(carpeta, { recursive: true });

// Se usa Microsoft Edge: el Chromium que descarga Playwright no puede abrir
// ventanas visibles en esta PC (Windows lo bloquea), solo grabar en segundo plano.
const navegador = await chromium.launch({ channel: "msedge", headless: false });
const contexto = await navegador.newContext({ viewport: { width: 900, height: 700 } });
const pagina = await contexto.newPage();
await pagina.goto(`${BASE}/ingresar`);

console.log("Esperando que inicies sesión en la ventana que se abrió…");
await pagina.waitForURL(/\/panel/, { timeout: 10 * 60_000 });

await contexto.storageState({ path: carpeta + "sesion.json" });
await navegador.close();
console.log("Sesión guardada.");
