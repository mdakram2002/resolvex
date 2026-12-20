import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { api } from "../api";
import type { Ticket } from "../api";
import { useAuth } from "../auth/AuthContext";
import { useAsync } from "../hooks/useAsync";
import { EmptyState, ErrorNotice, Loading, PageFrame, SectionHeading, TicketTable } from "../components/ui";

export default function RequestsPage() {
  const { user } = useAuth();
  const { data, error, loading } = useAsync(() => api<Ticket[]>("/requests"), []);
  const guest = user?.is_guest ?? false;
  return <PageFrame><SectionHeading eyebrow={guest ? "GUEST DEMO" : "SERVICE CENTER"} title={guest ? "Sample requests" : "My requests"} action={!guest && <Link className="button button-primary" to="/requests/new"><Plus size={17} /> New request</Link>} />
    <section className="panel"><div className="panel-head"><div><div className="eyebrow">REQUEST HISTORY</div><h2>Everything in one place</h2></div><span className="record-count">{data?.length ?? 0} requests</span></div>
      {guest && <div className="integration-callout"><span className="callout-dot" /> Fictional examples for exploring the interface. Guest access cannot submit or change requests.</div>}
      {error && <ErrorNotice>{error}</ErrorNotice>}{loading ? <Loading /> : data?.length ? <TicketTable tickets={data} /> : <EmptyState title="Nothing here yet" body="Create a request and track every update from your dashboard." action={!guest && <Link to="/requests/new" className="button button-primary">Create request</Link>} />}
    </section>
  </PageFrame>;
}
