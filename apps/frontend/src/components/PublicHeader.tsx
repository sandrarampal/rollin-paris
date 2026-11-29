import Link from "next/link";
import Button from "@/components/Button";

export default function PublicHeader() {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="font-display text-lead font-bold whitespace-nowrap text-gold sm:text-h1">
          Rollin&apos; Paris
        </Link>

        <nav className="flex items-center gap-2">
          <Button content="Se connecter" variant="dark" href="/login" />
          <Button content="S'inscrire" variant="gold" href="/signup" />
        </nav>
      </div>
    </header>
  );
}
