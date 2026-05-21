# Task List: FoodSystem — Backend & Frontend Setup

**Dựa trên**: Discovery report + AGENT.md + TECHSTACK.md + SQL Schema  
**Payment**: VietQR manual admin confirm (QR render ở frontend)  
**Tổng phases**: 5

---

## Tóm Tắt Nhanh

| Phase | Nội dung | Risk |
|---|---|---|
| 0 | DB + EF Scaffold | LOW |
| 1 | Backend Foundation | LOW |
| 2 | Backend Features (Auth → Payment) | MEDIUM |
| 3 | Frontend Foundation | LOW |
| 4 | Frontend Features | MEDIUM |

---

## Phase 0: Database Setup

### Task 0.1 — Chạy SQL schema lên SQL Server local

**Dependency**: Có SQL Server local đang chạy  
**Files**: `Database/food_system_sql_server_schema.sql`, `Database/food_system_trigger_fix.sql`

**Steps**:
1. Mở SSMS hoặc Azure Data Studio
2. Tạo database `fried_chicken_db`
3. Chạy `food_system_sql_server_schema.sql` toàn bộ
4. Nếu trigger lỗi, chạy thêm `food_system_trigger_fix.sql`

**Verify**: Query `SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES` — phải thấy đủ 16+ bảng

- [ ] Database `fried_chicken_db` tạo thành công
- [ ] Tất cả bảng, indexes, triggers, views tồn tại
- [ ] Không có lỗi constraint

---

## Phase 1: Backend Foundation

### Task 1.1 — Tạo ASP.NET Core Web API project

```bash
cd d:\coding for Future\PTTKHDT\FoodSystem
dotnet new webapi -n FriedChicken.Api --framework net8.0
```

**Sau đó xóa** file mẫu `WeatherForecast.cs` và controller mẫu.

- [ ] Project tạo thành công, `dotnet build` pass

---

### Task 1.2 — Cài NuGet packages

```bash
cd FriedChicken.Api
dotnet add package Microsoft.EntityFrameworkCore.SqlServer
dotnet add package Microsoft.EntityFrameworkCore.Design
dotnet add package Microsoft.EntityFrameworkCore.Tools
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer
dotnet add package BCrypt.Net-Next
dotnet add package Swashbuckle.AspNetCore
```

- [ ] `dotnet restore` không lỗi

---

### Task 1.3 — EF Core Database-First Scaffold

```bash
dotnet ef dbcontext scaffold \
  "Server=localhost;Database=fried_chicken_db;Trusted_Connection=True;TrustServerCertificate=True;" \
  Microsoft.EntityFrameworkCore.SqlServer \
  --context FriedChickenDbContext \
  --context-dir Data \
  --output-dir Models \
  --force
```

**Sau scaffold**:
- Xóa connection string hard-coded trong `FriedChickenDbContext.OnConfiguring()`
- Thêm override dùng `IConfiguration` từ DI

**Gotcha**: `final_amount` và `line_total` là computed columns → EF sẽ map `[DatabaseGenerated(Computed)]` — **không gán giá trị từ code**.

- [ ] Models generated trong `Data/` và `Models/`
- [ ] `FriedChickenDbContext` không còn hard-code connection string

---

### Task 1.4 — Cấu hình `appsettings.Development.json`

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

- [ ] File tạo xong, không commit lên git (add vào `.gitignore`)

---

### Task 1.5 — Cấu hình `Program.cs`

Thêm theo thứ tự:
1. `DbContext` với connection string từ config
2. JWT Bearer Authentication + Authorization
3. Swagger với JWT security definition
4. CORS cho `http://localhost:5173` (Vite default)
5. `ExceptionHandlingMiddleware`

**File scope**: `Program.cs`, `Middleware/ExceptionHandlingMiddleware.cs`

- [ ] `dotnet run` khởi động không lỗi
- [ ] Swagger UI mở được tại `/swagger`

---

### Task 1.6 — Tạo Helpers

**Files tạo**:
- `Helpers/PasswordHasher.cs` — wrap BCrypt
- `Helpers/CurrentUserHelper.cs` — lấy `userId`, `role` từ JWT claims

- [ ] `dotnet build` pass

---

## Phase 2: Backend Features

> Theo thứ tự roadmap từ TECHSTACK.md

### Task 2.1 — Auth Module

**Files tạo**:
- `DTOs/Auth/RegisterRequest.cs`, `LoginRequest.cs`, `AuthResponse.cs`, `UpdateProfileRequest.cs`
- `Services/AuthService.cs` — register, login, get/update profile
- `Services/TokenService.cs` — tạo JWT với claims: `user_id`, `email`, `role`, `name`
- `Controllers/AuthController.cs`

**Business rules**:
- Email unique → trả 409 nếu đã tồn tại
- Hash password bằng BCrypt trước khi lưu
- Chỉ user có `status = ACTIVE` mới login được
- JWT claims phải có `user_id`, `email`, `role`, `name`

**APIs**:
```
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me        [Authorize]
PUT  /api/auth/me        [Authorize]
```

- [ ] Register + login hoạt động, trả JWT
- [ ] `GET /api/auth/me` trả đúng thông tin user từ token

---

### Task 2.2 — Menu Module (Public Read)

**Files tạo**:
- `DTOs/Menu/` — CategoryDto, ProductDto, ProductVariantDto, ComboDto, ComboItemDto
- `Services/MenuService.cs`
- `Controllers/MenuController.cs`

**APIs**:
```
GET /api/categories
GET /api/products           ?categoryId=&page=&pageSize=
GET /api/products/{id}
GET /api/products/{id}/variants
GET /api/combos
GET /api/combos/{id}
```

**Lưu ý**: Lấy `avg_rating` từ view `vw_sellable_item_average_ratings`, không lưu trong bảng chính.

- [ ] Menu APIs trả dữ liệu đúng (sau khi có seed data)
- [ ] Filter by categoryId hoạt động

---

### Task 2.3 — Admin Menu Management

**Files tạo**:
- `DTOs/Admin/` — CreateProductRequest, UpdateProductRequest, CreateComboRequest, v.v.
- `Controllers/AdminController.cs` (hoặc `AdminMenuController.cs`)

**APIs** (tất cả `[Authorize(Roles = "ADMIN")]`):
```
POST/PUT /api/admin/categories/{id}
POST/PUT /api/admin/products/{id}
POST/PUT /api/admin/product-variants/{id}
POST/PUT /api/admin/combos/{id}
POST/PUT /api/admin/delivery-zones/{id}
POST/PUT /api/admin/vouchers/{id}
```

**Lưu ý**: Khi tạo `ProductVariant` phải tạo `sellable_items` row trước, rồi mới insert `product_variants`.

- [ ] Admin có thể thêm/sửa/ẩn menu item
- [ ] Không xóa cứng item đã phát sinh order

---

### Task 2.4 — Cart Module

**Files tạo**:
- `DTOs/Cart/` — CartDto, CartItemDto, AddCartItemRequest, UpdateCartItemRequest
- `Services/CartService.cs`
- `Controllers/CartController.cs`

**Business rules**:
- Backend tự tính `subtotal` từ `sellable_item` price × quantity
- Nếu thêm item đã có trong cart → cộng dồn quantity
- Không thêm item bị ẩn hoặc `deleted_at IS NOT NULL`
- Mỗi user chỉ có 1 cart (unique constraint trên DB)

**APIs** (`[Authorize]`):
```
GET    /api/cart
POST   /api/cart/items
PUT    /api/cart/items/{id}
DELETE /api/cart/items/{id}
DELETE /api/cart
```

- [ ] Add/update/remove cart item hoạt động
- [ ] `GET /api/cart` trả subtotal chính xác

---

### Task 2.5 — Voucher Validation

**Files tạo**:
- `Services/VoucherService.cs` — validate voucher
- Thêm endpoint vào `Controllers/CheckoutController.cs`

**Logic validate**:
```
status = ACTIVE
SYSUTCDATETIME() BETWEEN starts_at AND ends_at
subtotal >= min_order_amount
COUNT(voucher_usages WHERE voucher_id=X) < usage_limit (nếu có)
COUNT(voucher_usages WHERE voucher_id=X AND user_id=Y) < usage_limit_per_user (nếu có)
```

**API**:
```
POST /api/checkout/validate-voucher   [Authorize]
Body: { code, subtotal }
```

- [ ] Hợp lệ → trả `discountPercent` và `discountAmount`
- [ ] Không hợp lệ → trả 400 với message rõ ràng

---

### Task 2.6 — Checkout / Create Order

**Files tạo**:
- `Services/CheckoutService.cs`
- `DTOs/Orders/CreateOrderRequest.cs`, `OrderDto.cs`
- `Controllers/OrdersController.cs`

**Logic**:
1. Validate cart không rỗng, user ACTIVE
2. Tính `subtotal` từ items trong cart
3. Validate voucher nếu có → tính `discountAmount`
4. Lấy `shippingFee` từ `delivery_zones` (DELIVERY) hoặc 0 (PICKUP)
5. Tạo `Order (status=PENDING_PAYMENT)`
6. Tạo `OrderItems` (snapshot: `item_name_snapshot`, `item_type_snapshot`, `unit_price_snapshot`)
7. Tạo `Payment (method=VIETQR, status=PENDING, amount=final_amount)`
8. Ghi `voucher_usages` nếu có voucher
9. Ghi `order_status_histories` row đầu tiên
10. Xóa cart sau khi tạo order thành công

**Gotcha**: `final_amount` là computed — không set trong code; chỉ set `subtotal`, `discount_amount`, `shipping_fee`.

**APIs**:
```
POST /api/orders          [Authorize]
GET  /api/orders          [Authorize]
GET  /api/orders/{id}     [Authorize]
POST /api/orders/{id}/cancel  [Authorize]
```

- [ ] Order tạo thành công với đủ snapshot data
- [ ] `final_amount` = subtotal - discount + shipping (computed bởi DB)
- [ ] Cart bị xóa sau checkout

---

### Task 2.7 — VietQR Payment Module

**VietQR không cần backend phức tạp** — chỉ trả config để frontend tự render QR.

**Files tạo**:
- `DTOs/Payments/PaymentDto.cs`, `AdminConfirmPaymentRequest.cs`
- `Services/PaymentService.cs`
- `Controllers/PaymentsController.cs`

**APIs**:
```
GET  /api/payments/order/{orderId}           [Authorize]
     → trả Payment info + VietQR config (bankCode, accountNumber, accountName, amount, addInfo)
     
POST /api/payments/{paymentId}/admin-confirm [Authorize(Roles="ADMIN")]
     → validate idempotent: nếu đã PAID thì bỏ qua
     → set Payment.status = PAID, transactionCode, paidAt
     → set Order.status = PENDING_CONFIRMATION
     → ghi order_status_histories
     → ghi payment_events
```

**VietQR URL format** (frontend dùng):
```
https://img.vietqr.io/image/{bankCode}-{accountNo}-{template}.png
  ?amount={finalAmount}
  &addInfo=ORDER-{orderId}
  &accountName={accountName}
```

- [ ] `GET /api/payments/order/{orderId}` trả đủ data để frontend render QR
- [ ] Admin confirm idempotent — gọi 2 lần không tạo duplicate state

---

### Task 2.8 — Admin Order Management

**APIs** (thêm vào `AdminController`):
```
GET  /api/admin/orders          — filter by status, date, orderType
GET  /api/admin/orders/{id}
PUT  /api/admin/orders/{id}/status   Body: { status }
POST /api/admin/orders/{id}/cancel
GET  /api/admin/users
PUT  /api/admin/users/{id}/lock
PUT  /api/admin/users/{id}/unlock
```

**Status transition rules** (enforce trong service, DB trigger cũng enforce):
```
PENDING_CONFIRMATION → PREPARING → COMPLETED
PENDING_CONFIRMATION → CANCELLED
PREPARING → CANCELLED
```

- [ ] Admin có thể cập nhật status order
- [ ] Invalid transition trả 400

---

### Task 2.9 — Rating Module

**Files tạo**:
- `DTOs/Ratings/CreateRatingRequest.cs`
- `Services/RatingService.cs`
- `Controllers/RatingsController.cs`

**Logic validate trước khi insert**:
```
order_item tồn tại
order.user_id = current_user_id
order.status = COMPLETED
payment.status = PAID
ratings table chưa có row với order_item_id này (unique constraint)
```

**Gotcha**: `ratings` tham chiếu `order_item_id` (không phải `target_id`). Lấy `sellable_item_id` qua join `order_items`.

**APIs**:
```
POST /api/ratings                              [Authorize]
GET  /api/sellable-items/{id}/ratings/summary  [Public]
```

- [ ] Rating chỉ cho phép khi đủ điều kiện
- [ ] DB trigger validate thêm 1 lớp bảo vệ

---

### Task 2.10 — Report Module

**APIs** (thêm vào Admin):
```
GET /api/admin/reports/revenue-weekly
GET /api/admin/reports/revenue-monthly
GET /api/admin/reports/top-products
GET /api/admin/reports/top-combos
```

**Logic**: Dùng view `vw_completed_paid_orders` + query `order_items` nhóm theo `item_type_snapshot`.

- [ ] Revenue report chỉ đếm `COMPLETED` + `PAID`
- [ ] Top bán chạy tách riêng Product và Combo

---

## Phase 3: Frontend Foundation

### Task 3.1 — Tạo Vite + React + TS project

```bash
cd d:\coding for Future\PTTKHDT\FoodSystem
npm create vite@latest fried-chicken-web -- --template react-ts
cd fried-chicken-web
npm install
```

- [ ] `npm run dev` chạy được tại `localhost:5173`

---

### Task 3.2 — Cài frontend packages

```bash
npm install react-router-dom axios @tanstack/react-query \
  react-hook-form zod @hookform/resolvers \
  qrcode.react sonner lucide-react

npm install -D tailwindcss @tailwindcss/vite
```

- [ ] `npm run dev` không lỗi sau khi cài

---

### Task 3.3 — Cấu hình Tailwind CSS

Theo Tailwind v4 + Vite:
- Thêm plugin vào `vite.config.ts`
- Tạo `src/index.css` với `@import "tailwindcss"`
- Adapt màu từ DESIGN.md sang brand gà rán:

```css
/* Brand tokens — fried chicken adaptation */
--color-primary: #DC2626;      /* crispy red */
--color-secondary: #F59E0B;    /* golden yellow */
--color-canvas: #FEF9F0;       /* warm cream */
--color-surface: #FFFFFF;
--color-brand-dark: #7F1D1D;   /* deep red */
```

- [ ] Tailwind classes hoạt động trong component

---

### Task 3.4 — Cấu hình `.env` và Axios client

```env
# fried-chicken-web/.env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_VIETQR_BANK_CODE=YOUR_BANK_CODE
VITE_VIETQR_ACCOUNT_NUMBER=YOUR_ACCOUNT_NUMBER
VITE_VIETQR_ACCOUNT_NAME=YOUR_ACCOUNT_NAME
VITE_VIETQR_TEMPLATE=compact2
```

**File tạo**: `src/api/axiosClient.ts`
- Base URL từ `import.meta.env.VITE_API_BASE_URL`
- Request interceptor: thêm `Authorization: Bearer <token>` từ localStorage
- Response interceptor: nếu 401 → redirect `/login`

- [ ] Axios client inject token tự động

---

### Task 3.5 — Router + Layouts + Auth Guard

**Files tạo**:
- `src/App.tsx` — React Router setup
- `src/layouts/UserLayout.tsx` — Navbar + Outlet
- `src/layouts/AdminLayout.tsx` — Sidebar + Outlet
- `src/components/common/AuthGuard.tsx` — redirect nếu chưa login
- `src/components/common/AdminGuard.tsx` — redirect nếu không phải ADMIN
- `src/hooks/useAuth.ts` — lấy user từ token

**Routes cần khai báo**:
```
/login, /register
/menu, /products/:id, /combos/:id
/cart, /checkout, /payment/:orderId
/orders, /orders/:id, /profile
/admin/login, /admin/dashboard
/admin/categories, /admin/products, /admin/product-variants
/admin/combos, /admin/vouchers, /admin/delivery-zones
/admin/orders, /admin/orders/:id, /admin/users, /admin/reports
```

- [ ] Unauthenticated user bị redirect về `/login`
- [ ] Non-admin bị redirect khi vào `/admin/*`

---

### Task 3.6 — TypeScript DTO Types

**File**: `src/types/index.ts` (hoặc tách file theo module)

Định nghĩa interfaces khớp với backend DTOs:
```ts
User, AuthResponse, LoginRequest, RegisterRequest,
Category, Product, ProductVariant, Combo, ComboItem,
Cart, CartItem,
Order, OrderItem, OrderStatus,
Payment, PaymentStatus, VietQRConfig,
Voucher, DeliveryZone,
Rating,
AdminOrderSummary, RevenueReport
```

- [ ] Không dùng `any` cho API response data

---

## Phase 4: Frontend Features

### Task 4.1 — Auth Pages

**Files tạo**:
- `src/pages/auth/LoginPage.tsx`
- `src/pages/auth/RegisterPage.tsx`
- `src/api/authApi.ts`

**UX**: Form với React Hook Form + Zod validation. Sonner toast khi success/error.

- [ ] Login → lưu token → redirect `/menu`
- [ ] Register → redirect `/login`

---

### Task 4.2 — Menu Pages

**Files tạo**:
- `src/pages/user/MenuPage.tsx` — grid món + filter category
- `src/pages/user/ProductDetailPage.tsx` — chọn variant (size + sauce)
- `src/pages/user/ComboDetailPage.tsx`
- `src/api/menuApi.ts`
- `src/components/menu/ProductCard.tsx`, `ComboCard.tsx`, `VariantSelector.tsx`

- [ ] Menu hiển thị đúng, filter theo category
- [ ] Chọn variant và add to cart

---

### Task 4.3 — Cart + Checkout Pages

**Files tạo**:
- `src/pages/user/CartPage.tsx`
- `src/pages/user/CheckoutPage.tsx`
- `src/api/cartApi.ts`, `src/api/orderApi.ts`
- `src/components/cart/CartItem.tsx`
- `src/components/checkout/VoucherInput.tsx`, `OrderSummary.tsx`

**Checkout flow**:
1. Chọn DELIVERY/PICKUP
2. Nếu DELIVERY: chọn delivery zone + nhập địa chỉ
3. Nhập voucher (validate qua API)
4. Hiển thị: subtotal, discount, shipping, **final** (readonly từ backend)
5. Submit → tạo order → redirect `/payment/:orderId`

- [ ] Checkout không gửi `final_amount` lên backend
- [ ] Voucher validate real-time

---

### Task 4.4 — VietQR Payment Page

**File**: `src/pages/user/PaymentPage.tsx`

**Logic**:
1. Gọi `GET /api/payments/order/{orderId}` lấy `VietQRConfig`
2. Build VietQR URL:
```ts
const qrUrl = `https://img.vietqr.io/image/${bankCode}-${accountNumber}-${template}.png?amount=${amount}&addInfo=ORDER-${orderId}&accountName=${accountName}`;
```
3. Render `<QRCodeSVG value={qrUrl} size={256} />` từ `qrcode.react`
4. Hiển thị hướng dẫn: "Chuyển khoản đúng số tiền và nội dung. Admin sẽ xác nhận thanh toán"
5. Button "Đã chuyển khoản" → redirect `/orders/:id` và polling status

- [ ] QR code hiển thị đúng
- [ ] User thấy hướng dẫn rõ ràng về VietQR manual flow

---

### Task 4.5 — Order Tracking Pages

**Files tạo**:
- `src/pages/user/OrdersPage.tsx` — danh sách orders
- `src/pages/user/OrderDetailPage.tsx` — chi tiết + status timeline + nút hủy

- [ ] User thấy lịch sử orders
- [ ] Nút hủy hiển thị khi status = `PENDING_CONFIRMATION`

---

### Task 4.6 — Rating Component

Sau khi order `COMPLETED`, hiển thị rating UI trong `OrderDetailPage`:
- Star selector (1–5) cho từng `order_item`
- Submit rating qua API

- [ ] Rating chỉ hiện khi đủ điều kiện

---

### Task 4.7 — Admin Pages

**Files tạo** (theo thứ tự quan trọng):
1. `src/pages/admin/AdminLoginPage.tsx`
2. `src/pages/admin/AdminOrdersPage.tsx` — list + filter
3. `src/pages/admin/AdminOrderDetailPage.tsx` — confirm payment + update status
4. `src/pages/admin/AdminMenuPage.tsx` — CRUD categories/products/variants/combos
5. `src/pages/admin/AdminUsersPage.tsx` — lock/unlock
6. `src/pages/admin/AdminVouchersPage.tsx`
7. `src/pages/admin/AdminDeliveryZonesPage.tsx`
8. `src/pages/admin/AdminReportsPage.tsx`

**Priority**: Task 4.7.3 (confirm payment) là quan trọng nhất để demo VietQR flow.

- [ ] Admin có thể confirm payment (set `PAID`)
- [ ] Admin có thể cập nhật order status

---

## Summary Table

| Task | Status | Dependencies |
|---|---|---|
| 0.1 DB Setup | ✅ DONE | SQL Server local |
| 1.1 BE Project | ✅ DONE | 0.1 |
| 1.2 NuGet | ✅ DONE | 1.1 |
| 1.3 EF Scaffold | ✅ DONE | 1.2, 0.1 |
| 1.4 appsettings | ✅ DONE | 1.1 |
| 1.5 Program.cs | ✅ DONE | 1.2, 1.4 |
| 1.6 Helpers | ✅ DONE | 1.5 |
| 2.1 Auth | ✅ DONE | 1.3, 1.6 |
| 2.2 Menu Read | ✅ DONE | 1.3 |
| 2.3 Admin Menu | ✅ DONE | 2.2 |
| 2.4 Cart | ✅ DONE | 2.2 |
| 2.5 Voucher | ✅ DONE | 2.4 |
| 2.6 Checkout | ✅ DONE | 2.4, 2.5 |
| 2.7 VietQR Payment | ✅ DONE | 2.6 |
| 2.8 Admin Orders | ✅ DONE | 2.7 |
| 2.9 Rating | ✅ DONE | 2.8 |
| 2.10 Reports | ✅ DONE | 2.8 |
| 3.1 FE Project | ✅ DONE | — |
| 3.2 FE Packages | ✅ DONE | 3.1 |
| 3.3 Tailwind | ✅ DONE | 3.2 |
| 3.4 Axios Client | ✅ DONE | 3.2 |
| 3.5 Router/Layouts | ✅ DONE | 3.4 |
| 3.6 TS Types | ✅ DONE | 3.5 |
| 4.1 Auth Pages | ⬜ TODO | 3.6, 2.1 |
| 4.2 Menu Pages | ⬜ TODO | 4.1, 2.2 |
| 4.3 Cart+Checkout | ⬜ TODO | 4.2, 2.6 |
| 4.4 VietQR Page | ⬜ TODO | 4.3, 2.7 |
| 4.5 Order Tracking | ⬜ TODO | 4.4, 2.8 |
| 4.6 Rating UI | ⬜ TODO | 4.5, 2.9 |
| 4.7 Admin Pages | ⬜ TODO | 4.1, 2.8 |

---

## Notes

> **VietQR MVP Flow**: Frontend tự build QR URL → user quét → chuyển khoản → admin vào `/admin/orders/{id}` → bấm "Xác nhận thanh toán" → `POST /api/payments/{id}/admin-confirm`. Không cần webhook.

> **Không làm trong plan này**: COD, MoMo/ZaloPay webhook, inventory, multi-branch, refresh token, microservices, Redis.
