# Tổng Quan Hệ Thống — Hệ Thống Bán Gà Rán Trực Tuyến

## 1. Mục tiêu hệ thống

Hệ thống bán gà rán trực tuyến là một web app phục vụ một cửa hàng gà rán, cho phép khách hàng đăng ký tài khoản, đăng nhập, xem menu, chọn món, đặt hàng, thanh toán bằng ví điện tử, theo dõi đơn hàng và đánh giá món ăn/combo.

Admin quản lý toàn bộ dữ liệu vận hành gồm menu, biến thể món, combo, danh mục, đơn hàng, user, voucher, khu vực giao hàng và báo cáo.

---

## 2. Phạm vi tổng quát

## 2.1 Hệ thống hỗ trợ

- Một cửa hàng duy nhất.
- Đặt hàng trực tuyến.
- Không hỗ trợ guest checkout.
- Chỉ đặt hàng khi đã đăng nhập.
- Thanh toán bằng VietQR (chuyển khoản ngân hàng qua mã QR).
- Giao hàng do shop tự giao.
- Pickup tại cửa hàng.
- Voucher giảm giá theo phần trăm.
- Phí giao hàng theo khu vực.
- Đánh giá món lẻ và combo.
- Báo cáo doanh thu tuần/tháng và top món/combo bán chạy.

## 2.2 Hệ thống không hỗ trợ

- Không quản lý tồn kho số lượng.
- Không hỗ trợ COD.
- Không hỗ trợ nhiều chi nhánh.
- Không hỗ trợ nhiều cấp quyền admin.
- Không hỗ trợ guest checkout.
- Không chọn giờ pickup.
- Không tracking shipper realtime.
- Không bình luận văn bản khi đánh giá.

---

## 3. Vai trò người dùng

## 3.1 User

User là khách hàng đặt món trực tuyến.

Chức năng chính:

- Đăng ký.
- Đăng nhập/đăng xuất.
- Cập nhật thông tin cá nhân.
- Xem menu.
- Tìm kiếm/lọc món.
- Chọn biến thể món.
- Thêm món/combo vào giỏ hàng.
- Áp dụng voucher.
- Chọn Delivery/Pickup.
- Thanh toán bằng VietQR (quét mã QR chuyển khoản ngân hàng).
- Theo dõi trạng thái đơn.
- Hủy đơn khi đơn đang chờ xác nhận.
- Đánh giá món/combo sau khi đơn hoàn thành.

## 3.2 Admin

Admin là quản trị viên hệ thống, được tạo sẵn.

Chức năng chính:

- Quản lý danh mục.
- Quản lý món ăn.
- Quản lý biến thể món.
- Quản lý combo.
- Quản lý voucher.
- Quản lý khu vực giao hàng.
- Quản lý đơn hàng.
- Quản lý user.
- Xem báo cáo.

---

## 4. Module chức năng

## 4.1 Authentication Module

Chức năng:

- Đăng ký tài khoản user.
- Đăng nhập.
- Đăng xuất.
- Cập nhật hồ sơ.
- Phân quyền User/Admin.
- Khóa/mở khóa user.

Yêu cầu kỹ thuật chính:

- Email unique.
- Password phải hash.
- Tài khoản bị khóa không được đăng nhập.
- Role gồm USER và ADMIN.

---

## 4.2 Menu Module

Quản lý và hiển thị:

- Category.
- Product.
- ProductVariant.
- Combo.
- ComboItem.

Product là món lẻ. ProductVariant là biến thể bán được của món lẻ, gồm size, sauce và price.

Combo là gói món, không có biến thể. Giá combo do Admin nhập thủ công.

---

## 4.3 Cart Module

Chức năng:

- Thêm ProductVariant vào giỏ.
- Thêm Combo vào giỏ.
- Cập nhật số lượng.
- Xóa item.
- Tính tổng tiền tạm tính.

CartItem có thể đại diện cho ProductVariant hoặc Combo.

Backend phải tự tính tổng tiền, không tin tổng tiền từ frontend.

---

## 4.4 Voucher Module

Voucher giảm giá theo phần trăm.

Điều kiện:

- Một đơn chỉ dùng một voucher.
- Voucher có thời hạn.
- Voucher có đơn tối thiểu.
- Voucher có giới hạn tổng lượt dùng.
- Voucher có giới hạn lượt dùng theo user.

Cần bảng VoucherUsage để kiểm soát lượt dùng theo user.

---

## 4.5 Delivery Module

Hệ thống hỗ trợ:

- Delivery.
- Pickup.

Delivery:

- User chọn khu vực giao hàng.
- User nhập địa chỉ giao hàng.
- shippingFee lấy từ DeliveryZone.

Pickup:

- Không cần địa chỉ giao hàng.
- Không chọn giờ nhận.
- shippingFee = 0.

Admin quản lý DeliveryZone.

---

## 4.6 Order Module

Order quản lý toàn bộ vòng đời đơn hàng.

OrderStatus:

```text
PENDING_PAYMENT
PENDING_CONFIRMATION
PREPARING
COMPLETED
CANCELLED
```

Luồng trạng thái chính:

```text
PENDING_PAYMENT
→ PENDING_CONFIRMATION
→ PREPARING
→ COMPLETED
```

Luồng lỗi/hủy:

```text
PENDING_PAYMENT → CANCELLED
PENDING_CONFIRMATION → CANCELLED
PREPARING → CANCELLED
```

OrderItem lưu snapshot giá tại thời điểm đặt hàng.

---

## 4.7 Payment Module

Phương thức thanh toán:

```text
VIETQR
```

PaymentStatus:

```text
PENDING
PAID
FAILED
REFUND_PENDING
REFUNDED
```

Quy tắc:

- Thanh toán thành công thì lưu transactionCode.
- Thanh toán thành công thì Order chuyển sang PENDING_CONFIRMATION.
- Thanh toán thất bại thì Order chuyển sang CANCELLED.
- Nếu đơn đã thanh toán bị hủy thì Payment chuyển sang REFUND_PENDING.
- Sau khi hoàn tiền, Payment chuyển sang REFUNDED.

---

## 4.8 Rating Module

User được đánh giá:

- Product.
- Combo.

Điều kiện:

- Chỉ đánh giá sau khi đơn COMPLETED.
- Chỉ đánh giá item đã mua.
- Star từ 1 đến 5.
- Không có bình luận văn bản.

---

## 4.9 Admin Reporting Module

Báo cáo gồm:

- Doanh thu theo tuần.
- Doanh thu theo tháng.
- Món bán chạy nhất.
- Combo bán chạy nhất.

Doanh thu chỉ tính:

```text
OrderStatus = COMPLETED
PaymentStatus = PAID
```

Không tính đơn bị hủy, thanh toán lỗi hoặc đã hoàn tiền.

---

## 5. Luồng nghiệp vụ tổng quát

## 5.1 Luồng đặt hàng

```text
User đăng nhập
→ Xem menu
→ Chọn ProductVariant hoặc Combo
→ Thêm vào giỏ hàng
→ Nhập voucher nếu có
→ Chọn Delivery hoặc Pickup
→ Nếu Delivery: chọn khu vực + nhập địa chỉ
→ Backend tính tiền
→ Frontend hiển thị mã VietQR
→ User quét mã và chuyển khoản đúng số tiền + nội dung ORDER-{id}
→ Admin kiểm tra và xác nhận thanh toán thủ công:
     Payment = PAID
     Lưu transactionCode
     Order = PENDING_CONFIRMATION
→ Nếu không xác nhận được:
     Payment = FAILED
     Order = CANCELLED
→ Admin xác nhận
→ Order = PREPARING
→ Admin hoàn thành đơn
→ Order = COMPLETED
→ User đánh giá item đã mua
```

## 5.2 Luồng hủy đơn và hoàn tiền

```text
User/Admin yêu cầu hủy
→ Hệ thống kiểm tra quyền và trạng thái
→ Nếu hợp lệ:
     Order = CANCELLED
     Lưu cancelReason, cancelledBy, cancelledAt
→ Nếu Payment = PAID:
     Payment = REFUND_PENDING
→ Sau khi hoàn tiền:
     Payment = REFUNDED
```

## 5.3 Luồng admin xử lý đơn

```text
Admin đăng nhập
→ Xem danh sách đơn PENDING_CONFIRMATION
→ Xem chi tiết đơn
→ Xác nhận đơn
→ Order = PREPARING
→ Chuẩn bị/giao xong
→ Order = COMPLETED
```

---

## 6. Kiến trúc hệ thống đề xuất

## 6.1 Kiến trúc logic

```text
[Browser / Mobile Web]
        ↓ HTTPS
[Frontend Web App]
        ↓ REST API / HTTPS
[Backend API]
        ↓
[Database]

[Backend API] — hiển thị VietQR config cho Frontend
```

## 6.2 Thành phần chính

### Frontend Web App

Phụ trách:

- Giao diện user.
- Giao diện admin.
- Menu.
- Giỏ hàng.
- Checkout.
- Theo dõi đơn.
- Dashboard admin.

### Backend API

Phụ trách:

- Authentication.
- Authorization.
- Business logic.
- Pricing calculation.
- Voucher validation.
- Order processing.
- Payment integration.
- Refund processing.
- Report aggregation.

### Database

Lưu trữ:

- User.
- Product.
- ProductVariant.
- Combo.
- Cart.
- Order.
- Payment.
- Voucher.
- DeliveryZone.
- Rating.

### VietQR

Không tích hợp payment gateway bên ngoài.

Frontend tự render mã QR dựa trên config (mã ngân hàng, số tài khoản, số tiền, nội dung chuyển khoản ORDER-{id}).

Admin xác nhận thanh toán thủ công sau khi kiểm tra tài khoản ngân hàng.

Có thể triển khai backend, database và demo môi trường chạy trên Railway nếu cần đơn giản hóa triển khai: https://railway.com?referralCode=RzvnD5

---

## 7. Danh sách entity chính

## 7.1 User

```text
id
name
email
passwordHash
phone
address
role
status
createdAt
updatedAt
```

## 7.2 Category

```text
id
name
description
isActive
createdAt
updatedAt
```

## 7.3 Product

```text
id
categoryId
name
description
image
isAvailable
avgRating
createdAt
updatedAt
```

## 7.4 ProductVariant

```text
id
productId
size
sauce
price
isAvailable
createdAt
updatedAt
```

## 7.5 Combo

```text
id
name
description
price
image
isAvailable
avgRating
createdAt
updatedAt
```

## 7.6 ComboItem

```text
id
comboId
productId
quantity
```

## 7.7 Cart

```text
id
userId
createdAt
updatedAt
```

## 7.8 CartItem

```text
id
cartId
itemType
productVariantId
comboId
quantity
createdAt
updatedAt
```

## 7.9 Order

```text
id
userId
status
orderType
subtotal
discountAmount
shippingFee
finalAmount
deliveryZoneId
address
voucherId
cancelReason
cancelledBy
cancelledAt
createdAt
updatedAt
```

## 7.10 OrderItem

```text
id
orderId
itemType
productVariantId
comboId
quantity
price
createdAt
```

## 7.11 Payment

```text
id
orderId
method
amount
status
transactionCode
paidAt
createdAt
updatedAt
```

## 7.12 Voucher

```text
id
code
discountPercent
minOrderAmount
startDate
endDate
usageLimit
usageLimitPerUser
usedCount
status
createdAt
updatedAt
```

## 7.13 VoucherUsage

```text
id
voucherId
userId
orderId
usedAt
```

## 7.14 DeliveryZone

```text
id
name
shippingFee
isActive
createdAt
updatedAt
```

## 7.15 Rating

```text
id
userId
orderId
targetType
targetId
star
createdAt
```

---

## 8. API nhóm chức năng đề xuất

## 8.1 Auth APIs

```text
POST /auth/register
POST /auth/login
POST /auth/logout
GET  /me
PUT  /me
```

## 8.2 User Menu APIs

```text
GET /categories
GET /products
GET /products/{id}
GET /products/{id}/variants
GET /combos
GET /combos/{id}
```

## 8.3 Cart APIs

```text
GET    /cart
POST   /cart/items
PUT    /cart/items/{id}
DELETE /cart/items/{id}
DELETE /cart
```

## 8.4 Voucher APIs

```text
POST /checkout/validate-voucher
```

## 8.5 Checkout / Order APIs

```text
POST /orders
GET  /orders
GET  /orders/{id}
POST /orders/{id}/cancel
```

## 8.6 Payment APIs

```text
POST /payments/create
POST /payments/momo/callback
POST /payments/zalopay/callback
POST /payments/{id}/refund
```

## 8.7 Rating APIs

```text
POST /ratings
GET  /products/{id}/ratings
GET  /combos/{id}/ratings
```

## 8.8 Admin APIs

```text
GET    /admin/orders
GET    /admin/orders/{id}
PUT    /admin/orders/{id}/status
POST   /admin/orders/{id}/cancel

GET    /admin/users
PUT    /admin/users/{id}/lock
PUT    /admin/users/{id}/unlock

POST   /admin/categories
PUT    /admin/categories/{id}

POST   /admin/products
PUT    /admin/products/{id}
POST   /admin/products/{id}/variants
PUT    /admin/product-variants/{id}

POST   /admin/combos
PUT    /admin/combos/{id}

POST   /admin/vouchers
PUT    /admin/vouchers/{id}

POST   /admin/delivery-zones
PUT    /admin/delivery-zones/{id}

GET    /admin/reports/revenue-weekly
GET    /admin/reports/revenue-monthly
GET    /admin/reports/top-products
GET    /admin/reports/top-combos
```

---

## 9. Ràng buộc kỹ thuật quan trọng

## 9.1 Tính tiền

Backend phải tự tính:

```text
subtotal
discountAmount
shippingFee
finalAmount
```

Frontend không được quyết định giá cuối cùng.

## 9.2 Snapshot giá

OrderItem phải lưu price tại thời điểm đặt hàng.

Lý do:

- ProductVariant/Combo có thể đổi giá sau này.
- Đơn hàng cũ vẫn phải giữ đúng giá lịch sử.

## 9.3 Không xóa cứng dữ liệu giao dịch

Không xóa cứng:

- User đã có order.
- Product đã có order.
- Combo đã có order.
- Voucher đã được dùng.
- DeliveryZone đã phát sinh order.

Nên dùng:

```text
isAvailable
isActive
deletedAt
```

## 9.4 Payment callback

Backend cần xử lý callback/webhook từ ví điện tử.

Khi callback thành công:

```text
Payment = PAID
Order = PENDING_CONFIRMATION
transactionCode = mã từ gateway
```

Khi callback thất bại:

```text
Payment = FAILED
Order = CANCELLED
```

## 9.5 Hoàn tiền

Khi đơn đã thanh toán bị hủy:

```text
Payment = REFUND_PENDING
```

Sau khi hoàn tiền thành công:

```text
Payment = REFUNDED
```

---

## 10. Gợi ý cấu trúc backend module

```text
auth
users
categories
products
product-variants
combos
cart
checkout
orders
payments
vouchers
delivery-zones
ratings
reports
admin
```

---

## 11. Gợi ý database indexes

Nên tạo index cho:

```text
users.email
products.categoryId
product_variants.productId
cart_items.cartId
orders.userId
orders.status
orders.createdAt
order_items.orderId
payments.orderId
payments.transactionCode
vouchers.code
voucher_usages.voucherId
voucher_usages.userId
ratings.userId
ratings.orderId
ratings.targetType
ratings.targetId
```

---

## 12. Các enum chuẩn

## Role

```text
USER
ADMIN
```

## UserStatus

```text
ACTIVE
LOCKED
```

## OrderType

```text
DELIVERY
PICKUP
```

## OrderStatus

```text
PENDING_PAYMENT
PENDING_CONFIRMATION
PREPARING
COMPLETED
CANCELLED
```

## PaymentMethod

```text
MOMO
ZALOPAY
```

## PaymentStatus

```text
PENDING
PAID
FAILED
REFUND_PENDING
REFUNDED
```

## ItemType

```text
PRODUCT_VARIANT
COMBO
```

## RatingTargetType

```text
PRODUCT
COMBO
```

## CancelledBy

```text
USER
ADMIN
SYSTEM
```

---

## 13. Checklist cho Technical Architecture

- Thiết kế authentication bằng JWT/session.
- Thiết kế RBAC với USER và ADMIN.
- Thiết kế database theo entity đã chốt.
- Tách Product và ProductVariant.
- Tách Combo và ComboItem.
- CartItem và OrderItem hỗ trợ 2 loại item: PRODUCT_VARIANT và COMBO.
- Checkout phải validate lại toàn bộ cart.
- Voucher phải validate tại backend.
- Delivery fee lấy từ DeliveryZone.
- Payment cần transactionCode.
- Payment callback cần idempotency để tránh xử lý trùng.
- Order status và Payment status cần tách riêng.
- OrderItem phải snapshot giá.
- Rating phải validate theo đơn đã hoàn thành.
- Báo cáo chỉ tính đơn COMPLETED và PAID.
- Dữ liệu giao dịch dùng soft delete hoặc disable, không xóa cứng.
