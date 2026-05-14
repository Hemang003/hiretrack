/* Copyright (c) 2026 Hemang Parmar */
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent, PointerSensor, useSensor, useSensors, closestCorners } from "@dnd-kit/core";
import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { KanbanColumn } from "./KanbanColumn";
import { ApplicationCard } from "./ApplicationCard";
import { applicationsApi } from "../../api/applications";
import { useToast } from "../../store/toast";
import type { Application, ApplicationStatus } from "../../types";

const COLUMNS: ApplicationStatus[] = [
  "wishlist",
  "applied",
  "phone_screen",
  "interview",
  "offer",
  "rejected"
];

interface Props {
  applications: Application[];
  onCardClick: (app: Application) => void;
}

export function KanbanBoard({ applications, onCardClick }: Props) {
  const qc = useQueryClient();
  const toast = useToast();
  const [active, setActive] = useState<Application | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const grouped = useMemo(() => {
    const map: Record<ApplicationStatus, Application[]> = {
      wishlist: [],
      applied: [],
      phone_screen: [],
      interview: [],
      offer: [],
      rejected: []
    };
    for (const a of applications) map[a.status]?.push(a);
    return map;
  }, [applications]);

  const moveMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ApplicationStatus }) =>
      applicationsApi.setStatus(id, status).then((r) => r.data),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ["applications"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Application moved", `Now in ${updated.status.replace("_", " ")}`);
    },
    onError: () => toast.error("Could not move application")
  });

  const onDragStart = (event: DragStartEvent) => {
    const app = applications.find((a) => a.id === event.active.id);
    if (app) setActive(app);
  };

  const onDragEnd = (event: DragEndEvent) => {
    setActive(null);
    const { active: aDrag, over } = event;
    if (!over) return;
    const dragged = applications.find((a) => a.id === aDrag.id);
    if (!dragged) return;

    const overData = over.data.current as { type?: string; status?: ApplicationStatus } | undefined;
    const targetStatus: ApplicationStatus | undefined =
      overData?.type === "column"
        ? overData.status
        : applications.find((a) => a.id === over.id)?.status;
    if (!targetStatus || targetStatus === dragged.status) return;

    qc.setQueryData<Application[] | undefined>(["applications"], (prev) =>
      prev?.map((a) => (a.id === dragged.id ? { ...a, status: targetStatus } : a))
    );
    moveMutation.mutate({ id: dragged.id, status: targetStatus });
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin">
        {COLUMNS.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            applications={grouped[status]}
            onCardClick={onCardClick}
          />
        ))}
      </div>
      <DragOverlay>
        {active && (
          <div className="rotate-2">
            <ApplicationCard application={active} onClick={() => {}} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
