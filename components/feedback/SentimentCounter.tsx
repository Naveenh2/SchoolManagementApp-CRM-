import { ThumbsUp, ThumbsDown } from "lucide-react";

interface SentimentCounterProps {
  likes: number;
  dislikes: number;
  className?: string;
}

export function SentimentCounter({ likes, dislikes, className = "" }: SentimentCounterProps) {
  return (
    <div className={`flex items-center gap-4 px-3 py-1.5 bg-muted/30 rounded-full border shadow-xs ${className}`}>
      <div className="flex items-center gap-1.5 text-emerald-600">
        <ThumbsUp className="h-4 w-4" />
        <span className="text-sm font-bold">{likes}</span>
      </div>
      <div className="flex items-center gap-1.5 text-rose-600">
        <ThumbsDown className="h-4 w-4" />
        <span className="text-sm font-bold">{dislikes}</span>
      </div>
    </div>
  );
}
