
import type { HTMLAttributes } from "react";

type CardVariant = "default" | "elevated" | "interactive" | "outlined";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: boolean;
  variant?: CardVariant;
}

export default function Card({
  children,
  padding = true,
  variant = "default",
  className = "",
  ...props
}: CardProps) {
  const variants: Record<CardVariant, string> = {
    default:
      "border border-border bg-card shadow-sm",

    elevated:
      "border border-border/60 bg-card shadow-md",

    interactive:
      "border border-border bg-card shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg",

    outlined:
      "border border-dashed border-border bg-transparent",
  };

  return (
    <div
      className={`
        rounded-2xl
        ${variants[variant]}
        ${padding ? "p-5 md:p-6" : ""}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
}
