# Discovery Report: FoodSystem — Backend & Frontend Setup

**Date**: 2026-05-20

---

## Architecture Snapshot

### Codebase Hiện Tại

| Thành phần | Trạng thái | Ghi chú |
|---|---|---|
| SQL Server Schema | ✅ **Hoàn chỉnh** | `Database/food_system_sql_server_schema.sql` (952 dòng) |
| SQL Trigger Fix | ✅ **Có sẵn** | `Database/food_system_trigger_fix.sql` |
| Docs | ✅ **Hoàn chỉnh** | 3 file nghiệp vụ đầy đủ |
| TECHSTACK.md | ✅ **Đã chốt** | VietQR, ASP.NET Core .NET 8, React/Vite/TS |
| DESIGN.md | ✅ **Có sẵn** | Starbucks-inspired → fried chicken adaptation |
| Backend project | ❌ **Chưa có** | `FriedChicken.Api/` chưa tạo |
| Frontend project | ❌ **Chưa có** | `fried-chicken-web/` chưa tạo |

### Database Schema Đã Tồn Tại

**16 bảng** đã thiết kế đầy đủ với triggers và views:

```
users, categories, products, sellable_items,
product_variants, combos, combo_items,
carts, cart_items,
delivery_zones, vouchers, voucher_usages,
orders, order_items, payments,
order_status_histories, payment_events, refund_logs, audit_logs,
ratings
```

**Reporting Views**:
- `vw_completed_paid_orders`
- `vw_sellable_item_average_ratings`

**Key schema details**:
- `payments.method` CHECK: `IN ('VIETQR')` — đã hard-code VietQR (không có MoMo/ZaloPay)
- `orders.final_amount` là **computed column** (persisted): `subtotal - discount_amount + shipping_fee`
- `order_items.line_total` là **computed column** (persisted): `unit_price_snapshot * quantity`
- `ratings` tham chiếu `order_items.id` (không phải polymorphic target_type/target_id)
- Có `order_status_histories` và `payment_events` để tracing
- Có full trigger suite enforce business rules ở DB level

### Design System Đã Có (DESIGN.md)

Starbucks-inspired với adaptation sang brand gà rán:
- Canvas: warm cream `#f2f0eb`
- Primary CTA: green accent → sẽ adapt sang đỏ/cam
- Font substitute: Inter (thay SoDoSans proprietary)
- Full-pill buttons (`50px` radius)
- Card shadow: whisper-soft layered
- Mobile-first responsive

---

## Gap Analysis (Cần Tạo)

### Backend
```
FriedChicken.Api/
├── Controllers/      [chưa có]
├── Data/             [chưa có]
├── Models/           [chưa có - cần scaffold từ SQL]
├── DTOs/             [chưa có]
├── Services/         [chưa có]
├── Helpers/          [chưa có]
├── Middleware/       [chưa có]
├── appsettings.json  [chưa có]
└── Program.cs        [chưa có]
```

### Frontend
```
fried-chicken-web/
├── src/api/          [chưa có]
├── src/components/   [chưa có]
├── src/pages/        [chưa có]
├── src/layouts/      [chưa có]
├── src/hooks/        [chưa có]
├── src/types/        [chưa có]
├── src/utils/        [chưa có]
├── .env              [chưa có]
└── package.json      [chưa có]
```

---

## Technical Constraints

- Runtime: .NET 8 LTS
- DB: SQL Server local (SQL schema đã có sẵn)
- Payment: VietQR only (đã enforce ở DB level)
- EF Core: Database-First (scaffold từ schema, không code-first)
- Frontend: Node >= 18, Vite, TypeScript strict
- Auth: JWT only, role: `USER` | `ADMIN`
- Không dùng ASP.NET Identity, không dùng OAuth

---

## Key Gotchas Từ Schema

1. **`final_amount` là computed column** → EF scaffold sẽ mark `[DatabaseGenerated(DatabaseGeneratedOption.Computed)]` → không set từ code
2. **`ratings` tham chiếu `order_item_id`**, không phải `target_type/target_id` → service phải check `order_item.order.status = COMPLETED` và `payment.status = PAID`
3. **`payment_events` bảng riêng** → idempotency cần insert event + check `event_key` unique trước khi process
4. **Trigger validate cart_items** → nếu `sellable_item.is_active = 0` hoặc `deleted_at IS NOT NULL` thì DB sẽ throw, service phải catch
5. **`order_status_histories`** → service MUST insert row sau mỗi lần update status
6. **VietQR chỉ là QR code generator** → không có callback tự động; admin confirm qua API `POST /api/payments/{paymentId}/admin-confirm`

---

## External Research Notes

- VietQR: dùng `qrcode.react` ở frontend để render QR. Backend chỉ cần tính URL QR string theo format VietQR.
- VietQR URL format: `https://img.vietqr.io/image/{bankCode}-{accountNumber}-{template}.png?amount={amount}&addInfo={orderCode}&accountName={accountName}`
- Không cần gọi API backend với VietQR — QR code được render hoàn toàn ở frontend từ config + orderId.
