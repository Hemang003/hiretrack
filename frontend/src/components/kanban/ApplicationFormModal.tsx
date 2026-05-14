/* Copyright (c) 2026 Hemang Parmar */
import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input, Select, TextArea } from "../ui/Input";
import { Badge } from "../ui/Badge";
import { CompanyLogo } from "../ui/Avatar";
import { applicationsApi } from "../../api/applications";
import { useToast } from "../../store/toast";

const schema = z.object({
  jobTitle: z.string().min(1, "Required"),
  companyName: z.string().min(1, "Required"),
  companyDomain: z.string().optional().or(z.literal("")),
  jobUrl: z.string().url().optional().or(z.literal("")),
  status: z.enum(["wishlist", "applied", "phone_screen", "interview", "offer", "rejected"]),
  priority: z.enum(["low", "medium", "high"]),
  workType: z.enum(["remote", "hybrid", "onsite"]).optional().or(z.literal("")),
  location: z.string().optional().or(z.literal("")),
  salaryMin: z.string().optional().or(z.literal("")),
  salaryMax: z.string().optional().or(z.literal("")),
  appliedDate: z.string().optional().or(z.literal("")),
  jobDescription: z.string().optional().or(z.literal("")),
  notes: z.string().optional().or(z.literal(""))
});
type FormValues = z.infer<typeof schema>;

const DRAFT_KEY = "hiretrack.application.draft";

interface Props { open: boolean; onClose: () => void; }

export function ApplicationFormModal({ open, onClose }: Props) {
  const qc = useQueryClient();
  const toast = useToast();
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  const stored = typeof window !== "undefined" ? localStorage.getItem(DRAFT_KEY) : null;
  const initial: FormValues = stored
    ? JSON.parse(stored)
    : { jobTitle: "", companyName: "", companyDomain: "", jobUrl: "", status: "wishlist", priority: "medium", workType: "", location: "", salaryMin: "", salaryMax: "", appliedDate: "", jobDescription: "", notes: "" };

  const { register, handleSubmit, reset, watch, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: initial
  });

  const domain = watch("companyDomain");
  const companyName = watch("companyName");
  const watchedValues = watch();

  useEffect(() => {
    if (!open) return;
    const sub = window.setInterval(() => {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(watchedValues)); } catch { /* ignore */ }
    }, 1500);
    return () => clearInterval(sub);
  }, [open, watchedValues]);

  const create = useMutation({
    mutationFn: (data: FormValues) =>
      applicationsApi
        .create({
          jobTitle: data.jobTitle,
          companyName: data.companyName,
          companyDomain: data.companyDomain || null,
          jobUrl: data.jobUrl || null,
          status: data.status,
          priority: data.priority,
          workType: (data.workType || null) as any,
          location: data.location || null,
          salaryMin: data.salaryMin ? Number(data.salaryMin) : null,
          salaryMax: data.salaryMax ? Number(data.salaryMax) : null,
          appliedDate: data.appliedDate || null,
          jobDescription: data.jobDescription || null,
          notes: data.notes || null,
          tags
        })
        .then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["applications"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Application added");
      localStorage.removeItem(DRAFT_KEY);
      reset();
      setTags([]);
      onClose();
    },
    onError: () => toast.error("Could not save application")
  });

  return (
    <Modal open={open} onClose={onClose} title="Add an application" size="lg">
      <form onSubmit={handleSubmit((d) => create.mutate(d))} className="space-y-4">
        <div className="flex items-center gap-4 p-3 rounded-xl bg-navy-50 dark:bg-navy-900/60">
          <CompanyLogo domain={domain || null} fallback={companyName || "?"} size="lg" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-navy-900 dark:text-white">
              {companyName || "Company name"}
            </p>
            <p className="text-xs text-navy-500 dark:text-navy-300">
              {domain || "logo preview will appear when you enter a website"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input label="Job title *" placeholder="Senior Frontend Engineer" {...register("jobTitle")} error={formState.errors.jobTitle?.message} />
          <Input label="Company name *" placeholder="Acme Inc." {...register("companyName")} error={formState.errors.companyName?.message} />
          <Input label="Company website" placeholder="acme.com" {...register("companyDomain")} />
          <Input label="Job URL" placeholder="https://…" {...register("jobUrl")} />
          <Select label="Status" {...register("status")}>
            <option value="wishlist">Wishlist</option>
            <option value="applied">Applied</option>
            <option value="phone_screen">Phone screen</option>
            <option value="interview">Interview</option>
            <option value="offer">Offer</option>
            <option value="rejected">Rejected</option>
          </Select>
          <Select label="Priority" {...register("priority")}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </Select>
          <Select label="Work type" {...register("workType")}>
            <option value="">—</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </Select>
          <Input label="Location" placeholder="Remote · Toronto" {...register("location")} />
          <Input label="Salary min ($)" type="number" {...register("salaryMin")} />
          <Input label="Salary max ($)" type="number" {...register("salaryMax")} />
          <Input label="Applied date" type="date" {...register("appliedDate")} />
        </div>

        <div>
          <label className="text-xs font-semibold text-navy-700 dark:text-navy-200">Tags</label>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 p-2 rounded-xl border border-navy-200 dark:border-navy-700 bg-white dark:bg-navy-800">
            {tags.map((t) => (
              <Badge
                key={t}
                tone="accent"
                className="cursor-pointer"
                onClick={() => setTags(tags.filter((x) => x !== t))}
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
                  if (!tags.includes(tagInput.trim())) setTags([...tags, tagInput.trim()]);
                  setTagInput("");
                }
              }}
              placeholder="React, Node.js, dream-job…"
              className="bg-transparent text-sm text-navy-700 dark:text-navy-200 focus:outline-none placeholder:text-navy-400 min-w-[140px] flex-1"
            />
          </div>
        </div>

        <TextArea label="Job description" rows={5} placeholder="Paste the JD here so the AI engine can use it later." {...register("jobDescription")} />
        <TextArea label="Personal notes" rows={3} placeholder="Recruiter contact, referral, why this role excites you…" {...register("notes")} />

        <div className="flex items-center justify-between pt-3">
          <p className="text-xs text-navy-400 dark:text-navy-500">Draft auto-saves while you type.</p>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" onClick={() => { localStorage.removeItem(DRAFT_KEY); reset(); onClose(); }}>
              Cancel
            </Button>
            <Button type="submit" loading={create.isPending}>
              Save application
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
