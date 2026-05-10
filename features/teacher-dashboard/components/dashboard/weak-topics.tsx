import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { WeakTopic } from "../../types/dashboard-types";

export function WeakTopics({ topics }: { topics: WeakTopic[] }) {
  if (!topics || topics.length === 0) {
    return (
      <Card className="h-[420px]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-destructive">
            Needs Attention (Weak Topics)
            <span>⚠️</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
          All topics look good!
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-[420px] flex flex-col overflow-hidden">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg text-destructive">
          Needs Attention (Weak Topics)
          <span>⚠️</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto pr-2">
        <div className="space-y-6">
          {topics.map((topic) => (
            <div key={topic.id} className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm">
                <div className="flex flex-col">
                  <span className="font-semibold text-foreground">{topic.title}</span>
                  <span className="text-xs text-muted-foreground">{topic.className} - {topic.subjectName}</span>
                </div>
                <span className="font-bold text-destructive">{topic.accuracy}%</span>
              </div>
              <Progress
                value={topic.accuracy}
                className="h-2 bg-destructive/15 **:data-[slot=progress-indicator]:bg-destructive"
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
