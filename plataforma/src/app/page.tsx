import Link from "next/link";
import { HojaRutina } from "@/components/hoja-rutina";
import { TarjetasPlanes } from "@/components/tarjetas-planes";
import { clasesBoton } from "@/components/ui/boton";
import { MARCA } from "@/lib/marca";
import { DIAS_PRUEBA } from "@/lib/planes";

// Landing comercial. Todo lo que promete existe en el producto: no hay
// testimonios, cifras ni funciones inventadas.

const PROBLEMAS = [
  "Armás cada planilla a mano y la mandás como imagen por WhatsApp.",
  "Cuando cambiás una rutina, hay que rehacerla y reenviarla.",
  "No sabés quién entrenó esta semana hasta que le preguntás.",
  "Los kilos y el progreso de cada alumno quedan perdidos en chats.",
];

const FUNCIONES = [
  {
    titulo: "Rutinas como en tu planilla",
    texto:
      "Grupo muscular, ejercicio, series, repeticiones, descanso y notas. Con una biblioteca de 80 ejercicios y los tuyos propios.",
  },
  {
    titulo: "La hoja lista, con tu nombre",
    texto:
      "Cada rutina genera una hoja prolija con tu nombre y título, para descargar en PDF o imprimir.",
  },
  {
    titulo: "Un link para cada alumno",
    texto:
      "Tu alumno abre su rutina desde el celular. No instala nada y no tiene que crear cuenta ni contraseña.",
  },
  {
    titulo: "Registro en segundos",
    texto:
      "Cada ejercicio aparece con lo que hizo la última vez. Si repitió, guarda con un toque; si subió el peso, cambia un número.",
  },
  {
    titulo: "Sabés quién entrena",
    texto:
      "En la ficha de cada alumno ves sus últimos entrenamientos y cómo se sintió.",
  },
  {
    titulo: "Plantillas reutilizables",
    texto:
      "Armá una rutina una vez y asignala a varios alumnos. Cada copia se ajusta sin tocar la original.",
  },
];

const PASOS = [
  ["Cargá tus alumnos", "Nombre, objetivo y WhatsApp. Lleva un minuto por alumno."],
  ["Armá la rutina", "Desde cero o copiando una plantilla, día por día."],
  ["Enviá el link", "Por WhatsApp, con un mensaje ya escrito. Tu alumno entrena y registra."],
] as const;

const PREGUNTAS = [
  [
    "¿Mis alumnos tienen que pagar o instalar algo?",
    "No. El alumno entra con el link que le mandás, desde el navegador de su celular. No paga, no instala una app y no crea una cuenta.",
  ],
  [
    `¿Qué pasa cuando terminan los ${DIAS_PRUEBA} días de prueba?`,
    "Tu acceso al panel se pausa hasta que actives un plan. Tus alumnos, rutinas y registros quedan guardados y seguís donde estabas.",
  ],
  [
    "¿Hay permanencia o débito automático?",
    "No. Pagás el período que elijas, uno o tres meses. Si no renovás, no se te cobra nada.",
  ],
  [
    "¿Tengo que pedir una tarjeta para probar?",
    "No. Para la prueba solo hacen falta tu nombre, un email y una contraseña.",
  ],
] as const;

const fila = (
  grupo: string,
  ejercicio: string,
  series: number | null,
  repeticiones: string,
  descanso_seg: number | null,
  notas: string,
) => ({ grupo, ejercicio, series, repeticiones, descanso_seg, notas });

function Seccion({
  id,
  titulo,
  bajada,
  children,
}: {
  id?: string;
  titulo: string;
  bajada?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="mx-auto w-full max-w-5xl scroll-mt-20 px-4 py-14 sm:px-6">
      <h2 className="font-display text-3xl font-extrabold tracking-tight">{titulo}</h2>
      {bajada && <p className="mt-2 max-w-2xl text-texto-suave">{bajada}</p>}
      <div className="mt-8">{children}</div>
    </section>
  );
}

export default function PaginaInicio() {
  const probar = `Probar ${DIAS_PRUEBA} días gratis`;

  return (
    <>
      <header className="sticky top-0 z-10 border-b border-borde bg-fondo/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <span className="font-display text-xl font-extrabold">{MARCA.nombre}</span>
          <nav className="flex items-center gap-1">
            <a
              href="#precios"
              className="hidden rounded-md px-3 py-2 text-sm font-semibold text-texto-suave hover:text-texto sm:block"
            >
              Precios
            </a>
            <Link href="/ingresar" className={clasesBoton("fantasma", "chico")}>
              Ingresar
            </Link>
            <Link href="/registro" className={clasesBoton("primario", "chico")}>
              Probar gratis
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto w-full max-w-5xl px-4 pt-16 pb-10 sm:px-6 sm:pt-24">
          <p className="text-sm font-semibold text-primario">Para entrenadores personales</p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
            Tus rutinas y tus alumnos, sin planillas a mano
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-texto-suave">
            Armá la rutina una vez. {MARCA.nombre} genera la hoja con tu nombre, le da un
            link a cada alumno y te muestra quién entrenó.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/registro" className={clasesBoton("primario", "grande")}>
              {probar}
            </Link>
            <p className="text-sm text-texto-tenue">Sin tarjeta. Tus alumnos no pagan.</p>
          </div>
        </section>

        <section
          aria-label="Ejemplo de hoja de rutina"
          className="mx-auto w-full max-w-5xl px-4 pb-6 sm:px-6"
        >
          <p className="mb-3 text-sm text-texto-tenue">
            Así queda la hoja que recibe tu alumno (ejemplo):
          </p>
          <HojaRutina
            entrenador={{
              nombre: "Tu nombre",
              titulo: "Profesor de Educación Física y Entrenador Personal",
            }}
            rutina={{ nombre: "Planificación de tres días", descripcion: null }}
            alumno={null}
            dias={[
              {
                nombre: "Día 1: enfoque core - glúteos - espalda",
                filas: [
                  fila("Movilidad", "Movilidad articular", null, "", null, ""),
                  fila("Core", "Plancha", 3, '45"', 30, ""),
                  fila("Glúteos", "Elevación de cadera a una pierna", 3, "8 por lado", 30, "10 kg"),
                  fila("Piernas", "Sentadilla búlgara", 3, "8 por lado", 90, "Superserie"),
                  fila("Espalda", "Polea para espalda", 3, "10", 90, "12 kg"),
                ],
              },
            ]}
          />
        </section>

        <Seccion titulo="Si hoy trabajás así, esto es para vos">
          <ul className="grid gap-3 sm:grid-cols-2">
            {PROBLEMAS.map((problema) => (
              <li
                key={problema}
                className="rounded-lg border border-borde bg-superficie p-4 text-texto-suave"
              >
                {problema}
              </li>
            ))}
          </ul>
        </Seccion>

        <Seccion
          titulo="Qué hace por vos"
          bajada="Armado a partir de la planilla real que un entrenador usa con sus alumnos."
        >
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FUNCIONES.map(({ titulo, texto }) => (
              <li key={titulo} className="rounded-lg border border-borde bg-superficie p-5">
                <h3 className="font-semibold">{titulo}</h3>
                <p className="mt-2 text-sm text-texto-suave">{texto}</p>
              </li>
            ))}
          </ul>
        </Seccion>

        <Seccion titulo="Empezás en tres pasos">
          <ol className="grid gap-4 sm:grid-cols-3">
            {PASOS.map(([titulo, texto], indice) => (
              <li key={titulo} className="rounded-lg border border-borde bg-superficie p-5">
                <span className="font-display text-3xl font-extrabold text-primario">
                  {indice + 1}
                </span>
                <h3 className="mt-2 font-semibold">{titulo}</h3>
                <p className="mt-1 text-sm text-texto-suave">{texto}</p>
              </li>
            ))}
          </ol>
        </Seccion>

        <Seccion
          id="precios"
          titulo="Precios"
          bajada={`Un solo plan con todo incluido y alumnos ilimitados. Primero lo probás ${DIAS_PRUEBA} días gratis; después elegís cómo pagar.`}
        >
          <TarjetasPlanes
            pie={() => (
              <Link href="/registro" className={`w-full ${clasesBoton("secundario")}`}>
                Empezar con la prueba gratis
              </Link>
            )}
          />
          <p className="mt-4 text-sm text-texto-tenue">
            Precios en pesos argentinos. Sin permanencia ni débito automático.
          </p>
        </Seccion>

        <Seccion titulo="Preguntas frecuentes">
          <div className="max-w-3xl divide-y divide-borde border-y border-borde">
            {PREGUNTAS.map(([pregunta, respuesta]) => (
              <details key={pregunta} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {pregunta}
                  <span
                    aria-hidden
                    className="text-xl text-primario transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 text-texto-suave">{respuesta}</p>
              </details>
            ))}
          </div>
        </Seccion>

        <section className="mx-auto w-full max-w-5xl px-4 pb-20 sm:px-6">
          <div className="rounded-lg border border-borde bg-superficie p-8 text-center">
            <h2 className="font-display text-3xl font-extrabold tracking-tight">
              Probalo con tus alumnos esta semana
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-texto-suave">
              Cargá un alumno, armá su rutina y mandale el link. Si no te sirve, no pagás
              nada.
            </p>
            <Link href="/registro" className={`mt-6 ${clasesBoton("primario", "grande")}`}>
              {probar}
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-borde">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-texto-tenue sm:px-6">
          <span>© {MARCA.nombre}</span>
          <Link href="/ingresar" className="hover:text-texto">
            Ingresar
          </Link>
        </div>
      </footer>
    </>
  );
}
