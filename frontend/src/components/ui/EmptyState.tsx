/* Copyright (c) 2026 Hemang Parmar */
import { motion } from "framer-motion";

interface Props {
  illustration?: "applications" | "documents" | "search" | "analytics";
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ illustration = "applications", title, description, action }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="text-center py-12 px-6"
    >
      <div className="mx-auto w-40 h-40 mb-6">
        {illustration === "applications" && <ApplicationsArt />}
        {illustration === "documents" && <DocumentsArt />}
        {illustration === "search" && <SearchArt />}
        {illustration === "analytics" && <AnalyticsArt />}
      </div>
      <h3 className="text-lg font-bold text-navy-900 dark:text-white">{title}</h3>
      {description && (
        <p className="text-sm text-navy-500 dark:text-navy-300 mt-2 max-w-md mx-auto">
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </motion.div>
  );
}

function ApplicationsArt() {
  return (
    <svg viewBox="0 0 160 160" className="w-full h-full">
      <defs>
        <linearGradient id="a1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7C3AED" stopOpacity="0.25" />
          <stop offset="1" stopColor="#0F172A" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <rect x="14" y="22" width="132" height="116" rx="14" fill="url(#a1)" />
      <rect x="30" y="42" width="44" height="80" rx="10" fill="white" className="dark:fill-navy-700" />
      <rect x="80" y="42" width="44" height="80" rx="10" fill="white" className="dark:fill-navy-700" />
      <rect x="40" y="56" width="24" height="6" rx="3" fill="#7C3AED" />
      <rect x="40" y="70" width="20" height="4" rx="2" fill="#CBD5E1" />
      <rect x="40" y="80" width="22" height="4" rx="2" fill="#CBD5E1" />
      <rect x="90" y="56" width="24" height="6" rx="3" fill="#10B981" />
      <rect x="90" y="70" width="20" height="4" rx="2" fill="#CBD5E1" />
      <rect x="90" y="80" width="22" height="4" rx="2" fill="#CBD5E1" />
      <circle cx="124" cy="120" r="18" fill="#7C3AED" />
      <path d="M118 120h12M124 114v12" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function DocumentsArt() {
  return (
    <svg viewBox="0 0 160 160" className="w-full h-full">
      <rect x="34" y="20" width="84" height="120" rx="10" fill="white" className="dark:fill-navy-700" stroke="#CBD5E1" />
      <rect x="46" y="36" width="48" height="6" rx="3" fill="#7C3AED" />
      <rect x="46" y="52" width="60" height="4" rx="2" fill="#CBD5E1" />
      <rect x="46" y="62" width="56" height="4" rx="2" fill="#CBD5E1" />
      <rect x="46" y="72" width="44" height="4" rx="2" fill="#CBD5E1" />
      <rect x="46" y="92" width="60" height="4" rx="2" fill="#CBD5E1" />
      <rect x="46" y="102" width="48" height="4" rx="2" fill="#CBD5E1" />
      <circle cx="118" cy="120" r="16" fill="#10B981" />
      <path d="M112 120l4 4 8-8" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

function SearchArt() {
  return (
    <svg viewBox="0 0 160 160" className="w-full h-full">
      <circle cx="70" cy="70" r="38" stroke="#7C3AED" strokeWidth="6" fill="white" className="dark:fill-navy-700" />
      <path d="M98 98l28 28" stroke="#0F172A" className="dark:stroke-white" strokeWidth="6" strokeLinecap="round" />
      <circle cx="70" cy="70" r="20" fill="#EDE9FE" />
    </svg>
  );
}

function AnalyticsArt() {
  return (
    <svg viewBox="0 0 160 160" className="w-full h-full">
      <rect x="20" y="40" width="120" height="84" rx="10" fill="white" className="dark:fill-navy-700" stroke="#CBD5E1" />
      <rect x="36" y="90" width="14" height="26" rx="3" fill="#7C3AED" />
      <rect x="58" y="76" width="14" height="40" rx="3" fill="#10B981" />
      <rect x="80" y="64" width="14" height="52" rx="3" fill="#F59E0B" />
      <rect x="102" y="84" width="14" height="32" rx="3" fill="#0F172A" />
      <path d="M30 60l30-12 24 12 30-22" stroke="#7C3AED" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}
