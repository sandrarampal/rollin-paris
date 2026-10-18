type TButton = {
  content?: string;
  variant: "gold" | "dark";
  onClick?: React.MouseEventHandler;
  type?: "submit" | "reset" | "button" | undefined;
  disabled?: boolean;
};

export default function Button({
  content,
  variant,
  onClick,
  type,
  disabled,
}: TButton) {
  const colorVariants = {
    gold: "bg-gold text-background",
    dark: "bg-background border border-gold text-gold",
  };

  return (
    <button
      className={`${colorVariants[variant]} cursor-pointer px-3 py-1 rounded-sm disabled:cursor-not-allowed disabled:opacity-50`}
      onClick={onClick}
      type={type}
      disabled={disabled}
    >
      {content}
    </button>
  );
}
