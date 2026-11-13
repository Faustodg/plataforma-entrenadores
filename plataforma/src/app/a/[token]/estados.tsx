import { Tarjeta } from "@/components/ui/tarjeta";

export function CargandoPortal() {
  return (
    <div role="status" aria-label="Cargando" className="animate-pulse">
      <div className="h-8 w-40 rounded-md bg-superficie-alta" />
      <div className="mt-6 h-24 rounded-lg bg-superficie" />
      <div className="mt-3 h-24 rounded-lg bg-superficie" />
    </div>
  );
}

/** Mensaje cuando el link no sirve o no se pudieron cargar los datos. */
export function PortalNoDisponible({ motivo }: { motivo: "invalido" | "error" }) {
  return (
    <Tarjeta className="mt-10">
      <p role="alert" className="font-semibold">
        {motivo === "invalido"
          ? "Este link no es válido o ya no está activo."
          : "No pudimos cargar tus datos."}
      </p>
      <p className="mt-1 text-sm text-texto-suave">
        {motivo === "invalido"
          ? "Pedile a tu entrenador que te envíe el link de nuevo."
          : "Revisá tu conexión y volvé a intentar en un momento."}
      </p>
    </Tarjeta>
  );
}
