// Monta el video final: une las grabaciones y pone cada voz al comienzo de
// su escena.   node armar.mjs horizontal | vertical
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ffmpeg from "ffmpeg-static";

const formato = process.argv[2] === "vertical" ? "vertical" : "horizontal";
const ruta = (relativa) => fileURLToPath(new URL(relativa, import.meta.url));
const dir = ruta(`./salida/${formato}/`);
const { videos } = JSON.parse(readFileSync(`${dir}marcas.json`, "utf8"));
const seg = (ms) => (ms / 1000).toFixed(3);

const entradas = [];
const filtros = [];
const comienzos = []; // { id, ms } en la línea de tiempo del video final
let duracionTotal;

if (formato === "horizontal") {
  const e = videos.escritorio;
  const [escena6] = videos.celular.marcas;
  const largoCelular = escena6.fin - escena6.inicio;
  entradas.push("-i", `${dir}escritorio.webm`, "-i", `${dir}celular.webm`);

  // En la grabación de escritorio, la escena de la hoja quedó mostrando solo la
  // pantalla de carga. Si existe la grabación vertical, se toma de ahí esa
  // escena (dura lo mismo) y se muestra en formato celular.
  const hojaE = e.marcas.find((m) => m.id === "04-hoja");
  let hojaV = null;
  try {
    const vertical = JSON.parse(readFileSync(ruta("./salida/vertical/marcas.json"), "utf8"));
    hojaV = vertical.videos.vertical.marcas.find((m) => m.id === "04-hoja");
  } catch {
    // Sin grabación vertical: se usa la escena de escritorio tal como salió.
  }
  const enCelular = (ancho, alto) =>
    `crop=${ancho}:${alto}:0:0,scale=-2:690:flags=lanczos,` +
    `pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=0x1c1c1c,setsar=1`;
  const escritorio = (desde, hasta, salida) =>
    `[0:v]trim=${seg(desde)}:${seg(hasta)},setpts=PTS-STARTPTS,fps=30,scale=1280:720,setsar=1[${salida}]`;

  if (hojaV) {
    entradas.push("-i", ruta("./salida/vertical/vertical.webm"));
    const largo = hojaE.fin - hojaE.inicio;
    filtros.push(
      escritorio(0, hojaE.inicio, "a1"),
      `[2:v]trim=${seg(hojaV.inicio)}:${seg(hojaV.inicio + largo)},setpts=PTS-STARTPTS,fps=30,${enCelular(432, 768)}[h]`,
      escritorio(hojaE.fin, e.corteDesde, "a2"),
    );
  } else {
    filtros.push(escritorio(0, e.corteDesde, "a1"));
  }
  // Las grabaciones de celular ocupan solo la esquina superior izquierda del cuadro.
  filtros.push(
    `[1:v]trim=${seg(escena6.inicio)}:${seg(escena6.fin)},setpts=PTS-STARTPTS,fps=30,${enCelular(390, 780)}[c]`,
    escritorio(e.corteHasta, e.fin, "b"),
    hojaV ? "[a1][h][a2][c][b]concat=n=5:v=1:a=0[v]" : "[a1][c][b]concat=n=3:v=1:a=0[v]",
  );

  for (const m of e.marcas) {
    const despuesDelCorte = m.inicio >= e.corteHasta;
    comienzos.push({
      id: m.id,
      ms: despuesDelCorte ? e.corteDesde + largoCelular + (m.inicio - e.corteHasta) : m.inicio,
    });
  }
  comienzos.push({ id: escena6.id, ms: e.corteDesde });
  duracionTotal = e.corteDesde + largoCelular + (e.fin - e.corteHasta);
} else {
  const v = videos.vertical;
  entradas.push("-i", `${dir}vertical.webm`);
  // Igual que el celular: el contenido está en la esquina superior izquierda.
  filtros.push(
    `[0:v]trim=0:${seg(v.fin)},setpts=PTS-STARTPTS,fps=30,crop=432:768:0:0,` +
      `scale=1080:1920:flags=lanczos,setsar=1[v]`,
  );
  for (const m of v.marcas) comienzos.push({ id: m.id, ms: m.inicio });
  duracionTotal = v.fin;
}

// Cada voz entra un instante después de que empieza su escena.
const primeraVoz = entradas.length / 2;
comienzos.sort((x, y) => x.ms - y.ms);
comienzos.forEach(({ id, ms }, i) => {
  entradas.push("-i", ruta(`./salida/voz/${id}.wav`));
  const retraso = Math.round(ms + 350);
  filtros.push(`[${primeraVoz + i}:a]aresample=48000,adelay=${retraso}:all=1[s${i}]`);
});
filtros.push(
  `${comienzos.map((_, i) => `[s${i}]`).join("")}amix=inputs=${comienzos.length}:normalize=0,` +
    `apad,atrim=0:${seg(duracionTotal)}[voz]`,
);

const destino = ruta(`./salida/demo-${formato}.mp4`);
execFileSync(ffmpeg, [
  "-y", "-loglevel", "error", ...entradas,
  "-filter_complex", filtros.join(";"),
  "-map", "[v]", "-map", "[voz]",
  "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
  "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart",
  destino,
], { stdio: "inherit" });

console.log(`${destino}  (${seg(duracionTotal)} s)`);
for (const { id, ms } of comienzos) console.log(`  ${seg(ms).padStart(7)} s  ${id}`);
