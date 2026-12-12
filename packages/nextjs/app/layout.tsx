
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ProjectLikes DApp",
  description: "Система лайков проектов на Solidity и Hardhat",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
