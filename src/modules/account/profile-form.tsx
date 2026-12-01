"use client";
import { useActionState, useState } from "react";
import Image from "next/image";
import { Feedback } from "@/components/feedback";
import { SubmitButton } from "@/components/submit-button";
import { acceptedTypes, maxImageBytes } from "@/modules/closet/validation";
import { updateProfile } from "./actions";

type User = {
  name: string;
  email: string;
  theme: string;
  avatar: string | null;
  city: string;
  temperatureUnit: string;
  stylePreferences: string[];
  notificationsEnabled: boolean;
};
export function ProfileForm({ user }: { user: User }) {
  const [state, action, pending] = useActionState(updateProfile, {});
  const [preview, setPreview] = useState("");
  const [removed, setRemoved] = useState(false);
  const [enabled, setEnabled] = useState(user.notificationsEnabled);
  const [message, setMessage] = useState("");
  return (
    <form className="form-stack" action={action}>
      <div className="profile-photo">
        {preview || (user.avatar && !removed) ? (
          <Image
            src={preview || "/api/profile/avatar"}
            alt="Foto de perfil"
            width={80}
            height={80}
            unoptimized
          />
        ) : (
          <span className="avatar avatar-large">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
        )}
      </div>
      <label>
        Foto de perfil
        <input
          type="file"
          name="avatar"
          accept={acceptedTypes.join(",")}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            setPreview("");
            if (!file) return;
            if (
              !acceptedTypes.includes(file.type) ||
              file.size > maxImageBytes
            ) {
              event.currentTarget.value = "";
              setMessage("Elegí una foto JPEG, PNG o WebP de hasta 10 MB.");
              return;
            }
            setMessage("");
            const reader = new FileReader();
            reader.onload = () => setPreview(String(reader.result));
            reader.readAsDataURL(file);
          }}
        />
      </label>
      {user.avatar && (
        <label className="cover-remove">
          <input
            type="checkbox"
            name="removeAvatar"
            checked={removed}
            onChange={(e) => setRemoved(e.target.checked)}
          />
          Quitar foto guardada
        </label>
      )}
      <label>
        Nombre
        <input
          name="name"
          defaultValue={user.name}
          required
          minLength={2}
          maxLength={80}
        />
      </label>
      <label>
        Correo electrónico
        <input value={user.email} readOnly />
      </label>
      <label>
        Preferencias de estilo
        <input
          name="stylePreferences"
          defaultValue={user.stylePreferences.join(", ")}
          maxLength={300}
          placeholder="Casual, clásico, deportivo"
        />
      </label>
      <p className="field-hint">Separá los estilos con comas.</p>
      <label>
        Ciudad
        <input
          name="city"
          defaultValue={user.city}
          maxLength={100}
          placeholder="Ej. Buenos Aires"
        />
      </label>
      <label>
        Unidad de temperatura
        <select
          aria-label="Unidad de temperatura"
          name="temperatureUnit"
          defaultValue={user.temperatureUnit}
        >
          <option value="C">Celsius (°C)</option>
          <option value="F">Fahrenheit (°F)</option>
        </select>
      </label>
      <label>
        <span id="profile-theme-label">Apariencia</span>
        <select
          aria-labelledby="profile-theme-label"
          name="theme"
          defaultValue={user.theme}
        >
          <option value="system">Usar ajuste del sistema</option>
          <option value="light">Modo claro</option>
          <option value="dark">Modo oscuro</option>
        </select>
      </label>
      <label className="cover-remove">
        <input
          type="checkbox"
          name="notificationsEnabled"
          checked={enabled}
          onChange={async (event) => {
            if (!event.target.checked) {
              setEnabled(false);
              setMessage("");
              return;
            }
            if (!("Notification" in window)) {
              setMessage("Este navegador no admite notificaciones.");
              return;
            }
            const permission = await Notification.requestPermission();
            if (permission !== "granted") {
              setMessage(
                "Permití las notificaciones en el navegador para activarlas.",
              );
              return;
            }
            setEnabled(true);
            setMessage("");
          }}
        />
        Recordarme registrar mi outfit
      </label>
      <p className="field-hint">
        Una vez por día desde las 20:00, mientras Wardrobe esté abierto. El
        permiso se configura en cada dispositivo.
      </p>
      {enabled && (
        <div>
          <button
            className="button button--outline"
            type="button"
            onClick={async () => {
              if (!("Notification" in window)) {
                setMessage("Este navegador no admite notificaciones.");
                return;
              }
              const permission = await Notification.requestPermission();
              setMessage(
                permission === "granted"
                  ? ""
                  : "Permití las notificaciones en el navegador para activarlas.",
              );
            }}
          >
            Permitir en este dispositivo
          </button>
        </div>
      )}
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <Feedback state={state} />
      <div>
        <SubmitButton pending={pending} pendingLabel="Guardando ajustes…">Guardar ajustes</SubmitButton>
      </div>
    </form>
  );
}
