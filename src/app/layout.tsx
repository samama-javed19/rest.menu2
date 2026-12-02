import type { Metadata } from "next";
import "./globals.css";

import { CartProvider } from "@/context/cart-context";

export const metadata: Metadata = {
  title: "Velvet & Flame | Luxury Pakistani Dining",
  description:
    "Experience the art of fire and the taste of luxury at Velvet & Flame, a contemporary Pakistani restaurant in Sargodha, Pakistan.",
  applicationName: "Velvet & Flame",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="antialiased">
        <CartProvider>
          {children}
        </CartProvider>
      </body>
    </html>
  );
}