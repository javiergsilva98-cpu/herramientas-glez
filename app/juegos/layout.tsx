import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Minijuegos",
  description: "Juegos para pasar el rato",
  manifest: "/manifests/juegos.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Minijuegos",
    statusBarStyle: "default",
  },
  icons: {
    apple: "/icons/juegos/icon-180.png",
    icon: "/icons/juegos/icon-192.png",
  },
};

export default function JuegosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
