import type { ReactNode } from "react";
import { ahorro, formatearPesos, PLANES, type Plan } from "@/lib/planes";

/** Las opciones de pago del servicio. `pie` agrega debajo de cada una lo que
 *  corresponda a la pantalla (un botón de registro, uno de pago, etc.). */
export function TarjetasPlanes({ pie }: { pie?: (plan: Plan) => ReactNode }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {PLANES.map((plan) => {
        const ahorra = ahorro(plan);
        return (
          <div
            key={plan.meses}
            className={`flex flex-col rounded-lg border bg-superficie p-6 ${
              ahorra > 0 ? "border-primario" : "border-borde"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-semibold">{plan.nombre}</h3>
              {ahorra > 0 && (
                <span className="rounded-full bg-primario-suave px-2.5 py-0.5 text-xs font-semibold text-primario">
                  Ahorrás {formatearPesos(ahorra)}
                </span>
              )}
            </div>
            <p className="mt-3 font-display text-4xl font-extrabold tabular-nums">
              {formatearPesos(plan.precio)}
            </p>
            <p className="mt-1 text-sm text-texto-suave">
              {plan.meses === 1
                ? "por mes"
                : `por ${plan.meses} meses · equivale a ${formatearPesos(Math.round(plan.precio / plan.meses))} por mes`}
            </p>
            <p className="mt-3 flex-1 text-sm text-texto-suave">{plan.detalle}</p>
            {pie && <div className="mt-5">{pie(plan)}</div>}
          </div>
        );
      })}
    </div>
  );
}
