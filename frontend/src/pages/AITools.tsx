/* Copyright (c) 2026 Hemang Parmar */
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Target, MessageSquareQuote, FileText } from "lucide-react";
import { applicationsApi } from "../api/applications";
import { Card, CardSubtitle, CardTitle } from "../components/ui/Card";
import { Select } from "../components/ui/Input";
import { MatchPanel } from "../components/ai/MatchPanel";
import { CoverLetterEditor } from "../components/ai/CoverLetterEditor";
import { InterviewPrep } from "../components/ai/InterviewPrep";
import { EmptyState } from "../components/ui/EmptyState";

export default function AITools() {
  const { data: apps = [] } = useQuery({
    queryKey: ["applications"],
    queryFn: () => applicationsApi.list().then((r) => r.data)
  });
  const [selectedId, setSelectedId] = useState<string>("");
  const selected = apps.find((a) => a.id === selectedId);

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-accent-600" /> AI tools
        </h1>
        <p className="text-sm text-navy-500 dark:text-navy-300">
          Pick an application — score your resume, draft a cover letter, prep for the interview.
        </p>
      </motion.div>

      <div className="grid md:grid-cols-3 gap-4">
        {[
          { icon: Target, title: "Resume match", desc: "Score your resume against any JD with concrete keyword feedback." },
          { icon: FileText, title: "Cover letter", desc: "Personalized draft streamed live in a rich text editor." },
          { icon: MessageSquareQuote, title: "Interview prep", desc: "Five questions tuned to the role + practice space." }
        ].map(({ icon: Icon, title, desc }) => (
          <Card key={title} hover>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-accent-100 dark:bg-accent-900/40 text-accent-600 grid place-items-center">
                <Icon className="w-5 h-5" />
              </div>
              <CardTitle>{title}</CardTitle>
            </div>
            <CardSubtitle>{desc}</CardSubtitle>
          </Card>
        ))}
      </div>

      <Card>
        <CardTitle>Choose an application</CardTitle>
        <CardSubtitle>The AI engine uses the job description, your resume, and your name to tailor each output.</CardSubtitle>
        <div className="mt-4 max-w-md">
          <Select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} label="Application">
            <option value="">— Select —</option>
            {apps.map((a) => (
              <option key={a.id} value={a.id}>
                {a.jobTitle} · {a.companyName}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {selected ? (
        <div className="space-y-6">
          <MatchPanel application={selected} />
          <CoverLetterEditor application={selected} />
          <InterviewPrep application={selected} />
        </div>
      ) : (
        <EmptyState
          illustration="search"
          title="Pick an application to start"
          description="Once you choose an application above, you'll be able to run the resume matcher, generate a cover letter, and prep for the interview — all from this page."
        />
      )}
    </div>
  );
}
