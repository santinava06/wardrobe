"use client";
import { ModuleError } from "@/components/module-error";
export default function Error({ retry }: { retry: () => void }) {
  return <ModuleError title="No pudimos cargar tu armario" description="Tus prendas no están disponibles en este momento. Probá nuevamente." retry={retry} />;
}
