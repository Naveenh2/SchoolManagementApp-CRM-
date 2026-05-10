import { Card, CardContent } from "@/components/ui/card";
import { X } from "lucide-react";

export function QuizFlowSkeleton() {
  return (
    <div className="w-full flex justify-center mt-8">
      <div className="flex flex-col items-center w-full max-w-xl animate-pulse">
        {/* Top Header Placeholder (Quit & Question Count) */}
        <div className="w-full flex justify-between items-center mb-4 px-2">
          <div className="flex items-center gap-1.5 text-gray-200">
            <X size={16} strokeWidth={3} />
            <div className="h-4 w-24 bg-gray-200 rounded-md"></div>
          </div>
          <div className="flex items-center gap-3">
             <div className="h-7 w-12 bg-gray-200 rounded-full"></div>
          </div>
        </div>

        {/* Question Card Placeholder */}
        <div className="relative w-full">
          <Card className="w-full rounded-2xl shadow-sm border-gray-100 overflow-hidden bg-white">
            {/* Top decorative bar */}
            <div className="h-1.5 w-full bg-gray-100"></div>
            
            <CardContent className="p-6 sm:p-8">
              {/* Question text placeholder */}
              <div className="space-y-3 mb-8">
                <div className="h-6 w-3/4 bg-gray-200 rounded-lg"></div>
                <div className="h-6 w-1/2 bg-gray-200 rounded-lg"></div>
              </div>

              {/* Options placeholder */}
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="w-full h-14 bg-gray-50 border-2 border-gray-100 rounded-xl"
                  ></div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Bottom Navigation Buttons Placeholder */}
          <div className="flex justify-between mt-6 px-1">
            <div className="h-10 w-24 bg-gray-200 rounded-lg"></div>
            <div className="h-10 w-24 bg-gray-200 rounded-lg"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
