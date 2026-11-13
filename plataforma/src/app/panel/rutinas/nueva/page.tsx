import type { Metadata } from "next";
import { Tarjeta } from "@/components/ui/tarjeta";
import { esUuid, nombreCompleto } from "@/lib/alumnos";
import { requerirEntrenador } from "@/lib/sesion";
import { FormularioNuevaRutina } from "./formulario-nueva-rutina";
import { Suspense } from "react";
import CargandoPanel from "@/app/panel/loading";

export const metadata: Metadata = { title: "Nueva rutina" };

async function Contenido({
  searchParams,
}: PageProps<"/panel/rutinas/nueva">) {
  const { supabase } = await requerirEntrenador();
  const { alumno } = await searchParams;

  const [alumnos, plantillas] = await Promise.all([
    supabase
      .from("alumnos")
      .select("id, nombre, apellido")
      .neq("estado", "baja")
      .order("nombre"),
    supabase
      .from("rutinas")
      .select("id, nombre")
      .is("alumno_id", null)
      .eq("estado", "activa")
      .order("nombre"),
  ]);

  if (alumnos.error || plantillas.error) {
    return (
      <Tarjeta>
        <p role="alert" className="font-semibold text-error">
          No pudimos cargar los datos.
        </p>
        <p className="mt-1 text-sm text-texto-suave">Probá recargar la página.</p>
      </Tarjeta>
    );
  }

  const opcionesAlumnos = alumnos.data.map((a) => ({
    id: a.id as string,
    nombre: nombreCompleto(a),
  }));
  const pedido = typeof alumno === "string" && esUuid(alumno) ? alumno : "";

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Nueva rutina</h1>
      <FormularioNuevaRutina
        alumnos={opcionesAlumnos}
        plantillas={plantillas.data.map((p) => ({
          id: p.id as string,
          nombre: p.nombre as string,
        }))}
        alumnoInicial={opcionesAlumnos.some((a) => a.id === pedido) ? pedido : ""}
      />
    </>
  );
}

// Los datos dependen de la sesión: se cargan dentro de <Suspense> para que el
// marco de la página aparezca de inmediato.
export default function PaginaNuevaRutina(props: Parameters<typeof Contenido>[0]) {
  return (
    <Suspense fallback={<CargandoPanel />}>
      <Contenido {...props} />
    </Suspense>
  );
}
