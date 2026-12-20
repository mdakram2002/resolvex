import { useState } from "react";
import type { ReactNode } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import {
  Activity, ArrowRight, Bot, BriefcaseBusiness, Clock3, CircleHelp, FileText, Headphones,
  LayoutDashboard, LogOut, Menu, Plus, Settings, Ticket as TicketIcon,
} from "lucide-react";
import { clearSession, getToken } from "../api";
import type { Role } from "../api";
import { useAuth } from "../auth/AuthContext";
import LandingPage from "../pages/LandingPage";

const roleLabel: Record<Role, string> = {
  customer: "Personal banking",
  agent: "Support workspace",
  administrator: "Administrator",
};

export function ProtectedLayout() {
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

export function GuestWriteGuard({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return user?.is_guest ? <Navigate to="/requests" replace /> : children;
}
