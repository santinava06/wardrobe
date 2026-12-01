"use client";
import { useActionState, useRef } from "react";
import { Download, Upload } from "lucide-react";
import { Feedback } from "@/components/feedback";
import { SubmitButton } from "@/components/submit-button";
import { restoreBackup } from "./actions";

export function BackupPanel() {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(
    async (previous: { error?: string; success?: string }, data: FormData) => {
      const result = await restoreBackup(previous, data);
      dialog.current?.close();
      if (result.success) form.current?.reset();
      return result;
    },
    {},
  );
  return (
    <section className="panel form-stack">
      <h2>Datos y copias de seguridad</h2>
      <p>
        Descargá una copia JSON con tu perfil, categorías, prendas, fotos,
        outfits e historial. La copia admite hasta 50 MB.
      </p>
      <div>
        <a className="button button--outline" href="/api/backup" download>
          <Download size={17} />
          Descargar copia
        </a>
      </div>
      <form ref={form} className="form-stack" action={action}>
        <label>
          Archivo de copia
          <input
            type="file"
            name="backup"
            accept=".json,application/json"
            required
          />
        </label>
        <Feedback state={state} />
        <div>
          <button
            type="button"
            className="button button--outline"
            disabled={pending}
            onClick={() => {
              if (form.current?.reportValidity()) dialog.current?.showModal();
            }}
          >
            <Upload size={17} />
            Restaurar copia
          </button>
        </div>
        <dialog ref={dialog} aria-label="Restaurar copia">
          <h2>¿Restaurar esta copia?</h2>
          <p>
            Se agregarán las prendas, outfits y registros de la copia. Se
            actualizarán el perfil y las preferencias. Si restaurás el mismo
            archivo otra vez, se crearán duplicados.
          </p>
          <div className="actions">
            <button
              type="button"
              className="button button--outline"
              disabled={pending}
              onClick={() => dialog.current?.close()}
            >
              Cancelar
            </button>
            <SubmitButton pending={pending} pendingLabel="Restaurando copia…">Restaurar</SubmitButton>
          </div>
        </dialog>
      </form>
    </section>
  );
}
