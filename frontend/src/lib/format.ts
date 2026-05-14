/* Copyright (c) 2026 Hemang Parmar */
import type { ApplicationStatus } from "../types";

export const statusLabel = (s: ApplicationStatus): string =>
  ({
    wishlist: "Wishlist",
    applied: "Applied",
    phone_screen: "Phone Screen",
    interview: "Interview",
    offer: "Offer",
    rejected: "Rejected"
  }[s]);

export const statusAccent = (s: ApplicationStatus): string =>
  ({
    wishlist: "bg-navy-100 text-navy-700 dark:bg-navy-700 dark:text-navy-100",
    applied: "bg-accent-100 text-accent-700 dark:bg-accent-900/60 dark:text-accent-200",
    phone_screen: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200",
    interview: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200",
    offer: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200",
    rejected: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-200"
  }[s]);

export const statusDot = (s: ApplicationStatus): string =>
  ({
    wishlist: "bg-navy-400",
    applied: "bg-accent-500",
    phone_screen: "bg-warning",
    interview: "bg-blue-500",
    offer: "bg-success",
    rejected: "bg-danger"
  }[s]);

export const formatSalary = (min?: number | null, max?: number | null): string => {
  if (!min && !max) return "";
  const fmt = (n: number) =>
    n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${n}`;
  if (min && max) return `${fmt(min)} – ${fmt(max)}`;
  return fmt((min ?? max) as number);
};

export const formatDate = (input?: string | Date | null): string => {
  if (!input) return "—";
  const d = typeof input === "string" ? new Date(input) : input;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

export const formatRelative = (input: string | Date): string => {
  const d = typeof input === "string" ? new Date(input) : input;
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return formatDate(d);
};

export const logoFromDomain = (domain?: string | null): string | null => {
  if (!domain) return null;
  const cleaned = domain
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0];
  if (!cleaned.includes(".")) return null;
  return `https://logo.clearbit.com/${encodeURIComponent(cleaned)}`;
};

export const initials = (name: string): string =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
