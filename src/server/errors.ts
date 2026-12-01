export type FormState = { error?: string; success?: string };

export class UserError extends Error {}

export function reportError(error: unknown, fallback: string): FormState {
  if (error instanceof UserError) return { error: error.message };
  console.error("Wardrobe", error);
  return { error: fallback };
}
