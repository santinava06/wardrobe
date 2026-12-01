"use client";
import { useEffect, useId, useState } from "react";
import Image from "next/image";
import { Camera, Crop, ImagePlus, X } from "lucide-react";
import { acceptedTypes, maxImageBytes, maxPhotos } from "./validation";

export type DraftPhoto = { file: File; square: boolean; focusX: number; focusY: number };

function Preview({
  photo,
  index,
  onEditCrop,
  onRemove,
  preparing,
}: {
  photo: DraftPhoto;
  index: number;
  onEditCrop: () => void;
  onRemove: () => void;
  preparing: boolean;
}) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const reader = new FileReader();
    reader.onload = () => setUrl(String(reader.result));
    reader.readAsDataURL(photo.file);
    return () => reader.abort();
  }, [photo.file]);
  return (
    <div className="preview-tile">
      {(!url || preparing) && <span className="photo-preparing" role="status">Preparando foto…</span>}
      {url && (
        <Image
          src={url}
          alt={"Foto nueva " + (index + 1)}
          fill
          unoptimized
          className={photo.square ? "cover" : "contain"}
          style={photo.square ? { objectPosition: `${photo.focusX}% ${photo.focusY}%` } : undefined}
        />
      )}
      <button
        type="button"
        className="icon-button remove-photo"
        aria-label={"Quitar foto nueva " + (index + 1)}
        onClick={onRemove}
        disabled={preparing}
      >
        <X size={16} />
      </button>
      <button
        type="button"
        className="icon-button crop-photo"
        aria-label={"Recortar al cuadrado la foto " + (index + 1)}
        aria-pressed={photo.square}
        onClick={onEditCrop}
        disabled={preparing}
      >
        <Crop size={16} />
      </button>
    </div>
  );
}

export function PhotoPicker({
  existing,
  photos,
  setPhotos,
  removeExisting,
  preparing = [],
}: {
  existing: { id: string }[];
  photos: DraftPhoto[];
  setPhotos: (photos: DraftPhoto[]) => void;
  removeExisting: (id: string) => void;
  preparing?: number[];
}) {
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const libraryId = useId();
  const cameraId = useId();
  const total = existing.length + photos.length;
  function add(files: FileList | null) {
    if (!files?.length) return;
    const next = Array.from(files);
    if (total + next.length > maxPhotos)
      return setError("Podés cargar hasta 5 fotos.");
    if (
      next.some(
        (file) =>
          !acceptedTypes.includes(file.type) ||
          !file.size ||
          file.size > maxImageBytes,
      )
    )
      return setError("Usá archivos JPEG, PNG o WebP de hasta 10 MB.");
    setError("");
    setPhotos([...photos, ...next.map((file) => ({ file, square: false, focusX: 50, focusY: 50 }))]);
  }
  return (
    <section className="panel photo-panel">
      <h2>Fotografías</h2>
      <p className="panel-description">
        La primera foto será la portada. Podés recortar las fotos nuevas al
        cuadrado y elegir el encuadre.
      </p>
      {total > 0 && (
        <div className="preview-grid">
          {existing.map(({ id }, index) => (
            <div className="preview-tile" key={id}>
              <Image
                src={"/api/images/" + id}
                alt={"Foto guardada " + (index + 1)}
                fill
                unoptimized
                className="cover"
              />
              <button
                type="button"
                className="icon-button remove-photo"
                aria-label={"Quitar foto guardada " + (index + 1)}
                onClick={() => removeExisting(id)}
              >
                <X size={16} />
              </button>
            </div>
          ))}
          {photos.map((photo, index) => (
            <Preview
              key={photo.file.name + index}
              photo={photo}
              index={index}
              preparing={preparing.includes(index)}
              onEditCrop={() => {
                setPhotos(photos.map((entry, i) => i === index ? { ...entry, square: true } : entry));
                setEditing(index);
              }}
              onRemove={() => setPhotos(photos.filter((_, i) => i !== index))}
            />
          ))}
        </div>
      )}
      {editing !== null && photos[editing] && (
        <CropDialog
          photo={photos[editing]}
          index={editing}
          onChange={(focus) => setPhotos(photos.map((entry, i) => i === editing ? { ...entry, ...focus } : entry))}
          onClose={() => setEditing(null)}
        />
      )}
      {total < maxPhotos && preparing.length === 0 && (
        <>
          <div className="upload-area">
            <ImagePlus size={29} strokeWidth={1.4} aria-hidden />
            <p>JPEG, PNG o WebP · Hasta 10 MB por foto</p>
            <div className="actions">
              <input
                className="visually-hidden upload-input"
                id={libraryId}
                type="file"
                accept={acceptedTypes.join(",")}
                multiple
                onChange={(e) => {
                  add(e.currentTarget.files);
                  e.currentTarget.value = "";
                }}
              />
              <label className="button button--outline" htmlFor={libraryId}>
                Elegir fotos
              </label>
              <input
                className="visually-hidden upload-input"
                id={cameraId}
                type="file"
                accept={acceptedTypes.join(",")}
                capture="environment"
                onChange={(e) => {
                  add(e.currentTarget.files);
                  e.currentTarget.value = "";
                }}
              />
              <label
                className="button button--outline camera-button"
                htmlFor={cameraId}
              >
                <Camera size={17} />
                Cámara
              </label>
            </div>
          </div>
        </>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

function CropDialog({ photo, index, onChange, onClose }: { photo: DraftPhoto; index: number; onChange: (focus: Partial<Pick<DraftPhoto, "focusX" | "focusY">>) => void; onClose: () => void }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const reader = new FileReader();
    reader.onload = () => setUrl(String(reader.result));
    reader.readAsDataURL(photo.file);
    return () => reader.abort();
  }, [photo.file]);
  return <dialog className="crop-dialog" open aria-labelledby={`crop-title-${index}`}><h2 id={`crop-title-${index}`}>Ajustar encuadre</h2><p className="panel-description">Mové los controles para elegir qué parte se conservará en el recorte cuadrado.</p><div className="crop-stage">{url && <Image src={url} alt={`Vista previa de la foto ${index + 1}`} fill unoptimized className="cover" style={{ objectPosition: `${photo.focusX}% ${photo.focusY}%` }} />}</div><div className="crop-sliders"><label>Horizontal<input type="range" min="0" max="100" value={photo.focusX} onChange={(event) => onChange({ focusX: Number(event.target.value) })} /></label><label>Vertical<input type="range" min="0" max="100" value={photo.focusY} onChange={(event) => onChange({ focusY: Number(event.target.value) })} /></label></div><div className="actions"><button type="button" className="button button--primary" onClick={onClose}>Aplicar recorte</button><button type="button" className="button button--outline" onClick={onClose}>Cancelar</button></div></dialog>;
}
