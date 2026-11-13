import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Boton, clasesBoton } from "@/components/ui/boton";
import { BotonConfirmar } from "@/components/ui/boton-confirmar";
import { Etiqueta, Tarjeta } from "@/components/ui/tarjeta";
import { esUuid, formatearFecha, nombreCompleto } from "@/lib/alumnos";
import {
  cargarDias,
  cargarEjercicios,
  COLUMNAS_RUTINA,
  type Rutina,
} from "@/lib/rutinas";
import { requerirEntrenador } from "@/lib/sesion";
import { cambiarEstadoRutina, copiarRutina, eliminarRutina } from "../acciones";
import { EditorRutina } from "./editor-rutina";
import { Suspense } from "react";
import CargandoPanel from "@/app/panel/loading";

export const metadata: Metadata = { title: "Rutina" };

const SELECTOR =
  "min-h-9 min-w-0 flex-1 rounded-md border border-borde-fuerte bg-superficie-alta px-2.5 text-sm text-texto";

async function Contenido({ params }: PageProps<"/panel/rutinas/[id]">) {
  const { supabase } = await requerirEntrenador();
  const { id } = await params;
  if (!esUuid(id)) notFound();

  const { data } = await supabase
    .from("rutinas")
    .select(COLUMNAS_RUTINA)
    .eq("id", id)
    .maybeSingle();
  // Si no existe o es de otro entrenador, RLS no devuelve nada.
  if (!data) notFound();
  const rutina = data as Rutina;

  const [dias, ejercicios, alumnos] = await Promise.all([
    cargarDias(supabase, id),
    cargarEjercicios(supabase),
    supabase
      .from("alumnos")
      .select("id, nombre, apellido")
      .neq("estado", "baja")
      .order("nombre"),
  ]);

  if (!dias || !ejercicios || alumnos.error) {
    return (
      <Tarjeta>
        <p role="alert" className="font-semibold text-error">
          No pudimos cargar la rutina.
        </p>
        <p className="mt-1 text-sm text-texto-suave">Probá recargar la página.</p>
      </Tarjeta>
    );
  }

  const alumno = alumnos.data.find((a) => a.id === rutina.alumno_id);
  const otrosAlumnos = alumnos.data.filter((a) => a.id !== rutina.alumno_id);

  return (
    <>
      <Link
        href={rutina.alumno_id ? `/panel/alumnos/${rutina.alumno_id}` : "/panel/rutinas"}
        className="text-sm text-texto-suave hover:text-texto"
      >
        ← {rutina.alumno_id ? (alumno ? nombreCompleto(alumno) : "Alumno") : "Rutinas"}
      </Link>

      <div className="mt-3 mb-5 flex flex-wrap items-center gap-2">
        <Etiqueta>{rutina.alumno_id ? "Rutina de alumno" : "Plantilla"}</Etiqueta>
        {rutina.estado === "archivada" && <Etiqueta tono="alerta">Archivada</Etiqueta>}
        {rutina.fecha_inicio && (
          <span className="text-sm text-texto-tenue">
            Desde el {formatearFecha(rutina.fecha_inicio)}
          </span>
        )}
      </div>

      <Link
        href={`/panel/rutinas/${rutina.id}/hoja`}
        className={`mb-5 ${clasesBoton("secundario", "chico")}`}
      >
        Ver hoja para el alumno
      </Link>

      <EditorRutina
        key={rutina.id}
        rutinaId={rutina.id}
        nombreInicial={rutina.nombre}
        descripcionInicial={rutina.descripcion ?? ""}
        diasIniciales={dias}
        ejerciciosIniciales={ejercicios}
      />

      <section className="mt-10 space-y-5 border-t border-borde pt-5">
        <div>
          <h2 className="text-sm font-semibold text-texto-suave">Usar esta rutina</h2>
          <p className="mt-1 text-sm text-texto-tenue">
            Se copia lo último que guardaste. La copia es independiente: cambiarla no
            modifica esta rutina.
          </p>
          {otrosAlumnos.length > 0 && (
            <form
              action={copiarRutina.bind(null, rutina.id)}
              className="mt-3 flex max-w-md gap-2"
            >
              <select name="alumno" aria-label="Alumno" required className={SELECTOR}>
                {otrosAlumnos.map((a) => (
                  <option key={a.id} value={a.id}>
                    {nombreCompleto(a)}
                  </option>
                ))}
              </select>
              <Boton type="submit" variante="secundario" tamano="chico">
                Asignar copia
              </Boton>
            </form>
          )}
          <form action={copiarRutina.bind(null, rutina.id)} className="mt-2">
            <Boton type="submit" variante="secundario" tamano="chico">
              Duplicar como plantilla
            </Boton>
          </form>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-texto-suave">Archivo</h2>
          <p className="mt-1 text-sm text-texto-tenue">
            {rutina.estado === "activa"
              ? "Archivarla la saca de las listas sin borrar nada."
              : "Podés volver a activarla. Si es de un alumno, reemplaza a su rutina activa."}
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <form
              action={cambiarEstadoRutina.bind(
                null,
                rutina.id,
                rutina.estado === "activa" ? "archivada" : "activa",
              )}
            >
              <Boton type="submit" variante="secundario" tamano="chico">
                {rutina.estado === "activa" ? "Archivar" : "Reactivar"}
              </Boton>
            </form>
            <form action={eliminarRutina.bind(null, rutina.id)}>
              <BotonConfirmar
                texto="Eliminar rutina"
                textoConfirmar="Sí, eliminar para siempre"
              />
            </form>
          </div>
        </div>
      </section>
    </>
  );
}

// Los datos dependen de la sesión: se cargan dentro de <Suspense> para que el
// marco de la página aparezca de inmediato.
export default function PaginaRutina(props: Parameters<typeof Contenido>[0]) {
  return (
    <Suspense fallback={<CargandoPanel />}>
      <Contenido {...props} />
    </Suspense>
  );
}
