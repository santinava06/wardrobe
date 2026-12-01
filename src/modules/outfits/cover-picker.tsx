"use client";
import { useState } from "react";
import Image from "next/image";
import { acceptedTypes, maxImageBytes } from "@/modules/closet/validation";

export function CoverPicker({
  outfitId,
  hasCover,
}: {
  outfitId?: string;
  hasCover: boolean;
}) {
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [removed, setRemoved] = useState(false);

  return (
    <section className="panel form-stack">
      <h2>Portada opcional</h2>
      <p>Elegí una foto JPEG, PNG o WebP de hasta 10 MB.</p>
      {(preview || (hasCover && !removed)) && (
        <div className="outfit-cover-preview">
          <Image
            src={preview || "/api/outfits/" + outfitId + "/cover"}
            alt="Vista previa de la portada"
            fill
            unoptimized
            className="contain"
            sizes="400px"
          />
        </div>
      )}
      <label>
        Seleccionar portada
        <input
          type="file"
          name="cover"
          accept={acceptedTypes.join(",")}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            setPreview("");
            if (!file) {
              setError("");
              return;
            }
            if (
              !acceptedTypes.includes(file.type) ||
              file.size > maxImageBytes
            ) {
              setError("Elegí una foto JPEG, PNG o WebP de hasta 10 MB.");
              event.currentTarget.value = "";
              return;
            }
            setError("");
            const reader = new FileReader();
            reader.onload = () => setPreview(String(reader.result));
            reader.readAsDataURL(file);
          }}
        />
      </label>
      {hasCover && (
        <label className="cover-remove">
          <input
            type="checkbox"
            name="removeCover"
            checked={removed}
            onChange={(e) => setRemoved(e.target.checked)}
          />
          Quitar portada guardada
        </label>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
