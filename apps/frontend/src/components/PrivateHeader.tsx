import Link from "next/link";
import Button from "@/components/Button";
import NotificationsButton from "@/components/NotificationsButton";
import SearchBar from "@/components/SearchBar";

export default function PrivateHeader() {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3">
        <Link
          href="/dashboard"
          className="font-display text-h1 font-bold text-gold"
        >
          Rollin&apos; Paris
        </Link>

        {/* Sur mobile, la recherche passe sur sa propre ligne */}
        <SearchBar className="order-last w-full sm:order-0 sm:max-w-md sm:flex-1" />

        <div className="flex items-center gap-2">
          <NotificationsButton />
          <Button
            content="Nouvelle campagne"
            variant="gold"
            href="/campaign-announcement/new"
          />
        </div>
      </div>
    </header>
  );
}
