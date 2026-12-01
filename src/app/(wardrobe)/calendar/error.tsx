"use client";
import { ModuleError } from "@/components/module-error";
export default function Error({ retry }: { retry: () => void }) {
  return <ModuleError title="No pudimos cargar el calendario" description="No pudimos consultar tu historial y estadísticas. Probá nuevamente." retry={retry} />;
}
