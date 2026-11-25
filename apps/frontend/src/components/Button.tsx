import Link from "next/link";

type TButton = {
  content?: string;
  variant: "gold" | "dark";
  onClick?: React.MouseEventHandler;
  type?: "submit" | "reset" | "button" | undefined;
  disabled?: boolean;
  // Rend un lien stylé comme un bouton (évite un <button> dans un <a>)
  href?: string;
};

export default function Button({
  content,
  variant,
  onClick,
  type,
  disabled,
  href,
}: TButton) {
  const colorVariants = {
    gold: "border border-gold bg-gold text-background not-disabled:hover:bg-gold/85",
    dark: "bg-background border border-gold text-gold not-disabled:hover:bg-gold/10",
  };

  const className = `${colorVariants[variant]} inline-flex cursor-pointer items-center justify-center whitespace-nowrap px-3 py-1 rounded-sm max-sm:min-h-11 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50`;

  if (href) {
    return (
      <Link href={href} className={className} onClick={onClick}>
        {content}
      </Link>
    );
  }

  return (
    <button
      className={className}
      onClick={onClick}
      type={type}
      disabled={disabled}
    >
      {content}
    </button>
  );
}
