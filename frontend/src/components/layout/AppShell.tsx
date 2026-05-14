/* Copyright (c) 2026 Hemang Parmar */
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  LayoutGrid,
  KanbanSquare,
  Sparkles,
  FolderClosed,
  Settings,
  LogOut,
  Bell,
  Moon,
  Sun,
  Menu,
  X
} from "lucide-react";
import { useState } from "react";
import { cn } from "../../lib/cn";
import { useAuth } from "../../store/auth";
import { useTheme } from "../../store/theme";
import { Avatar } from "../ui/Avatar";
import { useQuery } from "@tanstack/react-query";
import { remindersApi } from "../../api/reminders";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { to: "/board", label: "Board", icon: KanbanSquare },
  { to: "/ai", label: "AI Tools", icon: Sparkles },
  { to: "/documents", label: "Documents", icon: FolderClosed },
  { to: "/settings", label: "Settings", icon: Settings }
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const nav = useNavigate();
  const location = useLocation();
  const [drawer, setDrawer] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const { data: reminders = [] } = useQuery({
    queryKey: ["reminders"],
    queryFn: () => remindersApi.list().then((r) => r.data),
    enabled: Boolean(user)
  });
  const upcoming = reminders.filter((r) => !r.sent).slice(0, 8);

  const handleLogout = async () => {
    await logout();
    nav("/login");
  };

  return (
    <div className="min-h-screen flex bg-navy-50 dark:bg-navy-900">
      <aside
        className={cn(
          "fixed lg:sticky inset-y-0 left-0 z-40 w-64 lg:w-60 bg-white dark:bg-navy-800 border-r border-navy-100 dark:border-navy-700 transform transition-transform lg:translate-x-0",
          drawer ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-navy-100 dark:border-navy-700">
          <Brand />
          <button
            onClick={() => setDrawer(false)}
            className="lg:hidden text-navy-400 hover:text-navy-700 dark:hover:text-white"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <nav className="px-3 py-4 space-y-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setDrawer(false)}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                  isActive
                    ? "bg-accent-600 text-white shadow-glow"
                    : "text-navy-600 dark:text-navy-200 hover:bg-navy-100 dark:hover:bg-navy-700"
                )
              }
            >
              <Icon className="w-4 h-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="absolute bottom-0 inset-x-0 p-4 border-t border-navy-100 dark:border-navy-700">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-navy-600 dark:text-navy-200 hover:bg-navy-100 dark:hover:bg-navy-700 transition-colors focus-ring"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/80 dark:bg-navy-800/80 backdrop-blur-md border-b border-navy-100 dark:border-navy-700 px-4 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setDrawer(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-navy-100 dark:hover:bg-navy-700"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base lg:text-lg font-bold text-navy-900 dark:text-white capitalize">
              {labelForPath(location.pathname)}
            </h1>
          </div>
          <div className="flex items-center gap-2 lg:gap-3 relative">
            <button
              onClick={toggle}
              className="p-2 rounded-lg hover:bg-navy-100 dark:hover:bg-navy-700 text-navy-700 dark:text-navy-200 focus-ring"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button
              onClick={() => setNotifOpen((v) => !v)}
              className="relative p-2 rounded-lg hover:bg-navy-100 dark:hover:bg-navy-700 text-navy-700 dark:text-navy-200 focus-ring"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {upcoming.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-danger text-white text-[10px] rounded-full w-4 h-4 grid place-items-center font-bold">
                  {upcoming.length}
                </span>
              )}
            </button>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute right-0 top-full mt-2 w-80 card-base !p-0 overflow-hidden z-50"
              >
                <div className="px-4 py-3 border-b border-navy-100 dark:border-navy-700">
                  <p className="text-sm font-semibold text-navy-900 dark:text-white">Upcoming reminders</p>
                </div>
                <div className="max-h-72 overflow-y-auto scrollbar-thin">
                  {upcoming.length === 0 ? (
                    <p className="text-sm text-navy-500 dark:text-navy-300 p-4">You're all caught up.</p>
                  ) : (
                    upcoming.map((r) => (
                      <div
                        key={r.id}
                        className="px-4 py-3 border-b border-navy-50 dark:border-navy-700 text-sm"
                      >
                        <p className="font-semibold text-navy-900 dark:text-white">
                          {r.company_name ? `${r.job_title} · ${r.company_name}` : "Reminder"}
                        </p>
                        <p className="text-xs text-navy-500 dark:text-navy-300 mt-0.5">
                          {new Date(r.due_date).toLocaleString()}
                        </p>
                        {r.note && (
                          <p className="text-xs text-navy-600 dark:text-navy-200 mt-1 line-clamp-2">
                            {r.note}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
            <Avatar name={user?.name ?? ""} src={user?.avatarUrl ?? undefined} size="sm" />
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-8 overflow-x-hidden">
          <Outlet />
        </main>
      </div>

      {drawer && (
        <div
          className="fixed inset-0 z-30 bg-navy-900/50 lg:hidden"
          onClick={() => setDrawer(false)}
        />
      )}
    </div>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2">
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent-600 to-navy-800 grid place-items-center text-white font-extrabold shadow-glow">
        H
      </div>
      <div className="leading-tight">
        <p className="font-extrabold text-navy-900 dark:text-white text-sm">HireTrack</p>
        <p className="text-[10px] uppercase tracking-wider text-navy-400 dark:text-navy-500">
          smart tracker
        </p>
      </div>
    </div>
  );
}

function labelForPath(path: string): string {
  if (path.startsWith("/dashboard")) return "Dashboard";
  if (path.startsWith("/board")) return "Application Board";
  if (path.startsWith("/ai")) return "AI Tools";
  if (path.startsWith("/documents")) return "Documents";
  if (path.startsWith("/settings")) return "Settings";
  return "HireTrack";
}
