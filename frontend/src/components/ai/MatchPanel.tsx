/* Copyright (c) 2026 Hemang Parmar */
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Target } from "lucide-react";
import { aiApi } from "../../api/ai";
import { documentsApi } from "../../api/documents";
import { Button } from "../ui/Button";
import { Select, TextArea } from "../ui/Input";
import { Badge } from "../ui/Badge";
import { CircularScore } from "../ui/ProgressBar";
import type { Application, MatchResult } from "../../types";
import { useToast } from "../../store/toast";

interface Props { application: Application; }

export function MatchPanel({ application }: Props) {
  const toast = useToast();
  const [resumeKey, setResumeKey] = useState<string>("");
  const [resumeText, setResumeText] = useState("");
  const [jd, setJd] = useState(application.jobDescription ?? "");
  const [result, setResult] = useState<MatchResult | null>(null);

  const { data: resumes = [] } = useQuery({
    queryKey: ["documents", "resume"],
    queryFn: () => documentsApi.list().then((r) => r.data.filter((d) => d.type === "resume"))
  });

  const matchMut = useMutation({
    mutationFn: () =>
      aiApi
        .match({
          applicationId: application.id,
          jobDescription: jd,
          resumeKey: resumeKey || undefined,
          resumeText: resumeKey ? undefined : resumeText
        })
        .then((r) => r.data),
    onSuccess: (r) => {
      setResult(r);
      toast.success("Match analysis ready", `Score: ${r.match_score}%`);
    },
    onError: () => toast.error("AI engine could not complete the analysis")
  });

  return (
    <div className="card-base">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h4 className="text-sm font-bold text-navy-900 dark:text-white flex items-center gap-2">
            <Target className="w-4 h-4 text-accent-600" /> Resume match
          </h4>
          <p className="text-xs text-navy-500 dark:text-navy-300 mt-0.5">
            Score this role against your resume and learn what to tweak.
          </p>
        </div>
      </div>

      {!result && (
        <div className="space-y-3">
          <Select
            label="Resume on file"
            value={resumeKey}
            onChange={(e) => setResumeKey(e.target.value)}
          >
            <option value="">— Paste resume below instead —</option>
            {resumes.map((r) => (
              <option key={r.id} value={r.s3Key}>
                {r.name}
              </option>
            ))}
          </Select>
          {!resumeKey && (
            <TextArea
              label="Paste resume text"
              rows={5}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste the plain text of your resume…"
            />
          )}
          <TextArea
            label="Job description"
            rows={6}
            value={jd}
            onChange={(e) => setJd(e.target.value)}
            placeholder="Paste the full JD here."
          />
          <Button
            leftIcon={<Sparkles className="w-4 h-4" />}
            loading={matchMut.isPending}
            disabled={!jd || (!resumeKey && resumeText.length < 30)}
            onClick={() => matchMut.mutate()}
          >
            Analyze match
          </Button>
        </div>
      )}

      {result && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid md:grid-cols-2 gap-6"
        >
          <div className="flex flex-col items-center gap-3">
            <CircularScore value={result.match_score} />
            <p className="text-xs text-center text-navy-500 dark:text-navy-300 max-w-[220px]">
              {result.summary}
            </p>
            <Button variant="ghost" size="sm" onClick={() => setResult(null)}>
              Run again
            </Button>
          </div>
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-success mb-2">
                Matched keywords
              </p>
              <div className="flex flex-wrap gap-1.5">
                {result.matched_keywords.map((k) => (
                  <Badge key={k} tone="success" size="xs">
                    {k}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-danger mb-2">
                Missing keywords
              </p>
              <div className="flex flex-wrap gap-1.5">
                {result.missing_keywords.map((k) => (
                  <Badge key={k} tone="danger" size="xs">
                    {k}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-accent-600 mb-2">
                Suggestions
              </p>
              <ul className="space-y-2 text-sm text-navy-700 dark:text-navy-200">
                {result.suggestions.map((s, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-bold text-accent-600 shrink-0">{i + 1}.</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
