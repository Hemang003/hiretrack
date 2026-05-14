/* Copyright (c) 2026 Hemang Parmar */
import { useState } from "react";
import { cn } from "../../lib/cn";
import { initials } from "../../lib/format";

interface Props {
  name?: string;
  src?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizes = {
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-14 h-14 text-lg",
  xl: "w-20 h-20 text-xl"
};

export function Avatar({ name = "", src, size = "md", className }: Props) {
  const [err, setErr] = useState(false);
  const showImage = src && !err;
  return (
    <div
      className={cn(
        "rounded-full grid place-items-center font-bold text-white overflow-hidden ring-2 ring-white dark:ring-navy-800 shrink-0",
        "bg-gradient-to-br from-accent-600 to-navy-800",
        sizes[size],
        className
      )}
      title={name}
    >
      {showImage ? (
        <img
          src={src as string}
          alt={name}
          onError={() => setErr(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{initials(name || "—")}</span>
      )}
    </div>
  );
}

interface LogoProps {
  domain?: string | null;
  fallback: string;
  size?: "sm" | "md" | "lg";
}
const logoSizes = { sm: "w-8 h-8 text-xs", md: "w-10 h-10 text-sm", lg: "w-12 h-12 text-base" };

export function CompanyLogo({ domain, fallback, size = "md" }: LogoProps) {
  const [err, setErr] = useState(false);
  const cleaned = (domain ?? "")
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0];
  const url = cleaned.includes(".") ? `https://logo.clearbit.com/${cleaned}` : null;
  return (
    <div
      className={cn(
        "rounded-xl grid place-items-center bg-navy-50 dark:bg-navy-700 border border-navy-100 dark:border-navy-700 overflow-hidden shrink-0",
        logoSizes[size]
      )}
    >
      {url && !err ? (
        <img src={url} alt={fallback} onError={() => setErr(true)} className="w-full h-full object-cover" />
      ) : (
        <span className="font-bold text-navy-700 dark:text-navy-200">
          {initials(fallback)}
        </span>
      )}
    </div>
  );
}
