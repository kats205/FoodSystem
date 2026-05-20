# TECHSTACK.md

# Tech Stack — Hệ Thống Bán Gà Rán Trực Tuyến

## 1. Mục tiêu kỹ thuật

Dự án là **Demo MVP** cho web app bán gà rán trực tuyến một cửa hàng.

Ưu tiên:

- Dễ code.
- Dễ demo.
- Dễ chạy local.
- Dễ mở rộng sau MVP.
- Không over-engineer.
- Phù hợp với SQL Server và Entity Framework Core database-first.
- UI đủ đẹp, nhất quán, dễ triển khai bằng React.

---

## 2. Tech stack đã chốt

| Layer | Công nghệ | Trạng thái | Ghi chú |
|---|---|---:|---|
| Backend | ASP.NET Core Web API | Chốt | API chính cho user/admin |
| Runtime | .NET 8 LTS | Chốt |
| ORM | Entity Framework Core Database First | Chốt | Scaffold entity từ SQL Server schema có sẵn |
| Database | SQL Server | Chốt | Dùng file SQL schema đã thiết kế |
| Frontend | ReactJS | Chốt | SPA cho user/admin |
| Build tool | Vite | Chốt | Nhanh, nhẹ, phù hợp MVP |
| Language FE | TypeScript | Chốt | Giảm lỗi khi làm API DTO |
| Payment | VietQR QR transfer | Chốt | MVP ưu tiên QR + admin/manual confirm |
| API Docs | Swagger/OpenAPI | Chốt | Test API nhanh |
| Auth | JWT + BCrypt | Chốt | Không dùng ASP.NET Identity để tránh phức tạp |
| Styling | Tailwind CSS | Chốt | Dễ build UI nhanh |
| Design system reference | Starbucks-inspired DESIGN.md từ getdesign.md | Chốt | Phù hợp retail/ordering flow |

---

## 3. Backend stack

### 3.1 Công nghệ chính

```text
ASP.NET Core Web API
.NET 8 LTS
Entity Framework Core
Microsoft.EntityFrameworkCore.SqlServer
Entity Framework Core Database First
JWT Authentication
BCrypt password hashing
Swagger / OpenAPI
```

### 3.2 NuGet packages đề xuất

```bash
dotnet add package Microsoft.EntityFrameworkCore.SqlServer
dotnet add package Microsoft.EntityFrameworkCore.Design
dotnet add package Microsoft.EntityFrameworkCore.Tools
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer
dotnet add package BCrypt.Net-Next
dotnet add package Swashbuckle.AspNetCore
```

### 3.3 Database-first scaffold command

```bash
dotnet ef dbcontext scaffold "Server=localhost;Database=fried_chicken_db;Trusted_Connection=True;TrustServerCertificate=True;" Microsoft.EntityFrameworkCore.SqlServer --context FriedChickenDbContext --context-dir Data --output-dir Models --force
```

Gợi ý:

- Không để connection string hard-code trong `DbContext`.
- Đặt connection string trong `appsettings.Development.json`.
- Sau khi scaffold, business logic nên viết trong `Services`, không viết trực tiếp vào entity model.

---

## 4. Backend project structure

Dùng cấu trúc đơn giản, phù hợp MVP:

```text
FriedChicken.Api
├── Controllers
│   ├── AuthController.cs
│   ├── MenuController.cs
│   ├── CartController.cs
│   ├── OrdersController.cs
│   ├── PaymentsController.cs
│   ├── RatingsController.cs
│   └── AdminController.cs
│
├── Data
│   └── FriedChickenDbContext.cs
│
├── Models
│   └── EF Core scaffolded entities
│
├── DTOs
│   ├── Auth
│   ├── Menu
│   ├── Cart
│   ├── Orders
│   ├── Payments
│   ├── Ratings
│   └── Admin
│
├── Services
│   ├── AuthService.cs
│   ├── TokenService.cs
│   ├── MenuService.cs
│   ├── CartService.cs
│   ├── CheckoutService.cs
│   ├── PaymentService.cs
│   ├── VoucherService.cs
│   ├── RatingService.cs
│   └── ReportService.cs
│
├── Helpers
│   ├── PasswordHasher.cs
│   └── CurrentUserHelper.cs
│
├── Middleware
│   └── ExceptionHandlingMiddleware.cs
│
├── appsettings.json
├── appsettings.Development.json
└── Program.cs
```

Không cần Clean Architecture nhiều project ở MVP. Có thể refactor sau.

---

## 5. Backend module roadmap

Nên code theo thứ tự:

```text
1. Database connection + EF Core scaffold
2. Auth
3. User profile
4. Public menu
5. Admin menu management
6. Cart
7. Voucher validation
8. Checkout / create order
9. VietQR payment flow
10. Admin order processing
11. Cancel order + refund status
12. Rating
13. Reports
```

---

## 6. Authentication

### 6.1 Chốt dùng

```text
JWT Access Token
BCrypt password hashing
Role-based authorization: USER / ADMIN
```

### 6.2 Không dùng

```text
ASP.NET Core Identity
Refresh token phức tạp
OAuth login
Social login
```

### 6.3 Auth flow

```text
User login
→ Backend kiểm tra email/password
→ Kiểm tra status = ACTIVE
→ Tạo JWT
→ Frontend lưu token
→ Gọi API bằng Authorization: Bearer <token>
```

### 6.4 JWT claims nên có

```text
user_id
email
role
name
```

---

## 7. Database

### 7.1 Chốt dùng

```text
SQL Server
Schema từ file fried_chicken_sql_server_schema.sql
EF Core database-first
```

### 7.2 Nguyên tắc dùng database

- Không sửa entity scaffold trực tiếp nếu không cần.
- Nếu cần thêm logic, dùng partial class hoặc DTO/service.
- Không để frontend gửi giá cuối cùng.
- Backend tự tính subtotal, discount_amount, shipping_fee, final_amount.
- OrderItem phải dùng snapshot name/type/price.
- Không hard delete dữ liệu đã phát sinh giao dịch.

---

## 8. Frontend stack

### 8.1 Công nghệ chính

```text
React
Vite
TypeScript
React Router
Axios
TanStack Query
React Hook Form
Zod
Tailwind CSS
qrcode.react
Sonner hoặc react-hot-toast
```

### 8.2 Tạo project

```bash
npm create vite@latest fried-chicken-web -- --template react-ts
cd fried-chicken-web
npm install
```

### 8.3 Packages đề xuất

```bash
npm install react-router-dom axios @tanstack/react-query react-hook-form zod @hookform/resolvers qrcode.react sonner lucide-react
npm install -D tailwindcss @tailwindcss/vite
```

### 8.4 Frontend project structure

```text
fried-chicken-web
├── src
│   ├── api
│   │   ├── axiosClient.ts
│   │   ├── authApi.ts
│   │   ├── menuApi.ts
│   │   ├── cartApi.ts
│   │   ├── orderApi.ts
│   │   ├── paymentApi.ts
│   │   └── adminApi.ts
│   │
│   ├── components
│   │   ├── common
│   │   ├── menu
│   │   ├── cart
│   │   ├── checkout
│   │   └── admin
│   │
│   ├── pages
│   │   ├── auth
│   │   ├── user
│   │   └── admin
│   │
│   ├── layouts
│   │   ├── UserLayout.tsx
│   │   └── AdminLayout.tsx
│   │
│   ├── hooks
│   ├── types
│   ├── utils
│   ├── App.tsx
│   └── main.tsx
│
├── .env
├── index.html
└── package.json
```

---

## 9. Frontend route plan

### 9.1 Public / User routes

```text
/
 /login
 /register
 /menu
 /products/:id
 /combos/:id
 /cart
 /checkout
 /payment/:orderId
 /orders
 /orders/:id
 /profile
```

### 9.2 Admin routes

```text
/admin
/admin/login
/admin/dashboard
/admin/categories
/admin/products
/admin/product-variants
/admin/combos
/admin/vouchers
/admin/delivery-zones
/admin/orders
/admin/orders/:id
/admin/users
/admin/reports
```

---

## 10. Payment — VietQR

## 10.1 MVP phase 1: manual confirmation

Chốt phase 1 để demo nhanh:

```text
User checkout
→ Backend tạo Order = PENDING_PAYMENT
→ Backend tạo Payment = PENDING
→ Frontend hiển thị VietQR QR code
→ User quét mã và chuyển khoản
→ Admin kiểm tra giao dịch ngoài hệ thống
→ Admin bấm xác nhận đã thanh toán
→ Payment = PAID
→ Order = PENDING_CONFIRMATION
```

Ưu điểm:

- Dễ demo.
- Không phụ thuộc callback ngân hàng.
- Không cần tích hợp API đối soát ngay.
- Phù hợp MVP.

## 10.2 MVP phase 2: auto confirmation

Sau khi phase 1 ổn, có thể nâng cấp:

```text
Hệ thống nhận webhook/callback hoặc polling transaction
→ Match theo amount + order code trong transfer content
→ Nếu hợp lệ:
   Payment = PAID
   Order = PENDING_CONFIRMATION
→ Lưu payment_events để chống callback trùng
```

## 10.3 Nội dung chuyển khoản

Đề xuất format:

```text
ORDER-{order_id}
```

Ví dụ:

```text
ORDER-1024
```

Hoặc nếu muốn tránh lộ id tuần tự:

```text
FC-{order_code}
```

---

## 11. Design System

## 11.1 Chọn design system

Chọn:

```text
Starbucks-inspired DESIGN.md từ getdesign.md
```

Lý do:

- Phù hợp retail / ordering flow.
- Nền ấm, thân thiện với đồ ăn.
- Nút bo tròn lớn dễ dùng trên mobile.
- Dễ chuyển sang thương hiệu gà rán bằng màu đỏ/cam/vàng.
- Hợp với menu, combo card, checkout, loyalty/voucher.

Không dùng trực tiếp logo, asset, tên thương hiệu Starbucks. Chỉ dùng như nguồn cảm hứng về cấu trúc UI, spacing, nút, thẻ sản phẩm và layout.

## 11.2 Cài DESIGN.md

Chạy trong thư mục frontend hoặc project root:

```bash
npx getdesign@latest add starbucks
```

Sau đó dùng prompt cho AI coding agent:

```text
Use DESIGN.md as the visual reference. Adapt it into a fried chicken ordering web app with warm cream background, crispy red/orange accents, rounded product cards, full-pill buttons, and mobile-first checkout.
```

## 11.3 Adaptation cho brand gà rán

### Color direction

```text
Background: warm cream / off-white
Primary: crispy red
Secondary: golden yellow / fried chicken orange
Success: fresh green
Text: deep brown / near black
Border: light beige
Surface: white / cream card
```

### UI style

```text
Large rounded product cards
Full-pill CTA buttons
Photo-first menu layout
Sticky cart summary on checkout
Simple admin dashboard tables
Warm, friendly empty states
Mobile-first spacing
```

### Component priority

```text
Menu product card
Combo card
Variant selector
Cart item row
Voucher input
Checkout summary
VietQR payment panel
Order status timeline
Admin data table
Report stat card
```

---

## 12. API groups

## 12.1 Auth APIs

```text
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
PUT  /api/auth/me
```

## 12.2 Menu APIs

```text
GET /api/categories
GET /api/products
GET /api/products/{id}
GET /api/products/{id}/variants
GET /api/combos
GET /api/combos/{id}
```

## 12.3 Cart APIs

```text
GET    /api/cart
POST   /api/cart/items
PUT    /api/cart/items/{id}
DELETE /api/cart/items/{id}
DELETE /api/cart
```

## 12.4 Checkout / Order APIs

```text
POST /api/checkout/validate-voucher
POST /api/orders
GET  /api/orders
GET  /api/orders/{id}
POST /api/orders/{id}/cancel
```

## 12.5 Payment APIs

```text
GET  /api/payments/order/{orderId}
POST /api/payments/{paymentId}/admin-confirm
POST /api/payments/vietqr/webhook
```

Webhook có thể để phase 2.

## 12.6 Rating APIs

```text
POST /api/ratings
GET  /api/menu-items/{sellableItemId}/ratings/summary
```

## 12.7 Admin APIs

```text
GET    /api/admin/orders
GET    /api/admin/orders/{id}
PUT    /api/admin/orders/{id}/status
POST   /api/admin/orders/{id}/cancel

GET    /api/admin/users
PUT    /api/admin/users/{id}/lock
PUT    /api/admin/users/{id}/unlock

POST   /api/admin/categories
PUT    /api/admin/categories/{id}

POST   /api/admin/products
PUT    /api/admin/products/{id}

POST   /api/admin/product-variants
PUT    /api/admin/product-variants/{id}

POST   /api/admin/combos
PUT    /api/admin/combos/{id}

POST   /api/admin/vouchers
PUT    /api/admin/vouchers/{id}

POST   /api/admin/delivery-zones
PUT    /api/admin/delivery-zones/{id}

GET    /api/admin/reports/revenue-weekly
GET    /api/admin/reports/revenue-monthly
GET    /api/admin/reports/top-products
GET    /api/admin/reports/top-combos
```

---

## 13. Environment variables

### 13.1 Backend appsettings.Development.json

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

### 13.2 Frontend .env

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 14. Development tools

| Mục đích | Tool |
|---|---|
| Backend IDE | Visual Studio 2022 / Rider / VS Code |
| Frontend IDE | VS Code |
| Database | SQL Server Management Studio hoặc Azure Data Studio |
| API test | Swagger / Postman |
| Source control | Git + GitHub |
| Package manager frontend | npm |
| Design reference | DESIGN.md từ getdesign.md |

---

## 15. Demo MVP scope

### 15.1 User MVP

```text
Đăng ký
Đăng nhập
Xem menu
Lọc theo category
Xem product variants
Thêm product variant/combo vào cart
Cập nhật cart
Áp dụng voucher
Chọn Delivery/Pickup
Checkout
Quét VietQR
Theo dõi order
Hủy order nếu hợp lệ
Rating sau khi completed
```

### 15.2 Admin MVP

```text
Đăng nhập admin
Quản lý category
Quản lý product
Quản lý product variant
Quản lý combo
Quản lý voucher
Quản lý delivery zone
Xem order
Xác nhận payment thủ công
Cập nhật trạng thái order
Hủy order
Khóa/mở user
Xem report cơ bản
```

---

## 16. Những thứ chưa cần làm ở MVP

```text
Không cần multi-branch
Không cần realtime shipper tracking
Không cần COD
Không cần inventory
Không cần guest checkout
Không cần social login
Không cần refresh token phức tạp
Không cần microservices
Không cần Redis
Không cần message queue
Không cần cloud file storage ngay
Không cần full payment automation ngay
```

---

## 17. Lưu ý khi code

### 17.1 Checkout

Bắt buộc backend tự tính:

```text
subtotal
discount_amount
shipping_fee
final_amount
```

Không nhận giá cuối từ frontend.

### 17.2 Voucher

Cần kiểm tra:

```text
status
start_date
end_date
min_order_amount
usage_limit
usage_limit_per_user
```

Khi tạo order/payment thành công cần lưu `voucher_usages`.

### 17.3 Payment

Payment callback hoặc admin confirm cần idempotent:

```text
Nếu payment đã PAID thì không update lại lung tung.
Nếu order không còn PENDING_PAYMENT thì không xác nhận lại.
```

### 17.4 Order status

Chỉ cho chuyển trạng thái hợp lệ:

```text
PENDING_PAYMENT -> PENDING_CONFIRMATION
PENDING_CONFIRMATION -> PREPARING
PREPARING -> COMPLETED

PENDING_PAYMENT -> CANCELLED
PENDING_CONFIRMATION -> CANCELLED
PREPARING -> CANCELLED
```

### 17.5 Rating

Chỉ cho rating nếu:

```text
Order thuộc user đó
Order = COMPLETED
Payment = PAID
OrderItem nằm trong order đó
Chưa rating orderItem đó trước đây
```

---

## 18. Deployment gợi ý

### 18.1 Local demo

```text
SQL Server local
ASP.NET Core API local
React Vite local
```

### 18.2 Online demo

```text
Frontend: Vercel hoặc Netlify
Backend: Railway / Azure App Service
Database: Azure SQL
```

Nếu muốn đơn giản hóa triển khai backend/database cho demo, có thể dùng Railway:

```text
https://railway.com?referralCode=RzvnD5
```

---

## 19. Quyết định cuối cùng

Stack chính thức:

```text
ASP.NET Core Web API
.NET 8 LTS
Entity Framework Core Database First
SQL Server
JWT Authentication
BCrypt password hashing
Swagger/OpenAPI

React
Vite
TypeScript
React Router
Axios
TanStack Query
React Hook Form
Zod
Tailwind CSS
qrcode.react
Sonner

VietQR QR payment
MVP phase 1: manual admin payment confirmation
Phase 2: webhook/polling auto confirmation

Design reference:
Starbucks-inspired DESIGN.md from getdesign.md
Adapted into fried chicken red/orange/yellow brand style
```

---

## 20. Setup checklist

```text
[ ] Tạo SQL Server database
[ ] Chạy file SQL schema
[ ] Tạo ASP.NET Core Web API project
[ ] Cài EF Core packages
[ ] Scaffold DbContext + Models
[ ] Cấu hình appsettings
[ ] Bật Swagger
[ ] Làm Auth JWT
[ ] Tạo React Vite TypeScript project
[ ] Cài Tailwind
[ ] Cài React Router, Axios, TanStack Query
[ ] Cài DESIGN.md Starbucks-inspired
[ ] Làm User menu/cart/checkout
[ ] Làm Admin CRUD
[ ] Làm VietQR manual confirm
[ ] Làm reports
```
