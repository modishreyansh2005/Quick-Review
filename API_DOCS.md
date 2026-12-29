# Quick Review — REST API Documentation

Base URL (local): `http://localhost:8080`
Interactive OpenAPI / Swagger UI: `http://localhost:8080/swagger-ui.html`

> **Tenant isolation rule:** Protected endpoints require `Authorization: Bearer <JWT>`. The backend **never trusts** a `tenantId` sent by the client — it always derives `tenantId` from the authenticated user's `tenant_members` record in the database.

---

## Health

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/health` | Public | Server status and active AI provider mode (`OPENAI` or `MOCK_FALLBACK`). |

## Authentication

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/auth/register` | Public | Register user, create isolated tenant workspace, return JWT. |
| `POST` | `/api/auth/login` | Public | Authenticate with email/password and return JWT + onboarding status. |
| `GET` | `/api/auth/me` | Bearer | Current authenticated user profile and tenant info. |
| `PUT` | `/api/auth/profile` | Bearer | Update user full name. |
| `POST` | `/api/auth/change-password` | Bearer | Change account password (verifies current password). |

## Businesses, Onboarding, Services & Languages

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/businesses` | Bearer | List businesses belonging to the authenticated tenant. |
| `POST` | `/api/businesses/onboarding` | Bearer | Complete onboarding (business details, languages, initial services). |
| `POST` | `/api/businesses` | Bearer | Create an additional branch/business. |
| `GET` | `/api/businesses/{businessId}` | Bearer | Get single business (tenant-isolated). |
| `PUT` | `/api/businesses/{businessId}` | Bearer | Update business profile & Google Review URL. |
| `GET` | `/api/businesses/{businessId}/services` | Bearer | List services for a business. |
| `POST` | `/api/businesses/{businessId}/services` | Bearer | Create a service. |
| `PUT` | `/api/businesses/{businessId}/services/{serviceId}` | Bearer | Update a service. |
| `PATCH` | `/api/businesses/{businessId}/services/{serviceId}/toggle` | Bearer | Enable/disable a service (`{ "enabled": true }`). |
| `DELETE` | `/api/businesses/{businessId}/services/{serviceId}` | Bearer | Delete a service. |
| `GET` | `/api/businesses/{businessId}/languages` | Bearer | List supported languages (`en`, `hi`, `gu`) and business toggle state. |
| `PUT` | `/api/businesses/{businessId}/languages/{languageCode}` | Bearer | Enable/disable or set default language. |

## QR Codes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/qr-codes?businessId=` | Bearer | List QR codes for tenant/business. |
| `POST` | `/api/qr-codes` | Bearer | Generate a new unique dynamic QR code. |
| `PUT` | `/api/qr-codes/{qrId}` | Bearer | Edit QR code metadata. |
| `PATCH` | `/api/qr-codes/{qrId}/toggle` | Bearer | Enable or pause a QR code. |
| `DELETE` | `/api/qr-codes/{qrId}` | Bearer | Delete a QR code. |

## Analytics

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/analytics/businesses/{businessId}?days=14` | Bearer | Summary metrics, daily chart series, language & funnel breakdowns, QR performance, recent event log. |

*Note: `googleReviewClicks` records when customers open the configured Google Review URL; it does not represent confirmed published Google reviews.*

## Public Customer QR Experience (`/api/public/qr/{code}`)

No authentication required. Respects QR enabled/disabled state.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/public/qr/{code}` | Fetch business metadata, enabled languages, enabled services, and Google Review URL. |
| `POST` | `/api/public/qr/{code}/scan` | Record QR scan & create/touch unique customer session. |
| `POST` | `/api/public/qr/{code}/drafts` | Persist customer feedback and return 3 honest drafts (`natural`, `professional`, `short`). |
| `POST` | `/api/public/qr/{code}/selection` | Save customer's chosen tone, edited review text, and optional independent rating (1–5). |
| `POST` | `/api/public/qr/{code}/copy` | Record review copy event. |
| `POST` | `/api/public/qr/{code}/click` | Record Google Review destination click and return destination URL. |
