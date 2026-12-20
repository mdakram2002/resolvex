import type { ReactNode } from "react";
import { ArrowRight, CircleHelp, FileText } from "lucide-react";
import { Link } from "react-router-dom";
import { statusTone } from "../api";
import type { Ticket } from "../api";

export function ErrorNotice({ children }: { children: ReactNode }) { return <div role="alert" className="notice notice-error"><CircleHelp size={17} />{children}</div>; }

export function Loading({ label = "Loading your workspace…" }: { label?: string }) { return <div className="loading"><span className="spinner" />{label}</div>; }

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: string }) { return <span className={`pill pill-${tone}`}>{children}</span>; }

export function SectionHeading({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return <div className="section-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1></div>{action}</div>;
}

export function PageFrame({ children }: { children: ReactNode }) { return <div className="page">{children}</div>; }

export function StatCard({ label, value, caption, icon, tone }: { label: string; value: ReactNode; caption: string; icon: ReactNode; tone: string }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><span className={`stat-icon ${tone}`}>{icon}</span></div><strong className="stat-value">{value}</strong><span className="stat-caption">{caption}</span></div>;
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><FileText size={22} /></span><h3>{title}</h3><p>{body}</p>{action}</div>;
}

export function TicketTable({ tickets }: { tickets: Ticket[] }) {
  return <div className="table-scroll"><table><thead><tr><th>Request</th><th>Category</th><th>Priority</th><th>Status</th><th>Updated</th><th></th></tr></thead><tbody>
    {tickets.map(ticket => <tr key={ticket.ticket_id}><td><Link to={`/requests/${ticket.ticket_id}`} className="ticket-ref">{ticket.ticket_id}</Link><small>{ticket.customer_name}</small></td><td>{ticket.category}</td><td><Pill tone={ticket.priority.toLowerCase()}>{ticket.priority}</Pill></td><td><Pill tone={statusTone(ticket.status)}>{ticket.status}</Pill></td><td className="muted">{new Date(ticket.updated_at).toLocaleDateString()}</td><td><Link to={`/requests/${ticket.ticket_id}`} className="row-arrow" aria-label={`View ${ticket.ticket_id}`}><ArrowRight size={16} /></Link></td></tr>)}
  </tbody></table></div>;
}
