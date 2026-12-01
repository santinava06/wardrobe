"use client";
import { ModuleError } from "@/components/module-error";
export default function Error({ retry }: { retry: () => void }) {
  return <ModuleError title="No pudimos cargar tus outfits" description="Hubo un problema al abrir tus combinaciones. Probá nuevamente." retry={retry} />;
}
