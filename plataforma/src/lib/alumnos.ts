export const ESTADOS = ["activo", "pausado", "baja"] as const;
export type EstadoAlumno = (typeof ESTADOS)[number];

export type Alumno = {
  id: string;
  nombre: string;
  apellido: string;
  email: string | null;
  telefono: string | null;
  fecha_nacimiento: string | null;
  objetivo: string | null;
  notas: string | null;
  estado: EstadoAlumno;
  fecha_alta: string;
};

export const COLUMNAS_ALUMNO =
  "id, nombre, apellido, email, telefono, fecha_nacimiento, objetivo, notas, estado, fecha_alta";

export const ETIQUETA_ESTADO: Record<
  EstadoAlumno,
  { texto: string; tono: "exito" | "alerta" | "neutro" }
> = {
  activo: { texto: "Activo", tono: "exito" },
  pausado: { texto: "Pausado", tono: "alerta" },
  baja: { texto: "Baja", tono: "neutro" },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const esUuid = (valor: string) => UUID.test(valor);

export const nombreCompleto = (a: Pick<Alumno, "nombre" | "apellido">) =>
  `${a.nombre} ${a.apellido}`.trim();

/** Enlace para abrir el chat de WhatsApp. Requiere el número con código de
 *  país; devuelve null si el teléfono no tiene suficientes dígitos. */
export function enlaceWhatsApp(telefono: string | null, mensaje?: string) {
  const digitos = (telefono ?? "").replace(/\D/g, "");
  if (digitos.length < 10) return null;
  const texto = mensaje ? `?text=${encodeURIComponent(mensaje)}` : "";
  return `https://wa.me/${digitos}${texto}`;
}

// Las fechas de la base llegan como "AAAA-MM-DD" (sin hora). Se formatean en
// UTC para que no se corran un día según la zona horaria.
const FORMATO_FECHA = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
export const formatearFecha = (fecha: string) =>
  FORMATO_FECHA.format(new Date(`${fecha}T00:00:00Z`));

export function edad(fechaNacimiento: string, hoy: Date) {
  const [anio, mes, dia] = fechaNacimiento.split("-").map(Number);
  const cumplioEsteAnio =
    hoy.getMonth() + 1 > mes || (hoy.getMonth() + 1 === mes && hoy.getDate() >= dia);
  return hoy.getFullYear() - anio - (cumplioEsteAnio ? 0 : 1);
}
