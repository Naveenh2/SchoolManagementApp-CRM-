import { Badge } from "@/components/ui/badge";

interface ActionBadgeProps {
  show: boolean;
  className?: string;
}

export function ActionBadge({ show, className = "" }: ActionBadgeProps) {
  if (!show) return null;
  
  return (
    <Badge 
      variant="destructive" 
      className={`ml-2 py-0 h-5 text-[10px] font-bold ${className}`}
    >
      ACTION NEEDED
    </Badge>
  );
}
