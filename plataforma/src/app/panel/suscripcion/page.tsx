import type { Metadata } from "next";
import { Suspense } from "react";
import CargandoPanel from "@/app/panel/loading";
import { TarjetasPlanes } from "@/components/tarjetas-planes";
import { clasesBoton } from "@/components/ui/boton";
import { Tarjeta } from "@/components/ui/tarjeta";
import { enlaceWhatsApp, formatearFecha } from "@/lib/alumnos";
import { MARCA } from "@/lib/marca";
import { formatearPesos } from "@/lib/planes";
import { requerirEntrenador } from "@/lib/sesion";

export const metadata: Metadata = { title: "Suscripción" };

async function Contenido() {
  const { supabase, usuario, suscripcion } = await requerirEntrenador({
    permitirVencida: true,
  });

  const pagos = await supabase
    .from("suscripcion_pagos")
    .select("id, meses, monto, hasta, acreditado_en")
    .order("acreditado_en", { ascending: false })
    .limit(12);

  return (
    <>
      <h1 className="text-2xl font-bold">Tu suscripción</h1>

      <Tarjeta className="mt-5">
        {!suscripcion ? (
          <p role="alert" className="text-error">
            No pudimos consultar el estado de tu suscripción. Probá recargar la página.
          </p>
        ) : suscripcion.tipo === "activa" ? (
          <>
            <p className="font-semibold text-exito">Suscripción activa</p>
            <p className="mt-1 text-texto-suave">
              Tenés acceso hasta el {formatearFecha(suscripcion.hasta!)}. Si pagás antes,
              el período nuevo se suma a continuación: no perdés días.
            </p>
          </>
        ) : suscripcion.tipo === "prueba" ? (
          <>
            <p className="font-semibold text-alerta">Prueba gratis</p>
            <p className="mt-1 text-texto-suave">
              {suscripcion.diasRestantes === 1
                ? "Hoy es el último día."
                : `Te quedan ${suscripcion.diasRestantes} días,`}{" "}
              hasta el {formatearFecha(suscripcion.hasta!)}. Si activás un plan antes, el
              período pago empieza cuando termina la prueba.
            </p>
          </>
        ) : (
          <>
            <p className="font-semibold text-error">Tu acceso está pausado</p>
            <p className="mt-1 text-texto-suave">
              {suscripcion.hasta
                ? `Venció el ${formatearFecha(suscripcion.hasta)}. `
                : ""}
              Tus alumnos, rutinas y registros están guardados: al activar un plan seguís
              exactamente donde estabas.
            </p>
          </>
        )}
      </Tarjeta>

      <h2 className="mt-8 mb-3 text-lg font-semibold">Planes</h2>
      <TarjetasPlanes
        pie={(plan) => {
          // Mientras no haya pago online, se coordina por WhatsApp.
          const whatsapp = enlaceWhatsApp(
            MARCA.whatsapp,
            `Hola, quiero activar el plan ${plan.nombre} de ${MARCA.nombre} (${formatearPesos(plan.precio)}). Mi cuenta es ${usuario.email}.`,
          );
          return whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className={`w-full ${clasesBoton()}`}
            >
              Coordinar el pago por WhatsApp
            </a>
          ) : null;
        }}
      />
      {!MARCA.whatsapp && (
        <p className="mt-4 text-sm text-texto-suave">
          El pago online todavía no está habilitado.
        </p>
      )}

      <h2 className="mt-8 mb-3 text-lg font-semibold">Pagos</h2>
      {pagos.error ? (
        <p role="alert" className="text-error">
          No pudimos cargar tus pagos. Probá recargar la página.
        </p>
      ) : pagos.data.length === 0 ? (
        <p className="text-texto-suave">Todavía no hay pagos registrados.</p>
      ) : (
        <ul className="divide-y divide-borde overflow-hidden rounded-lg border border-borde bg-superficie">
          {pagos.data.map((pago) => (
            <li key={pago.id} className="flex justify-between gap-3 px-4 py-3">
              <span>
                {pago.meses === 1 ? "1 mes" : `${pago.meses} meses`} ·{" "}
                {formatearPesos(Number(pago.monto))}
              </span>
              <span className="text-sm text-texto-suave">
                acceso hasta el {formatearFecha(pago.hasta)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// Los datos dependen de la sesión: se cargan dentro de <Suspense> para que el
// marco de la página aparezca de inmediato.
export default function PaginaSuscripcion() {
  return (
    <Suspense fallback={<CargandoPanel />}>
      <Contenido />
    </Suspense>
  );
}
