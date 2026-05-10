"use client";

import Link from "next/link";
import { BackButton } from "./back-button";
import { Search, User, PieChart, Activity } from "lucide-react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

export interface DashboardUserStat {
  id: number;
  loginId: string;
  name: string;
  email: string | null;
  progress: number;
  accuracy: number;
  className?: string; // e.g. "6A", "7B" for students, could be multi-class strings for teachers
}

export interface TeacherDashboardProps {
  title: string;
  showBackButton?: boolean;
  metrics?: {
    avgAccuracy: number;
    totalProgress: number;
    accuracyLabel: string;
    progressLabel: string;
  };
  table: {
    title: string;
    users: DashboardUserStat[];
    totalUsers: number;
    searchQuery: string;
    progressLabel: string;
    accuracyLabel?: string;
    reportBasePath?: string;
    classSubjectId?: number;
    sort?: string;
    entityName?: string; // "Student" or "Teacher", defaults to "Student"
  };
}

function SortToggle({
  field,
  currentSort,
  buildQueryString,
}: {
  field: string;
  currentSort?: string;
  buildQueryString: (updates: Record<string, string | undefined>) => string;
}) {
  return (
    <div className="inline-flex items-center gap-1 ml-1">
      <Link
        href={buildQueryString({ page: "1", sort: `${field}_desc` })}
        className={currentSort === `${field}_desc` ? "text-foreground" : "text-muted-foreground hover:text-foreground"}
      >
        ↓
      </Link>
      <Link
        href={buildQueryString({ page: "1", sort: `${field}_asc` })}
        className={currentSort === `${field}_asc` ? "text-foreground" : "text-muted-foreground hover:text-foreground"}
      >
        ↑
      </Link>
    </div>
  );
}

export default function TeacherDashboard({
  title,
  metrics,
  table,
  showBackButton = false,
}: TeacherDashboardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState(table.searchQuery);

  const role = pathname.startsWith("/principal") ? "principal" : "teacher";

  const buildQueryString = (updates: Record<string, string | undefined>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v) next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    return qs ? `?${qs}` : "";
  };


  // Debounced search
  useEffect(() => {
    // Skip first render if searchQuery matches initial
    if (searchQuery === table.searchQuery) return;

    const timer = setTimeout(() => {
      startTransition(() => {
        const params = new URLSearchParams(searchParams.toString());
        if (searchQuery) {
          params.set("q", searchQuery);
        } else {
          params.delete("q");
        }
        // Reset page to 1 on new search
        params.delete("page");
        
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      });
    }, 400); // 400ms debounce

    return () => clearTimeout(timer);
  }, [searchQuery, pathname, router, searchParams, table.searchQuery]);

  return (
    <div className="space-y-8 w-full">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          {showBackButton && <BackButton />}
          <h1 className="text-2xl font-bold text-foreground tracking-tight">{title}</h1>
        </div>
      </div>

      {metrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-card rounded-xl border border-border p-6 shadow-sm flex items-center justify-between">
            <div>
              <h3 className="text-[13px] font-semibold text-muted-foreground uppercase tracking-widest mb-1">
                {metrics.accuracyLabel}
              </h3>
              <p className="text-3xl font-bold tracking-tight text-foreground">
                {metrics.avgAccuracy.toFixed(1)}%
              </p>
            </div>
            <div className="w-14 h-14 bg-primary/10 text-primary rounded-full flex items-center justify-center">
              <PieChart className="w-7 h-7" />
            </div>
          </div>
          <div className="bg-card rounded-xl border border-border p-6 shadow-sm flex items-center justify-between">
            <div className="w-full">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[13px] font-semibold text-muted-foreground uppercase tracking-widest">
                  {metrics.progressLabel}
                </h3>
                <Activity className="w-5 h-5 text-success" />
              </div>
              <div className="flex items-end gap-3 mb-2">
                <span className="text-3xl font-bold tracking-tight text-foreground leading-none">
                  {metrics.totalProgress.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className="bg-success h-2 rounded-full transition-all"
                  style={{ width: `${Math.min(metrics.totalProgress, 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden flex flex-col min-h-[400px]">
        <div className="p-5 border-b border-border flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-foreground tracking-tight">{table.title}</h2>
            <p className="text-sm text-muted-foreground">{table.totalUsers} Total {(table.entityName || "Student").toLowerCase()}s</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${isPending ? "text-primary animate-pulse" : "text-muted-foreground"}`} />
            <input
              type="text"
              name="q"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search by ${(table.entityName || 'student').toLowerCase()} name or ID...`}
              className="w-full pl-9 pr-4 py-2 bg-muted border border-input rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring transition-all"
            />
          </div>
        </div>

        <div className="flex-1 p-0 overflow-x-auto">
          <table className="w-full text-left text-sm text-muted-foreground">
            <thead className="bg-muted/80 text-muted-foreground font-semibold sticky top-0 border-b border-border">
              <tr>
                <th className="px-5 py-3.5 tracking-tight">{table.entityName || "Student"} Name</th>
                {table.users.some((s) => s.className) && (
                  <th className="px-5 py-3.5 tracking-tight">Class</th>
                )}
                <th className="px-5 py-3.5 tracking-tight w-1/3">
                  <div className="flex items-center">
                    <span>{table.progressLabel}</span>
                    {buildQueryString && (
                      <SortToggle field="progress" currentSort={table.sort} buildQueryString={buildQueryString} />
                    )}
                  </div>
                </th>
                <th className="px-5 py-3.5 tracking-tight text-center">
                  <div className="inline-flex items-center">
                    <span>{table.accuracyLabel || "Avg. Accuracy"}</span>
                    {buildQueryString && (
                      <SortToggle field="accuracy" currentSort={table.sort} buildQueryString={buildQueryString} />
                    )}
                  </div>
                </th>
                <th className="px-5 py-3.5 tracking-tight text-right w-[150px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {table.users.map((s) => {
                // Build report URL safely
                const basePath = table.entityName?.toLowerCase() === "teacher" 
                  ? `/${role}/teachers` 
                  : `/${role}/students`;

                const reportHref =
                  table.classSubjectId
                    ? `${basePath}/${s.id}?classSubjectId=${table.classSubjectId}`
                    : table.reportBasePath
                    ? `${table.reportBasePath}/${s.id}`
                    : null;

                return (
                  <tr key={s.id} className="hover:bg-muted/50 transition-colors group">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-muted border border-border text-foreground flex items-center justify-center shrink-0 font-bold shadow-sm">
                          {s.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex flex-col">
                          <p className="font-semibold text-foreground">{s.name}</p>
                          <p className="text-xs text-muted-foreground font-medium tracking-tight truncate max-w-[150px]">
                            ID: {s.loginId}
                          </p>
                        </div>
                      </div>
                    </td>
                    {table.users.some((st) => st.className) && (
                      <td className="px-5 py-4">
                        {s.className ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-primary/10 text-primary ring-1 ring-primary/10 ring-inset">
                            {s.className}
                          </span>
                        ) : (
                          <span className="text-muted-foreground/40">—</span>
                        )}
                      </td>
                    )}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-primary h-1.5 rounded-full"
                            style={{ width: `${Math.min(s.progress, 100)}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold w-9 shrink-0 text-muted-foreground">
                          {s.progress.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold font-mono tracking-tight ${
                          s.accuracy < 50
                            ? "bg-destructive/10 text-destructive ring-1 ring-destructive/10 ring-inset"
                            : s.accuracy < 80
                            ? "bg-warning/10 text-foreground ring-1 ring-warning/10 ring-inset"
                            : "bg-success/10 text-success ring-1 ring-success/10 ring-inset"
                        }`}
                      >
                        {s.accuracy.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {reportHref ? (
                        <Link
                          href={reportHref}
                          className="text-primary hover:text-primary/90 font-medium text-sm px-3 py-1.5 hover:bg-primary/10 rounded transition-colors inline-block"
                        >
                          View Report
                        </Link>
                      ) : (
                        <span className="text-muted-foreground/40 text-sm">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {table.users.length === 0 && (
                <tr>
                  <td colSpan={table.users.some((s) => s.className) ? 5 : 4} className="px-5 py-16 text-center text-muted-foreground">
                    <User className="w-8 h-8 text-muted-foreground/40 mx-auto mb-3" />
                    No {(table.entityName || "student").toLowerCase()}s found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
