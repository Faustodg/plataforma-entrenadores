import type { Metadata } from "next";
import Link from "next/link";
import { FormularioAuth } from "../formulario-auth";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function PaginaRegistro() {
  return (
    <>
      <h1 className="text-2xl font-bold">Creá tu cuenta</h1>
      <p className="mt-1 mb-6 text-texto-suave">Para entrenadores. 14 días de prueba gratis, sin tarjeta.</p>
      <FormularioAuth modo="registro" />
      <p className="mt-6 text-sm text-texto-suave">
        ¿Ya tenés cuenta?{" "}
        <Link href="/ingresar" className="font-semibold text-texto underline">
          Ingresar
        </Link>
      </p>
    </>
  );
}
