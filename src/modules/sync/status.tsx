"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

type Status = { pending?: number; syncing?: boolean; error?: string };
type OfflineModule = {
  initialize: (
    userId: string,
    notify: (status: Status) => void,
    sessionId: string,
  ) => Promise<void>;
  syncAccount: (
    userId: string,
    notify: (status: Status) => void,
  ) => Promise<void>;
};

export function SyncStatus({
  userId,
  sessionId,
}: {
  userId: string;
  sessionId: string;
}) {
  const [status, setStatus] = useState<Status>({});
  const running = useRef(false);
  const retry = useCallback(async () => {
    if (!navigator.onLine || running.current) return;
    running.current = true;
    setStatus((previous) => ({ ...previous, syncing: true, error: undefined }));
    try {
      const modulePath = "/offline-store.js";
      const offlineModule: OfflineModule = await import(/* webpackIgnore: true */ modulePath);
      let initializationError = false;
      const notify = (value: Status) => {
        if (value.error) initializationError = true;
        setStatus(value);
      };
      await offlineModule.initialize(userId, notify, sessionId);
      if (!initializationError) await offlineModule.syncAccount(userId, notify);
    } catch {
      setStatus((previous) => ({ ...previous, syncing: false, error: "No pudimos acceder a los datos locales. Volvé a intentarlo." }));
    } finally {
      running.current = false;
    }
  }, [userId, sessionId]);
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
  useEffect(() => {
    let mounted = true;
    let offlineModule: OfflineModule | undefined;
    const notify = (value: Status) => {
      if (mounted) setStatus(value);
    };
    const onOnline = () => {
      if (offlineModule)
        void offlineModule.syncAccount(userId, notify).catch(() => notify({ error: "No pudimos acceder a los datos locales. Volvé a intentarlo." }));
    };
    const onFocus = () => {
      if (navigator.onLine && offlineModule)
        void offlineModule.syncAccount(userId, notify).catch(() => notify({ error: "No pudimos acceder a los datos locales. Volvé a intentarlo." }));
    };
    const modulePath = "/offline-store.js";
    import(/* webpackIgnore: true */ modulePath)
      .then((loaded: OfflineModule) => {
        if (!mounted) return;
        offlineModule = loaded;
        void offlineModule.initialize(userId, notify, sessionId);
      })
      .catch(() =>
        notify({ error: "No pudimos preparar la sincronización local." }),
      );
    window.addEventListener("online", onOnline);
    window.addEventListener("focus", onFocus);
    return () => {
      mounted = false;
      window.removeEventListener("online", onOnline);
      window.removeEventListener("focus", onFocus);
    };
  }, [userId, sessionId]);
  const label = !online
    ? "Sin conexión"
    : status.syncing
      ? "Sincronizando…"
      : status.error
        ? "Revisar sincronización"
        : status.pending
          ? status.pending + " cambios pendientes"
          : Object.keys(status).length
            ? "Sincronizado"
            : "Preparando datos locales…";
  return (
    <div className="sync-status">
      <span role="status" aria-live="polite">
        {label}
        {status.pending && (status.syncing || status.error || !online)
          ? " · " + status.pending
          : ""}
      </span>
      {(status.error || Boolean(status.pending)) && <a href="/offline.html">Revisar cambios</a>}
      {online && (status.error || Boolean(status.pending)) && <button type="button" onClick={() => void retry()} disabled={status.syncing}>Reintentar</button>}
      {status.error && <span className="sync-error">{status.error}</span>}
    </div>
  );
}
