/* Copyright (c) 2026 Hemang Parmar */
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ChevronDown, MessageSquareQuote, RefreshCw, Save, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { aiApi } from "../../api/ai";
import { Button } from "../ui/Button";
import { TextArea } from "../ui/Input";
import { useToast } from "../../store/toast";
import type { Application, InterviewQuestion } from "../../types";

interface Props { application: Application; }

export function InterviewPrep({ application }: Props) {
  const toast = useToast();
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});

  const genMut = useMutation({
    mutationFn: () => aiApi.interviewPrep(application.id).then((r) => r.data),
    onSuccess: (r) => {
      setQuestions(r.questions);
      toast.success("Interview prep ready", `${r.questions.length} questions`);
    },
    onError: () => toast.error("AI engine could not generate questions")
  });

  const saveAnswer = useMutation({
    mutationFn: (data: { idx: number; answer: string }) =>
      aiApi.savePracticeAnswer({
        applicationId: application.id,
        questionIndex: data.idx,
        answer: data.answer
      }),
    onSuccess: () => toast.success("Answer saved")
  });

  return (
    <div className="card-base">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h4 className="text-sm font-bold text-navy-900 dark:text-white flex items-center gap-2">
            <MessageSquareQuote className="w-4 h-4 text-accent-600" /> Interview prep
          </h4>
          <p className="text-xs text-navy-500 dark:text-navy-300 mt-0.5">
            5 likely questions tailored to this role.
          </p>
        </div>
        <Button
          size="sm"
          variant={questions.length === 0 ? "primary" : "outline"}
          leftIcon={questions.length === 0 ? <Sparkles className="w-4 h-4" /> : <RefreshCw className="w-4 h-4" />}
          loading={genMut.isPending}
          onClick={() => genMut.mutate()}
        >
          {questions.length === 0 ? "Generate" : "Regenerate"}
        </Button>
      </div>

      <div className="space-y-2">
        {questions.map((q, i) => (
          <div key={i} className="rounded-xl border border-navy-100 dark:border-navy-700 overflow-hidden">
            <button
              onClick={() => setOpenIdx(openIdx === i ? null : i)}
              className="w-full flex items-start justify-between gap-3 px-4 py-3 text-left bg-white dark:bg-navy-800 hover:bg-navy-50 dark:hover:bg-navy-700"
            >
              <div className="flex-1">
                <p className="text-sm font-semibold text-navy-900 dark:text-white">
                  <span className="text-accent-600 mr-1.5">Q{i + 1}.</span>
                  {q.question}
                </p>
                <p className="text-xs text-navy-500 dark:text-navy-300 mt-1">{q.rationale}</p>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-navy-400 transition-transform ${
                  openIdx === i ? "rotate-180" : ""
                }`}
              />
            </button>
            <AnimatePresence>
              {openIdx === i && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="px-4 pb-4 bg-navy-50/60 dark:bg-navy-900/40"
                >
                  <TextArea
                    label="Practice answer"
                    rows={5}
                    value={answers[i] ?? ""}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [i]: e.target.value }))}
                    placeholder="Outline a STAR-format response, or talking points you want to hit…"
                  />
                  <Button
                    size="sm"
                    className="mt-3"
                    leftIcon={<Save className="w-3.5 h-3.5" />}
                    onClick={() => saveAnswer.mutate({ idx: i, answer: answers[i] ?? "" })}
                    loading={saveAnswer.isPending}
                  >
                    Save answer
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
        {questions.length === 0 && !genMut.isPending && (
          <p className="text-sm text-navy-400 dark:text-navy-500 text-center py-6">
            No questions yet — click <strong>Generate</strong> to draft tailored prep.
          </p>
        )}
      </div>
    </div>
  );
}
