import type { Metadata } from "next";
import { requerirEntrenador } from "@/lib/sesion";
import { crearAlumno } from "../acciones";
import { FormularioAlumno } from "../formulario-alumno";
import { Suspense } from "react";
import CargandoPanel from "@/app/panel/loading";

export const metadata: Metadata = { title: "Nuevo alumno" };

async function Contenido() {
  await requerirEntrenador();

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Nuevo alumno</h1>
      <FormularioAlumno
        accion={crearAlumno}
        textoBoton="Guardar alumno"
        hrefCancelar="/panel/alumnos"
      />
    </>
  );
}

// Los datos dependen de la sesión: se cargan dentro de <Suspense> para que el
// marco de la página aparezca de inmediato.
export default function PaginaNuevoAlumno() {
  return (
    <Suspense fallback={<CargandoPanel />}>
      <Contenido />
    </Suspense>
  );
}
