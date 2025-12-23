import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const normalizedStatus = status.toLowerCase();
  
  const variants: Record<string, string> = {
    draft: "bg-gray-100 text-gray-700 hover:bg-gray-200 border-gray-200",
    sent: "bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-200",
    paid: "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border-emerald-200",
    overdue: "bg-red-100 text-red-700 hover:bg-red-200 border-red-200",
    void: "bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-200",
  };

  return (
    <Badge 
      variant="outline" 
      className={cn("uppercase text-[10px] font-bold tracking-wider px-2 py-0.5 border", variants[normalizedStatus] || variants.draft)}
    >
      {status}
    </Badge>
  );
}
