"use client";

import { ChevronDown } from "lucide-react";
import { useId } from "react";

type TSelect = React.ComponentProps<"select"> & {
  label?: string;
  hint?: string;
  error?: string;
};

// Menu déroulant natif, stylé comme Input ; les <option> sont passées en children
export default function Select({
  label,
  hint,
  error,
  id,
  className = "",
  children,
  ...props
}: TSelect) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const messageId = `${selectId}-message`;
  const message = error ?? hint;

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="font-display font-bold text-label text-foreground"
        >
          {label}
        </label>
      )}
      <div
        className={`relative flex min-h-11 items-center rounded-sm border bg-background/50 transition-colors focus-within:border-gold has-disabled:cursor-not-allowed has-disabled:opacity-50 ${
          error ? "border-error" : "border-border"
        }`}
      >
        <select
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className="min-w-0 flex-1 cursor-pointer appearance-none bg-transparent py-2 pr-10 pl-4 font-body text-body text-foreground outline-none disabled:cursor-not-allowed"
          {...props}
        >
          {children}
        </select>
        {/* Remplace la flèche native masquée par appearance-none */}
        <ChevronDown
          className="pointer-events-none absolute right-4 size-4 text-muted"
          aria-hidden
        />
      </div>
      {message && (
        <p
          id={messageId}
          className={`text-label ${error ? "text-error" : "text-foreground"}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
