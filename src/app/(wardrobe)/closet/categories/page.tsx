import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageTitle } from "@/components/ui";
import { CategoryEditor } from "@/modules/closet/category-manager";
import { categories } from "@/modules/closet/queries";
import { requireUser } from "@/server/session";

export const metadata = { title: "Categorías" };
export default async function Categories() {
  const user = await requireUser();
  const all = await categories(user.id);
  const roots = all.filter((category) => !category.parentId);
  return (
    <>
      <Link href="/closet" className="text-link back-link">
        <ArrowLeft size={16} />
        Mi armario
      </Link>
      <PageTitle
        title="Categorías"
        description="Creá, renombrá o eliminá categorías y subcategorías."
      />
      <div className="settings-grid">
        <section className="panel">
          <h2>Categorías de mi armario</h2>
          {roots.length === 0 && <p>Todavía no hay categorías.</p>}
          {roots.map((root) => (
            <div className="category-group" key={root.id}>
              <CategoryEditor category={root} />
              {all
                .filter((category) => category.parentId === root.id)
                .map((child) => (
                  <div className="category-child" key={child.id}>
                    <CategoryEditor category={child} />
                  </div>
                ))}
            </div>
          ))}
        </section>
        <section className="panel">
          <h2>Nueva categoría</h2>
          <CategoryEditor roots={roots} />
        </section>
      </div>
    </>
  );
}
