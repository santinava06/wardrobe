"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Feedback } from "@/components/feedback";
import { SubmitButton } from "@/components/submit-button";
import { authenticate } from "./actions";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [state, action, pending] = useActionState(
    authenticate.bind(null, mode),
    {},
  );
  const register = mode === "register";
  return (
    <>
      <form className="form-stack" action={action}>
        {register && (
          <label>
            Nombre
            <input
              name="name"
              autoComplete="name"
              minLength={2}
              maxLength={80}
              required
            />
          </label>
        )}
        <label>
          Correo electrónico
          <input
            type="email"
            name="email"
            autoComplete="email"
            placeholder="nombre@ejemplo.com"
            maxLength={254}
            required
          />
        </label>
        <label>
          Contraseña
          <input
            name="password"
            type="password"
            autoComplete={register ? "new-password" : "current-password"}
            minLength={register ? 12 : undefined}
            maxLength={128}
            required
          />
        </label>
        {register && <p className="field-hint">Usá al menos 12 caracteres.</p>}
        <Feedback state={state} />
        <SubmitButton className="button button--primary button--full" pending={pending} pendingLabel={register ? "Creando cuenta…" : "Iniciando sesión…"}>
          {register ? "Crear cuenta" : "Iniciar sesión"}
          <ArrowRight size={17} />
        </SubmitButton>
      </form>
      <p className="auth-switch">
        {register ? "¿Ya tenés cuenta?" : "¿Todavía no tenés cuenta?"}{" "}
        <Link href={register ? "/login" : "/register"}>
          {register ? "Iniciar sesión" : "Crear cuenta"}
        </Link>
      </p>
    </>
  );
}
