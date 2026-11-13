import type { Metadata } from "next";
import Link from "next/link";
import { clasesBoton } from "@/components/ui/boton";
import { Etiqueta, Tarjeta } from "@/components/ui/tarjeta";
import {
  ESTADOS,
  ETIQUETA_ESTADO,
  nombreCompleto,
  type Alumno,
  type EstadoAlumno,
} from "@/lib/alumnos";
import { requerirEntrenador } from "@/lib/sesion";
import { Suspense } from "react";
import CargandoPanel from "@/app/panel/loading";

export const metadata: Metadata = { title: "Alumnos" };

const FILTROS = [
  { valor: "activo", texto: "Activos" },
  { valor: "pausado", texto: "Pausados" },
  { valor: "baja", texto: "Bajas" },
] as const;

async function Contenido({
  searchParams,
}: PageProps<"/panel/alumnos">) {
  const { supabase } = await requerirEntrenador();

  const { estado: pedido } = await searchParams;
  const estado: EstadoAlumno = ESTADOS.includes(pedido as EstadoAlumno)
    ? (pedido as EstadoAlumno)
    : "activo";

  const { data, error } = await supabase
    .from("alumnos")
    .select("id, nombre, apellido, objetivo, estado")
    .eq("estado", estado)
    .order("nombre")
    .order("apellido");
  const alumnos = data as Pick<
    Alumno,
    "id" | "nombre" | "apellido" | "objetivo" | "estado"
  >[] | null;

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Alumnos</h1>
        <Link href="/panel/alumnos/nuevo" className={clasesBoton()}>
          Agregar alumno
        </Link>
      </div>

      <nav aria-label="Filtrar por estado" className="mt-5 flex gap-1">
        {FILTROS.map(({ valor, texto }) => (
          <Link
            key={valor}
            href={valor === "activo" ? "/panel/alumnos" : `/panel/alumnos?estado=${valor}`}
            aria-current={valor === estado ? "page" : undefined}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${
              valor === estado
                ? "bg-texto text-fondo"
                : "text-texto-suave hover:text-texto"
            }`}
          >
            {texto}
          </Link>
        ))}
      </nav>

      {error || !alumnos ? (
        <Tarjeta className="mt-5">
          <p role="alert" className="font-semibold text-error">
            No pudimos cargar tus alumnos.
          </p>
          <p className="mt-1 text-sm text-texto-suave">Probá recargar la página.</p>
        </Tarjeta>
      ) : alumnos.length === 0 ? (
        <Tarjeta className="mt-5">
          <p className="font-semibold">
            {estado === "activo"
              ? "Todavía no tenés alumnos activos."
              : `No hay alumnos ${estado === "pausado" ? "pausados" : "dados de baja"}.`}
          </p>
          {estado === "activo" && (
            <p className="mt-1 text-sm text-texto-suave">
              Tocá “Agregar alumno” para cargar el primero.
            </p>
          )}
        </Tarjeta>
      ) : (
        <ul className="mt-5 divide-y divide-borde overflow-hidden rounded-lg border border-borde bg-superficie">
          {alumnos.map((alumno) => (
            <li key={alumno.id}>
              <Link
                href={`/panel/alumnos/${alumno.id}`}
                className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-superficie-alta"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{nombreCompleto(alumno)}</p>
                  {alumno.objetivo && (
                    <p className="truncate text-sm text-texto-suave">{alumno.objetivo}</p>
                  )}
                </div>
                <Etiqueta tono={ETIQUETA_ESTADO[alumno.estado].tono}>
                  {ETIQUETA_ESTADO[alumno.estado].texto}
                </Etiqueta>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// Los datos dependen de la sesión: se cargan dentro de <Suspense> para que el
// marco de la página aparezca de inmediato.
export default function PaginaAlumnos(props: Parameters<typeof Contenido>[0]) {
  return (
    <Suspense fallback={<CargandoPanel />}>
      <Contenido {...props} />
    </Suspense>
  );
}
