/* Copyright (c) 2026 Hemang Parmar */
import { motion } from "framer-motion";
import { AnimatedNumber } from "../ui/AnimatedNumber";
import { cn } from "../../lib/cn";

interface Props {
  label: string;
  value: number;
  suffix?: string;
  icon: React.ReactNode;
  tone?: "accent" | "success" | "warning" | "info";
  delta?: { value: number; label: string };
}

const tones: Record<string, string> = {
  accent: "from-accent-600 to-accent-400",
  success: "from-emerald-500 to-emerald-300",
  warning: "from-amber-500 to-amber-300",
  info: "from-blue-600 to-blue-400"
};

export function StatCard({ label, value, suffix, icon, tone = "accent", delta }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="card-base relative overflow-hidden"
    >
      <div className={cn("absolute -right-10 -top-10 w-32 h-32 rounded-full blur-2xl opacity-20 bg-gradient-to-br", tones[tone])} />
      <div className="relative">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-navy-400 dark:text-navy-400">
            {label}
          </p>
          <div className={cn("w-9 h-9 rounded-xl grid place-items-center text-white bg-gradient-to-br shadow-soft", tones[tone])}>
            {icon}
          </div>
        </div>
        <div className="mt-3 text-3xl font-extrabold text-navy-900 dark:text-white flex items-baseline gap-1">
          <AnimatedNumber value={value} />
          {suffix && <span className="text-base font-bold text-navy-500 dark:text-navy-300">{suffix}</span>}
        </div>
        {delta && (
          <p className="text-xs text-navy-500 dark:text-navy-300 mt-1">
            <span className={delta.value >= 0 ? "text-success" : "text-danger"}>
              {delta.value >= 0 ? "▲" : "▼"} {Math.abs(delta.value)}
            </span>{" "}
            {delta.label}
          </p>
        )}
      </div>
    </motion.div>
  );
}
