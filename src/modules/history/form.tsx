"use client";
import { useActionState } from "react";
import Link from "next/link";
import { Feedback } from "@/components/feedback";
import { SubmitButton } from "@/components/submit-button";
import { saveHistory } from "./actions";

type History = {
  id: string;
  outfitId: string;
  usedAt: string;
  notes: string;
  updatedAt: string;
};
export function HistoryForm({
  outfits,
  history,
  initialDate,
}: {
  outfits: { id: string; name: string }[];
  history?: History;
  initialDate: string;
}) {
  const [state, action, pending] = useActionState(
    saveHistory.bind(null, history?.id ?? null),
    {},
  );
  return (
    <form className="panel form-stack history-form" action={action}>
      {history && (
        <input type="hidden" name="updatedAt" value={history.updatedAt} />
      )}
      <label>
        Fecha
        <input
          type="date"
          name="usedAt"
          defaultValue={history?.usedAt ?? initialDate}
          min="1000-01-01"
          max="9999-12-31"
          required
        />
      </label>
      <label>
        Outfit
        <select
          aria-label="Outfit"
          name="outfitId"
          defaultValue={history?.outfitId ?? ""}
          required
        >
          <option value="">Elegí un outfit</option>
          {outfits.map((outfit) => (
            <option value={outfit.id} key={outfit.id}>
              {outfit.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Notas
        <textarea
          name="notes"
          rows={3}
          maxLength={1200}
          defaultValue={history?.notes ?? ""}
        />
      </label>
      <Feedback state={state} />
      <div className="actions">
        <Link className="button button--outline" href="/calendar">
          Cancelar
        </Link>
        <SubmitButton pending={pending} pendingLabel="Guardando registro…" disabled={!outfits.length}>Guardar registro</SubmitButton>
      </div>
      {!outfits.length && (
        <p>
          Primero necesitás{" "}
          <Link className="text-link" href="/outfits/new">
            crear un outfit
          </Link>
          .
        </p>
      )}
    </form>
  );
}
