// Da de baja a los alumnos de ejemplo ("Carla Gómez") que hayan quedado
// activos por una grabación interrumpida. No graba video.
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const BASE = process.env.DEMO_BASE ?? "http://localhost:3100";
const navegador = await chromium.launch();
const contexto = await navegador.newContext({
  storageState: fileURLToPath(new URL("./.auth/sesion.json", import.meta.url)),
});
const pagina = await contexto.newPage();

let bajas = 0;
for (let intento = 0; intento < 10; intento++) {
  await pagina.goto(`${BASE}/panel/alumnos`);
  await pagina.getByRole("heading", { name: "Alumnos" }).waitFor();
  const ejemplo = pagina.getByRole("link", { name: /Carla Gómez/ }).first();
  if ((await ejemplo.count()) === 0) break;
  await ejemplo.click();
  await pagina.getByRole("button", { name: "Dar de baja" }).click();
  await pagina.getByText("Está dado de baja").waitFor();
  bajas++;
}
await navegador.close();
console.log(`Alumnos de ejemplo dados de baja: ${bajas}`);
