"use client";
import { useActionState } from "react";
import { Heart } from "lucide-react";
import { Feedback } from "@/components/feedback";
import { setFavorite } from "./actions";

export function FavoriteButton({
  id,
  favorite,
  name,
}: {
  id: string;
  favorite: boolean;
  name: string;
}) {
  const [state, action, pending] = useActionState(
    setFavorite.bind(null, id, !favorite),
    {},
  );
  return (
    <form action={action} className="favorite-form">
      <button
        className="icon-button favorite"
        disabled={pending}
        aria-pressed={pending ? !favorite : favorite}
        aria-busy={pending || undefined}
        aria-label={"Favorito: " + name}
      >
        <Heart size={18} fill={(pending ? !favorite : favorite) ? "currentColor" : "none"} />
      </button>
      <Feedback state={state} />
    </form>
  );
}
