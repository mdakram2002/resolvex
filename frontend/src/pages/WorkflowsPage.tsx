import { Link } from "react-router-dom";
import { api } from "../api";
import { useAsync } from "../hooks/useAsync";
import { EmptyState, ErrorNotice, Loading, PageFrame, Pill, SectionHeading } from "../components/ui";

export default function WorkflowsPage() {
  const { data, error, loading, refresh } = useAsync(() => api<{ id: number; ticket_id: string; workflow_name: string; mode: string; status: string; message: string; created_at: string }[]>("/workflows"), []);
  return <PageFrame><SectionHeading eyebrow="AUTOMATION" title="Workflow history" action={<button className="button button-secondary" onClick={() => void refresh()}>Refresh history</button>} />
    <div className="integration-callout"><span className="callout-dot" /> Mock runs are local records, not IBM executions. Live runs are shown only after a successful configured endpoint response.</div>
    <section className="panel"><div className="panel-head"><div><div className="eyebrow">EXECUTION LOG</div><h2>Recent workflow runs</h2></div><span className="record-count">{data?.length ?? 0} runs</span></div>{error && <ErrorNotice>{error}</ErrorNotice>}
      {loading ? <Loading /> : data?.length ? <div className="table-scroll"><table><thead><tr><th>Workflow</th><th>Ticket</th><th>Mode</th><th>Result</th><th>Started</th></tr></thead><tbody>{data.map(run => <tr key={run.id}><td className="workflow-name">{run.workflow_name.replace(/_/g, " ")}</td><td><Link className="ticket-ref" to={`/requests/${run.ticket_id}`}>{run.ticket_id}</Link></td><td><Pill tone={run.mode === "live" ? "green" : "amber"}>{run.mode}</Pill></td><td><Pill tone={run.status === "failed" ? "red" : run.status === "started" ? "green" : "blue"}>{run.status}</Pill><small>{run.message}</small></td><td className="muted">{new Date(run.created_at).toLocaleString()}</td></tr>)}</tbody></table></div> : <EmptyState title="No workflow runs yet" body="A workflow record is created whenever a customer submits a request." />}
    </section></PageFrame>;
}
