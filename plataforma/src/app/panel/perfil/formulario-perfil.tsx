"use client";

import { useActionState } from "react";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { guardarPerfil, type EstadoPerfil } from "./acciones";

export function FormularioPerfil({
  inicial,
}: {
  inicial: { nombre: string; titulo: string; telefono: string };
}) {
  const [estado, enviar, enviando] = useActionState<EstadoPerfil, FormData>(
    guardarPerfil,
    {},
  );
  const valores = estado.valores ?? inicial;

  return (
    <form action={enviar} className="max-w-xl space-y-4" noValidate>
      {estado.error && (
        <p role="alert" className="rounded-md bg-error-suave p-3 text-sm text-error">
          {estado.error}
        </p>
      )}
      {estado.aviso && (
        <p role="status" className="rounded-md bg-exito-suave p-3 text-sm text-exito">
          {estado.aviso}
        </p>
      )}

      <Campo
        etiqueta="Nombre"
        name="nombre"
        required
        maxLength={80}
        autoComplete="name"
        ayuda="Como querés que lo vean tus alumnos."
        defaultValue={valores.nombre}
      />
      <Campo
        etiqueta="Título profesional"
        name="titulo"
        maxLength={120}
        placeholder="Ej.: Profesor de Educación Física y Entrenador Personal"
        ayuda="Aparece debajo de tu nombre en las hojas de rutina."
        defaultValue={valores.titulo}
      />
      <Campo
        etiqueta="Teléfono (WhatsApp)"
        name="telefono"
        type="tel"
        maxLength={30}
        autoComplete="tel"
        placeholder="+54 9 11 1234 5678"
        ayuda="Con código de país. Tus alumnos lo van a ver para poder escribirte."
        defaultValue={valores.telefono}
      />

      <Boton type="submit" cargando={enviando}>
        Guardar perfil
      </Boton>
    </form>
  );
}
