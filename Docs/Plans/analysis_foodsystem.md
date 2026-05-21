# Phân Tích FoodSystem — Tech Stack & Nghiệp Vụ

> Tổng hợp từ `TECHSTACK.md`, `AGENT.md` và 3 file trong `Docs/`

---

## 1. Tech Stack Đã Chốt

### Backend

| Thành phần | Lựa chọn | Ghi chú |
|---|---|---|
| Framework | ASP.NET Core Web API | Monolith đơn giản |
| Runtime | .NET 8 LTS | |
| ORM | EF Core Database-First | Scaffold từ SQL schema có sẵn |
| Database | SQL Server | Local → Azure SQL khi deploy |
| Auth | JWT + BCrypt | Không dùng ASP.NET Identity |
| API Docs | Swagger / OpenAPI | |
| Password | BCrypt.Net-Next | |

**NuGet packages:**
```
Microsoft.EntityFrameworkCore.SqlServer
Microsoft.EntityFrameworkCore.Design + Tools
Microsoft.AspNetCore.Authentication.JwtBearer
BCrypt.Net-Next
Swashbuckle.AspNetCore
```

### Frontend

| Thành phần | Lựa chọn |
|---|---|
| Framework | React + Vite + TypeScript |
| Routing | React Router |
| HTTP | Axios (shared axiosClient.ts) |
| Server state | TanStack Query |
| Form | React Hook Form + Zod |
| Styling | Tailwind CSS (v4, @tailwindcss/vite) |
| QR Payment | qrcode.react |
| Toast | Sonner |
| Icons | lucide-react |

**npm packages:**
```
react-router-dom axios @tanstack/react-query
react-hook-form zod @hookform/resolvers
qrcode.react sonner lucide-react
tailwindcss @tailwindcss/vite (devDep)
```

### Thanh toán (MVP)

| Phase | Cơ chế |
|---|---|
| Phase 1 (hiện tại) | VietQR QR + Admin xác nhận thủ công |
| Phase 2 (tương lai) | MoMo/ZaloPay webhook/polling tự động |

> [!NOTE]
> Theo nghiệp vụ chi tiết, hệ thống hỗ trợ **MoMo** và **ZaloPay** nhưng TECHSTACK.md ưu tiên **VietQR manual** cho MVP phase 1. Hai tài liệu có sự khác biệt nhỏ ở điểm này.

---

## 2. Kiến Trúc Hệ Thống

```
Browser
  ↓ HTTPS
Frontend (React/Vite SPA)
  ↓ REST API / HTTPS
Backend API (ASP.NET Core)
  ↓
SQL Server
  ↔
Payment Gateway (MoMo/ZaloPay — Phase 2)
```

**Cấu trúc Backend (Controllers → Services → DbContext):**
```
FriedChicken.Api/
├── Controllers/    AuthController, MenuController, CartController,
│                   OrdersController, PaymentsController, RatingsController, AdminController
├── Data/           FriedChickenDbContext.cs
├── Models/         EF Core scaffolded entities
├── DTOs/           Auth, Menu, Cart, Orders, Payments, Ratings, Admin
├── Services/       AuthService, TokenService, MenuService, CartService,
│                   CheckoutService, PaymentService, VoucherService, RatingService, ReportService
├── Helpers/        PasswordHasher.cs, CurrentUserHelper.cs
├── Middleware/     ExceptionHandlingMiddleware.cs
└── Program.cs
```

---

## 3. Module Chức Năng & Use Cases

### 6 nhóm UC chính:

| UC | Tên | Actor |
|---|---|---|
| UC-01 | Quản lý tài khoản | User, Admin |
| UC-02 | Đặt hàng | User |
| UC-03 | Thanh toán & theo dõi đơn | User |
| UC-04 | Quản lý menu, voucher, giao hàng | Admin |
| UC-05 | Quản lý đơn hàng & user | Admin |
| UC-06 | Xem báo cáo | Admin |

---

## 4. Mô Hình Dữ Liệu (Entities)

### 4.1 Danh sách 15 bảng chính

```
users, categories, products, product_variants,
combos, combo_items, sellable_items,
carts, cart_items,
orders, order_items,
payments,
vouchers, voucher_usages,
delivery_zones,
ratings
```

### 4.2 Điểm quan trọng: `sellable_items` (bảng trung gian)

Đề xuất chuẩn hóa BCNF: thêm bảng `sellable_items(id, item_type)` để:
- `ProductVariant` → tham chiếu `sellable_item_id`
- `Combo` → tham chiếu `sellable_item_id`
- `CartItem`, `OrderItem`, `Rating` → tham chiếu `sellable_item_id` (thay vì nullable polymorphic)

### 4.3 Schema đề xuất các bảng quan trọng

**orders:**
```sql
orders(id, user_id, status, order_type, subtotal, discount_amount,
       shipping_fee, final_amount, delivery_zone_id, address, voucher_id,
       cancel_reason, cancelled_by, cancelled_at, created_at, updated_at)
```

**order_items (có snapshot):**
```sql
order_items(id, order_id, sellable_item_id, item_name_snapshot,
            item_type_snapshot, quantity, unit_price_snapshot, created_at)
```

**payments:**
```sql
payments(id, order_id, method, amount, status, transaction_code,
         paid_at, created_at, updated_at)
-- UNIQUE(order_id), UNIQUE(transaction_code)
```

---

## 5. Enum Chuẩn Đã Chốt

| Enum | Values |
|---|---|
| Role | `USER`, `ADMIN` |
| UserStatus | `ACTIVE`, `LOCKED` |
| OrderType | `DELIVERY`, `PICKUP` |
| OrderStatus | `PENDING_PAYMENT`, `PENDING_CONFIRMATION`, `PREPARING`, `COMPLETED`, `CANCELLED` |
| PaymentMethod | `MOMO`, `ZALOPAY` |
| PaymentStatus | `PENDING`, `PAID`, `FAILED`, `REFUND_PENDING`, `REFUNDED` |
| ItemType | `PRODUCT_VARIANT`, `COMBO` |
| CancelledBy | `USER`, `ADMIN`, `SYSTEM` |

---

## 6. Luồng Trạng Thái Đơn Hàng

```
PENDING_PAYMENT ──→ PENDING_CONFIRMATION ──→ PREPARING ──→ COMPLETED
       │                    │                    │
       └──→ CANCELLED  ─────┘────────────────────┘
```

**Payment state machine:**
```
PENDING ──→ PAID ──────────────────────────────────
       └──→ FAILED        REFUND_PENDING ──→ REFUNDED
```

---

## 7. Business Rules Bất Biến (Không Được Vi Phạm)

### Checkout & Pricing
- ❌ Không bao giờ tin giá/tổng tiền từ frontend
- ✅ Backend tự tính: `subtotal`, `discountAmount`, `shippingFee`, `finalAmount`
- ✅ Voucher chỉ giảm trên `subtotal`, không giảm `shippingFee`
- ✅ `finalAmount = subtotal - discountAmount + shippingFee`

### Order
- User phải đăng nhập + ACTIVE mới đặt được
- User mua `ProductVariant` hoặc `Combo`, **không mua trực tiếp `Product`**
- `OrderItem` phải snapshot giá tại thời điểm đặt
- Không hard delete dữ liệu đã phát sinh giao dịch

### Voucher
- 1 đơn = 1 voucher
- Phải kiểm tra: status, startDate, endDate, minOrderAmount, usageLimit, usageLimitPerUser
- Lưu `VoucherUsage` sau khi đơn thanh toán thành công

### Payment (Idempotent)
- Nếu Payment đã `PAID` → không update lại
- Nếu Order không còn `PENDING_PAYMENT` → không xác nhận lại
- `transactionCode` phải unique

### Rating
- Chỉ sau khi Order = `COMPLETED` và Payment = `PAID`
- Chỉ đánh giá item đã mua trong đơn đó
- Mỗi user chỉ rate 1 lần / 1 item / 1 đơn

### Hủy đơn
| Actor | Điều kiện |
|---|---|
| User | `PENDING_CONFIRMATION` |
| Admin | `PENDING_CONFIRMATION` hoặc `PREPARING` |
| System | Khi payment `FAILED` |

### Báo cáo doanh thu
- Chỉ tính: `OrderStatus = COMPLETED` AND `PaymentStatus = PAID`
- Top bán chạy: `SUM(order_items.quantity)`, tách riêng Product và Combo

---

## 8. API Groups

### User APIs
```
POST /api/auth/register    POST /api/auth/login       GET /api/auth/me
PUT  /api/auth/me
GET  /api/categories        GET /api/products          GET /api/products/{id}
GET  /api/products/{id}/variants                       GET /api/combos
GET  /api/combos/{id}
GET/POST/PUT/DELETE /api/cart (+ /api/cart/items)
POST /api/checkout/validate-voucher
POST /api/orders            GET /api/orders            GET /api/orders/{id}
POST /api/orders/{id}/cancel
GET  /api/payments/order/{orderId}
POST /api/ratings
```

### Admin APIs
```
GET/PUT /api/admin/orders/{id}   PUT /api/admin/orders/{id}/status
GET/PUT /api/admin/users/{id}/lock|unlock
POST/PUT /api/admin/categories, products, product-variants, combos, vouchers, delivery-zones
GET /api/admin/reports/revenue-weekly|monthly|top-products|top-combos
POST /api/payments/{paymentId}/admin-confirm
```

---

## 9. Frontend Routes

| Khu vực | Routes |
|---|---|
| Public/User | `/`, `/login`, `/register`, `/menu`, `/products/:id`, `/combos/:id`, `/cart`, `/checkout`, `/payment/:orderId`, `/orders`, `/orders/:id`, `/profile` |
| Admin | `/admin/login`, `/admin/dashboard`, `/admin/categories`, `/admin/products`, `/admin/product-variants`, `/admin/combos`, `/admin/vouchers`, `/admin/delivery-zones`, `/admin/orders`, `/admin/users`, `/admin/reports` |

---

## 10. Sự Khác Biệt Giữa Các Tài Liệu

| Điểm | Nghiệp vụ chi tiết | TECHSTACK.md / AGENT.md |
|---|---|---|
| Thanh toán MVP | MoMo/ZaloPay | VietQR + admin confirm thủ công |
| Rating target | `targetType/targetId` polymorphic | `sellable_item_id` (chuẩn hóa) |
| `usedCount` trong Voucher | Có field | Nên bỏ nếu ưu tiên BCNF |
| `avgRating` trong Product/Combo | Có field | Là denormalized cache |

> [!IMPORTANT]
> Theo **AGENT.md (Law 1)**: Ưu tiên `TECHSTACK.md` cho quyết định kỹ thuật. Thanh toán MVP = **VietQR manual admin confirm**.

---

## 11. Những Thứ Không Làm Ở MVP

```
❌ Multi-branch      ❌ Realtime shipper tracking    ❌ COD
❌ Inventory         ❌ Guest checkout               ❌ Social login
❌ Refresh token     ❌ Microservices / Redis / Queue
❌ Full payment auto-webhook (phase 2)
❌ ASP.NET Identity  ❌ Clean Architecture multi-project
```

---

## 12. Backend Development Order (Roadmap)

```
1. DB connection + EF Core scaffold
2. Auth (register, login, JWT)
3. User profile
4. Public menu
5. Admin menu management
6. Cart
7. Voucher validation
8. Checkout / create order
9. VietQR payment flow
10. Admin order processing
11. Cancel + refund status
12. Rating
13. Reports
```
