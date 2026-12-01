import { z } from "zod";
export const loginSchema = z.object({
  email: z.email("Ingresá un correo válido.").trim().toLowerCase().max(254),
  password: z.string().min(1, "Ingresá tu contraseña.").max(128),
});
export const registrationSchema = loginSchema.extend({
  name: z.string().trim().min(2, "Ingresá tu nombre.").max(80),
  password: z.string().min(12, "Usá al menos 12 caracteres.").max(128),
});
export const profileSchema = z.object({
  name: z.string().trim().min(2, "Ingresá tu nombre.").max(80),
  theme: z.enum(["system", "light", "dark"]),
  city: z.string().trim().max(100),
  temperatureUnit: z.enum(["C", "F"]),
  stylePreferences: z.string().trim().max(300),
  notificationsEnabled: z.boolean(),
});
