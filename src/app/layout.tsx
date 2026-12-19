import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "SI KSKK", template: "%s · SI KSKK" },
  description: "Sistem Informasi Pengendalian dan Monev KSKK Kabupaten Gorontalo Utara",
  robots: { index: false, follow: false },
};

// Font modern seperti pada gambar desain pengguna (19 Des 2026). next/font menyimpan berkas font di
// server aplikasi sendiri: peramban tidak menghubungi Google.
const fontUtama = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={fontUtama.variable}>
      <body>{children}</body>
    </html>
  );
}
