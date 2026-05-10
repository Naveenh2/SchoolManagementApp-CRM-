import { Skeleton } from "@/components/ui/skeleton";

export default function TeacherDashboardLoading() {
  return (
    <div className="py-8 pl-6 pr-8 w-full min-h-screen flex flex-col space-y-8 animate-pulse">
      <div>
        <Skeleton className="h-10 w-64 mb-2 rounded-xl" />
        <Skeleton className="h-5 w-48 rounded-lg" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 w-full">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>

      <div className="flex flex-col gap-8 lg:gap-12 w-full mt-4">
        <div>
          <Skeleton className="h-6 w-56 mb-4 rounded-lg" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <Skeleton className="h-44 rounded-xl" />
            <Skeleton className="h-44 rounded-xl" />
            <Skeleton className="h-44 rounded-xl" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <Skeleton className="h-6 w-48 mb-4 rounded-lg" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Skeleton className="h-40 rounded-xl" />
              <Skeleton className="h-40 rounded-xl" />
            </div>
          </div>
          <div>
            <Skeleton className="h-6 w-48 mb-4 rounded-lg" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Skeleton className="h-40 rounded-xl" />
              <Skeleton className="h-40 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
