import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { CartProvider } from "@/components/CartProvider";
import { getCurrentUser } from "@/lib/auth";
import { getSelectedLocation } from "@/lib/location";

export const metadata: Metadata = {
  title: "DampingVar — Konum Bazlı Dijital Çarşı",
  description:
    "DampingVar: gerçek işletmeler, sanal markalar, kurye ağı ve ilçeler arası oyunların tek dijital çarşıda buluştuğu konum bazlı ticaret platformu.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [user, location] = await Promise.all([getCurrentUser(), getSelectedLocation()]);

  return (
    <html lang="tr">
      <body className="min-h-screen bg-paper text-ink antialiased">
        <CartProvider>
          <Header user={user} location={location} />
          <main>{children}</main>
          <Footer location={location} />
        </CartProvider>
      </body>
    </html>
  );
}
