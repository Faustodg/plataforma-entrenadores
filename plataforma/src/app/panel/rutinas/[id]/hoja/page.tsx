import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import CargandoPanel from "@/app/panel/loading";
import { HojaRutina } from "@/components/hoja-rutina";
import { BotonImprimir } from "@/components/ui/boton-imprimir";
import { Tarjeta } from "@/components/ui/tarjeta";
import { esUuid, nombreCompleto } from "@/lib/alumnos";
import {
  cargarDias,
  cargarEjercicios,
  COLUMNAS_RUTINA,
  GRUPO_OTROS,
  type Rutina,
} from "@/lib/rutinas";
import { requerirEntrenador } from "@/lib/sesion";

export const metadata: Metadata = { title: "Hoja de rutina" };

async function Contenido({ params }: PageProps<"/panel/rutinas/[id]/hoja">) {
  const { supabase } = await requerirEntrenador();
  const { id } = await params;
  if (!esUuid(id)) notFound();

  const { data } = await supabase
    .from("rutinas")
    .select(COLUMNAS_RUTINA)
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const rutina = data as Rutina;

  const [dias, ejercicios, entrenador, alumno] = await Promise.all([
    cargarDias(supabase, id),
    cargarEjercicios(supabase),
    supabase.from("entrenadores").select("nombre, titulo").maybeSingle(),
    rutina.alumno_id
      ? supabase
          .from("alumnos")
          .select("nombre, apellido")
          .eq("id", rutina.alumno_id)
          .maybeSingle()
      : null,
  ]);

  if (!dias || !ejercicios || entrenador.error || !entrenador.data || alumno?.error) {
    return (
      <Tarjeta>
        <p role="alert" className="font-semibold text-error">
          No pudimos armar la hoja.
        </p>
        <p className="mt-1 text-sm text-texto-suave">Probá recargar la página.</p>
      </Tarjeta>
    );
  }

  const porId = new Map(ejercicios.map((e) => [e.id, e]));

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/panel/rutinas/${rutina.id}`}
          className="text-sm text-texto-suave hover:text-texto"
        >
          ← Volver a editar
        </Link>
        <BotonImprimir>Descargar PDF o imprimir</BotonImprimir>
      </div>

      <p className="mb-4 text-sm text-texto-suave print:hidden">
        Así la va a ver tu alumno. En el diálogo que se abre, elegí “Guardar como PDF”
        para enviarla por WhatsApp.
        {!entrenador.data.titulo && (
          <>
            {" "}
            Podés sumar tu título profesional desde{" "}
            <Link href="/panel/perfil" className="font-semibold text-texto underline">
              tu perfil
            </Link>
            .
          </>
        )}
      </p>

      <HojaRutina
        entrenador={{
          nombre: entrenador.data.nombre as string,
          titulo: entrenador.data.titulo as string | null,
        }}
        rutina={{ nombre: rutina.nombre, descripcion: rutina.descripcion }}
        alumno={alumno?.data ? nombreCompleto(alumno.data) : null}
        dias={dias.map((dia) => ({
          nombre: dia.nombre,
          filas: dia.ejercicios.map((e) => {
            const ejercicio = porId.get(e.ejercicio_id);
            return {
              grupo: ejercicio?.grupo_muscular ?? GRUPO_OTROS,
              ejercicio: ejercicio?.nombre ?? "Ejercicio",
              series: e.series,
              repeticiones: e.repeticiones,
              descanso_seg: e.descanso_seg,
              notas: [e.carga_sugerida, e.indicaciones].filter(Boolean).join(" · "),
            };
          }),
        }))}
      />
    </>
  );
}

// Los datos dependen de la sesión: se cargan dentro de <Suspense> para que el
// marco de la página aparezca de inmediato.
export default function PaginaHoja(props: Parameters<typeof Contenido>[0]) {
  return (
    <Suspense fallback={<CargandoPanel />}>
      <Contenido {...props} />
    </Suspense>
  );
}
