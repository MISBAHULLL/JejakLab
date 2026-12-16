import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import { CartProvider } from "@/components/cart/CartProvider";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
});

export const metadata: Metadata = {
  title: "JejakLab — 3D Printed Footwear Lab",
  description:
    "Platform showcase dan katalog footwear cetak 3D bergaya industrial-minimalis.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={spaceGrotesk.variable}>
      <body className="min-h-screen font-[family-name:var(--font-space-grotesk)]">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
