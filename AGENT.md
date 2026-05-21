# AGENT.md - FoodSystem

> AI operating manual for this repository. Read this file before changing code, docs, or workflow files.

---

## 1. Project Snapshot

| Field | Value |
|---|---|
| Product | Fried chicken online ordering web app |
| Scope | Demo MVP for one store |
| Backend | ASP.NET Core Web API on .NET 8 LTS |
| ORM/DB | Entity Framework Core Database First + SQL Server |
| Frontend | React + Vite + TypeScript SPA |
| Styling | Tailwind CSS, adapted from `DESIGN.md` |
| Auth | JWT + BCrypt, roles `USER` and `ADMIN` |
| Payment | VietQR QR transfer, MVP phase 1 uses admin/manual confirmation |
| API Docs | Swagger/OpenAPI |

Authoritative docs:

- `Docs/TECHSTACK.md` - final technology decisions and setup checklist.
- `Docs/tong-quan-he-thong-ban-ga-ran-cho-technical-architecture.md` - system architecture, modules, APIs, entities.
- `Docs/nghiep-vu-chi-tiet-he-thong-ban-ga-ran.md` - business rules and order/payment/rating constraints.
- `DESIGN.md` - visual reference adapted into a fried chicken red/orange/yellow retail UI.

If these documents conflict, follow this order: `TECHSTACK.md` for technology, business detail doc for rules, architecture overview for module/API shape.

---

## 2. Target Directory Map

This repo may start as a planning/documentation repo. When implementing, use this simple MVP structure:

```text
FoodSystem/
|-- Docs/
|-- DESIGN.md
|-- FriedChicken.Api/
|   |-- Controllers/
|   |-- Data/
|   |   `-- FriedChickenDbContext.cs
|   |-- Models/              # EF Core database-first scaffolded entities
|   |-- DTOs/
|   |   |-- Auth/
|   |   |-- Menu/
|   |   |-- Cart/
|   |   |-- Orders/
|   |   |-- Payments/
|   |   |-- Ratings/
|   |   `-- Admin/
|   |-- Services/
|   |-- Helpers/
|   |-- Middleware/
|   |-- appsettings.json
|   |-- appsettings.Development.json
|   `-- Program.cs
|-- fried-chicken-web/
|   |-- src/
|   |   |-- api/
|   |   |-- components/
|   |   |-- pages/
|   |   |-- layouts/
|   |   |-- hooks/
|   |   |-- types/
|   |   |-- utils/
|   |   |-- App.tsx
|   |   `-- main.tsx
|   |-- .env
|   `-- package.json
`-- .agent/
    |-- rules/
    |-- skills/
    `-- workflows/
```

Do not introduce Clean Architecture with many backend projects for the MVP unless the user explicitly asks. Keep the Web API layered but simple: Controllers -> DTOs -> Services -> EF Core DbContext/Models.

---

## 3. Business Rules That Must Not Drift

- No guest checkout. A user must be logged in and `ACTIVE` to order.
- Roles are only `USER` and `ADMIN`; admin accounts are pre-created.
- Product is not directly purchased. Users buy `ProductVariant` or `Combo`.
- Combo has a manual price and no variants.
- Cart and checkout totals must be recalculated by backend. Never trust frontend totals, item prices, voucher discounts, or shipping fee.
- Voucher discount applies to subtotal only, not shipping fee.
- `OrderItem` must snapshot price at order time.
- Transactional records should not be hard deleted after use. Use status flags or soft delete.
- Order statuses: `PENDING_PAYMENT`, `PENDING_CONFIRMATION`, `PREPARING`, `COMPLETED`, `CANCELLED`.
- Payment statuses: `PENDING`, `PAID`, `FAILED`, `REFUND_PENDING`, `REFUNDED`.
- Revenue reports count only `OrderStatus = COMPLETED` and `PaymentStatus = PAID`.
- Ratings are allowed only after completed, paid orders and only for purchased items.

Payment MVP rule:

- Use VietQR QR transfer first.
- Checkout creates `Order = PENDING_PAYMENT` and `Payment = PENDING`.
- Admin confirms payment manually, then backend sets `Payment = PAID` and `Order = PENDING_CONFIRMATION`.
- Webhook/polling automation is phase 2, not required for MVP phase 1.

---

## 4. Approved Stack And Dependencies

Backend packages:

```bash
dotnet add package Microsoft.EntityFrameworkCore.SqlServer
dotnet add package Microsoft.EntityFrameworkCore.Design
dotnet add package Microsoft.EntityFrameworkCore.Tools
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer
dotnet add package BCrypt.Net-Next
dotnet add package Swashbuckle.AspNetCore
```

Frontend packages:

```bash
npm install react-router-dom axios @tanstack/react-query react-hook-form zod @hookform/resolvers qrcode.react sonner lucide-react
npm install -D tailwindcss @tailwindcss/vite
```

Do not add Redis, queues, microservices, ASP.NET Identity, OAuth/social login, COD, inventory, multi-branch logic, realtime shipper tracking, or full payment automation unless the user explicitly expands MVP scope.

---

## 5. Commands

Backend:

```bash
cd FriedChicken.Api
dotnet restore
dotnet build
dotnet run
dotnet test
dotnet ef dbcontext scaffold "Server=localhost;Database=fried_chicken_db;Trusted_Connection=True;TrustServerCertificate=True;" Microsoft.EntityFrameworkCore.SqlServer --context FriedChickenDbContext --context-dir Data --output-dir Models --force
```

Frontend:

```bash
cd fried-chicken-web
npm install
npm run dev
npm run build
npm run lint
```

Only run commands that match the actual files present. If a project folder has not been created yet, document that instead of pretending validation passed.

---

## 6. Environment Setup

Backend `FriedChicken.Api/appsettings.Development.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost;Database=fried_chicken_db;Trusted_Connection=True;TrustServerCertificate=True;"
  },
  "Jwt": {
    "Issuer": "FriedChickenApi",
    "Audience": "FriedChickenWeb",
    "Key": "CHANGE_THIS_TO_A_LONG_RANDOM_SECRET_FOR_DEVELOPMENT"
  },
  "VietQr": {
    "BankCode": "YOUR_BANK_CODE",
    "AccountNumber": "YOUR_ACCOUNT_NUMBER",
    "AccountName": "YOUR_ACCOUNT_NAME",
    "Template": "compact2"
  }
}
```

Frontend `fried-chicken-web/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Never commit real secrets, JWT keys, bank account secrets beyond demo placeholders, or local connection strings intended to stay private.

---

## 7. Working Laws

### Law 1 - Read Before Coding

For backend, read `Docs/TECHSTACK.md` plus the relevant business section before changing implementation. For frontend, also read `DESIGN.md` and `.agent/rules/frontend_pipeline.md`.

### Law 2 - MVP Simplicity

Keep changes small and demo-oriented. Prefer clear controllers, DTOs, services, EF queries, React pages, and typed API clients over speculative abstractions.

### Law 3 - Business Correctness

Do not weaken checkout, voucher, payment, order status, refund, rating, or reporting rules for UI convenience. Backend remains the source of truth.

### Law 4 - Surgical Changes

Touch only files required for the task. Do not reformat unrelated files or rewrite generated EF Core entities unless the user asked for a scaffold refresh.

### Law 5 - Verify Honestly

Run the relevant build/test/lint commands when the project exists. If validation is blocked by missing project folders, missing dependencies, or unavailable SQL Server, report the exact blocker.

---

## 8. Coding Standards

Backend:

- Use ASP.NET Core Web API controllers with route prefix `/api/...`.
- Keep business logic in `Services`, not in controllers or EF scaffolded entity classes.
- Use DTOs for request/response payloads.
- Use `Authorize(Roles = "ADMIN")` for admin-only APIs and authenticated user checks for user APIs.
- Use BCrypt for password hashing and JWT bearer auth for API calls.
- Keep connection strings in configuration, not hardcoded in `DbContext`.
- Make payment confirmation idempotent.

Frontend:

- Use React + TypeScript with React Router.
- Use Axios through a shared API client.
- Use TanStack Query for server data and mutations where useful.
- Use React Hook Form + Zod for forms.
- Use Tailwind CSS and `DESIGN.md` visual language.
- Use `qrcode.react` for VietQR display.
- Use `sonner` or an existing toast setup for notifications.
- Use `lucide-react` icons where appropriate.

---

## 9. Git Discipline

- Commit messages: `<type>(<scope>): <subject>`.
- Valid types: `feat`, `fix`, `refactor`, `chore`, `docs`, `test`.
- Suggested scopes: `api`, `web`, `auth`, `menu`, `cart`, `checkout`, `orders`, `payments`, `admin`, `docs`.
- One logical change per commit.
- Do not commit `.env`, `appsettings.Development.json` with real secrets, database files, build output, or generated local artifacts.

---

## 10. Forbidden Anti-Patterns

| Forbidden | Use Instead |
|---|---|
| Trust frontend price/discount/final amount | Recalculate in backend service |
| Hard delete transactional data | Soft delete or inactive flags |
| Add ASP.NET Identity for MVP auth | JWT + BCrypt |
| Add microservices/queues/Redis | Simple monolith Web API |
| Put EF scaffold business logic inside entity classes | DTOs and Services |
| Build payment auto-webhook first | VietQR manual admin confirm for MVP phase 1 |
| Build generic admin levels | Only `USER` and `ADMIN` |
| Use untyped `any` for API data | Define TypeScript DTO types |
| Ship UI that ignores mobile checkout | Mobile-first responsive flow |

---

*Last updated: 2026-05-20*
