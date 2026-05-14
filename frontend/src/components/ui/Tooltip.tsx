/* Copyright (c) 2026 Hemang Parmar */
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export function Tooltip({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      <AnimatePresence>
        {open && (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-1/2 -translate-x-1/2 mt-2 z-50 text-[11px] px-2 py-1 rounded-md bg-navy-900 text-white whitespace-nowrap shadow-lg dark:bg-navy-100 dark:text-navy-900"
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
