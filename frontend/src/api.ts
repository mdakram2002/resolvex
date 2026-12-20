export type Role = "customer" | "agent" | "administrator";
export type RequestStatus = "Open" | "In Progress" | "Pending Customer" | "Escalated" | "Resolved";
export type Priority = "Low" | "Normal" | "High" | "Urgent";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  is_guest: boolean;
}

export interface Ticket {
  id: number;
  ticket_id: string;
  customer_id: number;
  customer_name: string;
  customer_email: string;
  category: string;
  description: string;
  priority: Priority;
  status: RequestStatus;
  assigned_agent_id: number | null;
  assigned_agent_name: string | null;
  resolution_notes: string | null;
  workflow_mode: "live" | "mock";
  workflow_status: string;
  created_at: string;
  updated_at: string;
}

const DEFAULT_API_BASE = import.meta.env.DEV
  ? "http://localhost:8000/api/v1"
  : "https://resolvex-xxff.onrender.com/api/v1";
const API_BASE = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE).replace(/\/+$/, "");
const TOKEN_KEY = "resolvex_token";
const USER_KEY = "resolvex_user";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
export function getStoredUser(): User | null {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? (JSON.parse(raw) as User) : null;
}
export function storeSession(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}
export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { detail?: string };
    if (response.status === 401) clearSession();
    throw new Error(body.detail ?? `Request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const statusTone = (status: RequestStatus) =>
  ({ Open: "blue", "In Progress": "violet", "Pending Customer": "amber", Escalated: "red", Resolved: "green" })[status];
