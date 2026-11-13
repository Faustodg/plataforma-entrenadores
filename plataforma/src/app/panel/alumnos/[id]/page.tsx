import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Boton, clasesBoton } from "@/components/ui/boton";
import { Etiqueta, Tarjeta } from "@/components/ui/tarjeta";
import {
  COLUMNAS_ALUMNO,
  ETIQUETA_ESTADO,
  edad,
  enlaceWhatsApp,
  esUuid,
  formatearFecha,
  nombreCompleto,
  type Alumno,
} from "@/lib/alumnos";
import { requerirEntrenador } from "@/lib/sesion";
import { cambiarEstado } from "../acciones";
import { Suspense } from "react";
import CargandoPanel from "@/app/panel/loading";

export const metadata: Metadata = { title: "Alumno" };

function Dato({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-texto-suave">{titulo}</dt>
      <dd className="mt-0.5 break-words">{children}</dd>
    </div>
  );
}

async function Contenido({ params }: PageProps<"/panel/alumnos/[id]">) {
  const { supabase } = await requerirEntrenador();
  const { id } = await params;
  if (!esUuid(id)) notFound();

  const { data } = await supabase
    .from("alumnos")
    .select(COLUMNAS_ALUMNO)
    .eq("id", id)
    .maybeSingle();
  // Si el alumno no existe o es de otro entrenador, RLS no devuelve nada.
  if (!data) notFound();
  const alumno = data as Alumno;

  const rutinas = await supabase
    .from("rutinas")
    .select("id, nombre, estado, fecha_inicio")
    .eq("alumno_id", id)
    .order("creado_en", { ascending: false });
  const activa = rutinas.data?.find((r) => r.estado === "activa");
  const anteriores = rutinas.data?.filter((r) => r.estado === "archivada") ?? [];

  const whatsapp = enlaceWhatsApp(alumno.telefono);
  const { texto, tono } = ETIQUETA_ESTADO[alumno.estado];

  return (
    <>
      <Link href="/panel/alumnos" className="text-sm text-texto-suave hover:text-texto">
        ← Alumnos
      </Link>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{nombreCompleto(alumno)}</h1>
        <Etiqueta tono={tono}>{texto}</Etiqueta>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        {whatsapp && (
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className={clasesBoton("primario")}
          >
            Escribir por WhatsApp
          </a>
        )}
        <Link
          href={`/panel/alumnos/${alumno.id}/editar`}
          className={clasesBoton("secundario")}
        >
          Editar datos
        </Link>
      </div>

      <Tarjeta className="mt-6">
        <h2 className="text-sm font-semibold text-texto-suave">Rutina actual</h2>
        {rutinas.error ? (
          <p role="alert" className="mt-1 text-error">
            No pudimos cargar las rutinas. Probá recargar la página.
          </p>
        ) : activa ? (
          <Link
            href={`/panel/rutinas/${activa.id}`}
            className="mt-1 block font-medium underline-offset-4 hover:underline"
          >
            {activa.nombre}
            {activa.fecha_inicio && (
              <span className="ml-2 text-sm font-normal text-texto-tenue">
                desde el {formatearFecha(activa.fecha_inicio)}
              </span>
            )}
          </Link>
        ) : (
          <p className="mt-1 text-texto-tenue">Todavía no tiene una rutina asignada.</p>
        )}
        {!rutinas.error && (
          <Link
            href={`/panel/rutinas/nueva?alumno=${alumno.id}`}
            className={`mt-4 ${clasesBoton("secundario", "chico")}`}
          >
            {activa ? "Cambiar de rutina" : "Asignar rutina"}
          </Link>
        )}
        {anteriores.length > 0 && (
          <div className="mt-5 border-t border-borde pt-4">
            <h3 className="text-sm text-texto-suave">Rutinas anteriores</h3>
            <ul className="mt-1">
              {anteriores.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/panel/rutinas/${r.id}`}
                    className="flex min-h-9 items-center underline-offset-4 hover:underline"
                  >
                    {r.nombre}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Tarjeta>

      <Tarjeta className="mt-3">
        <h2 className="text-sm font-semibold text-texto-suave">Objetivo</h2>
        <p className="mt-1 whitespace-pre-line">
          {alumno.objetivo ?? <span className="text-texto-tenue">Sin objetivo cargado.</span>}
        </p>
      </Tarjeta>

      <Tarjeta className="mt-3">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Dato titulo="Teléfono">{alumno.telefono ?? "—"}</Dato>
          <Dato titulo="Email">{alumno.email ?? "—"}</Dato>
          <Dato titulo="Fecha de nacimiento">
            {alumno.fecha_nacimiento
              ? `${formatearFecha(alumno.fecha_nacimiento)} (${edad(alumno.fecha_nacimiento, new Date())} años)`
              : "—"}
          </Dato>
          <Dato titulo="Alumno desde">{formatearFecha(alumno.fecha_alta)}</Dato>
        </dl>
      </Tarjeta>

      <Tarjeta className="mt-3">
        <h2 className="text-sm font-semibold text-texto-suave">Notas privadas</h2>
        <p className="mt-1 whitespace-pre-line">
          {alumno.notas ?? <span className="text-texto-tenue">Sin notas.</span>}
        </p>
      </Tarjeta>

      <section className="mt-8 border-t border-borde pt-5">
        <h2 className="text-sm font-semibold text-texto-suave">Estado del alumno</h2>
        <p className="mt-1 text-sm text-texto-tenue">
          {alumno.estado === "activo"
            ? "Pausalo si deja de entrenar por un tiempo, o dalo de baja si ya no es tu alumno. No se borra ningún dato."
            : "Podés volver a activarlo cuando quieras. Sus datos se conservan."}
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          {alumno.estado !== "activo" && (
            <form action={cambiarEstado.bind(null, alumno.id, "activo")}>
              <Boton type="submit" variante="secundario" tamano="chico">
                Reactivar
              </Boton>
            </form>
          )}
          {alumno.estado === "activo" && (
            <form action={cambiarEstado.bind(null, alumno.id, "pausado")}>
              <Boton type="submit" variante="secundario" tamano="chico">
                Pausar
              </Boton>
            </form>
          )}
          {alumno.estado !== "baja" && (
            <form action={cambiarEstado.bind(null, alumno.id, "baja")}>
              <Boton type="submit" variante="peligro" tamano="chico">
                Dar de baja
              </Boton>
            </form>
          )}
        </div>
      </section>
    </>
  );
}

// Los datos dependen de la sesión: se cargan dentro de <Suspense> para que el
// marco de la página aparezca de inmediato.
export default function PaginaAlumno(props: Parameters<typeof Contenido>[0]) {
  return (
    <Suspense fallback={<CargandoPanel />}>
      <Contenido {...props} />
    </Suspense>
  );
}
