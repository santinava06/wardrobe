"use client";
import { useActionState } from "react";
import { Feedback } from "@/components/feedback";
import { deleteCategory, saveCategory } from "./actions";
import { DeleteForm } from "./delete-form";
import type { ClosetCategory } from "./queries";

export function CategoryEditor({
  category,
  roots,
}: {
  category?: ClosetCategory;
  roots?: ClosetCategory[];
}) {
  const [state, action, pending] = useActionState(
    saveCategory.bind(null, category?.id ?? null),
    {},
  );
  return (
    <div className={category ? "category-row" : "category-create"}>
      <form action={action}>
        <div className="category-fields">
          <label>
            <span className={category ? "visually-hidden" : ""}>
              {category ? "Nombre de " + category.name : "Nombre"}
            </span>
            <input
              name="name"
              required
              minLength={2}
              maxLength={60}
              defaultValue={category?.name}
            />
          </label>
          {roots && (
            <label>
              Categoría principal
              <select name="parentId">
                <option value="">Ninguna</option>
                {roots.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            className={category ? "button button--outline" : "button button--primary"}
            disabled={pending}
          >
            {pending
              ? "Guardando…"
              : category
                ? "Renombrar"
                : "Crear categoría"}
          </button>
        </div>
        <Feedback state={state} />
      </form>
      {category && (
        <DeleteForm
          compact
          action={deleteCategory.bind(null, category.id)}
          name={category.name}
        />
      )}
    </div>
  );
}
