import { ArrowLeft } from "lucide-react";
import Link from "next/link";

type TBackLink = {
  href: string;
  label: string;
};

export default function BackLink({ href, label }: TBackLink) {
  return (
    <Link
      href={href}
      className="flex items-center gap-1.5 self-start rounded-sm text-label text-muted outline-none transition-colors hover:text-gold focus-visible:ring-2 focus-visible:ring-gold"
    >
      <ArrowLeft className="size-3.5" aria-hidden />
      {label}
    </Link>
  );
}
