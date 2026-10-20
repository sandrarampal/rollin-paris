"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import FormField from "@/components/FormField";

type TInput = React.ComponentProps<"input"> & {
  label?: string;
  hint?: string;
  error?: string;
  icon?: React.ReactNode;
};

export default function Input({
  label,
  hint,
  error,
  icon,
  id,
  type = "text",
  className = "",
  ...props
}: TInput) {
  const isPassword = type === "password";
  const [showPassword, setShowPassword] = useState(false);
  const inputType = isPassword && showPassword ? "text" : type;

  return (
    <FormField
      label={label}
      hint={hint}
      error={error}
      id={id}
      className={className}
      controlClassName="gap-3 px-4"
    >
      {(controlProps) => (
        <>
          {icon && (
            <span
              className="flex shrink-0 text-muted [&>svg]:size-4"
              aria-hidden
            >
              {icon}
            </span>
          )}
          <input
            {...controlProps}
            type={inputType}
            className="min-w-0 flex-1 bg-transparent py-2 font-body text-body text-foreground placeholder:text-muted outline-none disabled:cursor-not-allowed"
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={
                showPassword
                  ? "Masquer le mot de passe"
                  : "Afficher le mot de passe"
              }
              className="flex shrink-0 cursor-pointer text-muted transition-colors hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          )}
        </>
      )}
    </FormField>
  );
}
