import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wakeez Cuisine | Enjoy the Best Meals",
  description: "Order from Wakeez Cuisine — choose your meal, select your portion, order on WhatsApp or pay securely online.",
  icons: { icon: "/images/wakeez/wakeez-round-logo.png" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
