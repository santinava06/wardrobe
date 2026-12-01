import type { ButtonHTMLAttributes, ReactNode } from "react";

export function SubmitButton({ pending, pendingLabel, children, disabled, className = "button button--primary", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { pending: boolean; pendingLabel: string; children: ReactNode }) {
  return <button {...props} type="submit" className={className} disabled={disabled || pending} aria-busy={pending || undefined}>{pending && <span className="button-spinner" aria-hidden="true" />}{pending ? pendingLabel : children}</button>;
}
