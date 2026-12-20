import { FormEvent, ReactNode, createContext, useContext, useEffect, useMemo, useState } from "react";
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Activity, ArrowDownLeft, ArrowRight, ArrowUpRight, Bot, BriefcaseBusiness, Check, CircleHelp,
  Clock3, FileText, Headphones, LayoutDashboard, LogOut, Menu, MessageSquareText, Plus, Search, Send,
  Settings, ShieldCheck, Sparkles, Ticket as TicketIcon,
  Workflow,
} from "lucide-react";
import { api, clearSession, getStoredUser, getToken, Priority, RequestStatus, Role, storeSession, Ticket, User, statusTone } from "./api";

const AuthContext = createContext<{ user: User | null; setUser: (user: User | null) => void }>({ user: null, setUser: () => undefined });
const CATEGORIES = ["Failed Transaction", "Refund", "Card Issue", "Account Service", "KYC Update", "Transaction Status"];
const STATUSES: RequestStatus[] = ["Open", "In Progress", "Pending Customer", "Escalated", "Resolved"];
const roleLabel: Record<Role, string> = { customer: "Personal banking", agent: "Support workspace", administrator: "Administrator" };

function useAuth() { return useContext(AuthContext); }
function useAsync<T>(loader: () => Promise<T>, dependencies: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const refresh = async () => {
    setLoading(true);
    setError("");
    try { setData(await loader()); } catch (reason) { setError(reason instanceof Error ? reason.message : "Something went wrong"); }
    finally { setLoading(false); }
  };
  useEffect(() => { void refresh(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);
  return { data, error, loading, refresh };
}
function ErrorNotice({ children }: { children: ReactNode }) { return <div role="alert" className="notice notice-error"><CircleHelp size={17} />{children}</div>; }
function Loading({ label = "Loading your workspace…" }: { label?: string }) { return <div className="loading"><span className="spinner" />{label}</div>; }
function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: string }) { return <span className={`pill pill-${tone}`}>{children}</span>; }
function SectionHeading({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return <div className="section-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1></div>{action}</div>;
}
function PageFrame({ children }: { children: ReactNode }) { return <div className="page">{children}</div>; }

function App() {
  const [user, setUser] = useState<User | null>(getStoredUser());
  const authValue = useMemo(() => ({ user, setUser }), [user]);
  return <AuthContext.Provider value={authValue}>
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/signup" element={user ? <Navigate to="/" replace /> : <LoginPage initialRegister />} />
      <Route element={<ProtectedLayout />}>
        <Route index element={<HomePage />} />
        <Route path="assistant" element={<AssistantPage />} />
        <Route path="requests/new" element={<GuestWriteGuard><CreateRequestPage /></GuestWriteGuard>} />
        <Route path="requests" element={<RequestsPage />} />
        <Route path="requests/:ticketId" element={<RequestDetailPage />} />
        <Route path="agent" element={<QueuePage />} />
        <Route path="admin" element={<AdminPage />} />
        <Route path="workflows" element={<WorkflowsPage />} />
        <Route path="audit" element={<AuditPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  </AuthContext.Provider>;
}

function LandingPage() {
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

function LoginPage({ initialRegister = false }: { initialRegister?: boolean }) {
  const { setUser } = useAuth();
  const location = useLocation();
  const [register, setRegister] = useState(initialRegister || location.pathname === "/signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [guestBusy, setGuestBusy] = useState(false);
  const navigate = useNavigate();
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const result = await api<{ access_token: string; user: User }>(register ? "/auth/register" : "/auth/login", {
        method: "POST", body: JSON.stringify(register ? { name, email, password } : { email, password }),
      });
      storeSession(result.access_token, result.user); setUser(result.user); navigate("/");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to sign in"); }
    finally { setBusy(false); }
  }
  async function exploreAsGuest() {
    setGuestBusy(true); setError("");
    try {
      const result = await api<{ access_token: string; user: User }>("/auth/guest", { method: "POST" });
      storeSession(result.access_token, result.user); setUser(result.user); navigate("/");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to open the guest demo"); }
    finally { setGuestBusy(false); }
  }
  function switchForm() {
    const nextRegister = !register;
    setRegister(nextRegister);
    navigate(nextRegister ? "/signup" : "/login", { replace: true });
    setError("");
  }
  return <div className="auth-page">
    <div className="auth-aside">
      <Link to="/" className="brand brand-light"><span className="brand-mark"><Activity size={21} /></span>Resolve<span>X</span></Link>
      <div className="auth-hero"><Pill tone="mint"><Sparkles size={13} /> BANKING, REIMAGINED</Pill><h1>Good service.<br />Less waiting.</h1><p>One calm place to get help with everyday banking requests—powered by smart workflows and people when you need them.</p>
        <div className="auth-points"><div><Check /> Requests routed to the right team</div><div><Check /> Your progress, always in view</div><div><Check /> Human support when it matters</div></div></div>
      <div className="auth-foot">A portfolio demonstration · Mock banking data only</div>
    </div>
    <div className="auth-main"><form onSubmit={submit} className="auth-card">
      <div className="eyebrow">WELCOME TO RESOLVEX</div><h2>{register ? "Create your account" : "Welcome back"}</h2><p className="muted">{register ? "A few details and you're ready to go." : "Sign in to your banking support workspace."}</p>
      {register && <label>Full name<input required minLength={2} value={name} onChange={e => setName(e.target.value)} placeholder="Your name" /></label>}
      <label>Email address<input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
      <label>Password<input required type="password" minLength={register ? 10 : 1} value={password} onChange={e => setPassword(e.target.value)} placeholder={register ? "At least 10 characters" : "Your password"} /></label>
      {error && <ErrorNotice>{error}</ErrorNotice>}
      <button className="button button-primary button-wide" disabled={busy}>{busy ? "Please wait…" : register ? "Create account" : "Sign in"}<ArrowRight size={17} /></button>
      {!register && <div className="guest-entry"><span>Just looking around?</span><button type="button" className="button button-secondary button-wide" onClick={() => void exploreAsGuest()} disabled={guestBusy}>{guestBusy ? "Opening demo…" : "Explore as a guest"}<ArrowRight size={16} /></button><small>Instant access · fictional sample requests · read only</small></div>}
      <p className="auth-switch">{register ? "Already have an account?" : "New to ResolveX?"} <button type="button" onClick={switchForm}>{register ? "Sign in" : "Create account"}</button></p>
      <p className="security-hint"><ShieldCheck size={15} /> Demo only. Please use mock information, never real banking details.</p>
    </form></div>
  </div>;
}

function ProtectedLayout() {
  const { user, setUser } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  if (!getToken() || !user) {
    return location.pathname === "/" ? <LandingPage /> : <Navigate to="/login" state={{ from: location }} replace />;
  }
  const nav = [
    { to: "/", label: "Overview", icon: LayoutDashboard, roles: ["customer", "agent", "administrator"] },
    { to: "/assistant", label: "AI assistant", icon: Bot, roles: ["customer"] },
    ...(!user.is_guest ? [{ to: "/requests/new", label: "New request", icon: Plus, roles: ["customer"] }] : []),
    { to: "/requests", label: "My requests", icon: TicketIcon, roles: ["customer"] },
    { to: "/agent", label: "Ticket queue", icon: BriefcaseBusiness, roles: ["agent", "administrator"] },
    { to: "/admin", label: "Operations", icon: Activity, roles: ["administrator"] },
    { to: "/workflows", label: "Workflow history", icon: Clock3, roles: ["agent", "administrator"] },
    { to: "/audit", label: "Audit trail", icon: FileText, roles: ["administrator"] },
    { to: "/settings", label: "Integrations", icon: Settings, roles: ["agent", "administrator"] },
  ].filter(item => item.roles.includes(user.role));
  function signOut() { clearSession(); setUser(null); }
  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
      <Link to="/" className="brand"><span className="brand-mark"><Activity size={21} /></span>Resolve<span>X</span></Link>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="side-nav">{nav.map(item => {
        const Icon = item.icon; const active = location.pathname === item.to || (item.to !== "/" && location.pathname.startsWith(item.to));
        return <Link key={item.to} to={item.to} onClick={() => setMobileOpen(false)} className={`nav-link ${active ? "nav-active" : ""}`}><Icon size={18} /><span>{item.label}</span>{item.to === "/requests/new" && <span className="nav-plus">+</span>}</Link>;
      })}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><Headphones size={17} /></div><strong>Need a hand?</strong><span>Our team is here for you.</span><Link to={user.role === "customer" ? "/assistant" : "/agent"}>Get support <ArrowRight size={13} /></Link></div>
        <button className="profile-button" onClick={signOut}><span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span>        <span className="profile-text"><strong>{user.name}</strong><small>{user.is_guest ? "Guest demo · read only" : roleLabel[user.role]}</small></span><LogOut size={16} /></button>
      </div>
    </aside>
    <main className="main-area"><header className="topbar"><button className="mobile-menu" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu"><Menu /></button><div className="breadcrumbs">ResolveX <span>/</span> {nav.find(item => item.to === location.pathname)?.label ?? "Workspace"}</div><div className="topbar-right"><span className="demo-badge"><span /> DEMO ENVIRONMENT</span><button className="icon-button" title="Help"><CircleHelp size={18} /></button></div></header>
      <Outlet />
    </main>
    {mobileOpen && <button className="mobile-overlay" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
  </div>;
}

function GuestWriteGuard({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return user?.is_guest ? <Navigate to="/requests" replace /> : children;
}

function HomePage() {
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

function StatCard({ label, value, caption, icon, tone }: { label: string; value: ReactNode; caption: string; icon: ReactNode; tone: string }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><span className={`stat-icon ${tone}`}>{icon}</span></div><strong className="stat-value">{value}</strong><span className="stat-caption">{caption}</span></div>;
}
function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><FileText size={22} /></span><h3>{title}</h3><p>{body}</p>{action}</div>;
}
function TicketTable({ tickets }: { tickets: Ticket[] }) {
  return <div className="table-scroll"><table><thead><tr><th>Request</th><th>Category</th><th>Priority</th><th>Status</th><th>Updated</th><th></th></tr></thead><tbody>
    {tickets.map(ticket => <tr key={ticket.ticket_id}><td><Link to={`/requests/${ticket.ticket_id}`} className="ticket-ref">{ticket.ticket_id}</Link><small>{ticket.customer_name}</small></td><td>{ticket.category}</td><td><Pill tone={ticket.priority.toLowerCase()}>{ticket.priority}</Pill></td><td><Pill tone={statusTone(ticket.status)}>{ticket.status}</Pill></td><td className="muted">{new Date(ticket.updated_at).toLocaleDateString()}</td><td><Link to={`/requests/${ticket.ticket_id}`} className="row-arrow" aria-label={`View ${ticket.ticket_id}`}><ArrowRight size={16} /></Link></td></tr>)}
  </tbody></table></div>;
}

function RequestsPage() {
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

function CreateRequestPage() {
  const location = useLocation();
  const initialCategory = new URLSearchParams(location.search).get("category") ?? "";
  const [category, setCategory] = useState(CATEGORIES.includes(initialCategory) ? initialCategory : "");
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
      <label>Request type <select required value={category} onChange={e => setCategory(e.target.value)}><option value="" disabled>Select the closest match</option>{CATEGORIES.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>What happened? <span className="field-note">Please keep it general—do not include account or card numbers, passwords, PINs, or identity documents.</span><textarea required minLength={12} maxLength={3000} rows={6} value={description} onChange={e => setDescription(e.target.value)} placeholder="Share the relevant details, such as the date and what you expected to happen…" /></label>
      <div className="form-foot"><span>{description.length}/3000 characters</span><button className="button button-primary" disabled={busy || !category}>{busy ? "Submitting…" : "Submit request"}<ArrowRight size={16} /></button></div>
      {error && <ErrorNotice>{error}</ErrorNotice>}
    </form><aside className="panel form-aside"><div className="quick-icon mint-icon"><ShieldCheck size={20} /></div><h3>Your information stays yours.</h3><p>This portfolio demo uses mock data only. It doesn't connect to bank accounts, payment networks, or card controls.</p><div className="aside-divider" /><div className="mini-step"><span>1</span><div><strong>Request received</strong><small>Get a unique ticket reference.</small></div></div><div className="mini-step"><span>2</span><div><strong>Routed for review</strong><small>A workflow or support agent takes a look.</small></div></div><div className="mini-step"><span>3</span><div><strong>Stay in the loop</strong><small>Follow status updates from My requests.</small></div></div></aside></div>
  </PageFrame>;
}

type ChatMessage = { role: "user" | "assistant"; text: string };
function AssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([{ role: "assistant", text: "Hi, I'm Resolve. I can help route a banking request or explain the next step. What can I help with today?" }]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState("mock");
  const [suggested, setSuggested] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [error, setError] = useState("");
  async function send(message = text) {
    if (!message.trim() || busy) return;
    setMessages(old => [...old, { role: "user", text: message }]); setText(""); setBusy(true); setError("");
    try {
      const result = await api<{ reply: string; mode: string; intent: string; suggested_category: string | null; session_id: string | null }>("/assistant/message", { method: "POST", body: JSON.stringify({ message, session_id: sessionId }) });
      setMessages(old => [...old, { role: "assistant", text: result.reply }]); setMode(result.mode); setSuggested(result.suggested_category); setSessionId(result.session_id);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The assistant is unavailable"); }
    finally { setBusy(false); }
  }
  return <PageFrame><SectionHeading eyebrow="RESOLVEX ASSISTANT" title="A little help goes a long way." />
    <div className="chat-layout"><section className="panel chat-panel">
      <div className="chat-head"><span className="assistant-avatar"><Bot size={20} /></span><div><strong>Resolve Assistant</strong><small><span className="online-dot" /> Banking support guide</small></div><Pill tone={mode === "live" ? "green" : "amber"}>{mode === "live" ? "IBM · Live" : "Local demo"}</Pill></div>
      {mode !== "live" && <div className="integration-callout"><span className="callout-dot" /> Local rules-based demo. No IBM request has been made.</div>}
      <div className="chat-messages">{messages.map((item, index) => <div key={index} className={`message-row ${item.role === "user" ? "message-user" : ""}`}><span className="message-avatar">{item.role === "user" ? "Y" : <Bot size={15} />}</span><div className="message-bubble">{item.text}</div></div>)}{busy && <div className="message-row"><span className="message-avatar"><Bot size={15} /></span><div className="message-bubble typing"><i /><i /><i /></div></div>}</div>
      {error && <div className="chat-error"><ErrorNotice>{error}</ErrorNotice></div>}
      {suggested && <Link to={`/requests/new?category=${encodeURIComponent(suggested)}`} className="suggested-action">Create a {suggested} request <ArrowRight size={15} /></Link>}
      <form className="chat-compose" onSubmit={event => { event.preventDefault(); void send(); }}><input aria-label="Your message" value={text} onChange={e => setText(e.target.value)} placeholder="Describe the issue, without sensitive details…" /><button aria-label="Send message" className="send-button" disabled={!text.trim() || busy}><Send size={17} /></button></form>
      <div className="chat-privacy"><ShieldCheck size={13} /> Please don't share account numbers, card details, passwords, PINs, or IDs.</div>
    </section><aside className="panel chat-help"><div className="eyebrow">THINGS I CAN HELP WITH</div><h2>Where should we start?</h2><div className="prompt-list">{["A transaction didn't go through", "I need help with a refund", "My card is lost or damaged", "I need to update my details"].map(prompt => <button key={prompt} onClick={() => void send(prompt)}>{prompt}<ArrowUpRight size={15} /></button>)}</div><div className="security-note"><ShieldCheck size={17} /><span><strong>Keep it general</strong><small>This assistant can't access your account or perform transactions.</small></span></div></aside></div>
  </PageFrame>;
}

function QueuePage() {
  const { data, error, loading, refresh } = useAsync(() => api<Ticket[]>("/requests"), []);
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [search, setSearch] = useState("");
  const filtered = (data ?? []).filter(ticket => (statusFilter === "All statuses" || ticket.status === statusFilter) && `${ticket.ticket_id} ${ticket.category} ${ticket.customer_name}`.toLowerCase().includes(search.toLowerCase()));
  return <PageFrame><SectionHeading eyebrow="SUPPORT WORKSPACE" title="Request queue" action={<button className="button button-secondary" onClick={() => void refresh()}>Refresh queue</button>} />
    <div className="stat-grid compact-stats"><StatCard label="Unassigned" value={(data ?? []).filter(t => !t.assigned_agent_id && t.status !== "Resolved").length} caption="Ready to pick up" icon={<TicketIcon />} tone="blue" /><StatCard label="In progress" value={(data ?? []).filter(t => t.status === "In Progress").length} caption="Being worked" icon={<Activity />} tone="violet" /><StatCard label="Escalated" value={(data ?? []).filter(t => t.status === "Escalated").length} caption="Needs priority attention" icon={<ArrowUpRight />} tone="red" /></div>
    <section className="panel"><div className="queue-tools"><div><div className="eyebrow">ALL CUSTOMER REQUESTS</div><h2>Manage tickets</h2></div><div className="filters"><label className="search-field"><Search size={16} /><input placeholder="Find a request…" value={search} onChange={e => setSearch(e.target.value)} /></label><select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option>All statuses</option>{STATUSES.map(status => <option key={status}>{status}</option>)}</select></div></div>
      {error && <ErrorNotice>{error}</ErrorNotice>}{loading ? <Loading /> : filtered.length ? <TicketTable tickets={filtered} /> : <EmptyState title="No matching requests" body="Try clearing your search or changing the status filter." />}
    </section></PageFrame>;
}

function RequestDetailPage() {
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
        <label>Update status<select value={status} onChange={e => setStatus(e.target.value as RequestStatus)}>{STATUSES.map(item => <option key={item}>{item}</option>)}</select></label>
        <label>Priority<select value={priority} onChange={e => setPriority(e.target.value as Priority)}>{(["Low", "Normal", "High", "Urgent"] as Priority[]).map(item => <option key={item}>{item}</option>)}</select></label>
        <label>Assigned agent<select value={assigneeId} onChange={e => setAssigneeId(e.target.value)}><option value="">Unassigned</option>{(agents ?? []).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        {agentsError && <ErrorNotice>{agentsError}</ErrorNotice>}
        <label>Resolution notes<textarea rows={4} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Add context or explain the resolution…" /></label>
        {saveError && <ErrorNotice>{saveError}</ErrorNotice>}<button className="button button-primary button-wide" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button></form> : <div className="help-contact"><p>We'll keep you updated as your request moves forward.</p><Link to="/assistant">Ask the assistant <ArrowRight size={14} /></Link></div>}
    </aside></div>
  </PageFrame>;
}

function AdminPage() {
  const { data, error, loading, refresh } = useAsync(() => api<{ total: number; open: number; resolved: number; escalated: number; statuses: Record<string, number>; categories: Record<string, number>; agent_workload: { agent_id: number; name: string; assigned: number }[] }>("/analytics"), []);
  return <PageFrame><SectionHeading eyebrow="OPERATIONS OVERVIEW" title="Service at a glance" action={<button className="button button-secondary" onClick={() => void refresh()}>Refresh data</button>} />
    {error && <ErrorNotice>{error}</ErrorNotice>}{loading ? <Loading /> : data && <>
      <div className="stat-grid"><StatCard label="Total requests" value={data.total} caption="All-time service volume" icon={<TicketIcon />} tone="blue" /><StatCard label="Open" value={data.open} caption="Requests needing action" icon={<ArrowDownLeft />} tone="amber" /><StatCard label="Resolved" value={data.resolved} caption="Successfully completed" icon={<Check />} tone="green" /><StatCard label="Escalated" value={data.escalated} caption="Priority follow-up" icon={<ArrowUpRight />} tone="red" /></div>
      <div className="content-grid admin-grid"><section className="panel"><div className="panel-head"><div><div className="eyebrow">SERVICE MIX</div><h2>Requests by category</h2></div></div>{Object.keys(data.categories).length ? <div className="bar-list">{Object.entries(data.categories).map(([name, count]) => <div className="bar-row" key={name}><div><span>{name}</span><strong>{count}</strong></div><div className="bar-track"><span style={{ width: `${Math.max(4, count / Math.max(data.total, 1) * 100)}%` }} /></div></div>)}</div> : <EmptyState title="No requests yet" body="Category analytics will appear when requests are submitted." />}</section>
        <section className="panel"><div className="panel-head"><div><div className="eyebrow">TEAM CAPACITY</div><h2>Agent workload</h2></div><Link to="/agent" className="text-link">Open queue <ArrowRight size={14} /></Link></div>{data.agent_workload.length ? <div className="workload-list">{data.agent_workload.map(agent => <div className="workload-row" key={agent.agent_id}><span className="avatar">{agent.name.slice(0, 1)}</span><div><strong>{agent.name}</strong><small>Support agent</small></div><Pill>{agent.assigned} assigned</Pill></div>)}</div> : <EmptyState title="No agents added" body="Workload appears here when support agent accounts are provisioned." />}</section></div>
      <div className="admin-links"><Link to="/workflows"><Activity size={17} /> Workflow history <ArrowRight size={15} /></Link><Link to="/audit"><FileText size={17} /> Audit trail <ArrowRight size={15} /></Link><Link to="/settings"><Settings size={17} /> IBM integrations <ArrowRight size={15} /></Link></div>
    </>}</PageFrame>;
}

function WorkflowsPage() {
  const { data, error, loading, refresh } = useAsync(() => api<{ id: number; ticket_id: string; workflow_name: string; mode: string; status: string; message: string; created_at: string }[]>("/workflows"), []);
  return <PageFrame><SectionHeading eyebrow="AUTOMATION" title="Workflow history" action={<button className="button button-secondary" onClick={() => void refresh()}>Refresh history</button>} />
    <div className="integration-callout"><span className="callout-dot" /> Mock runs are local records, not IBM executions. Live runs are shown only after a successful configured endpoint response.</div>
    <section className="panel"><div className="panel-head"><div><div className="eyebrow">EXECUTION LOG</div><h2>Recent workflow runs</h2></div><span className="record-count">{data?.length ?? 0} runs</span></div>{error && <ErrorNotice>{error}</ErrorNotice>}
      {loading ? <Loading /> : data?.length ? <div className="table-scroll"><table><thead><tr><th>Workflow</th><th>Ticket</th><th>Mode</th><th>Result</th><th>Started</th></tr></thead><tbody>{data.map(run => <tr key={run.id}><td className="workflow-name">{run.workflow_name.replace(/_/g, " ")}</td><td><Link className="ticket-ref" to={`/requests/${run.ticket_id}`}>{run.ticket_id}</Link></td><td><Pill tone={run.mode === "live" ? "green" : "amber"}>{run.mode}</Pill></td><td><Pill tone={run.status === "failed" ? "red" : run.status === "started" ? "green" : "blue"}>{run.status}</Pill><small>{run.message}</small></td><td className="muted">{new Date(run.created_at).toLocaleString()}</td></tr>)}</tbody></table></div> : <EmptyState title="No workflow runs yet" body="A workflow record is created whenever a customer submits a request." />}
    </section></PageFrame>;
}

function AuditPage() {
  const { data, error, loading, refresh } = useAsync(() => api<{ id: number; actor_id: number | null; action: string; entity_type: string; entity_id: string; detail: string; created_at: string }[]>("/audit"), []);
  return <PageFrame><SectionHeading eyebrow="GOVERNANCE" title="Audit trail" action={<button className="button button-secondary" onClick={() => void refresh()}>Refresh log</button>} />
    <section className="panel"><div className="panel-head"><div><div className="eyebrow">RECENT ACTIVITY</div><h2>System events</h2></div><Pill>{data?.length ?? 0} events</Pill></div>{error && <ErrorNotice>{error}</ErrorNotice>}
      {loading ? <Loading /> : data?.length ? <div className="table-scroll"><table><thead><tr><th>Action</th><th>Actor</th><th>Record</th><th>Details</th><th>Time</th></tr></thead><tbody>{data.map(event => <tr key={event.id}><td><span className="audit-event"><span className="event-dot" />{event.action.replace(/\./g, " ")}</span></td><td>{event.actor_id ? `User ${event.actor_id}` : "System"}</td><td>{event.entity_type} · {event.entity_id}</td><td className="muted">{event.detail || "—"}</td><td className="muted">{new Date(event.created_at).toLocaleString()}</td></tr>)}</tbody></table></div> : <EmptyState title="No events recorded" body="Sign-ins, requests, assistant actions, and status changes appear here." />}
    </section></PageFrame>;
}

function SettingsPage() {
  const { data, error, loading, refresh } = useAsync(() => api<Record<string, { mode: string; configured: boolean; provider: string }>>("/integrations/status"), []);
  return <PageFrame><SectionHeading eyebrow="SYSTEM SETTINGS" title="Integrations" action={<button className="button button-secondary" onClick={() => void refresh()}>Refresh status</button>} />
    <div className="integration-banner"><div className="quick-icon blue-icon"><ShieldCheck size={20} /></div><div><strong>Credentials stay on the server.</strong><span>Configure secrets in the backend environment file. They are never exposed to this browser or returned by the status API.</span></div></div>
    {error && <ErrorNotice>{error}</ErrorNotice>}{loading ? <Loading /> : <div className="integration-grid">{Object.values(data ?? {}).map(item => <section className="panel integration-card" key={item.provider}><div className="integration-card-top"><span className="ibm-mark">IBM</span><Pill tone={item.mode === "live" ? "green" : "amber"}>{item.mode === "live" ? "Live connection configured" : "Local mock adapter"}</Pill></div><h2>{item.provider}</h2><p>{item.provider.includes("Assistant") ? "Conversation intent and responses from the configured Assistant v2 runtime, with a local sensitive-data guard." : "Service-request workflows sent to the exact tenant-specific execution URL configured by the operator."}</p><div className="integration-details"><span><span className={`status-dot ${item.configured ? "status-live" : ""}`} />{item.configured ? "Credentials and endpoint configured" : "Credentials not configured"}</span><span>{item.mode === "live" ? "Remote calls enabled" : "No remote calls are made"}</span></div></section>)}</div>}
    <section className="panel integration-doc"><div className="eyebrow">SETUP NOTES</div><h2>Turn on a verified IBM connection</h2><p>Set service credentials in the backend <code>.env</code>, restart the API, and confirm the status changes here. For Orchestrate, enter the complete workflow invocation URL supplied by your instance/API documentation; this app does not guess an endpoint path.</p><div className="doc-links"><a href="https://cloud.ibm.com/apidocs/assistant-v2" target="_blank" rel="noreferrer">Assistant v2 API docs <ArrowUpRight size={14} /></a><a href="https://www.ibm.com/docs/en/watsonx/watson-orchestrate/current?topic=api-getting-endpoint" target="_blank" rel="noreferrer">Orchestrate endpoint docs <ArrowUpRight size={14} /></a></div></section>
  </PageFrame>;
}

export default App;
