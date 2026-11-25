import type { Metadata } from "next";
import { Alegreya, Cinzel } from "next/font/google";
import AppShell from "@/components/AppShell";
import AuthGuard from "@/components/AuthGuard";
import AuthProvider from "@/context/AuthContext";
import "./globals.css";

const cinzel = Cinzel({
  variable: "--font-cinzel",
  subsets: ["latin"],
  weight: ["400", "700"],
});

// Alegreya : sérif de lecture à grand œil, lisible en petite taille sur fond sombre
const alegreya = Alegreya({
  variable: "--font-alegreya",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Rollin' Paris",
  description:
    "Organisez vos parties de jeu de rôle sur table à Paris : trouvez une table, rejoignez une campagne et suivez vos séances.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${cinzel.variable} ${alegreya.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <AuthProvider>
          <AppShell>
            <AuthGuard>{children}</AuthGuard>
          </AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
