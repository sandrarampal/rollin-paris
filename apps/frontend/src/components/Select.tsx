"use client";

import { ChevronDown } from "lucide-react";
import FormField from "@/components/FormField";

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
  return (
    <FormField
      label={label}
      hint={hint}
      error={error}
      id={id}
      className={className}
      controlClassName="relative"
    >
      {(controlProps) => (
        <>
          <select
            {...controlProps}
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
        </>
      )}
    </FormField>
  );
}
