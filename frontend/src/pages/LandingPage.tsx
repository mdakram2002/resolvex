import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity, ArrowDownLeft, ArrowRight, Bot, Check, FileText, Headphones,
  MessageSquareText, ShieldCheck, Ticket as TicketIcon, Workflow,
} from "lucide-react";
import { api, storeSession } from "../api";
import { useAuth } from "../auth/AuthContext";
import type { User } from "../api";
import { ErrorNotice } from "../components/ui";

export default function LandingPage() {
  const { setUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function exploreDemo() {
    setBusy(true);
    setError("");
    try {
      const result = await api<{ access_token: string; user: User }>("/auth/guest", { method: "POST" });
      storeSession(result.access_token, result.user);
      setUser(result.user);
      navigate("/");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The demo is temporarily unavailable");
    } finally {
      setBusy(false);
    }
  }

  return <main className="marketing-site">
    <header className="marketing-header">
      <Link to="/" className="marketing-brand"><span className="brand-mark"><Activity size={20} /></span>Resolve<span>X</span></Link>
      <nav className="marketing-nav" aria-label="Main navigation">
        <a href="#how-it-works">How it works</a>
        <a href="#capabilities">Capabilities</a>
        <a href="#safety">Safe demo</a>
      </nav>
      <div className="marketing-actions">
        <Link to="/login" className="marketing-signin">Sign in</Link>
        <Link to="/signup" className="button button-primary marketing-account">Create account</Link>
      </div>
    </header>

    <section className="landing-hero">
      <div className="landing-copy">
        <div className="landing-eyebrow"><span className="eyebrow-dot" /> CUSTOMER SERVICE, MADE CLEARER</div>
        <h1>Banking requests,<br /><span>moving forward.</span></h1>
        <p className="landing-lede">A calmer way to handle everyday banking questions. Tell us what you need, follow your request, and see how smart automation works alongside human support.</p>
        <div className="landing-ctas">
          <button className="button button-primary landing-primary" onClick={() => void exploreDemo()} disabled={busy}>
            {busy ? "Opening demo…" : "Explore the demo"} <ArrowRight size={17} />
          </button>
          <Link to="/signup" className="button button-secondary landing-secondary">Create an account</Link>
        </div>
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <div className="landing-assurance"><ShieldCheck size={16} /><span>No real accounts. No money movement. Just a hands-on product demo.</span></div>
      </div>

      <div className="landing-art" aria-label="Illustrative ResolveX customer dashboard preview">
        <div className="preview-glow" />
        <div className="preview-float preview-float-top"><span className="preview-float-icon"><Bot size={17} /></span><span><strong>Assistant ready</strong><small>Here to guide your next step</small></span><span className="preview-online" /></div>
        <div className="preview-window">
          <div className="preview-topbar"><div className="preview-brand-dot"><Activity size={13} /></div><strong>ResolveX</strong><span>GUEST PREVIEW</span><i /></div>
          <div className="preview-content">
            <div className="preview-welcome"><div><small>YOUR SERVICE CENTER</small><strong>Good morning, Alex.</strong><span>Here’s the latest on your requests.</span></div><div className="preview-avatar">A</div></div>
            <div className="preview-metrics"><div><small>Active requests</small><strong>02</strong><span>Being looked after</span></div><div><small>Resolved</small><strong>01</strong><span>Completed</span></div></div>
            <div className="preview-list-head"><strong>Recent requests</strong><span>Sample data</span></div>
            <div className="preview-ticket"><span className="preview-ticket-icon"><ArrowDownLeft size={15} /></span><span><strong>Failed transaction</strong><small>RX-8F2A104C · Updated today</small></span><span className="preview-status status-progress">In progress</span></div>
            <div className="preview-ticket"><span className="preview-ticket-icon ticket-icon-purple"><TicketIcon size={15} /></span><span><strong>Refund request</strong><small>RX-19D4C0B1 · Updated yesterday</small></span><span className="preview-status status-pending">Needs update</span></div>
            <div className="preview-safety"><ShieldCheck size={14} /><span>Fictional guest demo · read only</span></div>
          </div>
        </div>
        <div className="preview-float preview-float-bottom"><span className="preview-done"><Check size={14} /></span><span><strong>One clear journey</strong><small>From first question to resolution</small></span></div>
      </div>
    </section>

    <div className="landing-ribbon">
      <span>DESIGNED FOR EVERYDAY BANKING SUPPORT</span>
      <div><span><Bot size={16} /> Thoughtful assistance</span><span><Activity size={16} /> Clear request tracking</span><span><Headphones size={16} /> Human escalation</span></div>
    </div>

    <section className="landing-section process-section" id="how-it-works">
      <div className="landing-section-heading"><div className="landing-eyebrow">A BETTER WAY THROUGH</div><h2>From “I need help”<br />to <span>“it’s taken care of.”</span></h2><p>Every request gets a clear next step, with a person ready to step in when it matters.</p></div>
      <div className="process-grid">
        <article className="process-card"><span className="process-number">01</span><div className="process-icon mint-surface"><MessageSquareText size={20} /></div><h3>Start with a conversation</h3><p>Describe the issue in your own words. The assistant helps identify the right kind of support.</p><span className="process-caption">Understand the request</span></article>
        <article className="process-card"><span className="process-number">02</span><div className="process-icon blue-surface"><Workflow size={20} /></div><h3>Get routed with care</h3><p>A structured service request keeps the details, priority, and next step in one place.</p><span className="process-caption">Coordinate the work</span></article>
        <article className="process-card"><span className="process-number">03</span><div className="process-icon gold-surface"><Headphones size={20} /></div><h3>Stay in the loop</h3><p>Follow progress from your request history, with support escalation for the cases that need it.</p><span className="process-caption">Keep people informed</span></article>
      </div>
    </section>

    <section className="landing-capabilities" id="capabilities">
      <div className="capabilities-intro"><div className="landing-eyebrow">BUILT AROUND YOUR NEEDS</div><h2>Everyday help,<br /><span>without the runaround.</span></h2><p>ResolveX brings common service requests into one simple, trackable customer experience.</p><Link to="/signup" className="capabilities-link">Get started <ArrowRight size={15} /></Link></div>
      <div className="capability-grid">
        <article><span className="capability-icon"><ArrowDownLeft size={18} /></span><h3>Transaction concerns</h3><p>Failed and pending transaction enquiries, clearly routed.</p></article>
        <article><span className="capability-icon capability-violet"><TicketIcon size={18} /></span><h3>Refund follow-up</h3><p>A place to ask for a review and track request progress.</p></article>
        <article><span className="capability-icon capability-blue"><ShieldCheck size={18} /></span><h3>Card & account support</h3><p>Report a demo card issue or request account servicing.</p></article>
        <article><span className="capability-icon capability-gold"><FileText size={18} /></span><h3>KYC service requests</h3><p>See how identity-update requests can be routed for review.</p></article>
      </div>
    </section>

    <section className="landing-safety" id="safety">
      <div className="safety-symbol"><ShieldCheck size={22} /></div>
      <div><div className="landing-eyebrow">A PORTFOLIO DEMONSTRATION</div><h2>Real workflows. <span>Fictional banking data.</span></h2><p>Explore the customer journey safely. The demo does not connect to bank accounts, cards, or payment systems. Guest access is read only, and integration status is clearly labelled.</p></div>
      <button className="button button-primary landing-safety-cta" onClick={() => void exploreDemo()} disabled={busy}>{busy ? "Opening…" : "Take the tour"}<ArrowRight size={16} /></button>
    </section>

    <footer className="marketing-footer"><Link to="/" className="marketing-brand"><span className="brand-mark"><Activity size={17} /></span>Resolve<span>X</span></Link><span>Thoughtful banking support, built for a portfolio demo.</span><div><Link to="/login">Sign in</Link><Link to="/signup">Create account</Link></div></footer>
  </main>;
}
