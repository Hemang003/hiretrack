/* Copyright (c) 2026 Hemang Parmar */
import { motion } from "framer-motion";
import { cn } from "../../lib/cn";

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("h-2 rounded-full bg-navy-100 dark:bg-navy-700 overflow-hidden", className)}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="h-full rounded-full bg-gradient-to-r from-accent-500 to-accent-700"
      />
    </div>
  );
}

export function CircularScore({ value, size = 140 }: { value: number; size?: number }) {
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circumference - (clamped / 100) * circumference;
  const color =
    clamped >= 75 ? "#10B981" : clamped >= 50 ? "#7C3AED" : clamped >= 30 ? "#F59E0B" : "#EF4444";

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={8}
          className="text-navy-100 dark:text-navy-700"
          fill="none"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={8}
          fill="none"
          strokeLinecap="round"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: "easeOut" }}
          style={{ strokeDasharray: circumference }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <div className="text-center">
          <div className="text-3xl font-extrabold text-navy-900 dark:text-white tabular-nums">
            {clamped}
          </div>
          <div className="text-[10px] uppercase tracking-wide text-navy-400 dark:text-navy-500 font-semibold">
            match
          </div>
        </div>
      </div>
    </div>
  );
}
