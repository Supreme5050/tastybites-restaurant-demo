import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TastyBites | Fresh meals, delivered",
  description: "A modern restaurant ordering website with portion selection and WhatsApp ordering.",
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
