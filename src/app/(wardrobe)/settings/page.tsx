import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageTitle } from "@/components/ui";
import { SignOutForm } from "@/modules/account/sign-out-form";
import { ProfileForm } from "@/modules/account/profile-form";
import { requireUser } from "@/server/session";
import { BackupPanel } from "@/modules/backup/backup-panel";

export const metadata = { title: "Ajustes" };
export default async function Settings() {
  const user = await requireUser();
  return (
    <>
      <PageTitle
        title="Ajustes"
        description="Administrá tu perfil y tu armario."
      />
      <div className="settings-grid">
        <section className="panel">
          <h2>Perfil</h2>
          <ProfileForm user={user} />
        </section>
        <div className="form-stack">
          <BackupPanel />
          <section className="panel">
            <h2>Categorías</h2>
            <p className="panel-description">
              Organizá las prendas con tus propias categorías y subcategorías.
            </p>
            <Link className="button button--outline" href="/closet/categories">
              Administrar categorías
              <ArrowUpRight size={16} />
            </Link>
          </section>
          <section className="panel">
            <h2>Sesión</h2>
            <SignOutForm userId={user.id} sessionId={user.offlineSession} />
          </section>
        </div>
      </div>
    </>
  );
}
