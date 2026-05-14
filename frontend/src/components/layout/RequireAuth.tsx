/* Copyright (c) 2026 Hemang Parmar */
import { Navigate } from "react-router-dom";
import { useAuth } from "../../store/auth";
import { Loader2 } from "lucide-react";

export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-navy-50 dark:bg-navy-900">
        <Loader2 className="w-8 h-8 animate-spin text-accent-600" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
