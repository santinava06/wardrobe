import { AuthForm } from "@/modules/account/auth-form";
export const metadata = { title: "Crear cuenta" };
export default function Register() {
  return (
    <>
      <h1>Tu armario empieza acá.</h1>
      <p>Creá tu cuenta y guardá tu primera prenda.</p>
      <AuthForm mode="register" />
    </>
  );
}
