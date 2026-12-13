import type { ElementType } from "react";
import Card from "./Card";

interface StatCardProps {
  title: string;
  value: string;
  description?: string;
  icon: ElementType;
  color: string;
}

export default function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color,
}: StatCardProps) {
  return (
    <Card className="group relative overflow-hidden border-border/70 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/30">
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-10 blur-3xl transition-opacity group-hover:opacity-25"
        style={{ backgroundColor: color }}
      />
      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{title}</p>
          <div
            className="rounded-lg border p-2"
            style={{ color, borderColor: `${color}35`, backgroundColor: `${color}12` }}
          >
            <Icon size={15} strokeWidth={1.8} />
          </div>
        </div>
        <p className="mt-4 truncate text-2xl font-bold tracking-tight">{value}</p>
        {description && <p className="mt-1.5 text-[11px] text-muted-foreground">{description}</p>}
        <div className="mt-4 h-[2px] overflow-hidden rounded-full bg-muted">
          <div
            className="h-full w-2/3 rounded-full transition-all duration-700 group-hover:w-full"
            style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}` }}
          />
        </div>
      </div>
    </Card>
  );
}
