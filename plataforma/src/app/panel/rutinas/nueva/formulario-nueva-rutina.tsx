"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Boton, clasesBoton } from "@/components/ui/boton";
import { Campo, CampoSelector } from "@/components/ui/campo";
import { crearRutina, type EstadoNuevaRutina } from "../acciones";

type Opcion = { id: string; nombre: string };

export function FormularioNuevaRutina({
  alumnos,
  plantillas,
  alumnoInicial,
}: {
  alumnos: Opcion[];
  plantillas: Opcion[];
  alumnoInicial: string;
}) {
  const [estado, enviar, enviando] = useActionState<EstadoNuevaRutina, FormData>(
    crearRutina,
    {},
  );
  const valores = estado.valores ?? { nombre: "", alumno: alumnoInicial, base: "" };

  return (
    <form action={enviar} className="space-y-4" noValidate>
      {estado.error && (
        <p role="alert" className="rounded-md bg-error-suave p-3 text-sm text-error">
          {estado.error}
        </p>
      )}

      <CampoSelector
        etiqueta="¿Para quién es?"
        name="alumno"
        defaultValue={valores.alumno}
        ayuda="Una plantilla se puede reutilizar con varios alumnos. Si elegís un alumno, su rutina activa anterior se archiva."
      >
        <option value="">Plantilla (sin alumno)</option>
        {alumnos.map((a) => (
          <option key={a.id} value={a.id}>
            {a.nombre}
          </option>
        ))}
      </CampoSelector>

      {plantillas.length > 0 && (
        <CampoSelector
          etiqueta="Empezar desde"
          name="base"
          defaultValue={valores.base}
          ayuda="Copiar una plantilla trae todos sus días y ejercicios; después podés ajustarlos."
        >
          <option value="">Rutina vacía</option>
          {plantillas.map((p) => (
            <option key={p.id} value={p.id}>
              Copiar “{p.nombre}”
            </option>
          ))}
        </CampoSelector>
      )}

      <Campo
        etiqueta="Nombre de la rutina"
        name="nombre"
        maxLength={80}
        autoComplete="off"
        placeholder="Ej.: Fuerza 3 días"
        ayuda={
          plantillas.length > 0
            ? "Si copiás una plantilla podés dejarlo vacío para usar su nombre."
            : undefined
        }
        defaultValue={valores.nombre}
      />

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <Link href="/panel/rutinas" className={clasesBoton("secundario")}>
          Cancelar
        </Link>
        <Boton type="submit" cargando={enviando}>
          Crear y editar
        </Boton>
      </div>
    </form>
  );
}
