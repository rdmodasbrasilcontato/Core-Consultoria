import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Amanda AI — Dashboard Premium",
  description: "Central operacional inteligente de CRM, automação e IA para seu negócio",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="bg-[#F8F8F7] text-[#111111] antialiased">{children}</body>
    </html>
  );
}
