import type { ReactNode } from "react";
import { Activity, ArrowUpRight } from "lucide-react";
import { WorkspaceNav } from "@/components/workspace-nav";

export function DashboardShell({ eyebrow, title, description, actions, children }: { eyebrow: string; title: string; description: string; actions?: ReactNode; children: ReactNode }) {
  return <section className="dashboard-layout"><div className="shell"><WorkspaceNav /><header className="dashboard-header" data-reveal><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div>{actions}</header>{children}</div></section>;
}

export function Metric({ label, value, detail }: { label: string; value: string | number; detail?: string }) {
  return <article className="metric-card" data-reveal><span>{label}<Activity size={15} /></span><strong>{value}</strong>{detail ? <small>{detail}</small> : <small>Live workspace record <ArrowUpRight size={12} /></small>}</article>;
}

export function EmptyState({ children }: { children: ReactNode }) { return <div className="empty-state"><p>{children}</p></div>; }
