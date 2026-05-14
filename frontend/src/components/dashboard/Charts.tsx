/* Copyright (c) 2026 Hemang Parmar */
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  BarChart,
  Bar,
  CartesianGrid
} from "recharts";
import type { DashboardStats } from "../../types";
import { statusLabel } from "../../lib/format";

const COLORS = ["#7C3AED", "#10B981", "#F59E0B", "#EF4444", "#3B82F6", "#0F172A"];

export function WeeklyLine({ data }: { data: DashboardStats["byWeek"] }) {
  const formatted = data.map((d) => ({
    week: new Date(d.week_start).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    applications: d.count
  }));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={formatted} margin={{ top: 6, right: 12, left: -10, bottom: 0 }}>
        <CartesianGrid stroke="currentColor" strokeOpacity={0.08} vertical={false} />
        <XAxis dataKey="week" tick={{ fontSize: 11, fill: "currentColor" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: "currentColor" }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 8px 24px rgba(15,23,42,.1)" }} />
        <Line
          type="monotone"
          dataKey="applications"
          stroke="#7C3AED"
          strokeWidth={3}
          dot={{ r: 4, fill: "#7C3AED", stroke: "white", strokeWidth: 2 }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function StatusDonut({ byStatus }: { byStatus: Record<string, number> }) {
  const data = Object.entries(byStatus).map(([k, v]) => ({ name: statusLabel(k as any), value: v }));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
          {data.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip />
        <Legend
          verticalAlign="bottom"
          height={36}
          iconType="circle"
          wrapperStyle={{ fontSize: 11 }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function TopCompanies({ data }: { data: { company_name: string; count: number }[] }) {
  const top = data.slice(0, 5);
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={top} layout="vertical" margin={{ top: 6, right: 16, left: 8, bottom: 0 }}>
        <XAxis type="number" tick={{ fontSize: 11, fill: "currentColor" }} axisLine={false} tickLine={false} />
        <YAxis
          type="category"
          dataKey="company_name"
          tick={{ fontSize: 11, fill: "currentColor" }}
          axisLine={false}
          tickLine={false}
          width={120}
        />
        <Tooltip />
        <Bar dataKey="count" fill="#7C3AED" radius={[0, 6, 6, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
