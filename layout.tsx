import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "ContaChile — Contabilidad Profesional Chilena",
  description:
    "Plataforma de contabilidad y gestión tributaria chilena multiorganización para empresas y organizaciones sin fines de lucro.",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="es-CL">
      <body>{children}</body>
    </html>
  );
}
