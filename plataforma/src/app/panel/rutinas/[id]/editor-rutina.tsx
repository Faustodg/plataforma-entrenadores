"use client";

import { useEffect, useState, useTransition } from "react";
import { Boton } from "@/components/ui/boton";
import {
  GRUPO_OTROS,
  GRUPOS,
  MAX_DIAS,
  MAX_EJERCICIOS_POR_DIA,
  type DiaDeRutina,
  type Ejercicio,
  type EjercicioDeRutina,
} from "@/lib/rutinas";
import { crearEjercicio, guardarRutina } from "../acciones";

// El editor imita la planilla que arma un entrenador: una tabla por día con
// las columnas Grupo muscular · Ejercicio · Series · Repeticiones · Descanso ·
// Notas. Cada fila lleva una clave local estable para que React no mezcle
// filas al reordenar (las nuevas todavía no tienen id).
type Fila = EjercicioDeRutina & {
  clave: string;
  /** Grupo elegido en la fila; filtra la lista de ejercicios. */
  grupo: string;
};
type FilaDia = { id?: string; clave: string; nombre: string; filas: Fila[] };

let contador = 0;
const nuevaClave = () => `n${++contador}`;

function mover<T>(lista: T[], desde: number, hacia: number) {
  if (hacia < 0 || hacia >= lista.length) return lista;
  const copia = [...lista];
  const [item] = copia.splice(desde, 1);
  copia.splice(hacia, 0, item);
  return copia;
}

const NUEVO = "__nuevo__";
const CONTROL =
  "min-h-10 w-full min-w-0 rounded-md border border-borde-fuerte bg-superficie-alta px-2 text-base text-texto placeholder:text-texto-tenue";
const ICONO =
  "flex size-9 shrink-0 items-center justify-center rounded-md text-texto-suave hover:bg-superficie-alta hover:text-texto disabled:opacity-30";
// Columnas de la planilla en pantallas grandes.
const COLUMNAS =
  "lg:grid-cols-[9rem_minmax(0,1.3fr)_4rem_6.5rem_5rem_minmax(0,1.2fr)_6.75rem]";

export function EditorRutina({
  rutinaId,
  nombreInicial,
  descripcionInicial,
  diasIniciales,
  ejerciciosIniciales,
}: {
  rutinaId: string;
  nombreInicial: string;
  descripcionInicial: string;
  diasIniciales: DiaDeRutina[];
  ejerciciosIniciales: Ejercicio[];
}) {
  const [biblioteca, setBiblioteca] = useState(ejerciciosIniciales);
  const grupoDe = (lista: Ejercicio[], ejercicioId: string) =>
    lista.find((e) => e.id === ejercicioId)?.grupo_muscular ?? GRUPO_OTROS;

  const aFilas = (dias: DiaDeRutina[], lista: Ejercicio[]): FilaDia[] =>
    dias.map((dia) => ({
      id: dia.id,
      clave: dia.id ?? nuevaClave(),
      nombre: dia.nombre,
      filas: dia.ejercicios.map((e) => ({
        ...e,
        clave: e.id ?? nuevaClave(),
        grupo: grupoDe(lista, e.ejercicio_id),
      })),
    }));

  const [nombre, setNombre] = useState(nombreInicial);
  const [descripcion, setDescripcion] = useState(descripcionInicial);
  const [dias, setDias] = useState(() => aFilas(diasIniciales, ejerciciosIniciales));
  const [sucio, setSucio] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(
    null,
  );
  const [guardando, iniciarGuardado] = useTransition();

  // Aviso del navegador si se intenta salir con cambios sin guardar.
  useEffect(() => {
    if (!sucio) return;
    const avisar = (evento: BeforeUnloadEvent) => evento.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [sucio]);

  function cambiar(actualizar: (previos: FilaDia[]) => FilaDia[]) {
    setDias(actualizar);
    setSucio(true);
    setMensaje(null);
  }

  const cambiarDia = (clave: string, cambio: (dia: FilaDia) => FilaDia) =>
    cambiar((previos) => previos.map((d) => (d.clave === clave ? cambio(d) : d)));

  function duplicarDia(dia: FilaDia) {
    cambiar((previos) => {
      const copia: FilaDia = {
        clave: nuevaClave(),
        nombre: `${dia.nombre} (copia)`.slice(0, 60),
        // Sin id: al guardar se crean como filas nuevas.
        filas: dia.filas.map((f) => ({ ...f, id: undefined, clave: nuevaClave() })),
      };
      const posicion = previos.findIndex((d) => d.clave === dia.clave);
      return [...previos.slice(0, posicion + 1), copia, ...previos.slice(posicion + 1)];
    });
  }

  const incompletas = dias.reduce(
    (total, dia) => total + dia.filas.filter((f) => !f.ejercicio_id).length,
    0,
  );

  function guardar() {
    setMensaje(null);
    iniciarGuardado(async () => {
      const resultado = await guardarRutina(rutinaId, {
        nombre,
        descripcion,
        dias: dias.map((dia) => ({
          id: dia.id,
          nombre: dia.nombre,
          // Las filas sin ejercicio elegido no se guardan.
          ejercicios: dia.filas
            .filter((f) => f.ejercicio_id)
            .map((f) => ({
              id: f.id,
              ejercicio_id: f.ejercicio_id,
              series: f.series,
              repeticiones: f.repeticiones,
              descanso_seg: f.descanso_seg,
              carga_sugerida: f.carga_sugerida,
              indicaciones: f.indicaciones,
            })),
        })),
      });
      if ("error" in resultado) {
        setMensaje({ tipo: "error", texto: resultado.error });
        return;
      }
      setDias(aFilas(resultado.dias, biblioteca));
      setSucio(false);
      setMensaje({
        tipo: "ok",
        texto:
          incompletas > 0
            ? `Rutina guardada. Se descartaron ${incompletas} fila(s) sin ejercicio.`
            : "Rutina guardada.",
      });
    });
  }

  // Grupos en el orden habitual, más los que existan solo en la biblioteca.
  const grupos = [
    ...GRUPOS,
    ...new Set(
      biblioteca
        .map((e) => e.grupo_muscular ?? GRUPO_OTROS)
        .filter((g) => !(GRUPOS as readonly string[]).includes(g)),
    ),
  ];

  const marcarCambio = () => {
    setSucio(true);
    setMensaje(null);
  };

  return (
    <div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div>
          <label htmlFor="rutina-nombre" className="mb-1.5 block text-sm font-medium">
            Nombre de la rutina
          </label>
          <input
            id="rutina-nombre"
            value={nombre}
            maxLength={80}
            placeholder="Ej.: Planificación de tres días"
            onChange={(e) => {
              setNombre(e.target.value);
              marcarCambio();
            }}
            className={`${CONTROL} min-h-11 font-semibold`}
          />
        </div>
        <div>
          <label htmlFor="rutina-descripcion" className="mb-1.5 block text-sm font-medium">
            Recomendaciones generales{" "}
            <span className="font-normal text-texto-tenue">(opcional)</span>
          </label>
          <textarea
            id="rutina-descripcion"
            value={descripcion}
            maxLength={500}
            rows={2}
            placeholder="Ej.: priorizar la técnica por sobre la carga; hidratarse"
            onChange={(e) => {
              setDescripcion(e.target.value);
              marcarCambio();
            }}
            className={`${CONTROL} py-2`}
          />
        </div>
      </div>

      <div className="mt-6 space-y-5">
        {dias.map((dia, indice) => (
          <Dia
            key={dia.clave}
            dia={dia}
            posicion={indice}
            total={dias.length}
            grupos={grupos}
            biblioteca={biblioteca}
            alCambiar={(cambio) => cambiarDia(dia.clave, cambio)}
            alMover={(delta) => cambiar((previos) => mover(previos, indice, indice + delta))}
            alDuplicar={() => duplicarDia(dia)}
            alQuitar={() => cambiar((previos) => previos.filter((d) => d.clave !== dia.clave))}
            puedeDuplicar={dias.length < MAX_DIAS}
            alCrearEjercicio={(ejercicio) => setBiblioteca((previa) => [...previa, ejercicio])}
          />
        ))}
      </div>

      {dias.length === 0 && (
        <p className="mt-6 rounded-lg border border-dashed border-borde-fuerte p-5 text-center text-texto-suave">
          Esta rutina todavía no tiene días. Agregá el primero para empezar a cargar
          ejercicios.
        </p>
      )}

      <Boton
        variante="secundario"
        className="mt-4 w-full"
        disabled={dias.length >= MAX_DIAS}
        onClick={() =>
          cambiar((previos) => [
            ...previos,
            { clave: nuevaClave(), nombre: `Día ${previos.length + 1}`, filas: [] },
          ])
        }
      >
        + Agregar día
      </Boton>

      {/* Barra de guardado: siempre a la vista, por encima de la navegación. */}
      <div className="sticky bottom-16 z-10 mt-6 flex items-center justify-between gap-3 rounded-lg border border-borde bg-superficie p-3 shadow-lg sm:bottom-4">
        <p
          role="status"
          className={`min-w-0 text-sm ${
            mensaje?.tipo === "error"
              ? "text-error"
              : mensaje?.tipo === "ok"
                ? "text-exito"
                : "text-texto-suave"
          }`}
        >
          {mensaje?.texto ??
            (sucio
              ? incompletas > 0
                ? `Hay ${incompletas} fila(s) sin ejercicio elegido: no se van a guardar.`
                : "Tenés cambios sin guardar."
              : "Sin cambios pendientes.")}
        </p>
        <Boton onClick={guardar} cargando={guardando} disabled={!sucio || !nombre.trim()}>
          Guardar
        </Boton>
      </div>
    </div>
  );
}

function Dia({
  dia,
  posicion,
  total,
  grupos,
  biblioteca,
  alCambiar,
  alMover,
  alDuplicar,
  alQuitar,
  puedeDuplicar,
  alCrearEjercicio,
}: {
  dia: FilaDia;
  posicion: number;
  total: number;
  grupos: string[];
  biblioteca: Ejercicio[];
  alCambiar: (cambio: (dia: FilaDia) => FilaDia) => void;
  alMover: (delta: number) => void;
  alDuplicar: () => void;
  alQuitar: () => void;
  puedeDuplicar: boolean;
  alCrearEjercicio: (ejercicio: Ejercicio) => void;
}) {
  const etiqueta = dia.nombre || `Día ${posicion + 1}`;

  const cambiarFila = (clave: string, cambio: Partial<Fila>) =>
    alCambiar((d) => ({
      ...d,
      filas: d.filas.map((f) => (f.clave === clave ? { ...f, ...cambio } : f)),
    }));

  // La fila nueva hereda grupo y valores de la anterior: en una planilla real
  // suelen repetirse (varios ejercicios de core seguidos, 3 × 10, 90").
  function agregarFila() {
    alCambiar((d) => {
      const anterior = d.filas.at(-1);
      const conValores = d.filas.findLast((f) => f.series !== null);
      return {
        ...d,
        filas: [
          ...d.filas,
          {
            clave: nuevaClave(),
            grupo: anterior?.grupo ?? grupos[0],
            ejercicio_id: "",
            series: conValores?.series ?? 3,
            repeticiones: conValores?.repeticiones ?? "10",
            descanso_seg: conValores ? conValores.descanso_seg : 60,
            carga_sugerida: "",
            indicaciones: "",
          },
        ],
      };
    });
  }

  return (
    <section className="overflow-hidden rounded-lg border border-borde bg-superficie">
      <header className="flex items-center gap-1 border-b border-borde p-3">
        <input
          aria-label={`Nombre del día ${posicion + 1}`}
          value={dia.nombre}
          maxLength={60}
          placeholder={`Día ${posicion + 1}: enfoque core y glúteos`}
          onChange={(e) => alCambiar((d) => ({ ...d, nombre: e.target.value }))}
          className={`${CONTROL} font-display text-lg font-bold`}
        />
        <button
          type="button"
          className={ICONO}
          aria-label={`Subir ${etiqueta}`}
          disabled={posicion === 0}
          onClick={() => alMover(-1)}
        >
          ↑
        </button>
        <button
          type="button"
          className={ICONO}
          aria-label={`Bajar ${etiqueta}`}
          disabled={posicion === total - 1}
          onClick={() => alMover(1)}
        >
          ↓
        </button>
      </header>

      {/* Encabezado de la planilla (solo en pantallas grandes). */}
      {dia.filas.length > 0 && (
        <div
          aria-hidden
          className={`hidden gap-2 bg-primario-fuerte px-3 py-2 text-xs font-bold tracking-wide text-white uppercase lg:grid ${COLUMNAS}`}
        >
          <span>Grupo muscular</span>
          <span>Ejercicio</span>
          <span>Series</span>
          <span>Repeticiones</span>
          <span>Descanso</span>
          <span>Notas / obs.</span>
          <span />
        </div>
      )}

      {dia.filas.length === 0 && (
        <p className="px-4 pt-4 text-sm text-texto-tenue">Sin ejercicios todavía.</p>
      )}

      <ol className="divide-y divide-borde">
        {dia.filas.map((fila, indice) => (
          <FilaEjercicio
            key={fila.clave}
            fila={fila}
            numero={indice + 1}
            esPrimera={indice === 0}
            esUltima={indice === dia.filas.length - 1}
            grupos={grupos}
            biblioteca={biblioteca}
            alCambiar={(cambio) => cambiarFila(fila.clave, cambio)}
            alMover={(delta) =>
              alCambiar((d) => ({ ...d, filas: mover(d.filas, indice, indice + delta) }))
            }
            alQuitar={() =>
              alCambiar((d) => ({
                ...d,
                filas: d.filas.filter((f) => f.clave !== fila.clave),
              }))
            }
            alCrearEjercicio={alCrearEjercicio}
          />
        ))}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-2 p-3">
        <Boton
          variante="secundario"
          tamano="chico"
          onClick={agregarFila}
          disabled={dia.filas.length >= MAX_EJERCICIOS_POR_DIA}
        >
          + Agregar ejercicio
        </Boton>
        <div className="flex gap-1">
          <Boton
            variante="fantasma"
            tamano="chico"
            onClick={alDuplicar}
            disabled={!puedeDuplicar}
          >
            Duplicar día
          </Boton>
          <Boton variante="fantasma" tamano="chico" onClick={alQuitar}>
            Quitar día
          </Boton>
        </div>
      </div>
    </section>
  );
}

/** Una fila de la planilla. En celular se apila en tres renglones; en
 *  pantallas grandes ocupa una sola línea con las columnas del encabezado. */
function FilaEjercicio({
  fila,
  numero,
  esPrimera,
  esUltima,
  grupos,
  biblioteca,
  alCambiar,
  alMover,
  alQuitar,
  alCrearEjercicio,
}: {
  fila: Fila;
  numero: number;
  esPrimera: boolean;
  esUltima: boolean;
  grupos: string[];
  biblioteca: Ejercicio[];
  alCambiar: (cambio: Partial<Fila>) => void;
  alMover: (delta: number) => void;
  alQuitar: () => void;
  alCrearEjercicio: (ejercicio: Ejercicio) => void;
}) {
  const [nombreNuevo, setNombreNuevo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creando, iniciarCreacion] = useTransition();

  const delGrupo = biblioteca.filter(
    (e) => (e.grupo_muscular ?? GRUPO_OTROS) === fila.grupo,
  );
  const titulo =
    biblioteca.find((e) => e.id === fila.ejercicio_id)?.nombre ?? `fila ${numero}`;

  function crear() {
    setError(null);
    iniciarCreacion(async () => {
      const resultado = await crearEjercicio(nombreNuevo ?? "", fila.grupo);
      if ("error" in resultado) {
        setError(resultado.error);
        return;
      }
      alCrearEjercicio(resultado.ejercicio);
      alCambiar({ ejercicio_id: resultado.ejercicio.id });
      setNombreNuevo(null);
    });
  }

  return (
    <li className={`grid grid-cols-12 gap-2 p-3 lg:items-end ${COLUMNAS}`}>
      <div className="col-span-12 flex items-center justify-between lg:order-last lg:col-span-1 lg:justify-end">
        <span className="text-sm text-texto-tenue lg:hidden">Ejercicio {numero}</span>
        <div className="flex">
          <button
            type="button"
            className={ICONO}
            aria-label={`Subir ${titulo}`}
            disabled={esPrimera}
            onClick={() => alMover(-1)}
          >
            ↑
          </button>
          <button
            type="button"
            className={ICONO}
            aria-label={`Bajar ${titulo}`}
            disabled={esUltima}
            onClick={() => alMover(1)}
          >
            ↓
          </button>
          <button
            type="button"
            className={`${ICONO} hover:text-error`}
            aria-label={`Quitar ${titulo}`}
            onClick={alQuitar}
          >
            ✕
          </button>
        </div>
      </div>

      <Celda etiqueta="Grupo muscular" className="col-span-5 lg:col-span-1">
        <select
          value={fila.grupo}
          onChange={(e) => {
            // Al cambiar de grupo, el ejercicio elegido deja de corresponder.
            alCambiar({ grupo: e.target.value, ejercicio_id: "" });
            setNombreNuevo(null);
          }}
          className={CONTROL}
        >
          {grupos.map((grupo) => (
            <option key={grupo}>{grupo}</option>
          ))}
        </select>
      </Celda>

      <Celda etiqueta="Ejercicio" className="col-span-7 lg:col-span-1">
        {nombreNuevo === null ? (
          <select
            value={fila.ejercicio_id}
            onChange={(e) => {
              if (e.target.value === NUEVO) setNombreNuevo("");
              else alCambiar({ ejercicio_id: e.target.value });
            }}
            className={`${CONTROL} ${fila.ejercicio_id ? "" : "border-alerta text-texto-suave"}`}
          >
            <option value="">Elegir ejercicio…</option>
            {delGrupo.map((ejercicio) => (
              <option key={ejercicio.id} value={ejercicio.id}>
                {ejercicio.nombre}
              </option>
            ))}
            <option value={NUEVO}>+ Otro (escribir el nombre)</option>
          </select>
        ) : (
          <div className="flex gap-1">
            <input
              autoFocus
              aria-label={`Nombre del ejercicio nuevo de ${fila.grupo}`}
              value={nombreNuevo}
              maxLength={80}
              placeholder="Nombre del ejercicio"
              onChange={(e) => setNombreNuevo(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && nombreNuevo.trim()) crear();
                if (e.key === "Escape") setNombreNuevo(null);
              }}
              className={CONTROL}
            />
            <Boton
              tamano="chico"
              className="min-h-10"
              onClick={crear}
              cargando={creando}
              disabled={!nombreNuevo.trim()}
            >
              Crear
            </Boton>
            <button
              type="button"
              className={`${ICONO} size-10`}
              aria-label="Cancelar ejercicio nuevo"
              onClick={() => setNombreNuevo(null)}
            >
              ✕
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-1 text-sm text-error">
            {error}
          </p>
        )}
      </Celda>

      <Celda etiqueta="Series" className="col-span-4 lg:col-span-1">
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={50}
          value={fila.series ?? ""}
          placeholder="-"
          onChange={(e) =>
            alCambiar({ series: e.target.value === "" ? null : Number(e.target.value) })
          }
          className={CONTROL}
        />
      </Celda>
      <Celda etiqueta="Repeticiones" className="col-span-4 lg:col-span-1">
        <input
          value={fila.repeticiones}
          maxLength={40}
          placeholder="-"
          onChange={(e) => alCambiar({ repeticiones: e.target.value })}
          className={CONTROL}
        />
      </Celda>
      <Celda etiqueta="Descanso (seg)" className="col-span-4 lg:col-span-1">
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={3600}
          step={5}
          value={fila.descanso_seg ?? ""}
          placeholder="-"
          onChange={(e) =>
            alCambiar({
              descanso_seg: e.target.value === "" ? null : Number(e.target.value),
            })
          }
          className={CONTROL}
        />
      </Celda>
      <Celda etiqueta="Notas / obs." className="col-span-12 lg:col-span-1">
        <input
          value={fila.indicaciones}
          maxLength={300}
          placeholder="Ej.: 12 kg, superserie 1"
          onChange={(e) => alCambiar({ indicaciones: e.target.value })}
          className={CONTROL}
        />
      </Celda>
    </li>
  );
}

/** Celda con etiqueta: visible en celular, solo para lectores de pantalla en
 *  pantallas grandes (ahí ya está el encabezado de la planilla). */
function Celda({
  etiqueta,
  className = "",
  children,
}: {
  etiqueta: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-1 block text-xs text-texto-suave lg:sr-only">{etiqueta}</span>
      {children}
    </label>
  );
}
