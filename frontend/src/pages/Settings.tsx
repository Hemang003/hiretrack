/* Copyright (c) 2026 Hemang Parmar */
import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Upload, Save, Trash2, Moon, Sun } from "lucide-react";
import { useAuth } from "../store/auth";
import { useTheme } from "../store/theme";
import { useToast } from "../store/toast";
import { authApi } from "../api/auth";
import { api } from "../api/client";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Card, CardSubtitle, CardTitle } from "../components/ui/Card";
import { Avatar } from "../components/ui/Avatar";

export default function Settings() {
  const { user, refreshUser, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [weeklyGoal, setWeeklyGoal] = useState(user?.weeklyGoal ?? 10);
  const [emailNotifications, setEmailNotifications] = useState(user?.emailNotifications ?? true);

  useEffect(() => {
    setName(user?.name ?? "");
    setEmail(user?.email ?? "");
    setWeeklyGoal(user?.weeklyGoal ?? 10);
    setEmailNotifications(user?.emailNotifications ?? true);
  }, [user]);

  const saveMut = useMutation({
    mutationFn: () => authApi.updateProfile({ name, email, weeklyGoal, emailNotifications }),
    onSuccess: async () => {
      await refreshUser();
      toast.success("Settings saved");
    }
  });

  const avatarMut = useMutation({
    mutationFn: (file: File) => authApi.uploadAvatar(file),
    onSuccess: async () => {
      await refreshUser();
      toast.success("Avatar updated");
    }
  });

  const deleteMut = useMutation({
    mutationFn: () => api.delete("/user/account"),
    onSuccess: async () => {
      await logout();
      toast.info("Account deleted");
      window.location.href = "/";
    }
  });

  return (
    <div className="space-y-6 max-w-3xl">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">Settings</h1>
        <p className="text-sm text-navy-500 dark:text-navy-300">
          Profile, notifications, and account preferences.
        </p>
      </motion.div>

      <Card>
        <CardTitle>Profile</CardTitle>
        <CardSubtitle>How you appear across HireTrack.</CardSubtitle>
        <div className="mt-5 flex items-center gap-5">
          <Avatar name={user?.name} src={user?.avatarUrl ?? null} size="xl" />
          <div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) avatarMut.mutate(f);
                if (fileRef.current) fileRef.current.value = "";
              }}
            />
            <Button variant="outline" leftIcon={<Upload className="w-4 h-4" />} onClick={() => fileRef.current?.click()} loading={avatarMut.isPending}>
              Upload new avatar
            </Button>
            <p className="text-xs text-navy-400 dark:text-navy-500 mt-2">PNG, JPG, or WEBP up to 10MB.</p>
          </div>
        </div>
        <div className="mt-6 grid md:grid-cols-2 gap-3">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </Card>

      <Card>
        <CardTitle>Weekly goal</CardTitle>
        <CardSubtitle>How many applications you want to send per week.</CardSubtitle>
        <div className="mt-4 max-w-[200px]">
          <Input type="number" value={weeklyGoal} onChange={(e) => setWeeklyGoal(Number(e.target.value))} min={1} max={200} />
        </div>
      </Card>

      <Card>
        <CardTitle>Notifications</CardTitle>
        <CardSubtitle>Weekly digest and reminders.</CardSubtitle>
        <label className="mt-4 flex items-center gap-3 text-sm text-navy-700 dark:text-navy-200">
          <input
            type="checkbox"
            checked={emailNotifications}
            onChange={(e) => setEmailNotifications(e.target.checked)}
            className="w-4 h-4 rounded text-accent-600 focus:ring-accent-500"
          />
          Send me email notifications (welcome, weekly digest, due reminders)
        </label>
      </Card>

      <Card>
        <CardTitle>Appearance</CardTitle>
        <CardSubtitle>Pick the theme that works best for you.</CardSubtitle>
        <div className="mt-4 flex items-center gap-3">
          <Button
            variant={theme === "light" ? "primary" : "outline"}
            leftIcon={<Sun className="w-4 h-4" />}
            onClick={() => theme !== "light" && toggle()}
          >
            Light
          </Button>
          <Button
            variant={theme === "dark" ? "primary" : "outline"}
            leftIcon={<Moon className="w-4 h-4" />}
            onClick={() => theme !== "dark" && toggle()}
          >
            Dark
          </Button>
        </div>
      </Card>

      <div className="flex items-center justify-between pt-4">
        <Button
          variant="ghost"
          leftIcon={<Trash2 className="w-4 h-4" />}
          className="text-danger"
          onClick={() => {
            if (window.confirm("Delete your HireTrack account? This cannot be undone.")) {
              deleteMut.mutate();
            }
          }}
        >
          Delete account
        </Button>
        <Button leftIcon={<Save className="w-4 h-4" />} onClick={() => saveMut.mutate()} loading={saveMut.isPending}>
          Save changes
        </Button>
      </div>
    </div>
  );
}
