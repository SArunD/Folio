To visit the deployed version of this project, click: [Folio](https://ws-folio-westus.onrender.com)

https://github.com/user-attachments/assets/f67f94b3-7409-450f-84ec-b9a690b7ee1a

---

# Folio — Book Tracker

A modern, personal library manager and reading dashboard designed to replace bloated social book platforms. A single ASP.NET Core API + React SPA, deployed on Render, backed by Postgres on Neon.

## 1. Overview

- **Authentication**: Sign Up / Sign In with JWT access and refresh tokens stored in HttpOnly cookies. Cookies are attached to **all protected API endpoints** (not just the Auth endpoint). Token refresh occurs when the access token expires using the stored refresh cookie. CSRF protection is handled via `SameSite=Strict` cookie attribute and anti-forgery tokens on state-changing requests.
- **Catalog**: Browse books, discover via Google Books API, rate books.
- **Library**: Add / remove books, track status (`WantToRead`, `Reading`, `Completed`, `Dropped`).
- **Administration**: Manage users, inspect refresh tokens.

## 2. Tech Stack

### 2.1 Application

<table>
<thead>
<tr><th>Layer</th><th>Technology</th><th>Purpose</th></tr>
</thead>
<tbody>
<tr><td>Backend</td><td>ASP.NET Core .NET 11</td><td>Web API, JWT Auth, Rate Limiting, CSP</td></tr>
<tr><td>ORM / Database</td><td>Entity Framework Core + Npgsql</td><td>PostgreSQL Access, Migrations</td></tr>
<tr><td>Logging</td><td>Serilog</td><td>Structured JSON Logs To stdout</td></tr>
<tr><td>Frontend</td><td>React 19 + Vite + TanStack Router/Query</td><td>SPA, Routing, Server State</td></tr>
<tr><td>Styling</td><td>Tailwind CSS 4</td><td>Utility-first UI</td></tr>
<tr><td>Language</td><td>TypeScript 6</td><td>Type-safe Client Code</td></tr>
<tr><td>Package Manager</td><td>pnpm 12</td><td>Workspaces (<b>@sarund/api</b>, <b>@sarund/ui</b>)</td></tr>
<tr><td>Container</td><td>Docker</td><td>Multi-Stage Build</td></tr>
</tbody>
</table>

### 2.2 Infrastructure

<table>
<thead>
<tr><th>Service</th><th>Role</th><th>Region</th></tr>
</thead>
<tbody>
<tr><td>Neon</td><td>Managed PostgreSQL Database</td><td>us-east-2 (AWS)</td></tr>
<tr><td>Render</td><td>Docker Web Service Hosting The App</td><td>us-west-1 (AWS)</td></tr>
<tr><td>Google Cloud</td><td>Google Books API Key</td><td>—</td></tr>
</tbody>
</table>

### 2.3 Versions

<table>
<thead>
<tr><th>Tool</th><th>Version</th></tr>
</thead>
<tbody>
<tr><td>.NET</td><td>11</td></tr>
<tr><td>React</td><td>19</td></tr>
<tr><td>React DOM</td><td>19</td></tr>
<tr><td>Vite</td><td>8</td></tr>
<tr><td>TanStack Router</td><td>1</td></tr>
<tr><td>TanStack Query</td><td>5</td></tr>
<tr><td>TypeScript</td><td>6</td></tr>
<tr><td>Tailwind CSS</td><td>4</td></tr>
<tr><td>pnpm</td><td>12</td></tr>
<tr><td>Serilog</td><td>11</td></tr>
<tr><td>Entity Framework Core</td><td>11</td></tr>
<tr><td>Npgsql</td><td>11</td></tr>
</tbody>
</table>
<p style="font-size:0.8em; margin-top:8px;">Exact patch versions are kept in <code>package.json</code> and <code>Folio.Server.csproj</code> — the source of truth for dependency versions.</p>

## 3. Architecture Diagrams

### Fig 1: Logical Data Flow

```mermaid
flowchart LR
    Client["Client<br/>(Browser)"]
    subgraph Render["Render — us-west-1 (AWS)"]
        API["API Container<br/>ASP.NET Core :8080"]
    end
    subgraph Neon["Neon — us-east-2 (AWS)"]
        PG[("PostgreSQL<br/>Managed Instance")]
    end
    GCP["Google Books API<br/>Metadata Lookup"]
    Client -->|HTTPS / JWT| API
    API -->|Npgsql / TLS| PG
    API -->|REST / API Key| GCP
```

**Fig 1: Logical Data Flow** — The browser communicates with the Render-hosted API over HTTPS with JWT cookies. The API reads/writes PostgreSQL on Neon and queries Google Books API for metadata.

### Fig 2: Deploy Pipeline & Data Plane

```mermaid
flowchart TD
    subgraph Deploy["Render Deploy Pipeline — us-west-1 (AWS)"]
        GH["Git Push"]
        BUILD["Docker Build<br/>Multi-Stage Dockerfile"]
        PUSH["Image → Registry"]
        RUN["Container Start<br/>dotnet Folio.Server.dll"]
    end
    subgraph Data["Data Plane — Neon us-east-2 (AWS)"]
        CONN["App ↔ PostgreSQL TLS"]
    end
    GH --> BUILD --> PUSH --> RUN
    RUN --> CONN
```

**Fig 2: Deploy Pipeline & Data Plane** — A push triggers Render's Docker build. The running container opens a TLS connection to Neon PostgreSQL.

### Fig 3: Security & Auth Flow

```mermaid
flowchart LR
    User["User"]
    Cookie["HttpOnly JWT Cookie"]
    Auth["Auth Endpoint"]
    DB["Neon PostgreSQL"]
    Rate["Rate Limiter<br/>120 req/min per IP globally<br/>10 req/min per IP for auth"]
    Headers["CSP / HSTS Headers"]
    Protected["Protected API Endpoints"]
    User -->|Sign In / Sign Up| Auth
    Auth -->|Validate & Issue Tokens| DB
    Auth -->|Set Cookie| Cookie
    Auth -->|Enforce| Rate
    Auth -->|Apply| Headers
    Cookie -->|Attach to all API requests| Protected
    Protected -->|401 Expired → Refresh| Auth
    Auth -->|Refresh Access Token| Cookie
```

**Fig 3: Security & Auth Flow** — Users authenticate via JWT stored in HttpOnly cookies. Cookies are automatically attached to **every request** to protected API endpoints (not just the Auth endpoint). The access token expires and is refreshed using the stored refresh cookie via the `/auth/refresh` endpoint. CSRF protection is enforced via `SameSite=Strict` cookie attribute and anti-forgery tokens on state-changing requests. Every request passes through rate limiting and security headers before reaching controllers, which validate tokens against Neon PostgreSQL.

## 4. Features

1. **Auth** — Sign up, sign in, JWT access + refresh tokens (HttpOnly cookies), role-based claim stripping.
2. **Catalog** — Browse, discover/search via Google Books API, rate books.
3. **My Library** — Add/remove books, track status (`WantToRead`, `Reading`, `Completed`, `Dropped`).
4. **Administration** — Manage users, inspect refresh tokens.
5. **Security** — CSP headers, global rate limiting (1-minute window / 120 req/min per IP globally, 10 req/min per IP for auth), HSTS in production, data-protection key isolation.

## 5. Design Rationale

1. **.NET 11 + React** — Single repo, full-stack TypeScript experience; backend serves both the API and built frontend static files from `wwwroot`.
2. **PostgreSQL on Neon** — Managed serverless database, no ops or patching; us-east-2 chosen near primary user base.
3. **Render (Docker)** — Zero-config container deploys from GitHub; us-west-1 keeps compute plane independent from data plane.
4. **JWT in Cookies + Rate Limiting** — Stateless auth scaled behind a container; defenses against scraping and abuse.
5. **Single Dockerfile Multi-Stage** — Client assets compile into backend `wwwroot`; healthcheck at `/health`.

## 6. Local Development

Open VSCode and run the **`dev:all`** task (**Terminal: Run Task… → `dev:all`**). This starts both dev servers in parallel (Client on `localhost:5000`, Server on `localhost:5001`).

**CLI Setup**

- **Install dependencies**: `pnpm install`
- **Run migrations**: `dotnet ef database update`
- **Start the backend**: `dotnet run` (runs on `localhost:5001`)
- **Start the frontend**: `pnpm dev` (runs on `localhost:5000`)

**Required Configuration** (User Secrets / Environment Variables within `Folio.Server`):

- `ConnectionStrings:Default` → Neon PostgreSQL connection string
- `Jwt:SecretKey` → ≥32-byte base64 string (e.g., 44 chars)
- `GCP:BooksAPIKey` → Google Books metadata key

## 7. Deployment

Push to `main` → Render builds the Dockerfile and deploys to `ws-folio-westus.onrender.com` (us-west-1).

**Monitoring** — Render logs (deploy / runtime), Neon logs (database). Health endpoint: `GET /health`.

## 8. Project Layout

```
Folio/
├── Folio.Server/                   # ASP.NET Core API (.NET 11)
│   ├── Controllers/                # Auth, Books, Users, RefreshTokens, UserBooks
│   ├── Data/                       # AppDbContext + Entity Configuration
│   ├── DTOs/                       # Data Transfer Objects
│   ├── Extensions/                 # DI, Exception Handling, Auth Helpers
│   ├── Migrations/                 # EF Core Migration History
│   ├── Models/                     # Book, User, UserBook, RefreshToken
│   ├── Options/                    # JwtOptions, etc.
│   ├── Properties/                 # launchSettings.json
│   ├── Services/                   # Business Logic + Interfaces
│   │   └── Interfaces/             # IBookService, IUserService, etc.
│   ├── wwwroot/                    # Built Client Static Assets (CSS, JS, Images)
│   │   └── assets/                 # Vite-built Chunks
│   ├── Program.cs                  # Pipeline: Auth, Rate Limiting, CSP, Health
│   ├── GlobalUsing.cs              # Global Usings
│   └── Directory.build.props       # Shared MSBuild Properties
├── Folio.Client/                   # React + Vite + Tailwind (pnpm workspace)
│   ├── public/                     # Static Public Assets
│   ├── src/                        # Application Source
│   │   ├── components/             # Shared Components (Header, Footer, etc.)
│   │   ├── lib/                    # API Clients, Auth, Guards, Utils
│   │   ├── routes/                 # TanStack Router Routes
│   │   │   ├── admin/              # Admin Routes (Users, Refresh Tokens)
│   │   │   └── discover/           # Discover Routes (Books Catalog)
│   │   ├── App.css                 # Global Styles
│   │   ├── main.tsx                # Entry Point
│   │   └── routeTree.gen.ts        # Generated Route Tree
│   ├── packages/                   # Internal Workspace Packages
│   │   ├── api/                    # @sarund/api — TanStack Query Hooks
│   │   │   └── src/lib/            # API Client, Query Helpers, Storage
│   │   └── ui/                     # @sarund/ui — Shared UI Components
│   │       └── src/
│   │           ├── components/     # Button, Input, Card, Modal, etc.
│   │           ├── containers/     # DataGrid, Chart, Form, Modal
│   │           ├── hooks/          # useTheme, etc.
│   │           ├── lib/            # cn, field helpers
│   │           └── providers/      # ThemeProvider
│   ├── package.json                # Root Package (Workspaces)
│   ├── pnpm-workspace.yaml         # pnpm Workspace Config
│   ├── pnpm-lock.yaml              # Lockfile
│   ├── vite.config.ts              # Vite Config (includes Tailwind 4)
│   ├── tsconfig.json               # TypeScript Config
│   └── eslint.config.js            # ESLint Config
├── .vscode/
│   ├── tasks.json                  # Dev Tasks (Client, Server, dev:all)
│   ├── settings.json               # Workspace Settings
│   └── extensions.json             # Recommended Extensions
├── .working/                       # Working Files (Ignored)
├── Dockerfile                      # Multi-Stage Docker Build
├── .dockerignore                   # Docker Ignore Rules
├── Folio.slnx                      # Solution File
├── LICENSE                         # MIT License
└── README.md                       # This File
```
