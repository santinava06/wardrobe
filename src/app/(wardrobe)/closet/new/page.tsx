import { Empty, PageTitle } from "@/components/ui";
import { ItemForm } from "@/modules/closet/item-form";
import { categories } from "@/modules/closet/queries";
import { requireUser } from "@/server/session";

export const metadata = { title: "Agregar prenda" };
export default async function NewClothing() {
  const user = await requireUser();
  const options = await categories(user.id);
  return (
    <>
      <PageTitle
        title="Agregar prenda"
        description="Cargá fotos y los detalles que quieras recordar."
      />
      {options.length ? (
        <ItemForm categories={options} />
      ) : (
        <Empty
          title="Creá una categoría"
          description="Cada prenda necesita una categoría."
          href="/closet/categories"
          label="Crear categoría"
        />
      )}
    </>
  );
}
