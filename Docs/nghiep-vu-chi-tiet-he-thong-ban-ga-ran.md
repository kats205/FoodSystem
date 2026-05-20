# Tài Liệu Nghiệp Vụ Chi Tiết — Hệ Thống Bán Gà Rán Trực Tuyến

## 1. Mục đích tài liệu

Tài liệu này mô tả chi tiết nghiệp vụ của hệ thống bán gà rán trực tuyến, dùng làm cơ sở để vẽ sơ đồ phân tích thiết kế, đặc tả yêu cầu, thiết kế cơ sở dữ liệu, thiết kế API và triển khai hệ thống.

Hệ thống phục vụ một cửa hàng gà rán, cho phép khách hàng đặt món trực tuyến, thanh toán bằng ví điện tử, theo dõi đơn hàng, đánh giá món ăn và combo. Admin quản lý menu, combo, đơn hàng, user, mã giảm giá, khu vực giao hàng và báo cáo.

---

## 2. Phạm vi nghiệp vụ

### 2.1 Trong phạm vi

Hệ thống bao gồm các nghiệp vụ:

- Đăng ký, đăng nhập, đăng xuất.
- Cập nhật thông tin cá nhân.
- Xem menu món ăn và combo.
- Tìm kiếm/lọc món theo danh mục.
- Chọn biến thể món gồm size và sauce.
- Thêm món/combo vào giỏ hàng.
- Quản lý giỏ hàng.
- Áp dụng voucher.
- Chọn hình thức nhận hàng: Delivery hoặc Pickup.
- Tính phí giao hàng theo khu vực.
- Thanh toán bằng VietQR (chuyển khoản ngân hàng qua mã QR).
- Theo dõi trạng thái đơn hàng.
- Hủy đơn theo điều kiện.
- Hoàn tiền khi đơn đã thanh toán bị hủy.
- Đánh giá món lẻ và combo.
- Admin quản lý menu, combo, danh mục, khu vực giao hàng, voucher, đơn hàng, user và báo cáo.

### 2.2 Ngoài phạm vi

Các nội dung chưa thuộc phạm vi hiện tại:

- Không hỗ trợ guest checkout.
- Không quản lý tồn kho số lượng.
- Không có nhiều chi nhánh.
- Không có nhiều cấp quyền admin.
- Không hỗ trợ COD.
- Không cho Pickup chọn giờ nhận.
- Không theo dõi shipper realtime.
- Không có bình luận văn bản trong đánh giá.

---

## 3. Tác nhân và phân quyền

## 3.1 User

User là khách hàng đặt món trực tuyến.

User có thể:

- Đăng ký tài khoản.
- Đăng nhập/đăng xuất.
- Cập nhật thông tin cá nhân.
- Xem menu.
- Chọn món, combo.
- Chọn biến thể món.
- Quản lý giỏ hàng.
- Áp dụng voucher.
- Đặt hàng.
- Thanh toán qua ví điện tử.
- Theo dõi trạng thái đơn.
- Hủy đơn khi đơn đang chờ xác nhận.
- Đánh giá món lẻ/combo sau khi đơn hoàn thành.

## 3.2 Admin

Admin là tài khoản được tạo sẵn, không đăng ký qua web.

Admin có thể:

- Đăng nhập.
- Quản lý danh mục.
- Quản lý món ăn.
- Quản lý biến thể món.
- Quản lý combo.
- Quản lý voucher.
- Quản lý khu vực giao hàng và phí giao hàng.
- Quản lý đơn hàng.
- Hủy đơn trong phạm vi cho phép.
- Quản lý tài khoản user.
- Xem báo cáo doanh thu và món/combo bán chạy.

---

## 4. Quy tắc tài khoản

## 4.1 Đăng ký

Thông tin đăng ký gồm:

- Tên.
- Email.
- Mật khẩu.
- Số điện thoại.
- Địa chỉ.

Quy tắc:

- Email là duy nhất.
- User không được đăng ký bằng email đã tồn tại.
- Mật khẩu phải được mã hóa khi lưu.
- Tài khoản mới có trạng thái hoạt động mặc định.
- Admin không đăng ký qua web.

## 4.2 Đăng nhập

Quy tắc:

- User/Admin đăng nhập bằng email và mật khẩu.
- Tài khoản bị khóa không được đăng nhập.
- Sai thông tin đăng nhập thì trả về thông báo lỗi.
- Sau khi đăng nhập thành công, hệ thống phân quyền theo role.

## 4.3 Khóa/mở khóa tài khoản

Admin có thể khóa hoặc mở khóa tài khoản user.

Quy tắc:

- User bị khóa không được đăng nhập và không được đặt hàng.
- Lịch sử đơn hàng cũ vẫn được lưu trong hệ thống.
- Không xóa cứng user đã phát sinh đơn hàng.

---

## 5. Quy tắc menu

## 5.1 Category

Category dùng để phân loại món ăn.

Ví dụ:

- Gà rán.
- Burger.
- Nước uống.
- Món phụ.
- Combo.

Admin có thể:

- Thêm danh mục.
- Sửa danh mục.
- Ẩn/hiện danh mục.
- Xóa danh mục nếu chưa có món liên quan hoặc dùng xóa mềm.

## 5.2 Product

Product là món lẻ.

Thông tin chính:

- Tên món.
- Mô tả.
- Ảnh.
- Danh mục.
- Trạng thái còn bán/ẩn.
- Điểm đánh giá trung bình.

Quy tắc:

- Product có thể có nhiều biến thể.
- User không mua trực tiếp Product, mà mua ProductVariant.
- Product bị ẩn thì không hiển thị trên menu.
- Product đã phát sinh đơn không nên xóa cứng.

## 5.3 ProductVariant

ProductVariant là biến thể cụ thể của món lẻ.

Thông tin chính:

- productId.
- size.
- sauce.
- price.
- isAvailable.

Ví dụ:

| Món | Size | Sauce | Giá |
|---|---|---|---:|
| Gà rán | M | Sốt cay | 49.000 |
| Gà rán | L | Sốt phô mai | 69.000 |
| Cánh gà | M | BBQ | 55.000 |

Quy tắc:

- Mỗi biến thể có giá riêng.
- User phải chọn biến thể trước khi thêm món vào giỏ.
- Biến thể bị ẩn thì không được thêm vào giỏ.
- Combo không có biến thể.

## 5.4 Combo

Combo là gói gồm nhiều món.

Thông tin chính:

- Tên combo.
- Mô tả.
- Giá combo.
- Ảnh.
- Trạng thái còn bán/ẩn.

Quy tắc:

- Giá combo do Admin nhập thủ công.
- Combo không tự tính giá từ các món bên trong.
- Combo không có biến thể.
- Combo gồm nhiều Product thông qua ComboItem.
- Combo đã phát sinh đơn không nên xóa cứng.

## 5.5 ComboItem

ComboItem mô tả các món bên trong combo.

Thông tin chính:

- comboId.
- productId.
- quantity.

Ví dụ:

Combo A gồm:

- 2 miếng gà.
- 1 khoai tây.
- 1 nước.

---

## 6. Quy tắc giỏ hàng

## 6.1 Cart

Mỗi User có một giỏ hàng đang hoạt động.

Cart dùng để lưu các món/combo user muốn mua trước khi đặt hàng.

## 6.2 CartItem

CartItem có thể là:

- ProductVariant.
- Combo.

Thông tin chính:

- cartId.
- itemType.
- productVariantId.
- comboId.
- quantity.

Quy tắc:

- itemType = PRODUCT_VARIANT thì phải có productVariantId và comboId rỗng.
- itemType = COMBO thì phải có comboId và productVariantId rỗng.
- Số lượng phải lớn hơn 0.
- Khi thêm cùng một item đã có trong giỏ, hệ thống cộng dồn số lượng.
- Không cho thêm món/combo đang bị ẩn.
- Tổng tiền giỏ hàng phải được backend tính lại, không tin giá từ frontend.

---

## 7. Quy tắc voucher

Voucher là mã giảm giá theo phần trăm.

## 7.1 Thông tin voucher

Voucher gồm:

- code.
- discountPercent.
- minOrderAmount.
- startDate.
- endDate.
- usageLimit.
- usageLimitPerUser.
- usedCount.
- status.

## 7.2 Quy tắc áp dụng voucher

- Một đơn chỉ được dùng một voucher.
- Voucher phải đang hoạt động.
- Voucher phải còn trong thời gian sử dụng.
- Tổng tiền món phải đạt minOrderAmount.
- User chưa vượt số lần dùng tối đa của voucher.
- Voucher chưa vượt tổng số lượt dùng.
- Voucher chỉ áp dụng trên subtotal, không áp dụng trên phí giao hàng.

## 7.3 Công thức

```text
discountAmount = subtotal * discountPercent / 100
finalAmount = subtotal - discountAmount + shippingFee
```

Nếu không có voucher:

```text
discountAmount = 0
finalAmount = subtotal + shippingFee
```

## 7.4 VoucherUsage

Hệ thống cần lưu lịch sử sử dụng voucher để kiểm soát giới hạn theo user.

Thông tin chính:

- voucherId.
- userId.
- orderId.
- usedAt.

---

## 8. Quy tắc giao hàng và pickup

## 8.1 OrderType

Hệ thống hỗ trợ 2 hình thức nhận hàng:

- DELIVERY.
- PICKUP.

## 8.2 Delivery

Delivery là giao hàng do shop tự giao.

Quy tắc:

- User phải chọn khu vực giao hàng.
- User phải nhập địa chỉ giao hàng.
- Phí giao hàng lấy theo khu vực.
- Admin quản lý danh sách khu vực và phí.
- Không có theo dõi shipper realtime.

## 8.3 Pickup

Pickup là khách đến cửa hàng nhận món.

Quy tắc:

- Không cần nhập địa chỉ giao hàng.
- Không cần chọn giờ nhận.
- shippingFee = 0.

## 8.4 DeliveryZone

DeliveryZone gồm:

- name.
- shippingFee.
- isActive.

Admin có thể:

- Thêm khu vực.
- Sửa khu vực.
- Sửa phí giao hàng.
- Bật/tắt khu vực.

---

## 9. Quy tắc đặt hàng

## 9.1 Điều kiện tạo đơn

User chỉ được tạo đơn khi:

- Đã đăng nhập.
- Tài khoản đang hoạt động.
- Giỏ hàng không rỗng.
- Các item trong giỏ còn khả dụng.
- Nếu Delivery thì đã chọn khu vực và nhập địa chỉ.
- Nếu dùng voucher thì voucher hợp lệ.

## 9.2 Thông tin đơn hàng

Order gồm:

- userId.
- status.
- orderType.
- subtotal.
- discountAmount.
- shippingFee.
- finalAmount.
- deliveryZoneId.
- address.
- voucherId.
- cancelReason.
- cancelledBy.
- cancelledAt.
- createdAt.

## 9.3 OrderItem

OrderItem lưu snapshot tại thời điểm đặt hàng.

Thông tin chính:

- orderId.
- itemType.
- productVariantId.
- comboId.
- quantity.
- price.

Quy tắc:

- Giá trong OrderItem là giá tại thời điểm đặt.
- Sau khi giá món/combo thay đổi, đơn cũ không bị thay đổi.
- OrderItem có thể là ProductVariant hoặc Combo.

---

## 10. Quy tắc thanh toán

## 10.1 Phương thức thanh toán

Hệ thống chỉ hỗ trợ VietQR (chuyển khoản ngân hàng qua mã QR).

- VIETQR.

Không hỗ trợ COD. Không hỗ trợ ví điện tử hoặc payment gateway bên ngoài.

## 10.2 Payment

Payment gồm:

- orderId.
- method.
- amount.
- status.
- transactionCode.
- paidAt.

## 10.3 PaymentStatus

Các trạng thái thanh toán:

- PENDING.
- PAID.
- FAILED.
- REFUND_PENDING.
- REFUNDED.

## 10.4 Luồng thanh toán

```text
User xác nhận đặt hàng
→ Hệ thống tạo Order với trạng thái PENDING_PAYMENT
→ Hệ thống tạo Payment với trạng thái PENDING
→ Frontend hiển thị mã VietQR (QR chuyển khoản ngân hàng)
→ User quét mã QR và chuyển khoản đúng số tiền + nội dung ORDER-{id}
→ Admin kiểm tra và xác nhận thanh toán thủ công:
     Payment = PAID
     Lưu transactionCode (admin nhập thủ công hoặc system tạo)
     Order = PENDING_CONFIRMATION
→ Nếu admin hủy hoặc hết hạn:
     Payment = FAILED
     Order = CANCELLED
     User phải đặt lại
```

## 10.5 Quy tắc mã giao dịch

- Admin xác nhận thanh toán thủ công sau khi kiểm tra tài khoản ngân hàng.
- transactionCode do admin nhập (số giao dịch ngân hàng) hoặc hệ thống tự tạo.
- transactionCode dùng để tra cứu, đối soát, hoàn tiền.
- Một payment thành công phải có transactionCode.

---

## 11. Quy tắc trạng thái đơn hàng

## 11.1 OrderStatus

Các trạng thái đơn:

- PENDING_PAYMENT: chờ thanh toán.
- PENDING_CONFIRMATION: chờ admin xác nhận.
- PREPARING: đang chuẩn bị.
- COMPLETED: hoàn thành/đã giao.
- CANCELLED: đã hủy.

## 11.2 Chuyển trạng thái hợp lệ

```text
PENDING_PAYMENT → PENDING_CONFIRMATION
PENDING_PAYMENT → CANCELLED

PENDING_CONFIRMATION → PREPARING
PENDING_CONFIRMATION → CANCELLED

PREPARING → COMPLETED
PREPARING → CANCELLED

COMPLETED: trạng thái cuối
CANCELLED: trạng thái cuối
```

## 11.3 Quy tắc cập nhật trạng thái

- User không được tự chuyển trạng thái xử lý đơn.
- Admin được chuyển đơn từ Chờ xác nhận sang Đang chuẩn bị.
- Admin được chuyển đơn từ Đang chuẩn bị sang Hoàn thành.
- Hệ thống tự chuyển đơn sang Đã hủy nếu thanh toán thất bại.

---

## 12. Quy tắc hủy đơn và hoàn tiền

## 12.1 User hủy đơn

User chỉ được hủy đơn khi:

- Đơn thuộc về User đó.
- Đơn đang ở trạng thái PENDING_CONFIRMATION.

## 12.2 Admin hủy đơn

Admin được hủy đơn khi:

- Đơn đang ở trạng thái PENDING_CONFIRMATION.
- Hoặc đơn đang ở trạng thái PREPARING.

## 12.3 Hệ thống hủy đơn

Hệ thống tự hủy đơn khi:

- Thanh toán thất bại.

## 12.4 Hoàn tiền

Nếu đơn đã thanh toán thành công nhưng bị hủy:

```text
Order = CANCELLED
Payment = REFUND_PENDING
→ Sau khi xử lý hoàn tiền:
Payment = REFUNDED
```

Quy tắc:

- Chỉ hoàn tiền với đơn có PaymentStatus = PAID.
- Không hoàn tiền với PaymentStatus = FAILED.
- Cần lưu lý do hủy đơn.
- Cần lưu người hủy đơn: USER, ADMIN hoặc SYSTEM.
- Cần lưu thời điểm hủy.

---

## 13. Quy tắc đánh giá

User được đánh giá món lẻ và combo.

## 13.1 Rating

Rating gồm:

- userId.
- orderId.
- targetType.
- targetId.
- star.
- createdAt.

targetType gồm:

- PRODUCT.
- COMBO.

## 13.2 Quy tắc đánh giá

- Chỉ được đánh giá sau khi đơn hoàn thành.
- Chỉ được đánh giá item có trong đơn đã mua.
- Số sao từ 1 đến 5.
- Không cần bình luận văn bản.
- Điểm trung bình hiển thị trên menu được tính từ các Rating hợp lệ.

---

## 14. Quy tắc quản trị

## 14.1 Quản lý menu

Admin có thể:

- Thêm/sửa/ẩn món.
- Thêm/sửa/ẩn biến thể món.
- Thêm/sửa/ẩn combo.
- Thêm/sửa/ẩn danh mục.
- Upload ảnh món/combo.

Quy tắc:

- Không xóa cứng dữ liệu đã phát sinh đơn.
- Nên dùng isAvailable hoặc deletedAt.
- Product/Combo bị ẩn không hiển thị với User.

## 14.2 Quản lý đơn hàng

Admin có thể:

- Xem danh sách đơn.
- Lọc theo trạng thái.
- Lọc theo ngày.
- Lọc theo hình thức nhận hàng.
- Xem chi tiết đơn.
- Xác nhận đơn.
- Cập nhật trạng thái đơn.
- Hủy đơn trong điều kiện cho phép.

## 14.3 Quản lý user

Admin có thể:

- Xem danh sách user.
- Xem lịch sử đặt hàng của user.
- Khóa/mở khóa user.

## 14.4 Quản lý voucher

Admin có thể:

- Tạo voucher.
- Sửa voucher.
- Bật/tắt voucher.
- Thiết lập phần trăm giảm.
- Thiết lập thời gian hiệu lực.
- Thiết lập đơn tối thiểu.
- Thiết lập giới hạn tổng lượt dùng.
- Thiết lập giới hạn lượt dùng mỗi user.

## 14.5 Quản lý khu vực giao hàng

Admin có thể:

- Thêm khu vực.
- Sửa khu vực.
- Thiết lập phí giao hàng.
- Bật/tắt khu vực.

---

## 15. Báo cáo và thống kê

Admin cần xem:

- Doanh thu theo tuần.
- Doanh thu theo tháng.
- Món bán chạy nhất.
- Combo bán chạy nhất.

## 15.1 Điều kiện tính doanh thu

Chỉ tính đơn:

```text
OrderStatus = COMPLETED
PaymentStatus = PAID
```

Không tính:

- Đơn bị hủy.
- Đơn thanh toán thất bại.
- Đơn đang chờ xác nhận.
- Đơn đang chuẩn bị.
- Đơn đã hoàn tiền.

## 15.2 Top bán chạy

Top bán chạy được tính theo tổng quantity trong OrderItem.

Tách riêng:

- Top Product/ProductVariant bán chạy.
- Top Combo bán chạy.

---

## 16. Luồng nghiệp vụ chính

## 16.1 Luồng đặt hàng

```text
User đăng nhập
→ Xem menu
→ Chọn món lẻ hoặc combo
→ Nếu chọn món lẻ: chọn size và sauce
→ Thêm vào giỏ hàng
→ Kiểm tra giỏ hàng
→ Nhập voucher nếu có
→ Chọn Delivery hoặc Pickup
→ Nếu Delivery: chọn khu vực + nhập địa chỉ
→ Hệ thống tính subtotal, discountAmount, shippingFee, finalAmount
→ Frontend hiển thị mã VietQR → User quét mã và chuyển khoản
→ Nếu thanh toán thành công:
     Lưu transactionCode
     Order = PENDING_CONFIRMATION
     Payment = PAID
→ Nếu thanh toán thất bại:
     Order = CANCELLED
     Payment = FAILED
     User phải đặt lại
→ Admin xác nhận đơn
→ Admin chuyển sang PREPARING
→ Admin chuyển sang COMPLETED
→ User đánh giá món lẻ hoặc combo
```

## 16.2 Luồng hủy đơn

```text
User/Admin yêu cầu hủy đơn
→ Hệ thống kiểm tra quyền và trạng thái đơn
→ Nếu không hợp lệ: từ chối hủy
→ Nếu hợp lệ:
     Order = CANCELLED
     Lưu cancelReason, cancelledBy, cancelledAt
→ Nếu đơn đã thanh toán:
     Payment = REFUND_PENDING
→ Sau khi hoàn tiền:
     Payment = REFUNDED
```

## 16.3 Luồng admin xử lý đơn

```text
Admin đăng nhập
→ Xem danh sách đơn Chờ xác nhận
→ Xem chi tiết đơn
→ Xác nhận đơn
→ Order = PREPARING
→ Chuẩn bị xong / giao xong
→ Order = COMPLETED
```

## 16.4 Luồng áp dụng voucher

```text
User nhập mã voucher
→ Hệ thống kiểm tra mã tồn tại
→ Kiểm tra trạng thái voucher
→ Kiểm tra thời gian hiệu lực
→ Kiểm tra giá trị đơn tối thiểu
→ Kiểm tra giới hạn tổng lượt dùng
→ Kiểm tra giới hạn lượt dùng theo user
→ Nếu hợp lệ:
     Tính discountAmount
→ Nếu không hợp lệ:
     Trả thông báo lỗi
```

---

## 17. Danh sách trạng thái chuẩn

## 17.1 Role

```text
USER
ADMIN
```

## 17.2 UserStatus

```text
ACTIVE
LOCKED
```

## 17.3 OrderType

```text
DELIVERY
PICKUP
```

## 17.4 OrderStatus

```text
PENDING_PAYMENT
PENDING_CONFIRMATION
PREPARING
COMPLETED
CANCELLED
```

## 17.5 PaymentMethod

```text
MOMO
ZALOPAY
```

## 17.6 PaymentStatus

```text
PENDING
PAID
FAILED
REFUND_PENDING
REFUNDED
```

## 17.7 ItemType

```text
PRODUCT_VARIANT
COMBO
```

## 17.8 RatingTargetType

```text
PRODUCT
COMBO
```

---

## 18. Ghi chú cho giai đoạn thiết kế kỹ thuật

- Backend phải tự tính subtotal, discountAmount, shippingFee và finalAmount.
- Không tin dữ liệu giá, tổng tiền hoặc giảm giá gửi từ frontend.
- OrderItem phải lưu snapshot giá.
- Payment transactionCode cần unique hoặc có cơ chế chống trùng.
- VoucherUsage cần được tạo sau khi đơn thanh toán thành công.
- Nếu thanh toán thất bại thì đơn bị hủy và user phải đặt lại.
- Nếu hủy đơn đã thanh toán thì cần quy trình hoàn tiền.
- Các thực thể phát sinh giao dịch không nên xóa cứng.
