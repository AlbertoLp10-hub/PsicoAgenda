import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServiceWorker } from "@/components/ServiceWorker";

export const metadata: Metadata = {
  title: "PsicoAgenda",
  description: "Agenda y expedientes para profesionales de la atención psicológica",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#6d5ae6",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className="antialiased">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
