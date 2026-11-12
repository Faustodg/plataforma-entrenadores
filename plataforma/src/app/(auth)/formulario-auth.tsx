"use client";

import { useActionState } from "react";
import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { ingresar, registrar, type EstadoAuth } from "./acciones";

const MODOS = {
  registro: { accion: registrar, boton: "Crear cuenta" },
  ingreso: { accion: ingresar, boton: "Ingresar" },
} as const;

export function FormularioAuth({ modo }: { modo: keyof typeof MODOS }) {
  const { accion, boton } = MODOS[modo];
  const [estado, enviar, enviando] = useActionState<EstadoAuth, FormData>(accion, {});

  if (estado.aviso) {
    return (
      <p role="status" className="rounded-md bg-exito-suave p-4 text-sm text-exito">
        {estado.aviso}
      </p>
    );
  }

  return (
    <form action={enviar} className="space-y-4">
      {estado.error && (
        <p role="alert" className="rounded-md bg-error-suave p-3 text-sm text-error">
          {estado.error}
        </p>
      )}

      {modo === "registro" && (
        <Campo
          etiqueta="Nombre"
          name="nombre"
          autoComplete="name"
          maxLength={80}
          required
          defaultValue={estado.valores?.nombre}
        />
      )}
      <Campo
        etiqueta="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={estado.valores?.email}
      />
      <Campo
        etiqueta="Contraseña"
        name="clave"
        type="password"
        autoComplete={modo === "registro" ? "new-password" : "current-password"}
        minLength={modo === "registro" ? 8 : undefined}
        maxLength={72}
        required
        ayuda={modo === "registro" ? "Al menos 8 caracteres." : undefined}
      />

      <Boton type="submit" tamano="grande" cargando={enviando} className="w-full">
        {boton}
      </Boton>
    </form>
  );
}
