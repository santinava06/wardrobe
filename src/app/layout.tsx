import type { Metadata, Viewport } from "next";
import { Toast } from "@/components/feedback";
import { ShellPwa } from "@/components/shell-pwa";
import "@fontsource-variable/inter";
import "@fontsource/instrument-serif";
import "./globals.css";
import "../styles/studio.css";

export const metadata: Metadata = {
  title: { default: "Wardrobe", template: "%s · Wardrobe" },
  description: "Tu armario personal, organizado en un solo lugar.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png" },
};
export const viewport: Viewport = { themeColor: "#f7f6f2" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR">
      <body>
        {children}
        <Toast />
        <ShellPwa />
      </body>
    </html>
  );
}
