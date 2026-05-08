import type { Metadata } from "next";
import "@fontsource/poppins/400.css"; // Normal weight
import "@fontsource/poppins/600.css"; // Semi-bold
import "@fontsource/poppins/700.css"; // Bold
import "./globals.css";

export const metadata: Metadata = {
  title: "Oneall | Autonomous AI Pipeline",
  description: "Visual DAG Orchestrator powered by WebGPU",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-[#050505] text-white antialiased overflow-hidden" style={{ fontFamily: "'Poppins', sans-serif" }}>
        {children}
      </body>
    </html>
  );
}