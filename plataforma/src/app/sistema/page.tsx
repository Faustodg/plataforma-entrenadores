import { Boton } from "@/components/ui/boton";
import { Campo } from "@/components/ui/campo";
import { Etiqueta, Indicador, Tarjeta } from "@/components/ui/tarjeta";
import { MARCA } from "@/lib/marca";

// Página provisoria de la Fase 0: muestra los componentes base con datos de
// ejemplo. En la Fase 1 se reemplaza por la landing comercial.

const COLORES = [
  ["Fondo", "bg-fondo"],
  ["Superficie", "bg-superficie"],
  ["Superficie alta", "bg-superficie-alta"],
  ["Primario", "bg-primario"],
  ["Primario fuerte", "bg-primario-fuerte"],
  ["Acento", "bg-acento"],
  ["Éxito", "bg-exito"],
  ["Error", "bg-error"],
] as const;

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="mb-4 text-xs font-semibold tracking-widest text-texto-tenue uppercase">
        {titulo}
      </h2>
      {children}
    </section>
  );
}

export default function Pagina() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <p className="text-sm font-semibold text-primario">Fase 0 · Base técnica</p>
      <h1 className="mt-1 font-display text-4xl font-extrabold tracking-tight">
        {MARCA.nombre}: sistema de diseño
      </h1>
      <p className="mt-3 max-w-2xl text-texto-suave">
        Componentes base de la aplicación. Todo lo que se ve acá son ejemplos
        con datos ficticios; todavía no hay funciones conectadas.
      </p>

      <Seccion titulo="Colores">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {COLORES.map(([nombre, clase]) => (
            <li key={clase}>
              <div className={`h-14 rounded-md border border-borde ${clase}`} />
              <p className="mt-1.5 text-sm text-texto-suave">{nombre}</p>
            </li>
          ))}
        </ul>
      </Seccion>

      <Seccion titulo="Tipografía">
        <Tarjeta className="space-y-2">
          <p className="font-display text-3xl font-extrabold">Título de pantalla</p>
          <p className="text-lg font-semibold">Subtítulo de sección</p>
          <p>Texto principal para contenido y formularios.</p>
          <p className="text-sm text-texto-suave">Texto secundario y de ayuda.</p>
          <p className="text-sm text-texto-tenue">Texto terciario: fechas y metadatos.</p>
        </Tarjeta>
      </Seccion>

      <Seccion titulo="Botones">
        <div className="flex flex-wrap items-center gap-3">
          <Boton>Primario</Boton>
          <Boton variante="secundario">Secundario</Boton>
          <Boton variante="fantasma">Fantasma</Boton>
          <Boton variante="peligro">Peligro</Boton>
          <Boton cargando>Guardando</Boton>
          <Boton disabled>Deshabilitado</Boton>
        </div>
      </Seccion>

      <Seccion titulo="Formularios">
        <Tarjeta className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Nombre" placeholder="Ej.: Carla" autoComplete="off" />
          <Campo
            etiqueta="Teléfono"
            type="tel"
            ayuda="Con código de área, para WhatsApp."
            placeholder="+54 9 11 …"
          />
          <Campo
            etiqueta="Email"
            type="email"
            defaultValue="carla@"
            error="Ingresá un email válido."
          />
          <Campo etiqueta="Campo deshabilitado" defaultValue="No editable" disabled />
        </Tarjeta>
      </Seccion>

      <Seccion titulo="Indicadores">
        <div className="grid gap-3 sm:grid-cols-3">
          <Indicador titulo="Alumnos activos" valor="24" detalle="3 nuevos este mes" />
          <Indicador titulo="Cobrado en el mes" valor="$ 960.000" />
          <Indicador titulo="Vencen esta semana" valor="5" />
        </div>
      </Seccion>

      <Seccion titulo="Estados">
        <Tarjeta className="divide-y divide-borde p-0">
          {(
            [
              ["Carla Gómez", "Vence el 20/11", "exito", "Al día"],
              ["Martín Ruiz", "Vence en 3 días", "alerta", "Por vencer"],
              ["Lucía Paz", "Venció hace 6 días", "error", "Debe"],
              ["Diego Sosa", "Sin plan asignado", "neutro", "Sin plan"],
            ] as const
          ).map(([nombre, detalle, tono, estado]) => (
            <div key={nombre} className="flex items-center justify-between gap-3 px-5 py-3.5">
              <div className="min-w-0">
                <p className="truncate font-medium">{nombre}</p>
                <p className="text-sm text-texto-suave">{detalle}</p>
              </div>
              <Etiqueta tono={tono}>{estado}</Etiqueta>
            </div>
          ))}
        </Tarjeta>
      </Seccion>
    </main>
  );
}
