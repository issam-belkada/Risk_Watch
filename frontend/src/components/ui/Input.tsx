
import type { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export default function Input({
  label,
  error,
  className = "",
  id,
  ...props
}: InputProps) {
  const inputId = id ?? props.name;

  return (
    <div className="w-full space-y-2">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-foreground"
        >
          {label}
        </label>
      )}

      <input
        id={inputId}
        className={`h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground transition-all duration-200 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/40 focus:shadow-[0_0_10px_rgba(34,211,238,0.12)] disabled:opacity-50 disabled:cursor-not-allowed ${
          error
            ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/30"
            : ""
        } ${className}`}
        {...props}
      />

      {error && (
        <p className="text-xs text-rose-500">{error}</p>
      )}
    </div>
  );
}
