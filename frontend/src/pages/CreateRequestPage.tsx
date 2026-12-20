import { useState } from "react";
import type { FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { api } from "../api";
import type { Ticket } from "../api";
import { ErrorNotice, PageFrame, SectionHeading } from "../components/ui";
import { REQUEST_CATEGORIES } from "../constants/requests";

export default function CreateRequestPage() {
  const location = useLocation();
  const initialCategory = new URLSearchParams(location.search).get("category") ?? "";
  const [category, setCategory] = useState(REQUEST_CATEGORIES.includes(initialCategory) ? initialCategory : "");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const result = await api<Ticket>("/requests", { method: "POST", body: JSON.stringify({ category, description }) });
      navigate(`/requests/${result.ticket_id}`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to create request"); }
    finally { setBusy(false); }
  }
  return <PageFrame><SectionHeading eyebrow="SERVICE CENTER" title="Create a request" />
    <div className="form-layout"><form className="panel request-form" onSubmit={submit}>
      <div className="panel-head"><div><div className="eyebrow">TELL US WHAT YOU NEED</div><h2>We'll take it from here</h2></div><span className="form-step">01 <span>/ 01</span></span></div>
      <label>Request type <select required value={category} onChange={e => setCategory(e.target.value)}><option value="" disabled>Select the closest match</option>{REQUEST_CATEGORIES.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>What happened? <span className="field-note">Please keep it general—do not include account or card numbers, passwords, PINs, or identity documents.</span><textarea required minLength={12} maxLength={3000} rows={6} value={description} onChange={e => setDescription(e.target.value)} placeholder="Share the relevant details, such as the date and what you expected to happen…" /></label>
      <div className="form-foot"><span>{description.length}/3000 characters</span><button className="button button-primary" disabled={busy || !category}>{busy ? "Submitting…" : "Submit request"}<ArrowRight size={16} /></button></div>
      {error && <ErrorNotice>{error}</ErrorNotice>}
    </form><aside className="panel form-aside"><div className="quick-icon mint-icon"><ShieldCheck size={20} /></div><h3>Your information stays yours.</h3><p>This portfolio demo uses mock data only. It doesn't connect to bank accounts, payment networks, or card controls.</p><div className="aside-divider" /><div className="mini-step"><span>1</span><div><strong>Request received</strong><small>Get a unique ticket reference.</small></div></div><div className="mini-step"><span>2</span><div><strong>Routed for review</strong><small>A workflow or support agent takes a look.</small></div></div><div className="mini-step"><span>3</span><div><strong>Stay in the loop</strong><small>Follow status updates from My requests.</small></div></div></aside></div>
  </PageFrame>;
}
