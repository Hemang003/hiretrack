/* Copyright (c) 2026 Hemang Parmar */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Drawer } from "../ui/Modal";
import type { Application } from "../../types";
import { applicationsApi } from "../../api/applications";
import { remindersApi } from "../../api/reminders";
import { useToast } from "../../store/toast";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { Input, Select, TextArea } from "../ui/Input";
import { formatDate, formatSalary, statusLabel } from "../../lib/format";
import { CompanyLogo } from "../ui/Avatar";
import { ExternalLink, Trash2, Calendar, Save, AlarmClock } from "lucide-react";
import { useEffect, useState } from "react";
import { InterviewPrep } from "../ai/InterviewPrep";
import { MatchPanel } from "../ai/MatchPanel";
import { CoverLetterEditor } from "../ai/CoverLetterEditor";

const STATUSES = ["wishlist", "applied", "phone_screen", "interview", "offer", "rejected"] as const;
const PRIORITIES = ["low", "medium", "high"] as const;

interface Props {
  open: boolean;
  application: Application | null;
  onClose: () => void;
}

export function ApplicationDrawer({ open, application, onClose }: Props) {
  const qc = useQueryClient();
  const toast = useToast();
  const [tab, setTab] = useState<"details" | "ai" | "reminders">("details");
  const [draft, setDraft] = useState<Application | null>(application);

  // Reset draft + active tab only when a different application is opened.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setDraft(application); setTab("details"); }, [application?.id]);

  const updateMut = useMutation({
    mutationFn: (data: Partial<Application>) =>
      applicationsApi.update(application!.id, data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["applications"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Application updated");
    },
    onError: () => toast.error("Could not save changes")
  });

  const deleteMut = useMutation({
    mutationFn: () => applicationsApi.remove(application!.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["applications"] });
      toast.info("Application deleted");
      onClose();
    }
  });

  if (!application || !draft) {
    return <Drawer open={open} onClose={onClose} title="Application" children={null} />;
  }

  const save = () => {
    updateMut.mutate({
      jobTitle: draft.jobTitle,
      companyName: draft.companyName,
      companyDomain: draft.companyDomain,
      jobDescription: draft.jobDescription,
      jobUrl: draft.jobUrl,
      salaryMin: draft.salaryMin,
      salaryMax: draft.salaryMax,
      location: draft.location,
      workType: draft.workType,
      status: draft.status,
      priority: draft.priority,
      appliedDate: draft.appliedDate,
      notes: draft.notes,
      tags: draft.tags
    });
  };

  return (
    <Drawer open={open} onClose={onClose} title="Application">
      <div className="flex items-start gap-4 mb-6">
        <CompanyLogo
          domain={draft.companyDomain}
          fallback={draft.companyName}
          size="lg"
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold text-navy-900 dark:text-white">{draft.jobTitle}</h2>
          <p className="text-sm text-navy-500 dark:text-navy-300">{draft.companyName}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone="accent">{statusLabel(draft.status)}</Badge>
            <Badge tone={draft.priority === "high" ? "danger" : draft.priority === "medium" ? "warning" : "neutral"}>
              {draft.priority}
            </Badge>
            {formatSalary(draft.salaryMin, draft.salaryMax) && (
              <Badge tone="success">{formatSalary(draft.salaryMin, draft.salaryMax)}</Badge>
            )}
            {draft.jobUrl && (
              <a
                href={draft.jobUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent-600 hover:text-accent-700"
              >
                Job posting <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="flex gap-1 mb-6 p-1 rounded-xl bg-navy-100 dark:bg-navy-800">
        {(["details", "ai", "reminders"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 text-xs font-bold uppercase tracking-wider py-2 rounded-lg transition-all ${
              tab === t
                ? "bg-white dark:bg-navy-700 text-navy-900 dark:text-white shadow-soft"
                : "text-navy-500 dark:text-navy-300"
            }`}
          >
            {t === "ai" ? "AI Tools" : t}
          </button>
        ))}
      </div>

      {tab === "details" && (
        <DetailsTab draft={draft} setDraft={setDraft} />
      )}
      {tab === "ai" && (
        <div className="space-y-6">
          <MatchPanel application={application} />
          <CoverLetterEditor application={application} />
          <InterviewPrep application={application} />
        </div>
      )}
      {tab === "reminders" && <RemindersTab applicationId={application.id} />}

      {tab === "details" && (
        <div className="flex items-center justify-between mt-8 pt-5 border-t border-navy-100 dark:border-navy-700">
          <Button
            variant="ghost"
            leftIcon={<Trash2 className="w-4 h-4" />}
            onClick={() => deleteMut.mutate()}
            className="text-danger"
          >
            Delete
          </Button>
          <Button onClick={save} loading={updateMut.isPending} leftIcon={<Save className="w-4 h-4" />}>
            Save changes
          </Button>
        </div>
      )}
    </Drawer>
  );
}

function DetailsTab({
  draft,
  setDraft
}: {
  draft: Application;
  setDraft: (a: Application) => void;
}) {
  const set = <K extends keyof Application>(k: K, v: Application[K]) =>
    setDraft({ ...draft, [k]: v });
  const [tagInput, setTagInput] = useState("");

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Input label="Job title" value={draft.jobTitle} onChange={(e) => set("jobTitle", e.target.value)} />
        <Input label="Company name" value={draft.companyName} onChange={(e) => set("companyName", e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Company website"
          value={draft.companyDomain ?? ""}
          onChange={(e) => set("companyDomain", e.target.value)}
          placeholder="example.com"
        />
        <Input
          label="Job URL"
          value={draft.jobUrl ?? ""}
          onChange={(e) => set("jobUrl", e.target.value)}
          placeholder="https://…"
        />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Select label="Status" value={draft.status} onChange={(e) => set("status", e.target.value as Application["status"])}>
          {STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
        </Select>
        <Select label="Priority" value={draft.priority} onChange={(e) => set("priority", e.target.value as Application["priority"])}>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </Select>
        <Select
          label="Work type"
          value={draft.workType ?? ""}
          onChange={(e) => set("workType", (e.target.value || null) as Application["workType"])}
        >
          <option value="">—</option>
          <option value="remote">Remote</option>
          <option value="hybrid">Hybrid</option>
          <option value="onsite">On-site</option>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Salary min"
          type="number"
          value={draft.salaryMin ?? ""}
          onChange={(e) => set("salaryMin", e.target.value ? Number(e.target.value) : null)}
        />
        <Input
          label="Salary max"
          type="number"
          value={draft.salaryMax ?? ""}
          onChange={(e) => set("salaryMax", e.target.value ? Number(e.target.value) : null)}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Location"
          value={draft.location ?? ""}
          onChange={(e) => set("location", e.target.value)}
        />
        <Input
          label="Applied date"
          type="date"
          value={draft.appliedDate ? draft.appliedDate.slice(0, 10) : ""}
          onChange={(e) => set("appliedDate", e.target.value || null)}
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-navy-700 dark:text-navy-200">Tags</label>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {draft.tags.map((t) => (
            <Badge
              key={t}
              tone="accent"
              className="cursor-pointer"
              onClick={() => set("tags", draft.tags.filter((x) => x !== t))}
            >
              {t} ×
            </Badge>
          ))}
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && tagInput.trim()) {
                e.preventDefault();
                if (!draft.tags.includes(tagInput.trim())) {
                  set("tags", [...draft.tags, tagInput.trim()]);
                }
                setTagInput("");
              }
            }}
            placeholder="Add tag…"
            className="bg-transparent text-xs text-navy-700 dark:text-navy-200 focus:outline-none placeholder:text-navy-400 min-w-[100px]"
          />
        </div>
      </div>

      <TextArea
        label="Job description"
        rows={6}
        value={draft.jobDescription ?? ""}
        onChange={(e) => set("jobDescription", e.target.value)}
      />
      <TextArea
        label="Notes"
        rows={4}
        value={draft.notes ?? ""}
        onChange={(e) => set("notes", e.target.value)}
      />
    </div>
  );
}

function RemindersTab({ applicationId }: { applicationId: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const { data: reminders = [] } = useQuery({
    queryKey: ["reminders", applicationId],
    queryFn: () => remindersApi.list().then((r) => r.data.filter((x) => x.application_id === applicationId))
  });
  const [date, setDate] = useState<string>("");
  const [note, setNote] = useState("");
  const create = useMutation({
    mutationFn: () =>
      remindersApi.create({
        applicationId,
        dueDate: new Date(date).toISOString(),
        note
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reminders"] });
      toast.success("Reminder set");
      setDate("");
      setNote("");
    }
  });
  const remove = useMutation({
    mutationFn: (id: string) => remindersApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reminders"] })
  });

  return (
    <div className="space-y-4">
      <div className="card-base">
        <h4 className="text-sm font-bold text-navy-900 dark:text-white mb-3">
          New follow-up
        </h4>
        <div className="grid grid-cols-1 gap-3">
          <Input
            type="datetime-local"
            label="When"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <TextArea
            label="Note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Send thank-you, ping recruiter, etc."
          />
        </div>
        <Button
          className="mt-4"
          leftIcon={<AlarmClock className="w-4 h-4" />}
          onClick={() => date && create.mutate()}
          loading={create.isPending}
          disabled={!date}
        >
          Save reminder
        </Button>
      </div>

      <div className="space-y-2">
        {reminders.map((r) => (
          <div
            key={r.id}
            className="flex items-center justify-between card-base !p-3"
          >
            <div>
              <p className="text-sm font-semibold text-navy-900 dark:text-white inline-flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-accent-600" />
                {formatDate(r.due_date)}
              </p>
              {r.note && <p className="text-xs text-navy-500 dark:text-navy-300 mt-1">{r.note}</p>}
            </div>
            <button
              onClick={() => remove.mutate(r.id)}
              className="text-navy-400 hover:text-danger"
              aria-label="Remove"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        {reminders.length === 0 && (
          <p className="text-sm text-navy-400 dark:text-navy-500 text-center py-4">
            No follow-up reminders for this application.
          </p>
        )}
      </div>
    </div>
  );
}
