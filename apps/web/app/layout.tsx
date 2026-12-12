import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Underfolk — living public ant colonies",
  description:
    "Observe public ant colonies in real time and contribute resources for free. Found a colony, watch it grow together.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
