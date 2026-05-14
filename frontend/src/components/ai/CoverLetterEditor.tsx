/* Copyright (c) 2026 Hemang Parmar */
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import jsPDF from "jspdf";
import { Sparkles, Copy, Download, StopCircle } from "lucide-react";
import { documentsApi } from "../../api/documents";
import { streamCoverLetter } from "../../api/ai";
import { Button } from "../ui/Button";
import { Select } from "../ui/Input";
import { useToast } from "../../store/toast";
import type { Application } from "../../types";

interface Props { application: Application; }

export function CoverLetterEditor({ application }: Props) {
  const toast = useToast();
  const [resumeKey, setResumeKey] = useState<string>("");
  const [content, setContent] = useState("");
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const { data: resumes = [] } = useQuery({
    queryKey: ["documents", "resume"],
    queryFn: () => documentsApi.list().then((r) => r.data.filter((d) => d.type === "resume"))
  });

  const start = async () => {
    setContent("");
    setStreaming(true);
    const ac = new AbortController();
    abortRef.current = ac;
    let buffer = "";
    await streamCoverLetter({
      applicationId: application.id,
      resumeKey: resumeKey || undefined,
      signal: ac.signal,
      onToken: (t) => {
        buffer += t;
        setContent(buffer.replace(/\n/g, "<br/>"));
      },
      onDone: () => {
        setStreaming(false);
        toast.success("Cover letter ready");
      },
      onError: (msg) => {
        setStreaming(false);
        toast.error("AI engine error", msg);
      }
    });
  };

  const stop = () => {
    abortRef.current?.abort();
    setStreaming(false);
  };

  const copyToClipboard = async () => {
    const tmp = document.createElement("div");
    tmp.innerHTML = content;
    await navigator.clipboard.writeText(tmp.innerText);
    toast.success("Copied to clipboard");
  };

  const exportPdf = () => {
    const tmp = document.createElement("div");
    tmp.innerHTML = content;
    const doc = new jsPDF({ unit: "pt", format: "letter" });
    doc.setFont("Helvetica");
    doc.setFontSize(11);
    const lines = doc.splitTextToSize(tmp.innerText, 500);
    doc.text(lines, 56, 72);
    doc.save(`cover-letter-${application.companyName.toLowerCase().replace(/\s+/g, "-")}.pdf`);
    toast.success("PDF downloaded");
  };

  return (
    <div className="card-base">
      <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
        <div>
          <h4 className="text-sm font-bold text-navy-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent-600" /> Cover letter
          </h4>
          <p className="text-xs text-navy-500 dark:text-navy-300 mt-0.5">
            Personalized draft streamed live from the HireTrack AI engine.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {streaming ? (
            <Button variant="outline" size="sm" leftIcon={<StopCircle className="w-4 h-4" />} onClick={stop}>
              Stop
            </Button>
          ) : (
            <Button size="sm" leftIcon={<Sparkles className="w-4 h-4" />} onClick={start}>
              Generate
            </Button>
          )}
          <Button variant="ghost" size="sm" leftIcon={<Copy className="w-4 h-4" />} onClick={copyToClipboard} disabled={!content}>
            Copy
          </Button>
          <Button variant="outline" size="sm" leftIcon={<Download className="w-4 h-4" />} onClick={exportPdf} disabled={!content}>
            PDF
          </Button>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-3 mb-3">
        <Select label="Resume" value={resumeKey} onChange={(e) => setResumeKey(e.target.value)}>
          <option value="">— Use default resume —</option>
          {resumes.map((r) => (
            <option key={r.id} value={r.s3Key}>
              {r.name}
            </option>
          ))}
        </Select>
      </div>

      <ReactQuill
        theme="snow"
        value={content}
        onChange={setContent}
        modules={{
          toolbar: [
            ["bold", "italic", "underline"],
            [{ list: "ordered" }, { list: "bullet" }],
            ["link", "clean"]
          ]
        }}
        placeholder='Click "Generate" to stream a personalized cover letter…'
      />
    </div>
  );
}
