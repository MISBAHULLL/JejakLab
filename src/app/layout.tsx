import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import { CartProvider } from "@/components/cart/CartProvider";
import { SmoothScrollProvider } from "@/components/motion/SmoothScrollProvider";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
});

export const metadata: Metadata = {
  title: "JejakLab — Modern Footwear Store",
  description:
    "Platform showcase dan katalog footwear modern bergaya industrial-minimalis.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={spaceGrotesk.variable}
      suppressHydrationWarning
    >
      <body className="min-h-screen font-[family-name:var(--font-space-grotesk)]">
        <SmoothScrollProvider>
          <CartProvider>{children}</CartProvider>
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
