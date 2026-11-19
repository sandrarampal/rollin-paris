type TTag = {
  children: React.ReactNode;
  className?: string;
};

// Badge doré : système de jeu, tag d'un système…
export default function Tag({ children, className = "" }: TTag) {
  return (
    <span
      className={`rounded-sm border border-border-strong px-2 py-0.5 font-display text-tag uppercase tracking-wider text-gold ${className}`}
    >
      {children}
    </span>
  );
}
