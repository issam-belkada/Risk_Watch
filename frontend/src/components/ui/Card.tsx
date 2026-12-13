
import type { HTMLAttributes } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: boolean;
}

export default function Card({
  children,
  padding = true,
  className = "",
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-lg border border-border bg-card ${
        padding ? "p-5" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
