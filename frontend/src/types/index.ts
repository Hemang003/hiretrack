/* Copyright (c) 2026 Hemang Parmar */

export type ApplicationStatus =
  | "wishlist"
  | "applied"
  | "phone_screen"
  | "interview"
  | "offer"
  | "rejected";

export type Priority = "low" | "medium" | "high";
export type WorkType = "remote" | "hybrid" | "onsite";

export interface User {
  id: string;
  email: string;
  name: string;
  weeklyGoal: number;
  avatarUrl?: string | null;
  emailNotifications?: boolean;
  createdAt?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface Application {
  id: string;
  jobTitle: string;
  companyName: string;
  companyDomain?: string | null;
  jobDescription?: string | null;
  jobUrl?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  location?: string | null;
  workType?: WorkType | null;
  status: ApplicationStatus;
  priority: Priority;
  appliedDate?: string | null;
  notes?: string | null;
  position: number;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export type ApplicationInput = Omit<
  Application,
  "id" | "position" | "createdAt" | "updatedAt"
> & { id?: string };

export interface MatchResult {
  match_score: number;
  matched_keywords: string[];
  missing_keywords: string[];
  suggestions: string[];
  summary: string;
}

export interface InterviewQuestion {
  question: string;
  rationale: string;
}

export interface DashboardStats {
  totalApplications: number;
  activePipeline: number;
  responseRate: number;
  avgResponseDays: number;
  byStatus: Record<string, number>;
  byWeek: { week_start: string; count: number }[];
  topCompanies: { company_name: string; count: number }[];
  weeklyGoal: number;
  thisWeekProgress: number;
}

export interface ActivityEntry {
  id: number | string;
  action: string;
  metadata: Record<string, unknown>;
  created_at: string;
  company_name?: string | null;
  job_title?: string | null;
}

export interface Document {
  id: string;
  name: string;
  type: "resume" | "cover_letter" | "portfolio" | "reference" | "other";
  s3Key: string;
  sizeBytes: number;
  createdAt: string;
  url: string;
}

export interface Reminder {
  id: string;
  due_date: string;
  note: string | null;
  sent: boolean;
  created_at: string;
  application_id: string | null;
  company_name?: string | null;
  job_title?: string | null;
}
