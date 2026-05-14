/* Copyright (c) 2026 Hemang Parmar */
import { cn } from "../../lib/cn";

interface Props { className?: string; }
export function Skeleton({ className }: Props) {
  return (
    <div
      className={cn(
        "animate-pulse-soft rounded-lg bg-navy-100 dark:bg-navy-700/60",
        className
      )}
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="card-base space-y-3">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-6 w-3/4" />
      <div className="flex gap-2">
        <Skeleton className="h-5 w-14" />
        <Skeleton className="h-5 w-20" />
      </div>
    </div>
  );
}
