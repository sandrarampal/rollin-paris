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
    gold: "bg-gold text-background",
    dark: "bg-background border border-gold text-gold",
  };

  const className = `${colorVariants[variant]} cursor-pointer px-3 py-1 rounded-sm disabled:cursor-not-allowed disabled:opacity-50`;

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
