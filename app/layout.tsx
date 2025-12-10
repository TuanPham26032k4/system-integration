import type { Metadata } from "next";
import { Inter } from "next/font/google"; // Import font Inter
import "./globals.css";

const inter = Inter({ subsets: ["latin"] }); // Cấu hình font

export const metadata: Metadata = {
  title: "HR Dashboard Pro",
  description: "Hệ thống quản lý nhân sự hiện đại",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className={`${inter.className} bg-gray-50 text-gray-900`}>
        {children}
      </body>
    </html>
  );
}