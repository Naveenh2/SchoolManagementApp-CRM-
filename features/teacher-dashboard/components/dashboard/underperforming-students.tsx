import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { UnderperformingStudent } from "../../types/dashboard-types";

export function UnderperformingStudents({ students }: { students: UnderperformingStudent[] }) {
  if (!students || students.length === 0) {
    return (
      <Card className="h-[420px]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-destructive">
            Underperforming Students 🚨
          </CardTitle>
        </CardHeader>
        <CardContent className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
          No student data available.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-[420px] flex flex-col overflow-hidden">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg text-destructive">
          Underperforming Students 🚨
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto pr-2">
        <div className="space-y-6">
          {students.map((student, index) => (
            <div key={`${student.id}-${index}`} className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-4 font-bold text-lg text-muted-foreground">
                  {index + 1}
                </div>
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-destructive/10 text-xs font-semibold text-destructive">
                    {student.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                  <span className="font-semibold leading-tight text-foreground">{student.name}</span>
                  {student.subjectName && (
                    <span className="text-xs text-muted-foreground">{student.className} • {student.subjectName}</span>
                  )}
                </div>
              </div>
              <Badge
                variant="secondary"
                className="border-destructive/20 bg-destructive/10 font-medium text-destructive"
              >
                {student.totalXp} XP
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
