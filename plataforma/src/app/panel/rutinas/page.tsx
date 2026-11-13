import type { Metadata } from "next";
import Link from "next/link";
import { clasesBoton } from "@/components/ui/boton";
import { Etiqueta, Tarjeta } from "@/components/ui/tarjeta";
import { nombreCompleto } from "@/lib/alumnos";
import { requerirEntrenador } from "@/lib/sesion";
import { Suspense } from "react";
import CargandoPanel from "@/app/panel/loading";

export const metadata: Metadata = { title: "Rutinas" };

const FILTROS = [
  { valor: "plantillas", texto: "Plantillas" },
  { valor: "alumnos", texto: "De alumnos" },
  { valor: "archivadas", texto: "Archivadas" },
] as const;
type Filtro = (typeof FILTROS)[number]["valor"];

type Fila = {
  id: string;
  nombre: string;
  estado: "activa" | "archivada";
  alumno_id: string | null;
};

async function Contenido({
  searchParams,
}: PageProps<"/panel/rutinas">) {
  const { supabase } = await requerirEntrenador();

  const { ver } = await searchParams;
  const filtro: Filtro = FILTROS.some((f) => f.valor === ver)
    ? (ver as Filtro)
    : "plantillas";

  let consulta = supabase
    .from("rutinas")
    .select("id, nombre, estado, alumno_id")
    .order("creado_en", { ascending: false });
  if (filtro === "plantillas") {
    consulta = consulta.is("alumno_id", null).eq("estado", "activa");
  } else if (filtro === "alumnos") {
    consulta = consulta.not("alumno_id", "is", null).eq("estado", "activa");
  } else {
    consulta = consulta.eq("estado", "archivada");
  }

  const [rutinas, alumnos] = await Promise.all([
    consulta,
    supabase.from("alumnos").select("id, nombre, apellido"),
  ]);
  const filas = rutinas.data as Fila[] | null;
  const nombres = new Map(
    (alumnos.data ?? []).map((a) => [a.id as string, nombreCompleto(a)]),
  );

  const vacio = {
    plantillas: "Todavía no tenés plantillas. Armá una y reutilizala con varios alumnos.",
    alumnos: "Ningún alumno tiene una rutina activa.",
    archivadas: "No hay rutinas archivadas.",
  }[filtro];

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Rutinas</h1>
        <Link href="/panel/rutinas/nueva" className={clasesBoton()}>
          Nueva rutina
        </Link>
      </div>

      <nav aria-label="Filtrar rutinas" className="mt-5 flex gap-1">
        {FILTROS.map(({ valor, texto }) => (
          <Link
            key={valor}
            href={valor === "plantillas" ? "/panel/rutinas" : `/panel/rutinas?ver=${valor}`}
            aria-current={valor === filtro ? "page" : undefined}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${
              valor === filtro
                ? "bg-texto text-fondo"
                : "text-texto-suave hover:text-texto"
            }`}
          >
            {texto}
          </Link>
        ))}
      </nav>

      {rutinas.error || !filas ? (
        <Tarjeta className="mt-5">
          <p role="alert" className="font-semibold text-error">
            No pudimos cargar tus rutinas.
          </p>
          <p className="mt-1 text-sm text-texto-suave">Probá recargar la página.</p>
        </Tarjeta>
      ) : filas.length === 0 ? (
        <Tarjeta className="mt-5">
          <p className="font-semibold">{vacio}</p>
        </Tarjeta>
      ) : (
        <ul className="mt-5 divide-y divide-borde overflow-hidden rounded-lg border border-borde bg-superficie">
          {filas.map((rutina) => (
            <li key={rutina.id}>
              <Link
                href={`/panel/rutinas/${rutina.id}`}
                className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-superficie-alta"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{rutina.nombre}</p>
                  <p className="truncate text-sm text-texto-suave">
                    {rutina.alumno_id
                      ? (nombres.get(rutina.alumno_id) ?? "Alumno")
                      : "Plantilla"}
                  </p>
                </div>
                {rutina.estado === "archivada" && <Etiqueta>Archivada</Etiqueta>}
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
export default function PaginaRutinas(props: Parameters<typeof Contenido>[0]) {
  return (
    <Suspense fallback={<CargandoPanel />}>
      <Contenido {...props} />
    </Suspense>
  );
}
