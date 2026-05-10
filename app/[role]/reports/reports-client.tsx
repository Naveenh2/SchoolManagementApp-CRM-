"use client";

import { BarChart3, TrendingUp, PieChart, Download, CheckCircle } from "lucide-react";
import { useState } from "react";

type ReportRow = {
  class_subject_id: number;
  className: string;
  subjectName: string;
  avgAccuracy: number;
  studentCount: number;
};

type Student = {
  id: number;
  name: string;
  email: string | null;
  login_id: string;
};

function downloadCSV(filename: string, rows: string[][], headers: string[]) {
  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${cell}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReportsClient({
  reportData,
  students,
}: {
  reportData: ReportRow[];
  students: Student[];
}) {
  const [downloaded, setDownloaded] = useState<string | null>(null);

  const handleDownload = (type: "performance" | "students" | "heatmap") => {
    if (type === "performance") {
      downloadCSV(
        "class_performance.csv",
        reportData.map((r) => [
          `Class ${r.className}`,
          r.subjectName,
          `${r.avgAccuracy}%`,
          String(r.studentCount),
        ]),
        ["Class", "Subject", "Avg Accuracy", "Students Tracked"]
      );
    } else if (type === "students") {
      downloadCSV(
        "students_list.csv",
        students.map((s) => [String(s.id), s.name, s.login_id]),
        ["Student ID", "Name", "Login ID"]
      );
    } else {
      // Heatmap: class x subject accuracy matrix
      downloadCSV(
        "subject_heatmap.csv",
        reportData.map((r) => [`Class ${r.className}`, r.subjectName, `${r.avgAccuracy}%`]),
        ["Class", "Subject", "Accuracy"]
      );
    }
    setDownloaded(type);
    setTimeout(() => setDownloaded(null), 2000);
  };

  const exportCards = [
    {
      key: "performance" as const,
      title: "Class Performance CSV",
      desc: "Accuracy per class-subject with student counts.",
      icon: BarChart3,
      iconBg: "bg-chart-5/15",
      iconText: "text-chart-5",
      borderHover: "hover:border-chart-5/40",
    },
    {
      key: "students" as const,
      title: "Student List CSV",
      desc: "Full list of enrolled students with name and Login ID.",
      icon: TrendingUp,
      iconBg: "bg-chart-3/15",
      iconText: "text-chart-3",
      borderHover: "hover:border-chart-3/40",
    },
    {
      key: "heatmap" as const,
      title: "Subject Heatmap CSV",
      desc: "Accuracy per subject across all your classes.",
      icon: PieChart,
      iconBg: "bg-primary/15",
      iconText: "text-primary",
      borderHover: "hover:border-primary/40",
    },
  ];

  return (
    <>
      {/* Export Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {exportCards.map((card) => (
          <div
            key={card.key}
            className={`bg-card text-card-foreground rounded-xl border border-border shadow-sm p-5 flex flex-col h-full transition-all ${card.borderHover}`}
          >
            <div
              className={`w-11 h-11 ${card.iconBg} ${card.iconText} rounded-full flex items-center justify-center mb-4`}
            >
              <card.icon className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-foreground mb-1.5">{card.title}</h3>
            <p className="text-sm text-muted-foreground flex-1 mb-5">{card.desc}</p>
            <button
              type="button"
              onClick={() => handleDownload(card.key)}
              className={`w-full flex items-center justify-center gap-2 text-sm font-semibold py-2.5 rounded-lg border transition-all ${
                downloaded === card.key
                  ? "bg-success/10 text-success border-success/30"
                  : "bg-muted text-foreground border-border hover:bg-muted/80"
              }`}
            >
              {downloaded === card.key ? (
                <>
                  <CheckCircle className="w-4 h-4" /> Downloaded!
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" /> Download CSV
                </>
              )}
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
