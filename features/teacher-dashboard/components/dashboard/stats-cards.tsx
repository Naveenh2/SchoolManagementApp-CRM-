import { Users, School, BookOpen, Target, UserCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StatsCardsProps {
  totalEnrolledStudents: number;
  totalClasses: number;
  totalSubjects: number;
  averageAccuracy: number;
  activeStudentsToday: number;
}

export function StatsCards({
  totalEnrolledStudents,
  totalClasses,
  totalSubjects,
  averageAccuracy,
  activeStudentsToday,
}: StatsCardsProps) {
  const stats = [
    {
      title: "Total Students",
      value: totalEnrolledStudents,
      icon: Users,
      iconClassName: "text-chart-1",
    },
    {
      title: "My Classes",
      value: totalClasses,
      icon: School,
      iconClassName: "text-chart-5",
    },
    {
      title: "Subjects Teaching",
      value: totalSubjects,
      icon: BookOpen,
      iconClassName: "text-chart-3",
    },
    {
      title: "Average Accuracy",
      value: `${averageAccuracy}%`,
      icon: Target,
      iconClassName: "text-chart-4",
    },
    {
      title: "Active Students Today",
      value: activeStudentsToday,
      icon: UserCheck,
      iconClassName: "text-chart-2",
    },
  ] as const;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
      {stats.map((stat, i) => (
        <Card key={i} className="border-border py-2 shadow-sm transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
            <stat.icon className={`size-4 shrink-0 ${stat.iconClassName}`} />
          </CardHeader>
          <CardContent className="px-4 pb-2">
            <div className="text-2xl font-bold text-foreground">{stat.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
