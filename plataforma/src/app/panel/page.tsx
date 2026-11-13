import type { Metadata } from "next";
import Link from "next/link";
import { clasesBoton } from "@/components/ui/boton";
import { Indicador, Tarjeta } from "@/components/ui/tarjeta";
import { requerirEntrenador } from "@/lib/sesion";
import { Suspense } from "react";
import CargandoPanel from "@/app/panel/loading";

export const metadata: Metadata = { title: "Panel" };

async function Contenido() {
  const { supabase } = await requerirEntrenador();

  // RLS garantiza que estas consultas solo alcanzan filas propias.
  const [perfil, activos, pausados] = await Promise.all([
    supabase.from("entrenadores").select("nombre").maybeSingle(),
    supabase
      .from("alumnos")
      .select("id", { count: "exact", head: true })
      .eq("estado", "activo"),
    supabase
      .from("alumnos")
      .select("id", { count: "exact", head: true })
      .eq("estado", "pausado"),
  ]);

  if (perfil.error || activos.error || pausados.error) {
    return (
      <Tarjeta>
        <p role="alert" className="font-semibold text-error">
          No pudimos cargar tus datos.
        </p>
        <p className="mt-1 text-sm text-texto-suave">
          Hubo un problema al consultar la base de datos. Probá recargar la página.
        </p>
      </Tarjeta>
    );
  }

  const nombre = perfil.data?.nombre;
  const sinAlumnos = activos.count === 0 && pausados.count === 0;

  return (
    <>
      <h1 className="text-2xl font-bold">Hola{nombre ? `, ${nombre}` : ""}</h1>

      {sinAlumnos ? (
        <Tarjeta className="mt-6">
          <p className="font-semibold">Empezá cargando tu primer alumno.</p>
          <p className="mt-1 mb-4 text-sm text-texto-suave">
            Con sus datos y su objetivo vas a poder armarle rutinas y llevar sus pagos.
          </p>
          <Link href="/panel/alumnos/nuevo" className={clasesBoton()}>
            Agregar alumno
          </Link>
        </Tarjeta>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Indicador titulo="Alumnos activos" valor={String(activos.count ?? 0)} />
          <Indicador titulo="Pausados" valor={String(pausados.count ?? 0)} />
        </div>
      )}
    </>
  );
}

// Los datos dependen de la sesión: se cargan dentro de <Suspense> para que el
// marco de la página aparezca de inmediato.
export default function PaginaPanel() {
  return (
    <Suspense fallback={<CargandoPanel />}>
      <Contenido />
    </Suspense>
  );
}
