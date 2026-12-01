import { AuthForm } from "@/modules/account/auth-form";
export const metadata = { title: "Iniciar sesión" };
export default function Login() {
  return (
    <>
      <h1>Volvé a tu armario.</h1>
      <p>Ingresá para ver tu colección.</p>
      <AuthForm mode="login" />
    </>
  );
}
