"use client";

import { useId } from "react";

export type TFieldControlProps = {
  id: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
};

type TFormField = {
  label?: string;
  hint?: string;
  error?: string;
  id?: string;
  className?: string;
  controlClassName?: string;
  children: (controlProps: TFieldControlProps) => React.ReactNode;
};

export default function FormField({
  label,
  hint,
  error,
  id,
  className = "",
  controlClassName = "",
  children,
}: TFormField) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const messageId = `${fieldId}-message`;
  const message = error ?? hint;

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="font-display font-bold text-label text-foreground"
        >
          {label}
        </label>
      )}
      <div
        className={`flex min-h-11 items-center rounded-sm border bg-background/50 transition-colors focus-within:border-gold focus-within:ring-1 focus-within:ring-gold has-disabled:cursor-not-allowed has-disabled:opacity-50 ${
          error ? "border-error" : "border-border"
        } ${controlClassName}`}
      >
        {children({
          id: fieldId,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": message ? messageId : undefined,
        })}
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
