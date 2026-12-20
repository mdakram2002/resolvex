import { useState } from "react";
import { Activity, ArrowUpRight, Search, Ticket as TicketIcon } from "lucide-react";
import { api } from "../api";
import type { RequestStatus, Ticket } from "../api";
import { REQUEST_STATUSES } from "../constants/requests";
import { useAsync } from "../hooks/useAsync";
import { EmptyState, ErrorNotice, Loading, PageFrame, SectionHeading, StatCard, TicketTable } from "../components/ui";

export default function QueuePage() {
  const { data, error, loading, refresh } = useAsync(() => api<Ticket[]>("/requests"), []);
  const [statusFilter, setStatusFilter] = useState<RequestStatus | "All statuses">("All statuses");
  const [search, setSearch] = useState("");
  const filtered = (data ?? []).filter(ticket => (statusFilter === "All statuses" || ticket.status === statusFilter) && `${ticket.ticket_id} ${ticket.category} ${ticket.customer_name}`.toLowerCase().includes(search.toLowerCase()));
  return <PageFrame><SectionHeading eyebrow="SUPPORT WORKSPACE" title="Request queue" action={<button className="button button-secondary" onClick={() => void refresh()}>Refresh queue</button>} />
    <div className="stat-grid compact-stats"><StatCard label="Unassigned" value={(data ?? []).filter(t => !t.assigned_agent_id && t.status !== "Resolved").length} caption="Ready to pick up" icon={<TicketIcon />} tone="blue" /><StatCard label="In progress" value={(data ?? []).filter(t => t.status === "In Progress").length} caption="Being worked" icon={<Activity />} tone="violet" /><StatCard label="Escalated" value={(data ?? []).filter(t => t.status === "Escalated").length} caption="Needs priority attention" icon={<ArrowUpRight />} tone="red" /></div>
    <section className="panel"><div className="queue-tools"><div><div className="eyebrow">ALL CUSTOMER REQUESTS</div><h2>Manage tickets</h2></div><div className="filters"><label className="search-field"><Search size={16} /><input placeholder="Find a request…" value={search} onChange={e => setSearch(e.target.value)} /></label><select value={statusFilter} onChange={e => setStatusFilter(e.target.value as RequestStatus | "All statuses")}><option>All statuses</option>{REQUEST_STATUSES.map(status => <option key={status}>{status}</option>)}</select></div></div>
      {error && <ErrorNotice>{error}</ErrorNotice>}{loading ? <Loading /> : filtered.length ? <TicketTable tickets={filtered} /> : <EmptyState title="No matching requests" body="Try clearing your search or changing the status filter." />}
    </section></PageFrame>;
}
