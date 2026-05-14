/* Copyright (c) 2026 Hemang Parmar */
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { motion } from "framer-motion";
import type { Application, ApplicationStatus } from "../../types";
import { ApplicationCard } from "./ApplicationCard";
import { Badge } from "../ui/Badge";
import { statusDot, statusLabel } from "../../lib/format";
import { cn } from "../../lib/cn";

interface Props {
  status: ApplicationStatus;
  applications: Application[];
  onCardClick: (app: Application) => void;
}

export function KanbanColumn({ status, applications, onCardClick }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: status, data: { type: "column", status } });
  const ids = applications.map((a) => a.id);

  return (
    <div className="flex-1 min-w-[280px] max-w-[340px] flex flex-col">
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <span className={cn("w-2.5 h-2.5 rounded-full", statusDot(status))} />
          <h3 className="font-bold text-sm text-navy-900 dark:text-white">
            {statusLabel(status)}
          </h3>
        </div>
        <motion.div key={applications.length} initial={{ scale: 0.6 }} animate={{ scale: 1 }}>
          <Badge size="xs">{applications.length}</Badge>
        </motion.div>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          "flex-1 rounded-2xl p-3 space-y-3 transition-colors min-h-[160px]",
          isOver
            ? "bg-accent-100 dark:bg-accent-900/30 ring-2 ring-accent-400"
            : "bg-navy-100/50 dark:bg-navy-800/50"
        )}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {applications.map((app) => (
            <ApplicationCard key={app.id} application={app} onClick={() => onCardClick(app)} />
          ))}
        </SortableContext>
        {applications.length === 0 && (
          <p className="text-xs text-navy-400 dark:text-navy-500 italic text-center py-6">
            Drop applications here
          </p>
        )}
      </div>
    </div>
  );
}
