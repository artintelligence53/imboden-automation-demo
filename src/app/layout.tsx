import "./globals.css";
import React from "react";

export const metadata = {
  title: "Imboden Bike",
  description: "Premium Bike Rental & Guided Tours in Lauterbrunnen",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}