import Link from "next/link";
import { Suspense } from "react";
import { clasesBoton } from "@/components/ui/boton";
import { Tarjeta } from "@/components/ui/tarjeta";
import { enlaceWhatsApp, formatearFecha } from "@/lib/alumnos";
import { cargarPortal } from "@/lib/portal";
import { CargandoPortal, PortalNoDisponible } from "./estados";

async function Contenido({ params, searchParams }: PageProps<"/a/[token]">) {
  const { token } = await params;
  const { ok } = await searchParams;

  const datos = await cargarPortal(token);
  if (datos === null) return <PortalNoDisponible motivo="invalido" />;
  if (datos === "error") return <PortalNoDisponible motivo="error" />;

  const { alumno, entrenador, rutina, recientes, ultimos_7_dias } = datos;
  const whatsapp = enlaceWhatsApp(entrenador.telefono);

  return (
    <>
      <h1 className="text-2xl font-bold">Hola, {alumno.nombre}</h1>

      {ok === "1" && (
        <p role="status" className="mt-4 rounded-md bg-exito-suave p-3 font-medium text-exito">
          ¡Entrenamiento registrado! Tu entrenador ya lo puede ver.
        </p>
      )}

      {alumno.objetivo && (
        <p className="mt-2 text-texto-suave">
          <span className="text-texto-tenue">Tu objetivo:</span> {alumno.objetivo}
        </p>
      )}

      <section className="mt-6">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold">
            {rutina ? rutina.nombre : "Tu rutina"}
          </h2>
          {rutina && rutina.dias.length > 0 && (
            <Link
              href={`/a/${token}/hoja`}
              className="shrink-0 text-sm text-texto-suave underline underline-offset-4"
            >
              Ver completa
            </Link>
          )}
        </div>

        {!rutina || rutina.dias.length === 0 ? (
          <Tarjeta className="mt-3">
            <p className="font-medium">Todavía no tenés una rutina cargada.</p>
            <p className="mt-1 text-sm text-texto-suave">
              Tu entrenador la está preparando. Cuando esté lista la vas a ver acá.
            </p>
          </Tarjeta>
        ) : (
          <ul className="mt-3 space-y-3">
            {rutina.dias.map((dia, indice) => (
              <li key={dia.id}>
                <Tarjeta className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{dia.nombre || `Día ${indice + 1}`}</p>
                    <p className="text-sm text-texto-suave">
                      {dia.ejercicios.length}{" "}
                      {dia.ejercicios.length === 1 ? "ejercicio" : "ejercicios"}
                      {dia.ultima_vez && ` · última vez: ${formatearFecha(dia.ultima_vez)}`}
                    </p>
                  </div>
                  {dia.ejercicios.length > 0 && (
                    <Link
                      href={`/a/${token}/dia/${dia.id}`}
                      className={`shrink-0 ${clasesBoton()}`}
                    >
                      Entrenar
                    </Link>
                  )}
                </Tarjeta>
              </li>
            ))}
          </ul>
        )}

        {rutina?.descripcion && (
          <p className="mt-3 text-sm whitespace-pre-line text-texto-suave">
            {rutina.descripcion}
          </p>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Tu actividad</h2>
        <p className="mt-1 text-texto-suave">
          {ultimos_7_dias === 0
            ? "Todavía no registraste entrenamientos esta semana."
            : `${ultimos_7_dias} ${ultimos_7_dias === 1 ? "entrenamiento" : "entrenamientos"} en los últimos 7 días.`}
        </p>
        {recientes.length > 0 && (
          <ul className="mt-3 divide-y divide-borde overflow-hidden rounded-lg border border-borde bg-superficie">
            {recientes.map((registro, indice) => (
              <li key={indice} className="flex justify-between gap-3 px-4 py-3">
                <span className="min-w-0 truncate">{registro.dia ?? "Entrenamiento"}</span>
                <span className="shrink-0 text-sm text-texto-suave">
                  {formatearFecha(registro.fecha)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8 border-t border-borde pt-5">
        <p className="text-sm text-texto-tenue">Tu entrenador</p>
        <p className="font-semibold">{entrenador.nombre}</p>
        {entrenador.titulo && <p className="text-sm text-texto-suave">{entrenador.titulo}</p>}
        {whatsapp && (
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className={`mt-3 ${clasesBoton("secundario")}`}
          >
            Escribirle por WhatsApp
          </a>
        )}
      </section>
    </>
  );
}

export default function PaginaPortal(props: Parameters<typeof Contenido>[0]) {
  return (
    <Suspense fallback={<CargandoPortal />}>
      <Contenido {...props} />
    </Suspense>
  );
}
