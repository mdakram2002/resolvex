import { api } from "../api";
import { useAsync } from "../hooks/useAsync";
import { EmptyState, ErrorNotice, Loading, PageFrame, Pill, SectionHeading } from "../components/ui";

export default function AuditPage() {
  const { data, error, loading, refresh } = useAsync(() => api<{ id: number; actor_id: number | null; action: string; entity_type: string; entity_id: string; detail: string; created_at: string }[]>("/audit"), []);
  return <PageFrame><SectionHeading eyebrow="GOVERNANCE" title="Audit trail" action={<button className="button button-secondary" onClick={() => void refresh()}>Refresh log</button>} />
    <section className="panel"><div className="panel-head"><div><div className="eyebrow">RECENT ACTIVITY</div><h2>System events</h2></div><Pill>{data?.length ?? 0} events</Pill></div>{error && <ErrorNotice>{error}</ErrorNotice>}
      {loading ? <Loading /> : data?.length ? <div className="table-scroll"><table><thead><tr><th>Action</th><th>Actor</th><th>Record</th><th>Details</th><th>Time</th></tr></thead><tbody>{data.map(event => <tr key={event.id}><td><span className="audit-event"><span className="event-dot" />{event.action.replace(/\./g, " ")}</span></td><td>{event.actor_id ? `User ${event.actor_id}` : "System"}</td><td>{event.entity_type} · {event.entity_id}</td><td className="muted">{event.detail || "—"}</td><td className="muted">{new Date(event.created_at).toLocaleString()}</td></tr>)}</tbody></table></div> : <EmptyState title="No events recorded" body="Sign-ins, requests, assistant actions, and status changes appear here." />}
    </section></PageFrame>;
}
