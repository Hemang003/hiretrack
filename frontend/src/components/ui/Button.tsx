/* Copyright (c) 2026 Hemang Parmar */
import { forwardRef, ButtonHTMLAttributes } from "react";
import { motion } from "framer-motion";
import { cn } from "../../lib/cn";
import { Loader2 } from "lucide-react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variants: Record<Variant, string> = {
  primary:
    "bg-gradient-to-r from-accent-600 to-accent-500 text-white shadow-glow hover:from-accent-500 hover:to-accent-400 disabled:opacity-50",
  secondary:
    "bg-navy-800 text-white hover:bg-navy-700 dark:bg-white dark:text-navy-900 dark:hover:bg-navy-100 disabled:opacity-50",
  ghost:
    "bg-transparent text-navy-700 hover:bg-navy-100 dark:text-navy-200 dark:hover:bg-navy-800 disabled:opacity-50",
  outline:
    "bg-transparent border border-navy-200 dark:border-navy-700 text-navy-800 dark:text-navy-100 hover:bg-navy-50 dark:hover:bg-navy-800 disabled:opacity-50",
  danger:
    "bg-danger text-white hover:bg-red-600 disabled:opacity-50"
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-base gap-2.5"
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", loading, leftIcon, rightIcon, className, disabled, children, ...rest }, ref) => (
    <motion.button
      ref={ref}
      whileTap={{ scale: 0.97 }}
      whileHover={{ y: -1 }}
      transition={{ type: "spring", stiffness: 380, damping: 22 }}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center rounded-xl font-semibold transition-all focus-ring select-none",
        variants[variant],
        sizes[size],
        className
      )}
      {...(rest as any)}
    >
      {loading ? <Loader2 className="animate-spin w-4 h-4" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </motion.button>
  )
);

Button.displayName = "Button";
