import type { Metadata } from "next";
import { proximaNova, torukScript } from "@/lib/fonts";
import { AuthProvider } from "@/lib/auth-context";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pandora Knowledge Guardian",
  description:
    "A living Navi companion for Pandora's guardians, researchers, and citizens — grounded in the Pandora knowledge corpus.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${proximaNova.variable} ${torukScript.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
