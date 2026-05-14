/* Copyright (c) 2026 Hemang Parmar */
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Briefcase, Activity, Target, Clock } from "lucide-react";
import { dashboardApi } from "../api/dashboard";
import { useAuth } from "../store/auth";
import { StatCard } from "../components/dashboard/StatCard";
import { Card, CardSubtitle, CardTitle } from "../components/ui/Card";
import { ActivityFeed } from "../components/dashboard/ActivityFeed";
import { StatusDonut, TopCompanies, WeeklyLine } from "../components/dashboard/Charts";
import { ProgressBar } from "../components/ui/ProgressBar";
import { SkeletonCard } from "../components/ui/Skeleton";

export default function Dashboard() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => dashboardApi.stats().then((r) => r.data)
  });

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">
          Hello, {user?.name?.split(" ")[0] ?? "there"} 👋
        </h1>
        <p className="text-sm text-navy-500 dark:text-navy-300">
          Here's where your job hunt stands today.
        </p>
      </motion.div>

      {isLoading || !data ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total applications"
            value={data.totalApplications}
            icon={<Briefcase className="w-4 h-4" />}
            tone="accent"
          />
          <StatCard
            label="Active pipeline"
            value={data.activePipeline}
            icon={<Activity className="w-4 h-4" />}
            tone="info"
          />
          <StatCard
            label="Response rate"
            value={data.responseRate}
            suffix="%"
            icon={<Target className="w-4 h-4" />}
            tone="success"
          />
          <StatCard
            label="Avg time to response"
            value={Math.round(Number(data.avgResponseDays ?? 0))}
            suffix="d"
            icon={<Clock className="w-4 h-4" />}
            tone="warning"
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 text-navy-700 dark:text-navy-200">
          <div className="flex items-start justify-between mb-2">
            <div>
              <CardTitle>Applications this quarter</CardTitle>
              <CardSubtitle>Last 8 weeks</CardSubtitle>
            </div>
          </div>
          {data && <WeeklyLine data={data.byWeek} />}
        </Card>
        <Card className="text-navy-700 dark:text-navy-200">
          <CardTitle>Weekly goal</CardTitle>
          <CardSubtitle>
            {data?.thisWeekProgress ?? 0} of {data?.weeklyGoal ?? 0} applications submitted
          </CardSubtitle>
          <div className="mt-6">
            <ProgressBar
              value={data ? Math.round(((data.thisWeekProgress ?? 0) / Math.max(1, data.weeklyGoal)) * 100) : 0}
            />
            <p className="text-xs text-navy-400 dark:text-navy-500 mt-2">
              {data && data.thisWeekProgress >= data.weeklyGoal
                ? "Goal hit. Keep the momentum going."
                : "A few more this week to stay on pace."}
            </p>
          </div>
          <CardTitle className="mt-8">By status</CardTitle>
          <CardSubtitle>Current distribution</CardSubtitle>
          {data && <StatusDonut byStatus={data.byStatus} />}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 text-navy-700 dark:text-navy-200">
          <CardTitle>Top companies</CardTitle>
          <CardSubtitle>Where you're focusing</CardSubtitle>
          {data && <TopCompanies data={data.topCompanies} />}
        </Card>
        <Card className="text-navy-700 dark:text-navy-200">
          <CardTitle>Recent activity</CardTitle>
          <CardSubtitle>Last 10 actions</CardSubtitle>
          <div className="mt-2">
            <ActivityFeed />
          </div>
        </Card>
      </div>
    </div>
  );
}
