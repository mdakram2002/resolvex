import { Link } from "react-router-dom";
import {
  Activity, ArrowDownLeft, ArrowRight, ArrowUpRight, Check, FileText, Settings,
  Ticket as TicketIcon,
} from "lucide-react";
import { api } from "../api";
import { useAsync } from "../hooks/useAsync";
import { EmptyState, ErrorNotice, Loading, PageFrame, Pill, SectionHeading, StatCard } from "../components/ui";

export default function AdminPage() {
  const { data, error, loading, refresh } = useAsync(() => api<{ total: number; open: number; resolved: number; escalated: number; statuses: Record<string, number>; categories: Record<string, number>; agent_workload: { agent_id: number; name: string; assigned: number }[] }>("/analytics"), []);
  return <PageFrame><SectionHeading eyebrow="OPERATIONS OVERVIEW" title="Service at a glance" action={<button className="button button-secondary" onClick={() => void refresh()}>Refresh data</button>} />
    {error && <ErrorNotice>{error}</ErrorNotice>}{loading ? <Loading /> : data && <>
      <div className="stat-grid"><StatCard label="Total requests" value={data.total} caption="All-time service volume" icon={<TicketIcon />} tone="blue" /><StatCard label="Open" value={data.open} caption="Requests needing action" icon={<ArrowDownLeft />} tone="amber" /><StatCard label="Resolved" value={data.resolved} caption="Successfully completed" icon={<Check />} tone="green" /><StatCard label="Escalated" value={data.escalated} caption="Priority follow-up" icon={<ArrowUpRight />} tone="red" /></div>
      <div className="content-grid admin-grid"><section className="panel"><div className="panel-head"><div><div className="eyebrow">SERVICE MIX</div><h2>Requests by category</h2></div></div>{Object.keys(data.categories).length ? <div className="bar-list">{Object.entries(data.categories).map(([name, count]) => <div className="bar-row" key={name}><div><span>{name}</span><strong>{count}</strong></div><div className="bar-track"><span style={{ width: `${Math.max(4, count / Math.max(data.total, 1) * 100)}%` }} /></div></div>)}</div> : <EmptyState title="No requests yet" body="Category analytics will appear when requests are submitted." />}</section>
        <section className="panel"><div className="panel-head"><div><div className="eyebrow">TEAM CAPACITY</div><h2>Agent workload</h2></div><Link to="/agent" className="text-link">Open queue <ArrowRight size={14} /></Link></div>{data.agent_workload.length ? <div className="workload-list">{data.agent_workload.map(agent => <div className="workload-row" key={agent.agent_id}><span className="avatar">{agent.name.slice(0, 1)}</span><div><strong>{agent.name}</strong><small>Support agent</small></div><Pill>{agent.assigned} assigned</Pill></div>)}</div> : <EmptyState title="No agents added" body="Workload appears here when support agent accounts are provisioned." />}</section></div>
      <div className="admin-links"><Link to="/workflows"><Activity size={17} /> Workflow history <ArrowRight size={15} /></Link><Link to="/audit"><FileText size={17} /> Audit trail <ArrowRight size={15} /></Link><Link to="/settings"><Settings size={17} /> IBM integrations <ArrowRight size={15} /></Link></div>
    </>}</PageFrame>;
}
