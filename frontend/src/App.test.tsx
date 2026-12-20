import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BrowserRouter, MemoryRouter } from "react-router-dom";
import App from "./App";

describe("ResolveX authentication gate", () => {
  it("sends an unauthenticated visitor to sign in", () => {
    localStorage.clear();
    render(<MemoryRouter initialEntries={["/login"]}><App /></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
  });

  it("opens account creation from the public signup route", () => {
    localStorage.clear();
    render(<MemoryRouter initialEntries={["/signup"]}><App /></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "Create your account" })).toBeInTheDocument();
    expect(screen.getByLabelText("Full name")).toBeRequired();
  });

  it("shows a public product landing page at the root", () => {
    localStorage.clear();
    render(<BrowserRouter><App /></BrowserRouter>);

    expect(screen.getByRole("heading", { name: /Banking requests, moving forward/ })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Sign in" }).every(link => link.getAttribute("href") === "/login")).toBe(true);
    expect(screen.getAllByRole("link", { name: "Create account" }).every(link => link.getAttribute("href") === "/signup")).toBe(true);
    expect(screen.getByRole("button", { name: /Explore the demo/ })).toBeInTheDocument();
  });

  it("opens a read-only guest tour without showing customer write actions", async () => {
    localStorage.clear();
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const path = String(input);
      const body = path.endsWith("/auth/guest")
        ? {
            access_token: "guest-token",
            user: { id: 8, name: "ResolveX Guest", email: "guest@demo.resolvex", role: "customer", is_guest: true },
          }
        : [];
      return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<MemoryRouter initialEntries={["/login"]}><App /></MemoryRouter>);

    fireEvent.click(screen.getByRole("button", { name: /Explore as a guest/ }));

    expect(await screen.findByText("You're exploring the ResolveX guest demo.")).toBeInTheDocument();
    expect(screen.getByText("Guest demo · read only")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /New request/ })).not.toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/requests"),
      expect.objectContaining({ headers: expect.any(Headers) }),
    ));
    vi.unstubAllGlobals();
  });
});
