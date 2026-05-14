/* Copyright (c) 2026 Hemang Parmar */
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, KanbanSquare, Sparkles, BarChart3, FileText, ShieldCheck } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-900 via-navy-800 to-accent-900 text-white">
      <header className="px-6 lg:px-12 py-6 flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent-500 to-accent-700 grid place-items-center font-extrabold shadow-glow">
            H
          </div>
          <span className="font-extrabold text-lg">HireTrack</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="text-sm font-semibold text-white/80 hover:text-white">
            Sign in
          </Link>
          <Link
            to="/register"
            className="bg-white text-navy-900 hover:bg-navy-100 transition-colors px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2"
          >
            Get started <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      <section className="max-w-5xl mx-auto px-6 lg:px-12 pt-20 pb-28 text-center">
        <motion.span
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-widest font-bold px-3 py-1.5 rounded-full bg-white/10 border border-white/20"
        >
          <Sparkles className="w-3.5 h-3.5 text-accent-300" /> Smart job hunt, organized
        </motion.span>
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mt-6 text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.05]"
        >
          Track every application.<br />
          Understand every opportunity.<br />
          <span className="bg-gradient-to-r from-accent-200 to-white bg-clip-text text-transparent">
            Land faster.
          </span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
          className="mt-6 text-base md:text-lg text-white/70 max-w-2xl mx-auto"
        >
          A beautifully organized job hunt — Kanban pipeline, resume matching,
          tailored cover letters, and interview prep all in one workspace.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="mt-10 flex flex-wrap justify-center gap-3"
        >
          <Link
            to="/register"
            className="px-7 py-3.5 rounded-xl bg-white text-navy-900 font-bold inline-flex items-center gap-2 hover:bg-navy-100 transition-colors shadow-glow"
          >
            Start tracking — free <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/login"
            className="px-7 py-3.5 rounded-xl border border-white/30 font-bold hover:bg-white/10 transition-colors"
          >
            Sign in
          </Link>
        </motion.div>
      </section>

      <section className="max-w-6xl mx-auto px-6 lg:px-12 pb-28 grid md:grid-cols-3 gap-4">
        {[
          { icon: KanbanSquare, title: "Pipeline that moves", desc: "Drag-and-drop board across six stages — wishlist to offer." },
          { icon: Sparkles, title: "AI engine on every app", desc: "Resume match scores, cover letters, and interview prep." },
          { icon: BarChart3, title: "Analytics that motivate", desc: "Weekly goals, response rates, and momentum trends." },
          { icon: FileText, title: "Documents vault", desc: "Multiple resume versions, cover letters, references in one place." },
          { icon: ShieldCheck, title: "Yours alone", desc: "Encrypted storage, JWT auth, full control over your data." }
        ].map(({ icon: Icon, title, desc }, i) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.06 }}
            className="rounded-2xl bg-white/5 border border-white/10 p-5 hover:bg-white/10 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-accent-600 grid place-items-center mb-3 shadow-glow">
              <Icon className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base">{title}</h3>
            <p className="text-sm text-white/70 mt-1.5">{desc}</p>
          </motion.div>
        ))}
      </section>

      <footer className="border-t border-white/10 py-6 text-center text-xs text-white/50">
        © 2026 Hemang Parmar · HireTrack
      </footer>
    </div>
  );
}
