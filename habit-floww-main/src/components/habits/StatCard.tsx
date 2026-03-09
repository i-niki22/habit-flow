import React from "react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  sub?: string;
  highlight?: boolean;
}

export function StatCard({ label, value, icon, sub, highlight }: StatCardProps) {
  return (
    <div className={cn(
      "rounded-xl p-4 border bg-card transition-all",
      highlight ? "border-primary/30 bg-primary/5 shadow-glow-sm" : "border-border"
    )}>
      <div className="flex items-start justify-between mb-2">
        <div className={cn("p-2 rounded-lg", highlight ? "bg-primary/15" : "bg-secondary")}>
          {icon}
        </div>
      </div>
      <p className={cn("text-2xl font-display font-bold", highlight ? "text-primary" : "text-foreground")}>{value}</p>
      <p className="text-xs font-medium text-muted-foreground mt-0.5">{label}</p>
      {sub && <p className="text-xs text-muted-foreground/70 mt-0.5">{sub}</p>}
    </div>
  );
}
