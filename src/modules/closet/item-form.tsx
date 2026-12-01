"use client";

import Link from "next/link";
import { useActionState, useRef, useState, useTransition } from "react";
import { SubmitButton } from "@/components/submit-button";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Feedback } from "@/components/feedback";
import { saveClothing } from "./actions";
import { PhotoPicker, type DraftPhoto } from "./photo-picker";
import type { ClosetCategory, Clothing } from "./queries";
import { colors, itemSchema, seasons, statuses } from "./validation";

async function cropSquare(photo: DraftPhoto) {
  if (!photo.square) return photo.file;
  const image = await createImageBitmap(photo.file);
  const side = Math.min(image.width, image.height);
  const x = ((image.width - side) * photo.focusX) / 100;
  const y = ((image.height - side) * photo.focusY) / 100;
  const canvas = document.createElement("canvas");
  canvas.width = side;
  canvas.height = side;
  canvas.getContext("2d")?.drawImage(image, x, y, side, side, 0, 0, side, side);
  image.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
  if (!blob) throw new Error("No se pudo recortar la foto.");
  return new File([blob], photo.file.name.replace(/\.[^.]+$/, ".webp"), { type: "image/webp" });
}

export function ItemForm({
  categories,
  item,
  returnTo,
}: {
  categories: ClosetCategory[];
  item?: Clothing;
  returnTo?: string;
}) {
  const [state, save, pending] = useActionState(
    saveClothing.bind(null, item?.id ?? null),
    {},
  );
  const [, startTransition] = useTransition();
  const [photos, setPhotos] = useState<DraftPhoto[]>([]);
  const [existing, setExisting] = useState(item?.images ?? []);
  const [photoError, setPhotoError] = useState("");
  const [preparing, setPreparing] = useState<number[]>([]);
  const preparingRef = useRef(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof itemSchema>>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      name: item?.name ?? "",
      description: item?.description ?? "",
      categoryId: item?.categoryId ?? "",
      primaryColor: item?.primaryColor as (typeof colors)[number] | undefined,
      secondaryColors: item?.secondaryColors.join(", ") ?? "",
      brand: item?.brand ?? "",
      season: (item?.season ?? seasons[0]) as (typeof seasons)[number],
      style: item?.style ?? "",
      occasion: item?.occasion ?? "",
      status: item?.status ?? "AVAILABLE",
    },
  });
  const submit = async (values: z.infer<typeof itemSchema>) => {
    if (preparingRef.current || pending) return;
    if (!existing.length && !photos.length)
      return setPhotoError("Agregá al menos una foto.");
    setPhotoError("");
    const data = new FormData();
    for (const [key, value] of Object.entries(values)) data.set(key, value);
    for (const photo of existing) data.append("keep", photo.id);
    preparingRef.current = true;
    setPreparing(photos.map((_, index) => index));
    try {
      const results = await Promise.allSettled(photos.map(async (photo, index) => {
        try { return await cropSquare(photo); }
        finally { setPreparing((current) => current.filter((value) => value !== index)); }
      }));
      const uploads = results.map((result) => {
        if (result.status === "rejected") throw result.reason;
        return result.value;
      });
      uploads.forEach((file, index) => {
        data.append("photos", file);
        if (photos[index].square) data.append("crop", String(index));
      });
    } catch {
      preparingRef.current = false;
      return setPhotoError("No pudimos preparar el recorte. Probá con otra foto.");
    }
    if (item) data.set("updatedAt", new Date(item.updatedAt).toISOString());
    if (returnTo) data.set("returnTo", returnTo);
    startTransition(() => save(data));
    preparingRef.current = false;
  };
  return (
    <form onSubmit={(event) => void handleSubmit(submit)(event)} noValidate className="item-form content-form">
      <div>
        <PhotoPicker
          existing={existing}
          photos={photos}
          preparing={preparing}
          setPhotos={(next) => {
            setPhotos(next);
            setPhotoError("");
          }}
          removeExisting={(id) =>
            setExisting(existing.filter((photo) => photo.id !== id))
          }
        />
        {photoError && (
          <p className="form-error" role="alert">
            {photoError}
          </p>
        )}
      </div>
      <section className="panel form-stack">
        <h2>Detalles de la prenda</h2>
        <label>
          Nombre
          <input
            {...register("name")}
            required
            maxLength={100}
            placeholder="Ej. Camisa de lino"
          />
        </label>
        <div className="field-pair">
          <label>
            <span id="item-category-label">Categoría</span>
            <select
              aria-labelledby="item-category-label"
              {...register("categoryId")}
              required
            >
              <option value="">Elegí una categoría</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.parent ? category.parent.name + " / " : ""}
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span id="item-color-label">Color principal</span>
            <select
              aria-labelledby="item-color-label"
              {...register("primaryColor")}
              required
              defaultValue={item?.primaryColor ?? ""}
            >
              <option value="">Elegí un color</option>
              {colors.map((color) => (
                <option key={color}>{color}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="field-pair">
          <label>
            Colores secundarios
            <input
              {...register("secondaryColors")}
              placeholder="Separados por comas"
              maxLength={200}
            />
          </label>
          <label>
            Marca
            <input {...register("brand")} maxLength={100} />
          </label>
        </div>
        <div className="field-pair">
          <label>
            Temporada
            <select {...register("season")}>
              {seasons.map((season) => (
                <option key={season}>{season}</option>
              ))}
            </select>
          </label>
          <label>
            Estilo
            <input
              {...register("style")}
              required
              placeholder="Ej. Casual"
              maxLength={80}
            />
          </label>
        </div>
        <div className="field-pair">
          <label>
            Ocasión
            <input {...register("occasion")} maxLength={100} />
          </label>
          <label>
            Disponibilidad
            <select {...register("status")}>
              {Object.entries(statuses).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Descripción
          <textarea {...register("description")} rows={3} maxLength={1200} />
        </label>
        {Object.values(errors).length > 0 && (
          <ul role="alert" className="form-error">
            {Object.entries(errors).map(([key, error]) => (
              <li key={key}>{error.message}</li>
            ))}
          </ul>
        )}
        <Feedback state={state} />
        <div className="actions">
          <Link
            className="button button--outline"
            href={item ? `/closet/${item.id}${returnTo ? `?from=${encodeURIComponent(returnTo)}` : ""}` : "/closet"}
          >
            Cancelar
          </Link>
          <SubmitButton pending={pending || preparing.length > 0} pendingLabel={preparing.length ? "Preparando fotos…" : "Guardando prenda…"}>Guardar prenda</SubmitButton>
        </div>
      </section>
    </form>
  );
}
