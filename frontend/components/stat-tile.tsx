import type { LucideIcon } from "lucide-react";
import { StatCard } from "@/components/stat-card";

interface StatTileProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: "default" | "warning" | "critical";
}

/** A single KPI tile — same look as StatCard, with the narrower set of tones reports use. */
export function StatTile(props: StatTileProps) {
  return <StatCard {...props} />;
}
