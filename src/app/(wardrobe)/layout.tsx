import { Navigation } from "@/components/navigation";
import { requireUser } from "@/server/session";
import { UsageReminder } from "@/components/usage-reminder";
import { SyncStatus } from "@/modules/sync/status";
import { NavigationExperience } from "@/components/navigation-experience";

export default async function WardrobeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  return (
    <div className="app-shell" data-theme={user.theme}>
      <a className="skip-link" href="#content">
        Ir al contenido
      </a>
      <UsageReminder userId={user.id} enabled={user.notificationsEnabled} />
      <Navigation
        name={user.name}
        email={user.email}
        avatar={Boolean(user.avatar)}
      />
      <main id="content" className="workspace">
        <SyncStatus userId={user.id} sessionId={user.offlineSession} />
        <NavigationExperience>{children}</NavigationExperience>
      </main>
    </div>
  );
}
