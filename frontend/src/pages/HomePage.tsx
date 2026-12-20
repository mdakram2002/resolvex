import { Link } from "react-router-dom";
import {
  Activity, ArrowRight, ArrowUpRight, Bot, Check, Clock3, Plus, ShieldCheck, Sparkles,
  Ticket as TicketIcon,
} from "lucide-react";
import { api } from "../api";
import type { Ticket } from "../api";
import { useAuth } from "../auth/AuthContext";
import { useAsync } from "../hooks/useAsync";
import { EmptyState, ErrorNotice, Loading, PageFrame, SectionHeading, StatCard, TicketTable } from "../components/ui";

export default function HomePage() {
  const { user } = useAuth();
  const { data: tickets, error, loading } = useAsync(() => api<Ticket[]>("/requests"), []);
  const mine = tickets ?? [];
  const isCustomer = user?.role === "customer";
  const isGuest = user?.is_guest ?? false;
  const active = mine.filter(item => item.status !== "Resolved").length;
  const resolved = mine.filter(item => item.status === "Resolved").length;
  const recent = mine.slice(0, 5);
  return <PageFrame>
    <SectionHeading eyebrow={new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })} title={`Good ${new Date().getHours() < 12 ? "morning" : "afternoon"}, ${user?.name.split(" ")[0] ?? "there"}.`} action={isCustomer && !isGuest && <Link className="button button-primary" to="/requests/new"><Plus size={17} /> New request</Link>} />
    <div className="welcome-strip"><div className="welcome-icon"><Sparkles size={20} /></div><div><strong>{isGuest ? "You're exploring the ResolveX guest demo." : isCustomer ? "Your banking support, in one place." : "A clearer view of every customer request."}</strong><span>{isGuest ? "Browse sample requests and try the assistant. This demo is read only and uses fictional data." : isCustomer ? "Tell us what happened. We'll route it to the right team and keep you updated." : "Review work in progress, prioritize escalations, and keep service moving."}</span></div>{isCustomer && <Link to="/assistant" className="text-link">Ask the assistant <ArrowRight size={15} /></Link>}</div>
    {error && <ErrorNotice>{error}</ErrorNotice>}
    {loading ? <Loading /> : <div className="stat-grid">
      <StatCard label={isCustomer ? "Active requests" : "Requests in queue"} value={active} caption={isCustomer ? "Need your attention" : "Across your workspace"} icon={<TicketIcon />} tone="blue" />
      <StatCard label="Resolved" value={resolved} caption="Requests completed" icon={<Check />} tone="green" />
      <StatCard label="Awaiting update" value={mine.filter(t => t.status === "Pending Customer").length} caption="Pending a response" icon={<Clock3 />} tone="amber" />
      <StatCard label="Escalated" value={mine.filter(t => t.status === "Escalated").length} caption="Priority follow-up" icon={<ArrowUpRight />} tone="red" />
    </div>}
    <div className="content-grid home-grid"><section className="panel"><div className="panel-head"><div><div className="eyebrow">YOUR ACTIVITY</div><h2>{isCustomer ? "Recent requests" : "Latest queue activity"}</h2></div><Link to={isCustomer ? "/requests" : "/agent"} className="text-link">View all <ArrowRight size={14} /></Link></div>
      {loading ? <Loading /> : recent.length ? <TicketTable tickets={recent} /> : <EmptyState title="A fresh start" body={isCustomer ? "You don't have any requests yet. When you need a hand, we're right here." : "No requests in the queue just yet."} action={isCustomer && !isGuest && <Link to="/requests/new" className="button button-secondary">Create a request</Link>} />}
    </section>
    <section className="panel side-panel"><div className="eyebrow">QUICK ACTIONS</div><h2>How can we help?</h2>
      <Link to={isCustomer ? "/assistant" : "/agent"} className="quick-action"><span className="quick-icon mint-icon"><Bot size={19} /></span><span><strong>{isCustomer ? "Chat with Resolve" : "Open ticket queue"}</strong><small>{isCustomer ? "Get answers and find the next step" : "Triage and update requests"}</small></span><ArrowRight size={17} /></Link>
      {isCustomer && isGuest
        ? <Link to="/requests" className="quick-action"><span className="quick-icon blue-icon"><TicketIcon size={19} /></span><span><strong>Browse sample requests</strong><small>Explore statuses and workflow details</small></span><ArrowRight size={17} /></Link>
        : <Link to={isCustomer ? "/requests/new" : "/workflows"} className="quick-action"><span className="quick-icon blue-icon">{isCustomer ? <Plus size={19} /> : <Activity size={19} />}</span><span><strong>{isCustomer ? "Submit a request" : "Workflow history"}</strong><small>{isCustomer ? "We'll route it to the right team" : "See run status and execution mode"}</small></span><ArrowRight size={17} /></Link>}
      <div className="security-note"><ShieldCheck size={17} /><span><strong>Your privacy matters</strong><small>Never enter passwords, PINs, full card numbers, or real banking credentials in this demo.</small></span></div>
    </section></div>
  </PageFrame>;
}
