
import type { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
}

export default function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      "bg-cyan-400 text-slate-950 hover:bg-cyan-300 hover:shadow-[0_0_16px_rgba(34,211,238,0.25)]",
    secondary:
      "bg-violet-500/10 text-violet-600 hover:bg-violet-500/20 dark:text-violet-300",
    outline:
      "border border-cyan-500/40 bg-background text-cyan-600 hover:border-cyan-400 hover:bg-cyan-500/10 dark:text-cyan-300",
    ghost:
      "bg-transparent text-foreground hover:bg-cyan-500/10 hover:text-cyan-600 dark:hover:text-cyan-300",
  };

  const sizes = {
    sm: "h-8 px-3 text-xs",
    md: "h-10 px-4 text-sm",
    lg: "h-11 px-5 text-sm",
  };

  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-md font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
