/* Copyright (c) 2026 Hemang Parmar */
import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { FileText, FilePlus, Trash2, Download } from "lucide-react";
import { documentsApi } from "../api/documents";
import { Button } from "../components/ui/Button";
import { Select } from "../components/ui/Input";
import { Card, CardSubtitle, CardTitle } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { useToast } from "../store/toast";
import { formatDate } from "../lib/format";
import type { Document } from "../types";

const TYPES: { value: Document["type"]; label: string }[] = [
  { value: "resume", label: "Resume" },
  { value: "cover_letter", label: "Cover letter" },
  { value: "portfolio", label: "Portfolio" },
  { value: "reference", label: "Reference" },
  { value: "other", label: "Other" }
];

export default function Documents() {
  const toast = useToast();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<Document["type"]>("resume");

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ["documents"],
    queryFn: () => documentsApi.list().then((r) => r.data)
  });

  const uploadMut = useMutation({
    mutationFn: (file: File) => documentsApi.upload(file, file.name, type).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      toast.success("Document uploaded");
    },
    onError: () => toast.error("Upload failed")
  });

  const removeMut = useMutation({
    mutationFn: (id: string) => documentsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      toast.info("Document removed");
    }
  });

  const totalBytes = docs.reduce((s, d) => s + d.sizeBytes, 0);
  const totalMb = totalBytes / (1024 * 1024);

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">Documents</h1>
        <p className="text-sm text-navy-500 dark:text-navy-300">
          Resumes, cover letters, portfolios — encrypted and downloadable anytime.
        </p>
      </motion.div>

      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <Select label="Type" value={type} onChange={(e) => setType(e.target.value as Document["type"])}>
            {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.doc,.docx,image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadMut.mutate(f);
              if (fileRef.current) fileRef.current.value = "";
            }}
          />
          <Button
            leftIcon={<FilePlus className="w-4 h-4" />}
            onClick={() => fileRef.current?.click()}
            loading={uploadMut.isPending}
          >
            Upload file
          </Button>
          <span className="ml-auto text-xs text-navy-500 dark:text-navy-300">
            {totalMb.toFixed(1)} MB of 100 MB used
          </span>
        </div>
      </Card>

      {isLoading ? null : docs.length === 0 ? (
        <EmptyState
          illustration="documents"
          title="No documents yet"
          description="Upload a resume or cover letter to get started. They become available across the AI tools."
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {docs.map((d) => (
            <Card key={d.id} hover>
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-xl bg-accent-100 dark:bg-accent-900/40 text-accent-700 grid place-items-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <button
                  onClick={() => removeMut.mutate(d.id)}
                  className="text-navy-400 hover:text-danger focus-ring rounded p-1"
                  aria-label="Delete document"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <CardTitle className="mt-3 line-clamp-1">{d.name}</CardTitle>
              <CardSubtitle className="capitalize">
                {d.type.replace("_", " ")} · {(d.sizeBytes / 1024).toFixed(0)} KB · {formatDate(d.createdAt)}
              </CardSubtitle>
              <a
                href={d.url}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-accent-600 hover:text-accent-700"
              >
                <Download className="w-4 h-4" /> Download
              </a>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
