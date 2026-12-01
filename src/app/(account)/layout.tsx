import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { currentUser } from "@/server/session";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (await currentUser()) redirect("/");
  return (
    <main className="auth-layout">
      <div className="auth-main">
        <Link href="/login">
          <Brand />
        </Link>
        <div className="auth-content">{children}</div>
      </div>
      <div className="auth-image">
        <Image
          src="/closet-editorial.webp"
          alt="Prendas de tonos neutros colgadas en un perchero"
          fill
          sizes="50vw"
          className="cover"
          priority
        />
      </div>
    </main>
  );
}
