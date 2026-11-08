"use client";

import FormField from "@/components/FormField";

type TTextarea = React.ComponentProps<"textarea"> & {
  label?: string;
  hint?: string;
  error?: string;
};

// Zone de texte multiligne, stylée comme Input
export default function Textarea({
  label,
  hint,
  error,
  id,
  className = "",
  rows = 5,
  ...props
}: TTextarea) {
  return (
    <FormField
      label={label}
      hint={hint}
      error={error}
      id={id}
      className={className}
      controlClassName="items-stretch"
    >
      {(controlProps) => (
        <textarea
          {...controlProps}
          rows={rows}
          className="min-w-0 flex-1 resize-y bg-transparent px-4 py-2 font-body text-body text-foreground placeholder:text-muted outline-none disabled:cursor-not-allowed"
          {...props}
        />
      )}
    </FormField>
  );
}
