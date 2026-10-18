"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";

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
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;

  const isPassword = type === "password";
  const [showPassword, setShowPassword] = useState(false);
  const inputType = isPassword && showPassword ? "text" : type;

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="font-display font-bold text-label text-foreground"
        >
          {label}
        </label>
      )}
      <div
        className={`flex min-h-11 items-center gap-3 rounded-sm border bg-background/50 px-4 transition-colors focus-within:border-gold has-disabled:cursor-not-allowed has-disabled:opacity-50 ${
          error ? "border-error" : "border-border"
        }`}
      >
        {icon && (
          <span className="flex shrink-0 text-muted [&>svg]:size-4" aria-hidden>
            {icon}
          </span>
        )}
        <input
          id={inputId}
          type={inputType}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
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
