/* Copyright (c) 2026 Hemang Parmar */
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { motion } from "framer-motion";
import { applicationsApi } from "../api/applications";
import { KanbanBoard } from "../components/kanban/KanbanBoard";
import { ApplicationDrawer } from "../components/kanban/ApplicationDrawer";
import { ApplicationFormModal } from "../components/kanban/ApplicationFormModal";
import { EmptyState } from "../components/ui/EmptyState";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Skeleton } from "../components/ui/Skeleton";
import type { Application } from "../types";

export default function Board() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<Application | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  const { data: applications = [], isLoading } = useQuery({
    queryKey: ["applications"],
    queryFn: () => applicationsApi.list().then((r) => r.data)
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (statusFilter && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.jobTitle.toLowerCase().includes(q) ||
        a.companyName.toLowerCase().includes(q) ||
        a.tags.join(" ").toLowerCase().includes(q)
      );
    });
  }, [applications, search, statusFilter]);

  return (
    <div className="space-y-5">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex-1 max-w-md relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
          <Input
            placeholder="Search by title, company, or tag…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800 px-3 text-sm text-navy-700 dark:text-navy-200 focus-ring"
          >
            <option value="">All stages</option>
            <option value="wishlist">Wishlist</option>
            <option value="applied">Applied</option>
            <option value="phone_screen">Phone screen</option>
            <option value="interview">Interview</option>
            <option value="offer">Offer</option>
            <option value="rejected">Rejected</option>
          </select>
          <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>
            New application
          </Button>
        </div>
      </motion.div>

      {isLoading ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="min-w-[280px] space-y-3">
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
          ))}
        </div>
      ) : applications.length === 0 ? (
        <EmptyState
          illustration="applications"
          title="Your board is waiting"
          description="Add your first application to start tracking it through the pipeline."
          action={
            <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setOpen(true)}>
              Add an application
            </Button>
          }
        />
      ) : (
        <KanbanBoard applications={filtered} onCardClick={setActive} />
      )}

      <ApplicationFormModal open={open} onClose={() => setOpen(false)} />
      <ApplicationDrawer
        open={Boolean(active)}
        application={active}
        onClose={() => setActive(null)}
      />
    </div>
  );
}
