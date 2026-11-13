"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Boton, clasesBoton } from "@/components/ui/boton";
import { Campo, CampoTexto } from "@/components/ui/campo";
import type { Alumno } from "@/lib/alumnos";
import type { EstadoFormulario } from "./acciones";

type Props = {
  accion: (previo: EstadoFormulario, datos: FormData) => Promise<EstadoFormulario>;
  alumno?: Alumno;
  textoBoton: string;
  hrefCancelar: string;
};

export function FormularioAlumno({ accion, alumno, textoBoton, hrefCancelar }: Props) {
  const [estado, enviar, enviando] = useActionState(accion, {});

  // Tras un error se muestra lo que el usuario escribió; si no, lo guardado.
  const valor = (campo: keyof Alumno) =>
    estado.valores?.[campo] ?? (alumno?.[campo] as string | null | undefined) ?? "";
  const errores = estado.errores ?? {};

  return (
    <form action={enviar} className="space-y-4" noValidate>
      {estado.error && (
        <p role="alert" className="rounded-md bg-error-suave p-3 text-sm text-error">
          {estado.error}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="Nombre"
          name="nombre"
          required
          maxLength={80}
          autoComplete="off"
          defaultValue={valor("nombre")}
          error={errores.nombre}
        />
        <Campo
          etiqueta="Apellido"
          name="apellido"
          maxLength={80}
          autoComplete="off"
          defaultValue={valor("apellido")}
          error={errores.apellido}
        />
        <Campo
          etiqueta="Teléfono (WhatsApp)"
          name="telefono"
          type="tel"
          maxLength={30}
          autoComplete="off"
          placeholder="+54 9 11 1234 5678"
          ayuda="Con código de país, para poder escribirle por WhatsApp."
          defaultValue={valor("telefono")}
          error={errores.telefono}
        />
        <Campo
          etiqueta="Email"
          name="email"
          type="email"
          maxLength={120}
          autoComplete="off"
          defaultValue={valor("email")}
          error={errores.email}
        />
        <Campo
          etiqueta="Fecha de nacimiento"
          name="fecha_nacimiento"
          type="date"
          defaultValue={valor("fecha_nacimiento")}
          error={errores.fecha_nacimiento}
        />
      </div>

      <CampoTexto
        etiqueta="Objetivo"
        name="objetivo"
        maxLength={500}
        rows={2}
        placeholder="Ej.: bajar 5 kg, correr 10 km, ganar fuerza"
        ayuda="El alumno va a poder verlo en su portal."
        defaultValue={valor("objetivo")}
      />
      <CampoTexto
        etiqueta="Notas privadas"
        name="notas"
        maxLength={2000}
        rows={3}
        placeholder="Lesiones, disponibilidad, lo que quieras recordar"
        ayuda="Solo las ves vos."
        defaultValue={valor("notas")}
      />

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <Link href={hrefCancelar} className={clasesBoton("secundario")}>
          Cancelar
        </Link>
        <Boton type="submit" cargando={enviando}>
          {textoBoton}
        </Boton>
      </div>
    </form>
  );
}
