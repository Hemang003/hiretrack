/* Copyright (c) 2026 Hemang Parmar */
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Plus, Pencil, ArrowRightLeft, Sparkles, Bell, FileUp, UserPlus } from "lucide-react";
import { dashboardApi } from "../../api/dashboard";
import { formatRelative } from "../../lib/format";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "application.created": Plus,
  "application.updated": Pencil,
  "application.status_changed": ArrowRightLeft,
  "ai.match_run": Sparkles,
  "ai.cover_letter_generated": Sparkles,
  "ai.interview_prep_generated": Sparkles,
  "reminder.created": Bell,
  "document.uploaded": FileUp,
  "account.created": UserPlus,
  default: Pencil
};

const LABELS: Record<string, string> = {
  "application.created": "Added application",
  "application.updated": "Updated application",
  "application.status_changed": "Moved status",
  "ai.match_run": "Ran AI match",
  "ai.cover_letter_generated": "Generated cover letter",
  "ai.interview_prep_generated": "Generated interview prep",
  "reminder.created": "Set a follow-up",
  "document.uploaded": "Uploaded document",
  "account.created": "Joined HireTrack"
};

export function ActivityFeed() {
  const { data = [], isLoading } = useQuery({
    queryKey: ["activity"],
    queryFn: () => dashboardApi.activity().then((r) => r.data)
  });

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-12 animate-pulse-soft rounded-xl bg-navy-100 dark:bg-navy-700/60" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {data.map((entry, i) => {
        const Icon = ICONS[entry.action] ?? ICONS.default;
        const label = LABELS[entry.action] ?? entry.action;
        return (
          <motion.div
            key={entry.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.03 }}
            className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-navy-50 dark:hover:bg-navy-700/60"
          >
            <div className="w-9 h-9 rounded-xl bg-accent-100 dark:bg-accent-900/40 text-accent-700 dark:text-accent-200 grid place-items-center shrink-0">
              <Icon className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-navy-900 dark:text-white">
                {label}
                {entry.job_title && (
                  <span className="text-navy-500 dark:text-navy-300">
                    {" "}— {entry.job_title}
                    {entry.company_name ? ` at ${entry.company_name}` : ""}
                  </span>
                )}
              </p>
              <p className="text-xs text-navy-400 dark:text-navy-500">
                {formatRelative(entry.created_at)}
              </p>
            </div>
          </motion.div>
        );
      })}
      {data.length === 0 && (
        <p className="text-sm text-navy-400 dark:text-navy-500 text-center py-6">
          Your recent activity will show here.
        </p>
      )}
    </div>
  );
}
