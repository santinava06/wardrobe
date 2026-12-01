"use client";
import { useActionState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Feedback } from "@/components/feedback";
import { SubmitButton } from "@/components/submit-button";
import type { Clothing } from "@/modules/closet/queries";
import { seasons } from "@/modules/closet/validation";
import { saveOutfit } from "./actions";
import { CoverPicker } from "./cover-picker";

type Initial = {
  id: string;
  name: string;
  description: string;
  occasion: string;
  season: string;
  style: string;
  updatedAt: Date;
  itemIds: string[];
  coverImage: string | null;
};
export function OutfitForm({
  clothing,
  outfit,
  initialItemIds = [],
  defaults,
}: {
  clothing: Clothing[];
  outfit?: Initial;
  initialItemIds?: string[];
  defaults?: { name: string; season: string; occasion: string; style: string };
}) {
  const [state, action, pending] = useActionState(
    saveOutfit.bind(null, outfit?.id ?? null),
    {},
  );
  return (
    <form action={action} className="form-stack content-form">
      {outfit && (
        <input
          type="hidden"
          name="updatedAt"
          value={new Date(outfit.updatedAt).toISOString()}
        />
      )}
      <section className="panel form-stack">
        <h2>Detalles</h2>
        <label>
          Nombre
          <input
            name="name"
            required
            minLength={2}
            maxLength={100}
            defaultValue={outfit?.name ?? defaults?.name}
          />
        </label>
        <label>
          Descripción
          <textarea
            name="description"
            maxLength={1200}
            defaultValue={outfit?.description ?? ""}
          />
        </label>
        <div className="field-pair">
          <label>
            Ocasión
            <input
              name="occasion"
              maxLength={100}
              defaultValue={outfit?.occasion ?? defaults?.occasion ?? ""}
            />
          </label>
          <label>
            Estilo
            <input
              name="style"
              maxLength={80}
              defaultValue={outfit?.style ?? defaults?.style ?? ""}
            />
          </label>
        </div>
        <label>
          Temporada
          <select
            name="season"
            defaultValue={outfit?.season || defaults?.season || seasons[0]}
          >
            {seasons.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </section>
      <CoverPicker
        outfitId={outfit?.id}
        hasCover={Boolean(outfit?.coverImage)}
      />
      <section className="panel">
        <h2>Prendas</h2>
        <p>Seleccioná las prendas que forman este outfit.</p>
        <div className="outfit-picker">
          {clothing.map((item) => (
            <label className="outfit-choice" key={item.id}>
              <input
                type="checkbox"
                name="items"
                value={item.id}
                defaultChecked={
                  outfit
                    ? outfit.itemIds.includes(item.id)
                    : initialItemIds.includes(item.id)
                }
              />
              <span className="outfit-thumb">
                {item.images[0] && (
                  <Image
                    fill
                    unoptimized
                    className="cover"
                    src={"/api/images/" + item.images[0].id + "?size=thumb"}
                    alt=""
                    sizes="120px"
                  />
                )}
              </span>
              <span>{item.name}</span>
            </label>
          ))}
        </div>
        {clothing.length === 0 && (
          <p>Agregá una prenda a tu armario para crear un outfit.</p>
        )}
      </section>
      <Feedback state={state} />
      <div className="actions">
        <Link className="button button--outline" href="/outfits">
          Cancelar
        </Link>
        <SubmitButton pending={pending} pendingLabel="Guardando outfit…" disabled={!clothing.length}>Guardar outfit</SubmitButton>
      </div>
    </form>
  );
}
