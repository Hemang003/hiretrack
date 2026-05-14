/* Copyright (c) 2026 Hemang Parmar */
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";
import { MapPin, Calendar, DollarSign } from "lucide-react";
import { CompanyLogo } from "../ui/Avatar";
import { Badge } from "../ui/Badge";
import type { Application, Priority } from "../../types";
import { formatDate, formatSalary } from "../../lib/format";
import { cn } from "../../lib/cn";

const priorityTone: Record<Priority, "danger" | "warning" | "neutral"> = {
  high: "danger",
  medium: "warning",
  low: "neutral"
};

interface Props { application: Application; onClick: () => void; }

export function ApplicationCard({ application, onClick }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: application.id,
    data: { type: "application", status: application.status }
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      layout
      whileHover={{ y: -2 }}
      transition={{ type: "spring", stiffness: 240, damping: 22 }}
      className={cn(
        "card-base p-4 cursor-grab active:cursor-grabbing select-none group",
        isDragging && "ring-2 ring-accent-500"
      )}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("[data-drag-handle='true']") === null) onClick();
      }}
      {...attributes}
      {...listeners}
      data-drag-handle="true"
    >
      <div className="flex items-start gap-3">
        <CompanyLogo
          domain={application.companyDomain}
          fallback={application.companyName}
          size="md"
        />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-sm text-navy-900 dark:text-white line-clamp-1">
            {application.jobTitle}
          </p>
          <p className="text-xs text-navy-500 dark:text-navy-300 line-clamp-1">
            {application.companyName}
          </p>
        </div>
        <Badge tone={priorityTone[application.priority]} size="xs">
          {application.priority}
        </Badge>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-navy-500 dark:text-navy-300">
        {application.location && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {application.location}
          </span>
        )}
        {formatSalary(application.salaryMin, application.salaryMax) && (
          <span className="inline-flex items-center gap-1">
            <DollarSign className="w-3 h-3" />
            {formatSalary(application.salaryMin, application.salaryMax)}
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          {formatDate(application.appliedDate ?? application.createdAt)}
        </span>
      </div>

      {application.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {application.tags.slice(0, 3).map((t) => (
            <Badge key={t} tone="accent" size="xs">{t}</Badge>
          ))}
          {application.tags.length > 3 && (
            <Badge size="xs">+{application.tags.length - 3}</Badge>
          )}
        </div>
      )}
    </motion.div>
  );
}
