"use client";
import { useActionState } from "react";
import { Heart } from "lucide-react";
import { Feedback } from "@/components/feedback";
import { favoriteOutfit } from "./actions";
export function OutfitFavorite({
  id,
  favorite,
  name,
}: {
  id: string;
  favorite: boolean;
  name: string;
}) {
  const [state, action, pending] = useActionState(
    favoriteOutfit.bind(null, id, !favorite),
    {},
  );
  return (
    <form action={action}>
      <button
        className="button button--outline favorite"
        disabled={pending}
        aria-pressed={pending ? !favorite : favorite}
        aria-busy={pending || undefined}
      >
        <Heart size={16} fill={(pending ? !favorite : favorite) ? "currentColor" : "none"} />
        {pending ? "Actualizando…" : favorite ? "Quitar favorito" : "Favorito"}
        <span className="visually-hidden"> {name}</span>
      </button>
      <Feedback state={state} />
    </form>
  );
}
