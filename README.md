# Quick Review — Multilingual QR Feedback & Google Business Profile Review MVP

A full-stack, responsive **Warm Light SaaS MVP** that helps local businesses collect genuine, multilingual customer feedback (**English**, **हिन्दी**, **ગુજરાતી**) via dynamic QR codes, rewrite customer words into 3 honest editable drafts (**Natural**, **Professional**, **Short**), and route every customer equally to the business's **Google Business Profile** review page.

---

## Demo Credentials

| Field | Value |
|-------|-------|
| **Email** | `demo@quickreview.app` |
| **Password** | `DemoUser@2026` |
| **Sample Business** | Saffron & Bean Café (Ahmedabad, India) |
| **Sample QR URL** | `http://localhost:5173/r/QRCAFE01` |

---

## Architecture

- **`backend/`** — Spring Boot 3.2 (Java 17) REST API with clean layered architecture:
  - `controller/`, `service/`, `repository/`, `entity/`, `dto/`, `security/`, `config/`, `exception/`
  - **Flyway migrations**: `V1__init_schema.sql` (12+ normalized UUID tables) & `V2__seed_languages.sql`
  - Strict **`tenant_id` isolation** derived from signed JWT + `tenant_members` DB lookup (client-submitted tenant IDs are never trusted)
  - **OpenAI API** integration with graceful **honest multilingual mock fallback** when `OPENAI_API_KEY` is not set
  - **Swagger UI** at `http://localhost:8080/swagger-ui.html`
  - Runs immediately with embedded H2 in **PostgreSQL compatibility mode** (`dev` profile) OR directly against **PostgreSQL / Supabase PostgreSQL** (`postgres` profile)
- **`frontend/`** — React 18 + Vite + Tailwind CSS + React Router v6 + Lucide React + Recharts + `qrcode`
  - Warm Light Google Business Profile aesthetic (soft warm canvas `#F4F3EF`, floating left icon rail, rounded white cards, dark charcoal active pills & toggles, yellow/blue/green/orange Google-aligned accents)
  - Optional `@supabase/supabase-js` client helper wired for `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`

---

## Running Locally

### 1. Start the Backend (Spring Boot)

```powershell
cd backend
mvn spring-boot:run
```

Runs at **`http://localhost:8080`** (persists data to `./backend/data/quickreview.mv.db`).
- Health check: `http://localhost:8080/api/health`
- Swagger API Docs: `http://localhost:8080/swagger-ui.html`

### 2. Start the Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Runs at **`http://localhost:5173`** (automatically proxies `/api/*` to `http://localhost:8080`).

### 3. Switching to PostgreSQL / Supabase PostgreSQL

Set environment variables (see `.env.example`):

```powershell
$env:SPRING_PROFILES_ACTIVE="postgres"
$env:DB_URL="jdbc:postgresql://<host>:5432/postgres?sslmode=require"
$env:DB_USERNAME="postgres"
$env:DB_PASSWORD="<your-password>"
$env:OPENAI_API_KEY="<optional-openai-key>"
mvn spring-boot:run
```

Flyway will automatically apply `V1__init_schema.sql` and `V2__seed_languages.sql` to PostgreSQL/Supabase.

---

## Ethical Google Business Profile Compliance

- **No preselected ratings** — customer star selection always starts empty (`0`).
- **No sentiment gating** — every customer gets identical access to copy their review and open the business's Google Review URL regardless of rating.
- **No fabricated experiences** — both the OpenAI prompt and the local multilingual fallback preserve strictly what the customer wrote.
- **Accurate analytics labeling** — destination clicks are explicitly labeled as link opens, not confirmed published Google reviews.

---

## Running Automated Tests & Build

```powershell
# Backend integration tests (auth, Flyway, tenant isolation, QR, Gujarati AI drafts)
cd backend
mvn test

# Frontend production build
cd frontend
npm run build
```
