import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Activity, ArrowRight, Check, ShieldCheck, Sparkles } from "lucide-react";
import { api, storeSession } from "../api";
import type { User } from "../api";
import { useAuth } from "../auth/AuthContext";
import { ErrorNotice, Pill } from "../components/ui";

export default function LoginPage({ initialRegister = false }: { initialRegister?: boolean }) {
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
