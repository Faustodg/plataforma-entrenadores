import Link from "next/link";
import { clasesBoton } from "@/components/ui/boton";
import { MARCA } from "@/lib/marca";

// Inicio provisorio. La landing comercial llega al final de la Fase 1.
export default function PaginaInicio() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16">
      <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
        {MARCA.nombre}
      </h1>
      <p className="mt-3 text-lg text-texto-suave">{MARCA.descripcion}</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/registro" className={clasesBoton("primario", "grande")}>
          Crear cuenta
        </Link>
        <Link href="/ingresar" className={clasesBoton("secundario", "grande")}>
          Ingresar
        </Link>
      </div>
    </main>
  );
}
