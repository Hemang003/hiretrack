/* Copyright (c) 2026 Hemang Parmar */
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useAuth } from "../store/auth";
import { useToast } from "../store/toast";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required")
});

type FormValues = z.infer<typeof schema>;

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(schema)
  });

  const onSubmit = async (data: FormValues) => {
    try {
      await login(data.email, data.password);
      toast.success("Welcome back");
      nav("/dashboard");
    } catch (err: any) {
      const msg = err?.response?.data?.error ?? "Could not sign you in";
      setError(msg);
      toast.error("Sign-in failed", msg);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to your HireTrack workspace.">
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          {...register("email")}
          error={formState.errors.email?.message}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          {...register("password")}
          error={formState.errors.password?.message}
        />
        {error && <p className="text-xs text-danger">{error}</p>}
        <Button
          type="submit"
          loading={formState.isSubmitting}
          rightIcon={<ArrowRight className="w-4 h-4" />}
          className="w-full"
          size="lg"
        >
          Sign in
        </Button>
      </form>
      <p className="text-sm text-navy-500 dark:text-navy-300 mt-6 text-center">
        New to HireTrack?{" "}
        <Link to="/register" className="text-accent-600 font-semibold hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}

function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex relative bg-gradient-to-br from-navy-900 via-navy-800 to-accent-800 text-white p-12">
        <div className="relative z-10 my-auto">
          <Link to="/" className="flex items-center gap-2 mb-12">
            <div className="w-9 h-9 rounded-xl bg-white/15 grid place-items-center font-extrabold">H</div>
            <span className="font-extrabold">HireTrack</span>
          </Link>
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-extrabold leading-tight"
          >
            Track every application.<br />
            Understand every opportunity.<br />
            <span className="text-accent-300">Land faster.</span>
          </motion.h1>
          <p className="mt-4 text-white/70 max-w-md">
            One beautiful workspace for your entire job hunt.
          </p>
        </div>
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_30%_20%,_white,_transparent_40%)]" />
      </div>
      <div className="flex items-center justify-center px-6 py-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-sm"
        >
          <h2 className="text-2xl font-extrabold text-navy-900 dark:text-white">{title}</h2>
          <p className="text-sm text-navy-500 dark:text-navy-300 mt-1.5 mb-6">{subtitle}</p>
          {children}
        </motion.div>
      </div>
    </div>
  );
}
