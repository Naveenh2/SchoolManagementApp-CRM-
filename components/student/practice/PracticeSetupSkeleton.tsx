import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function PracticeSetupSkeleton() {
  return (
    <div className="flex flex-col w-full pt-10">
      <div className="mb-6 sm:mb-8 text-center sm:text-left w-full">
        <Skeleton className="h-8 w-48 rounded-lg mb-2 mx-auto sm:mx-0" />
        <Skeleton className="h-4 w-72 max-w-full rounded-lg mx-auto sm:mx-0" />
      </div>

      <Card className="w-full shadow-none rounded-3xl border-2 border-b-4 border-border overflow-hidden bg-muted/80">
        <CardHeader className="bg-muted/50 border-b border-border p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-[120px] rounded-xl" />
            <Skeleton className="h-10 w-[100px] rounded-xl" />
          </div>
          <div>
            <Skeleton className="h-6 sm:h-8 w-64 rounded-lg mb-2" />
            <Skeleton className="h-4 w-96 max-w-full rounded-lg" />
          </div>
        </CardHeader>

        <CardContent className="space-y-8 p-6 sm:p-8">
          <div className="space-y-2">
            <Skeleton className="h-3 w-32 rounded-full mb-4" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex flex-col gap-2">
                  <Skeleton className="h-4 w-20 rounded-full" />
                  <Skeleton className="h-[46px] w-full rounded-xl border-2 border-border" />
                </div>
              ))}
            </div>
          </div>
        </CardContent>

        <CardFooter className="bg-muted/80 border-t border-border p-6 sm:p-8 flex flex-col sm:flex-row sm:justify-between items-center gap-4">
          <Skeleton className="h-4 w-48 rounded-full hidden sm:block" />
          <Skeleton className="h-[76px] w-[220px] rounded-2xl" />
        </CardFooter>
      </Card>
    </div>
  );
}
