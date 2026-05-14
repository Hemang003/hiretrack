/* Copyright (c) 2026 Hemang Parmar */
import { HTMLAttributes } from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "../../lib/cn";

type CardProps = HTMLMotionProps<"div"> & { hover?: boolean };

export function Card({ className, hover = false, ...rest }: CardProps) {
  return (
    <motion.div
      whileHover={hover ? { y: -2, boxShadow: "0 16px 48px -16px rgba(15,23,42,.18)" } : undefined}
      transition={{ type: "spring", stiffness: 280, damping: 22 }}
      className={cn("card-base p-5", className)}
      {...rest}
    />
  );
}

export function CardHeader({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mb-3 flex items-start justify-between gap-3", className)} {...rest} />;
}

export function CardTitle({ className, ...rest }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("text-base font-semibold text-navy-900 dark:text-white", className)} {...rest} />;
}

export function CardSubtitle({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-sm text-navy-500 dark:text-navy-300", className)} {...rest} />;
}
