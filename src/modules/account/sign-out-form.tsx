"use client";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { signOut } from "./actions";

export function SignOutForm({
  userId,
  sessionId,
}: {
  userId: string;
  sessionId: string;
}) {
  const [error, setError] = useState("");
  return (
    <form
      action={async () => {
        try {
          const path = "/offline-store.js";
          const offline: {
            lockAccount: (id: string, session: string) => Promise<void>;
          } = await import(/* webpackIgnore: true */ path);
          await offline.lockAccount(userId, sessionId);
        } catch (error) {
          console.error("Wardrobe offline lock", error);
          setError(
            "No pudimos bloquear los datos locales. Intentá nuevamente antes de cerrar sesión.",
          );
          return;
        }
        await signOut();
      }}
    >
      <button className="button button--outline">
        <LogOut size={17} />
        Cerrar sesión
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
