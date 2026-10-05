type TCard = {
  children: React.ReactNode;
  variant?: "default" | "highlight";
  padding?: "none" | "md" | "lg";
  className?: string;
};

export default function Card({
  children,
  variant = "default",
  padding = "md",
  className = "",
}: TCard) {
  const variants = {
    default: "border-border bg-surface",
    highlight: "border-border-strong bg-surface-raised",
  };
  const paddings = {
    none: "",
    md: "p-4",
    lg: "p-[18px]",
  };

  return (
    <div
      className={`border rounded-sm overflow-hidden ${variants[variant]} ${paddings[padding]} ${className}`}
    >
      {children}
    </div>
  );
}
