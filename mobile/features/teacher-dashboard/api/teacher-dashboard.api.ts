import client from '@core/api/client';
import type { TeacherDashboardData } from '../types/dashboard.types';

// ── Dashboard ─────────────────────────────────────────────────────────────────

export async function fetchTeacherDashboard(
  classId?: number,
  subjectId?: number
): Promise<TeacherDashboardData> {
  const params: Record<string, string> = {};
  if (classId !== undefined) params.classId = String(classId);
  if (subjectId !== undefined) params.subjectId = String(subjectId);
  const res = await client.get<TeacherDashboardData>('/teacher-dashboard', { params });
  return res.data;
}

// ── Students ──────────────────────────────────────────────────────────────────

export interface StudentStat {
  id: number;
  loginId: string;
  name: string;
  email: string | null;
  className: string | null;
  accuracy: number;
  progress: number;
}

export interface StudentsResponse {
  students: StudentStat[];
  totalStudents: number;
  avgAccuracy: number;
  totalProgress: number;
  page: number;
  totalPages: number;
}

export async function fetchStudents(params: {
  q?: string;
  page?: number;
  sort?: string;
}): Promise<StudentsResponse> {
  const p: Record<string, string> = {};
  if (params.q) p.q = params.q;
  if (params.page) p.page = String(params.page);
  if (params.sort) p.sort = params.sort;
  const res = await client.get<StudentsResponse>('/teacher-dashboard/students', { params: p });
  return res.data;
}

export interface TopicDetail {
  id: number;
  title: string;
  bookTitle: string;
  chapterTitle: string;
  className: string;
  subjectName: string;
  accuracy: number;
  progress: number;
  lastActive: string | null;
}

export interface StudentDetailResponse {
  student: { id: number; name: string; loginId: string; email: string | null };
  avgAccuracy: number;
  progressPercentage: number;
  topicCount: number;
  lastActive: string | null;
  weakestTopics: TopicDetail[];
  topics: TopicDetail[];
}

export async function fetchStudentDetail(studentId: number): Promise<StudentDetailResponse> {
  const res = await client.get<StudentDetailResponse>(`/teacher-dashboard/students/${studentId}`);
  return res.data;
}

// ── Reports ───────────────────────────────────────────────────────────────────

export interface ReportRow {
  class_subject_id: number;
  className: string;
  subjectName: string;
  avgAccuracy: number;
  studentCount: number;
}

export interface ReportStudent {
  id: number;
  name: string;
  email: string | null;
  login_id: string;
}

export interface ReportsResponse {
  reportData: ReportRow[];
  students: ReportStudent[];
}

export async function fetchReports(): Promise<ReportsResponse> {
  const res = await client.get<ReportsResponse>('/teacher-dashboard/reports');
  return res.data;
}

// ── Settings ──────────────────────────────────────────────────────────────────

export interface SettingsResponse {
  id: number;
  name: string;
  loginId: string;
  email: string | null;
  mobile: string | null;
  role: string;
  isActive: boolean;
  schoolName: string;
}

export async function fetchSettings(): Promise<SettingsResponse> {
  const res = await client.get<SettingsResponse>('/teacher-dashboard/settings');
  return res.data;
}

// ── Teachers (principal only) ─────────────────────────────────────────────────

export interface TeacherStat {
  id: number;
  loginId: string;
  name: string;
  email: string | null;
  accuracy: number;
  progress: number;
}

export interface TeachersResponse {
  teachers: TeacherStat[];
  totalTeachers: number;
  avgAccuracy: number;
  totalProgress: number;
}

export async function fetchTeachers(params: { q?: string; sort?: string }): Promise<TeachersResponse> {
  const p: Record<string, string> = {};
  if (params.q) p.q = params.q;
  if (params.sort) p.sort = params.sort;
  const res = await client.get<TeachersResponse>('/teacher-dashboard/teachers', { params: p });
  return res.data;
}

export async function fetchTeacherDetail(
  teacherId: number,
  classId?: number,
  subjectId?: number
): Promise<TeacherDashboardData> {
  const params: Record<string, string> = {};
  if (classId !== undefined) params.classId = String(classId);
  if (subjectId !== undefined) params.subjectId = String(subjectId);
  const res = await client.get<TeacherDashboardData>(`/teacher-dashboard/teachers/${teacherId}`, { params });
  return res.data;
}

// ── Books ─────────────────────────────────────────────────────────────────────

export interface BookTopic {
  id: number;
  title: string;
  orderNo: number | null;
  summary: string | null;
  iconKey: string | null;
  pageCount: number;
  publishedPageCount: number;
}

export interface BookChapter {
  id: number;
  title: string;
  orderNo: number | null;
  iconKey: string | null;
  topics: BookTopic[];
}

export interface BookItem {
  id: number;
  title: string;
  thumbnailUrl: string | null;
  totalChapters: number;
  totalTopics: number;
  totalPages: number;
  chapters: BookChapter[];
}

export interface ClassSubjectBooks {
  classSubjectId: number;
  className: string;
  subjectName: string;
  boardName: string;
  books: BookItem[];
}

export interface BooksResponse {
  classSubjects: ClassSubjectBooks[];
}

export async function fetchBooks(): Promise<BooksResponse> {
  const res = await client.get<BooksResponse>('/teacher-dashboard/books');
  return res.data;
}
