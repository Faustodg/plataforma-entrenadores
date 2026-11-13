import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COLUMNAS_ALUMNO, esUuid, nombreCompleto, type Alumno } from "@/lib/alumnos";
import { requerirEntrenador } from "@/lib/sesion";
import { actualizarAlumno } from "../../acciones";
import { FormularioAlumno } from "../../formulario-alumno";
import { Suspense } from "react";
import CargandoPanel from "@/app/panel/loading";

export const metadata: Metadata = { title: "Editar alumno" };

async function Contenido({
  params,
}: PageProps<"/panel/alumnos/[id]/editar">) {
  const { supabase } = await requerirEntrenador();
  const { id } = await params;
  if (!esUuid(id)) notFound();

  const { data } = await supabase
    .from("alumnos")
    .select(COLUMNAS_ALUMNO)
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const alumno = data as Alumno;

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Editar a {nombreCompleto(alumno)}</h1>
      <FormularioAlumno
        accion={actualizarAlumno.bind(null, alumno.id)}
        alumno={alumno}
        textoBoton="Guardar cambios"
        hrefCancelar={`/panel/alumnos/${alumno.id}`}
      />
    </>
  );
}

// Los datos dependen de la sesión: se cargan dentro de <Suspense> para que el
// marco de la página aparezca de inmediato.
export default function PaginaEditarAlumno(props: Parameters<typeof Contenido>[0]) {
  return (
    <Suspense fallback={<CargandoPanel />}>
      <Contenido {...props} />
    </Suspense>
  );
}
