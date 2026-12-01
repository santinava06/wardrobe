"use client";
import { useActionState, useRef } from "react";
import { Trash2 } from "lucide-react";
import { Feedback } from "@/components/feedback";
import { SubmitButton } from "@/components/submit-button";
import type { FormState } from "@/server/errors";

export function DeleteForm({
  action,
  name,
  compact = false,
}: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  name: string;
  compact?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, remove, pending] = useActionState(
    async (state: FormState, data: FormData) => {
      const result = await action(state, data);
      if (!result.error) dialog.current?.close();
      return result;
    },
    {},
  );
  return (
    <>
      <button
        className={compact ? "icon-button" : "button button--outline"}
        aria-label={"Eliminar " + name}
        type="button"
        onClick={() => dialog.current?.showModal()}
      >
        <Trash2 size={17} />
        {!compact && "Eliminar"}
      </button>
      <dialog ref={dialog} aria-label={"Eliminar " + name}>
        <h2>¿Eliminar {name}?</h2>
        <p>Esta acción es permanente.</p>
        <form action={remove}>
          <Feedback state={state} />
          <div className="actions">
            <button
              className="button button--outline"
              type="button"
              onClick={() => dialog.current?.close()}
              disabled={pending}
            >
              Cancelar
            </button>
            <SubmitButton className="button button--danger" pending={pending} pendingLabel="Eliminando…">Eliminar</SubmitButton>
          </div>
        </form>
      </dialog>
    </>
  );
}
