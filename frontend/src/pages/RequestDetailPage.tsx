import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { Activity, ArrowRight } from "lucide-react";
import { api, statusTone } from "../api";
import type { Priority, RequestStatus, Ticket, User } from "../api";
import { useAuth } from "../auth/AuthContext";
import { useAsync } from "../hooks/useAsync";
import { ErrorNotice, Loading, PageFrame, Pill, SectionHeading } from "../components/ui";
import { REQUEST_STATUSES } from "../constants/requests";

export default function RequestDetailPage() {
  const { ticketId } = useParams();
  const { user } = useAuth();
  const { data: ticket, error, loading, refresh } = useAsync(() => api<Ticket>(`/requests/${ticketId}`), [ticketId]);
  const { data: agents, error: agentsError } = useAsync(
    () => user?.role === "customer" ? Promise.resolve([]) : api<User[]>("/agents"),
    [user?.role],
  );
  const [status, setStatus] = useState<RequestStatus>("Open");
  const [priority, setPriority] = useState<Priority>("Normal");
  const [assigneeId, setAssigneeId] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  useEffect(() => {
    if (ticket) {
      setStatus(ticket.status);
      setPriority(ticket.priority);
      setAssigneeId(ticket.assigned_agent_id ? String(ticket.assigned_agent_id) : "");
      setNotes(ticket.resolution_notes ?? "");
    }
  }, [ticket]);
  async function save(event: FormEvent) {
    event.preventDefault(); setSaving(true); setSaveError("");
    try {
      await api<Ticket>(`/requests/${ticketId}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          priority,
          assigned_agent_id: assigneeId ? Number(assigneeId) : null,
          resolution_notes: notes || null,
        }),
      });
      await refresh();
    }
    catch (reason) { setSaveError(reason instanceof Error ? reason.message : "Unable to update request"); }
    finally { setSaving(false); }
  }
  if (loading) return <PageFrame><Loading /></PageFrame>;
  if (error || !ticket) return <PageFrame><SectionHeading title="Request details" /><ErrorNotice>{error || "Request not found"}</ErrorNotice></PageFrame>;
  const agent = user?.role !== "customer";
  return <PageFrame><SectionHeading eyebrow={`SERVICE REQUEST · ${ticket.ticket_id}`} title={ticket.category} action={<Link to={agent ? "/agent" : "/requests"} className="button button-secondary">Back to {agent ? "queue" : "requests"}</Link>} />
    <div className="detail-grid"><section className="panel detail-main"><div className="detail-title"><div><div className="eyebrow">REQUEST OVERVIEW</div><h2>{ticket.ticket_id}</h2></div><Pill tone={statusTone(ticket.status)}>{ticket.status}</Pill></div>
      <div className="detail-metadata"><div><small>Created</small><strong>{new Date(ticket.created_at).toLocaleString()}</strong></div><div><small>Priority</small><Pill tone={ticket.priority.toLowerCase()}>{ticket.priority}</Pill></div><div><small>Workflow adapter</small><Pill tone={ticket.workflow_mode === "live" ? "green" : "amber"}>{ticket.workflow_mode === "live" ? "IBM live" : "Mock"}</Pill></div></div>
      <div className="detail-section"><div className="eyebrow">CUSTOMER DESCRIPTION</div><p className="request-description">{ticket.description}</p></div>
      {ticket.resolution_notes && <div className="detail-section"><div className="eyebrow">RESOLUTION NOTES</div><p>{ticket.resolution_notes}</p></div>}
      <div className="workflow-status-card"><Activity size={18} /><div><strong>Workflow {ticket.workflow_status.replace("_", " ")}</strong><span>{ticket.workflow_mode === "mock" ? "Local mock adapter. No IBM workflow was executed." : "Configured IBM workflow adapter."}</span></div><Link to="/workflows">History <ArrowRight size={13} /></Link></div>
    </section><aside className="panel customer-card"><div className="eyebrow">{agent ? "CUSTOMER" : "SUPPORT"}</div><div className="customer-profile"><span className="avatar large">{(agent ? ticket.customer_name : "R").slice(0, 1)}</span><div><strong>{agent ? ticket.customer_name : ticket.assigned_agent_name ?? "Support team"}</strong><small>{agent ? ticket.customer_email : ticket.assigned_agent_name ? "Assigned support agent" : "Not assigned yet"}</small></div></div>
      {agent ? <form onSubmit={save} className="update-form"><div className="aside-divider" />
        <label>Update status<select value={status} onChange={e => setStatus(e.target.value as RequestStatus)}>{REQUEST_STATUSES.map(item => <option key={item}>{item}</option>)}</select></label>
        <label>Priority<select value={priority} onChange={e => setPriority(e.target.value as Priority)}>{(["Low", "Normal", "High", "Urgent"] as Priority[]).map(item => <option key={item}>{item}</option>)}</select></label>
        <label>Assigned agent<select value={assigneeId} onChange={e => setAssigneeId(e.target.value)}><option value="">Unassigned</option>{(agents ?? []).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        {agentsError && <ErrorNotice>{agentsError}</ErrorNotice>}
        <label>Resolution notes<textarea rows={4} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Add context or explain the resolution…" /></label>
        {saveError && <ErrorNotice>{saveError}</ErrorNotice>}<button className="button button-primary button-wide" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button></form> : <div className="help-contact"><p>We'll keep you updated as your request moves forward.</p><Link to="/assistant">Ask the assistant <ArrowRight size={14} /></Link></div>}
    </aside></div>
  </PageFrame>;
}
