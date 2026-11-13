"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SUPABASE_CONFIGURADO } from "@/lib/supabase/config";
import { crearClienteServidor } from "@/lib/supabase/servidor";

export type EstadoAuth = {
  error?: string;
  aviso?: string;
  /** Valores a conservar en el formulario tras un error (nunca la contraseña). */
  valores?: { nombre?: string; email?: string };
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SIN_CONFIGURAR =
  "El servicio todavía no está configurado. Volvé a intentar más tarde.";

// Mensajes propios para los errores esperables de Supabase Auth.
const MENSAJES: Record<string, string> = {
  invalid_credentials: "Email o contraseña incorrectos.",
  email_not_confirmed:
    "Todavía no confirmaste tu email. Revisá tu casilla (y la carpeta de spam).",
  user_already_exists: "Ya existe una cuenta con ese email. Probá ingresar.",
  email_exists: "Ya existe una cuenta con ese email. Probá ingresar.",
  weak_password: "La contraseña es muy débil. Usá al menos 8 caracteres.",
  over_email_send_rate_limit:
    "Se enviaron demasiados emails en poco tiempo. Esperá unos minutos.",
  over_request_rate_limit: "Demasiados intentos. Esperá unos minutos.",
  email_address_invalid: "Ese email no es válido.",
  signup_disabled: "El registro está deshabilitado por el momento.",
};

function mensajeDe(error: { code?: string }) {
  return (
    MENSAJES[error.code ?? ""] ??
    "No pudimos completar la operación. Intentá de nuevo en un momento."
  );
}

const texto = (datos: FormData, campo: string) =>
  String(datos.get(campo) ?? "").trim();

export async function registrar(
  _previo: EstadoAuth,
  datos: FormData,
): Promise<EstadoAuth> {
  const nombre = texto(datos, "nombre").slice(0, 80);
  const email = texto(datos, "email").toLowerCase();
  const clave = String(datos.get("clave") ?? "");
  const valores = { nombre, email };

  if (!nombre) return { error: "Ingresá tu nombre.", valores };
  if (!EMAIL.test(email)) return { error: "Ingresá un email válido.", valores };
  if (clave.length < 8) {
    return { error: "La contraseña debe tener al menos 8 caracteres.", valores };
  }
  if (clave.length > 72) {
    return { error: "La contraseña no puede superar los 72 caracteres.", valores };
  }
  if (!SUPABASE_CONFIGURADO) return { error: SIN_CONFIGURAR, valores };

  const origen = (await headers()).get("origin") ?? "";
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: clave,
    options: {
      data: { nombre },
      emailRedirectTo: `${origen}/auth/callback`,
    },
  });

  if (error) return { error: mensajeDe(error), valores };
  if (data.session) redirect("/panel");

  // Con confirmación de email activada no hay sesión hasta abrir el enlace.
  return {
    aviso: `Te enviamos un email a ${email}. Abrí el enlace para activar tu cuenta.`,
  };
}

export async function ingresar(
  _previo: EstadoAuth,
  datos: FormData,
): Promise<EstadoAuth> {
  const email = texto(datos, "email").toLowerCase();
  const clave = String(datos.get("clave") ?? "");
  const valores = { email };

  if (!EMAIL.test(email)) return { error: "Ingresá un email válido.", valores };
  if (!clave) return { error: "Ingresá tu contraseña.", valores };
  if (!SUPABASE_CONFIGURADO) return { error: SIN_CONFIGURAR, valores };

  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: clave,
  });

  if (error) return { error: mensajeDe(error), valores };
  redirect("/panel");
}

export async function salir() {
  if (SUPABASE_CONFIGURADO) {
    const supabase = await crearClienteServidor();
    // "local": cierra solo esta sesión. Por defecto Supabase cierra la sesión
    // en todos los dispositivos del usuario.
    await supabase.auth.signOut({ scope: "local" });
  }
  redirect("/ingresar");
}
