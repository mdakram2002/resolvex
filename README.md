# ResolveX | Banking Automation

ResolveX is a portfolio demonstration of a banking service-request workflow: customers submit a mock request, the API validates and records it, a workflow adapter records whether it used a local mock or a configured IBM endpoint, and support staff can triage and resolve the request. The React workspace includes customer, support, and administrator views.

> **Safety and scope:** This is not a bank, and it does not connect to customer accounts, card networks, or payment systems. Use fictitious data only. It cannot block a card, move money, authenticate a real customer, or update a real KYC profile.

## What works today

- Email/password registration and login, Argon2 password hashing, signed JWTs, and customer/agent/administrator authorization.
- One-click guest demo access with fictional, preloaded sample requests; guest sessions are read only and cannot create or update tickets.
- Public product landing page at `/` with direct demo, sign-in, and registration entry points.
- Customer ticket creation and private request history; agent queue, status/priority/assignment and resolution notes; administrator analytics, audit log, and agent provisioning.
- Six request categories, priority/status tracking, workflow execution history, and persisted audit events.
- A local rules-based assistant that classifies common request intents and applies a sensitive-input guard. It is labelled **Local demo** and is not a generative model.
- IBM watsonx Assistant v2 session/message calls when its service URL, assistant ID, and API key are configured.
- An Orchestrate HTTP adapter that sends a ticket to the **exact tenant-specific execution URL configured by the operator**. It does not guess an API route. The record distinguishes `mock`, accepted live calls (`started`), and failed calls (`failed`).
- PostgreSQL, SQLAlchemy, Alembic initial schema, Docker Compose, backend tests, frontend smoke test, and GitHub Actions checks.

The application starts with local mock adapters. A workflow entry labelled `mock` means no IBM call occurred. A live Assistant badge appears only when all Assistant credentials are configured. Orchestrate is reported live only when its endpoint and credential are both configured, and the per-ticket call result is shown separately.

## Architecture

```text
React + TypeScript + Tailwind
        │ REST /api/v1 + JWT
        ▼
FastAPI ── SQLAlchemy ── PostgreSQL
   ├── auth / RBAC / request validation
   ├── assistant service ── local safe rules | IBM watsonx Assistant v2
   ├── workflow service ── local mock | configured watsonx Orchestrate URL
   └── audit / analytics / workflow history
```

### Main database tables

| Table | Purpose |
|---|---|
| `users` | Credentials hash, display name, email, and role |
| `service_requests` | Ticket, customer, category, priority, status, assignee, notes, workflow mode/result, timestamps |
| `workflow_executions` | Per-ticket workflow, mode, result, response summary, and timestamp |
| `audit_logs` | Actor, action, entity, non-sensitive event detail, timestamp |

`backend/migrations/versions/0001_initial.py` is the Alembic initial schema. The API also creates missing tables on startup for convenient local development.

## Local setup

Requirements: Python 3.11+, Node.js 20+, and PostgreSQL 15+ (or use Compose).

1. Copy `.env.example` to `.env`. Set a long random `JWT_SECRET` and a private bootstrap administrator password. Keep `.env` out of source control.
2. Set `DATABASE_URL` to your PostgreSQL URL. For a quick local backend-only run, the default SQLite URL is supported.
3. Backend:

   ```powershell
   cd backend
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   alembic upgrade head
   uvicorn app.main:app --reload
   ```

4. Frontend, in another terminal:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

5. Open `http://localhost:5173` for the public product home page. Visitors can choose **Explore the demo**, **Sign in**, or **Create account**. The demo opens the customer dashboard with fictional sample requests and assistant access; guest sessions are read only. To submit requests, create a customer account. The bootstrap administrator can sign in using `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD`; an administrator provisions agent accounts through `POST /api/v1/agents`.
6. API documentation is at `http://localhost:8000/docs`; health check is `http://localhost:8000/health`.

In local development the frontend defaults to `http://localhost:8000/api/v1`; production builds default to the configured Render API. Override either at build time with `VITE_API_BASE_URL`.

## Vercel and Render deployment

The production frontend is hosted at `https://resolvex-banking.vercel.app` and uses `https://resolvex-xxff.onrender.com/api/v1` for the API.

1. In the Render API service, set `CORS_ORIGINS` to `https://resolvex-banking.vercel.app` (add any custom frontend domains as comma-separated origins) and ensure the service has its production database URL and a unique `JWT_SECRET`.
2. In Vercel, set the Production environment variable `VITE_API_BASE_URL` to `https://resolvex-xxff.onrender.com/api/v1`. This value is embedded during the frontend build, so redeploy after changing it.
3. Check `https://resolvex-xxff.onrender.com/health` returns `{"status":"ok","service":"resolvex-api"}`, then use **Explore the demo** on the deployed frontend.

The frontend has a production API fallback for this Render host when `VITE_API_BASE_URL` is unset. The explicit Vercel setting is still recommended so the deployment target is visible in project configuration. A Render `503` indicates the API service itself is unavailable; frontend URL or CORS changes cannot repair a stopped or failed backend deployment.

## Docker Compose

Create `.env` from `.env.example`, set `JWT_SECRET` and a bootstrap password, then run:

```powershell
docker compose up --build
```

Open the frontend at `http://localhost:8080` and API docs at `http://localhost:8000/docs`. PostgreSQL data is stored in the `resolvex_pgdata` named volume. For non-local deployments, replace the example database password and use a secret manager; do not expose development credentials.

## IBM integrations

No IBM credentials were supplied for this project, so no live IBM calls have been verified. Empty IBM settings select explicit local behavior instead of success-shaped fake responses.

### watsonx Assistant

The live adapter uses the documented Assistant v2 runtime endpoints:

- `POST {IBM_ASSISTANT_URL}/v2/assistants/{IBM_ASSISTANT_ID}/sessions?version=...`
- `POST {IBM_ASSISTANT_URL}/v2/assistants/{IBM_ASSISTANT_ID}/sessions/{session_id}/message?version=...`

It authenticates using the IBM `apikey` HTTP Basic username. Configure the instance URL, assistant ID, API key, and supported API version from your service credentials. This runtime API requires a supported paid plan. The API returns a session ID for follow-up messages; the browser retains it only for that current page session.

Official docs: [watsonx Assistant v2 API](https://cloud.ibm.com/apidocs/assistant-v2), [endpoint and authentication overview](https://cloud.ibm.com/docs/apis/assistant-v2).

The API applies a local sensitive-input guard before forwarding assistant text to IBM. It does not include customer records, ticket descriptions, or credentials in assistant context. Do not send sensitive information; the demo is not approved for real customer data.

### watsonx Orchestrate

Orchestrate tenant endpoints and workflow invocation APIs depend on the offering and tenant configuration. Set `IBM_ORCHESTRATE_WORKFLOW_URL` to the **full workflow execution URL produced by your tenant's current API documentation / generated invocation example**. Set its API key and, if required by the configured API, `IBM_ORCHESTRATE_AUTH_SCHEME`. The adapter POSTs a validated ticket payload using a stable `Idempotency-Key` ticket header, bounded timeout, and visible success/failure logging.

The app intentionally does not construct an unverified endpoint path or assume that a generic Orchestrate service URL is itself a workflow invocation API. A failed/timeout call is recorded as failed; it is not silently retried because a timeout may happen after a workflow has already started. This avoids duplicate, non-idempotent workflow execution.

Official docs: [Getting the watsonx Orchestrate API endpoint](https://www.ibm.com/docs/en/watsonx/watson-orchestrate/current?topic=api-getting-endpoint), [IBM API documentation catalog](https://www.ibm.com/docs/en/watsonx/watson-orchestrate/current?topic=api).

After configuration, check **Integrations** in an agent/admin account. The settings page never returns credentials. A request history `mock` run is not an IBM run; a `live / started` run means the configured endpoint returned a successful HTTP response, not that a downstream banking action completed.

## Environment variables

| Variable | Purpose |
|---|---|
| `ENVIRONMENT` | Deployment mode |
| `DATABASE_URL` | SQLAlchemy PostgreSQL or local SQLite URL |
| `JWT_SECRET` | Signing secret; replace the development value |
| `ACCESS_TOKEN_MINUTES` | JWT lifetime |
| `CORS_ORIGINS` | Comma-separated allowed browser origins |
| `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` | Create the first admin if absent |
| `IBM_ASSISTANT_URL`, `IBM_ASSISTANT_ID`, `IBM_ASSISTANT_API_KEY`, `IBM_ASSISTANT_VERSION` | watsonx Assistant runtime configuration |
| `IBM_ORCHESTRATE_WORKFLOW_URL`, `IBM_ORCHESTRATE_API_KEY`, `IBM_ORCHESTRATE_AUTH_SCHEME` | Tenant-specific workflow invocation configuration |
| `IBM_REQUEST_TIMEOUT_SECONDS` | IBM request timeout |

## API outline

All application endpoints are under `/api/v1`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register`, `/auth/login` | Public | Customer registration and login |
| POST | `/auth/guest` | Public | Start a read-only guest tour with fictional sample tickets |
| GET | `/auth/me` | Authenticated | Current user |
| POST | `/requests` | Customer | Validate/create request and start adapter |
| GET | `/requests`, `/requests/{ticket_id}` | Authenticated | Own tickets, or agent/admin queue |
| PATCH | `/requests/{ticket_id}` | Agent/admin | Update status, priority, assignment, resolution notes |
| POST | `/assistant/message` | Authenticated | General assistant answer and suggested category |
| GET | `/analytics` | Admin | Database-backed service metrics |
| GET | `/agents`, POST `/agents` | Agent/admin list; admin create | Support account provisioning |
| GET | `/workflows`, `/integrations/status` | Agent/admin | Workflow history and safe integration status |
| GET | `/audit` | Admin | Recent audit log |

Interactive OpenAPI docs (`/docs`) contain request and response schemas.

## Tests

Run backend mock-service/API tests: `pytest backend/tests`. The tests use isolated SQLite and patch-free local adapters; they do not call IBM. Run frontend smoke tests: `cd frontend; npm test`. Run TypeScript and production build checks: `cd frontend; npm run build`. Live IBM integration tests are not included because no IBM tenant/credentials were available; configure a non-production tenant before writing or running those contract tests.

## Deployment and known limitations

- Docker Compose is a local demonstration setup, not a hardened production deployment. Add TLS, secret management, backups, monitoring, rate limits, email verification, refresh-token/logout revocation, and operational alerting before deployment.
- The default development JWT secret must be replaced. `localStorage` token storage is used for portfolio simplicity; a production browser app should evaluate secure, HttpOnly cookie/session handling.
- There is no notification delivery or bank-core integration. Status updates are visible when the page refreshes.
- Customer/agent identity verification and account recovery are not implemented. Registration always creates a customer; only an administrator can provision support agents.
- Assistant local mode is deterministic routing guidance, not an LLM. Live Assistant behavior depends on your configured assistant's dialog and tenant plan.
- Orchestrate live mode reports HTTP acceptance only; workflow-specific payload mapping and completion callbacks must be aligned with the actual tenant's published workflow API.
- The repository includes no fabricated screenshots or live-service claims. Capture screenshots after running with your own demo accounts and local/mock data.
