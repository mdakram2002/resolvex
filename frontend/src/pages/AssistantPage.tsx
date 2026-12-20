import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Bot, Send, ShieldCheck } from "lucide-react";
import { api } from "../api";
import { ErrorNotice, PageFrame, Pill, SectionHeading } from "../components/ui";

type ChatMessage = { role: "user" | "assistant"; text: string };

export default function AssistantPage() {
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
