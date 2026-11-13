// Precios del servicio para el entrenador. Es la única fuente: la landing y
// la pantalla de suscripción leen de acá.
export const DIAS_PRUEBA = 14;

export const PLANES = [
  {
    meses: 1,
    nombre: "Mensual",
    precio: 20000,
    detalle: "Pagás mes a mes, sin permanencia.",
  },
  {
    meses: 3,
    nombre: "Trimestral",
    precio: 50000,
    detalle: "Tres meses de acceso en un solo pago.",
  },
] as const;

export type Plan = (typeof PLANES)[number];

const PESOS = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});
export const formatearPesos = (monto: number) => PESOS.format(monto);

/** Cuánto se ahorra con un plan respecto de pagar el mensual esos meses. */
export function ahorro(plan: Plan) {
  return PLANES[0].precio * plan.meses - plan.precio;
}
