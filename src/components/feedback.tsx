"use client";

import { useEffect } from "react";
import { Check, X } from "lucide-react";
import { create } from "zustand";
import type { FormState } from "@/server/errors";

const useNotice = create<{ message: string; set: (message: string) => void }>(
  (set) => ({
    message: "",
    set: (message) => set({ message }),
  }),
);

export function Feedback({ state }: { state: FormState }) {
  const set = useNotice((notice) => notice.set);
  useEffect(() => {
    if (state.success) set(state.success);
  }, [state, set]);
  return state.error ? (
    <p className="form-error" role="alert">
      {state.error}
    </p>
  ) : null;
}

export function Notice({ message }: { message: string }) {
  const set = useNotice((notice) => notice.set);
  useEffect(() => {
    set(message);
  }, [message, set]);
  return null;
}

export function Toast() {
  const { message, set } = useNotice();
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => set(""), 4200);
    return () => clearTimeout(timer);
  }, [message, set]);
  return (
    <div aria-live="polite" className="toast-region">
      {message && (
        <div className="toast">
          <Check size={17} />
          {message}
          <button
            type="button"
            aria-label="Cerrar aviso"
            onClick={() => set("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
