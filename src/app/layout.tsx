import type { Metadata, Viewport } from "next";
import { Poppins, Arima } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

// Arima covers both Tamil and Latin with a warm, festive feel.
const arima = Arima({
  variable: "--font-arima",
  subsets: ["latin", "tamil"],
});

export const metadata: Metadata = {
  title: "Pongal Vizha · Creative Software",
  description: "Thai Pongal celebration: countdown, quizzes and fun at Creative Software.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#140a2e",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${poppins.variable} ${arima.variable} h-full antialiased`}>
      <body className="festive-bg min-h-full flex flex-col">{children}</body>
    </html>
  );
}
