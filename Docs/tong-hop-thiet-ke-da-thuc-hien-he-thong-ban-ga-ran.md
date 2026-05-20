# Tổng Hợp Thiết Kế Đã Thực Hiện — Hệ Thống Bán Gà Rán Trực Tuyến

## 1. Mục đích tài liệu

Tài liệu này tổng hợp các phần phân tích và thiết kế đã thực hiện sau khi hoàn thiện hai tài liệu nền:

1. **Tài liệu nghiệp vụ chi tiết**
2. **Tài liệu tổng quan hệ thống cho Technical Architecture**

File này dùng như tài liệu thứ ba để gửi cho **Technical Architecture / Database Designer**, nhằm hỗ trợ bước tiếp theo là thiết kế cơ sở dữ liệu, chuẩn hóa dữ liệu, thiết kế ERD và mapping sang schema triển khai.

---

## 2. Trạng thái phân tích hiện tại

Hệ thống đã được làm rõ ở các nhóm sau:

- Phạm vi hệ thống.
- Vai trò User/Admin.
- Quy tắc nghiệp vụ chính.
- Use Case tổng quát.
- Use Case chi tiết.
- Activity Diagram cho các nhóm UC chính.
- Sequence Diagram tổng quan cho các nhóm UC chính.
- Class Diagram tổng quát.
- Đánh giá sơ bộ khả năng chuẩn hóa database đến BCNF.
- Đề xuất điều chỉnh mô hình dữ liệu để phù hợp hơn cho thiết kế CSDL.

---

## 3. Phạm vi hệ thống đã chốt

### 3.1 Trong phạm vi

Hệ thống phục vụ **một cửa hàng gà rán** và hỗ trợ:

- User đăng ký, đăng nhập, đăng xuất.
- User xem menu món lẻ và combo.
- User chọn biến thể món gồm **size** và **sauce**.
- User thêm món/combo vào giỏ hàng.
- User đặt hàng online.
- Hỗ trợ **Delivery** và **Pickup**.
- Delivery có phí giao hàng theo khu vực.
- Pickup không có phí giao hàng và không chọn giờ nhận.
- User dùng voucher giảm giá theo phần trăm.
- Một đơn chỉ dùng một voucher.
- Voucher có thời hạn, đơn tối thiểu và giới hạn lượt dùng theo user.
- Thanh toán chỉ qua **VietQR** (chuyển khoản ngân hàng qua mã QR, admin xác nhận thủ công).
- Thanh toán thành công thì đơn chuyển sang chờ xác nhận.
- Thanh toán thất bại thì đơn bị hủy và user phải đặt lại.
- User được hủy đơn khi đơn đang chờ xác nhận.
- Admin được hủy đơn khi đơn đang chờ xác nhận hoặc đang chuẩn bị.
- Nếu đơn đã thanh toán bị hủy thì cần xử lý hoàn tiền.
- User đánh giá món lẻ và combo sau khi đơn hoàn thành.
- Admin quản lý menu, combo, voucher, phí giao hàng, đơn hàng, user và báo cáo.
- Báo cáo gồm doanh thu tuần, doanh thu tháng, món bán chạy nhất, combo bán chạy nhất.

### 3.2 Ngoài phạm vi

Hệ thống hiện không hỗ trợ:

- Guest checkout.
- COD.
- Quản lý tồn kho số lượng.
- Nhiều chi nhánh.
- Nhiều cấp quyền admin.
- Chọn giờ pickup.
- Theo dõi shipper realtime.
- Bình luận văn bản trong đánh giá.

---

## 4. Vai trò hệ thống

## 4.1 User

User là khách hàng đặt món.

Các chức năng chính:

- Đăng ký tài khoản.
- Đăng nhập/đăng xuất.
- Cập nhật thông tin cá nhân.
- Xem thực đơn.
- Tìm kiếm/lọc món.
- Chọn biến thể món.
- Quản lý giỏ hàng.
- Đặt hàng.
- Thanh toán.
- Theo dõi đơn hàng.
- Hủy đơn hợp lệ.
- Đánh giá món/combo đã mua.

## 4.2 Admin

Admin là quản trị viên được tạo sẵn.

Các chức năng chính:

- Đăng nhập/đăng xuất.
- Quản lý danh mục.
- Quản lý món ăn.
- Quản lý biến thể món.
- Quản lý combo.
- Quản lý voucher.
- Quản lý khu vực giao hàng và phí giao hàng.
- Quản lý đơn hàng.
- Quản lý user.
- Xem báo cáo.

---

## 5. Use Case đã thực hiện

## 5.1 Use Case tổng quát

Đã xác định UC tổng quát gồm hai actor:

- **User**
- **Admin**

Các UC tổng quát:

### User

- Đăng nhập.
- Đăng xuất.
- Quản lý tài khoản.
- Xem thực đơn.
- Quản lý giỏ hàng.
- Đặt hàng.
- Thanh toán VietQR.
- Theo dõi / hủy đơn.
- Đánh giá món / combo.

### Admin

- Đăng nhập.
- Đăng xuất.
- Quản lý menu.
- Quản lý đơn hàng.
- Quản lý user.
- Quản lý voucher & phí giao hàng.
- Xem báo cáo.

---

## 5.2 Use Case chi tiết đã chốt

Thay vì vẽ quá nhiều UC nhỏ, hệ thống được gom thành 6 nhóm UC chi tiết:

```text
UC-01: Quản lý tài khoản
UC-02: Đặt hàng
UC-03: Thanh toán và theo dõi đơn hàng
UC-04: Quản lý menu, voucher và phí giao hàng
UC-05: Quản lý đơn hàng và user
UC-06: Xem báo cáo
```

## 5.3 Ý nghĩa từng nhóm UC

### UC-01: Quản lý tài khoản

Bao gồm:

- Đăng ký.
- Đăng nhập.
- Đăng xuất.
- Cập nhật thông tin cá nhân.
- Đổi mật khẩu.
- Kiểm tra trạng thái tài khoản.
- Khóa/mở khóa user do Admin thực hiện trong nhóm quản lý user.

### UC-02: Đặt hàng

Bao gồm:

- Xem thực đơn.
- Tìm kiếm/lọc món.
- Xem chi tiết món/combo.
- Chọn size và sauce cho món lẻ.
- Thêm ProductVariant hoặc Combo vào giỏ.
- Cập nhật/xóa item trong giỏ.
- Áp dụng voucher.
- Chọn Delivery/Pickup.
- Chọn khu vực giao hàng nếu Delivery.
- Nhập địa chỉ giao hàng nếu Delivery.
- Tính subtotal, discountAmount, shippingFee, finalAmount.
- Tạo đơn ở trạng thái chờ thanh toán.

### UC-03: Thanh toán và theo dõi đơn hàng

Bao gồm:

- Hiển thị mã VietQR để user quét và chuyển khoản.
- Admin xác nhận thanh toán thủ công.
- Lưu transactionCode.
- Cập nhật PaymentStatus và OrderStatus.
- Xem lịch sử đơn.
- Xem chi tiết đơn.
- Theo dõi trạng thái đơn.
- User hủy đơn khi hợp lệ.
- Xem trạng thái hoàn tiền.
- Đánh giá món/combo sau khi đơn hoàn thành.

### UC-04: Quản lý menu, voucher và phí giao hàng

Bao gồm:

- Quản lý danh mục.
- Quản lý món.
- Quản lý ProductVariant.
- Quản lý combo.
- Quản lý ComboItem.
- Upload ảnh món/combo.
- Bật/tắt món/combo.
- Quản lý voucher.
- Quản lý điều kiện voucher.
- Quản lý khu vực giao hàng.
- Quản lý phí giao hàng theo khu vực.

### UC-05: Quản lý đơn hàng và user

Bao gồm:

- Xem danh sách đơn hàng.
- Tìm kiếm/lọc đơn.
- Xem chi tiết đơn.
- Xác nhận đơn.
- Cập nhật đơn sang đang chuẩn bị.
- Cập nhật đơn sang hoàn thành.
- Hủy đơn.
- Xử lý hoàn tiền.
- Xem danh sách user.
- Xem chi tiết user.
- Xem lịch sử đặt hàng của user.
- Khóa/mở khóa user.

### UC-06: Xem báo cáo

Bao gồm:

- Xem dashboard tổng quan.
- Xem doanh thu theo tuần.
- Xem doanh thu theo tháng.
- Xem món bán chạy nhất.
- Xem combo bán chạy nhất.
- Chỉ tính đơn đã hoàn thành và thanh toán thành công.

---

## 6. Activity Diagram đã thực hiện

Đã xây dựng Activity Diagram cho 6 nhóm UC.

## 6.1 UC-01: Quản lý tài khoản

Luồng chính:

```text
Người dùng truy cập hệ thống
→ Nếu chưa có tài khoản thì đăng ký
→ Hệ thống kiểm tra email
→ Mã hóa mật khẩu
→ Tạo tài khoản
→ Người dùng đăng nhập
→ Hệ thống kiểm tra email/mật khẩu
→ Kiểm tra trạng thái tài khoản
→ Tạo phiên đăng nhập
→ Người dùng cập nhật tài khoản hoặc đăng xuất nếu cần
```

Nhánh lỗi chính:

- Email đã tồn tại.
- Sai thông tin đăng nhập.
- Tài khoản bị khóa.

## 6.2 UC-02: Đặt hàng

Luồng chính:

```text
User đăng nhập
→ Xem thực đơn
→ Tìm kiếm/lọc nếu cần
→ Chọn món hoặc combo
→ Nếu là món lẻ thì chọn size và sauce
→ Thêm vào giỏ hàng
→ Kiểm tra giỏ hàng
→ Chọn đặt hàng
→ Chọn Delivery/Pickup
→ Nếu Delivery thì chọn khu vực và nhập địa chỉ
→ Nhập voucher nếu có
→ Backend tính tổng tiền
→ User xác nhận đặt hàng
→ Hệ thống tạo đơn chờ thanh toán
```

Nhánh lỗi chính:

- Giỏ hàng rỗng.
- Voucher không hợp lệ.
- Delivery thiếu khu vực hoặc địa chỉ.

## 6.3 UC-03: Thanh toán và theo dõi đơn hàng

Luồng chính:

```text
User xác nhận đơn hàng
→ Hệ thống tạo Payment (PENDING) và hiển thị mã VietQR
→ User quét mã QR và chuyển khoản đúng số tiền + nội dung ORDER-{id}
→ Admin kiểm tra tài khoản và xác nhận thủ công:
     Payment = PAID
     Lưu transactionCode
     Order = PENDING_CONFIRMATION
→ Nếu không xác nhận được:
     Payment = FAILED
     Order = CANCELLED
→ User theo dõi trạng thái đơn
→ User hủy đơn nếu hợp lệ
→ Nếu đơn đã thanh toán thì chuyển sang chờ hoàn tiền
→ User đánh giá sau khi đơn hoàn thành
```

## 6.4 UC-04: Quản lý menu, voucher và phí giao hàng

Luồng chính:

```text
Admin đăng nhập
→ Truy cập trang quản trị
→ Chọn quản lý menu / voucher / phí giao hàng
→ Thêm, sửa, ẩn/hiện dữ liệu
→ Hệ thống lưu thay đổi
→ Thông báo thao tác thành công
```

## 6.5 UC-05: Quản lý đơn hàng và user

Luồng chính:

```text
Admin đăng nhập
→ Xem danh sách đơn hàng hoặc user
→ Với đơn hàng:
     Xem chi tiết
     Xác nhận / chuẩn bị / hoàn thành / hủy
     Nếu hủy đơn đã thanh toán thì xử lý hoàn tiền
→ Với user:
     Xem chi tiết
     Xem lịch sử đặt hàng
     Khóa hoặc mở khóa tài khoản
```

## 6.6 UC-06: Xem báo cáo

Luồng chính:

```text
Admin đăng nhập
→ Truy cập báo cáo
→ Chọn loại báo cáo
→ Hệ thống lọc đơn COMPLETED và payment PAID
→ Tính doanh thu tuần/tháng
→ Tổng hợp món/combo bán chạy
→ Hiển thị kết quả
```

---

## 7. Sequence Diagram đã thực hiện

Đã xây dựng Sequence Diagram tổng quan cho 6 nhóm UC với các participant chính:

- Actor: User/Admin.
- Frontend.
- Backend API.
- Database.
- Payment Gateway với UC thanh toán và hoàn tiền.

## 7.1 UC-01: Quản lý tài khoản

Các bước tổng quan:

```text
1. User/Admin nhập thông tin đăng ký hoặc đăng nhập.
2. Frontend gửi yêu cầu tới Backend API.
3. Backend kiểm tra dữ liệu trong Database.
4. Database trả kết quả.
5. Nếu đăng ký hợp lệ thì tạo tài khoản.
6. Nếu đăng nhập hợp lệ thì tạo phiên/token.
7. Nếu lỗi thì trả thông báo lỗi.
8. User/Admin có thể cập nhật tài khoản hoặc đăng xuất.
```

## 7.2 UC-02: Đặt hàng

Các bước tổng quan:

```text
1. User xem thực đơn.
2. Frontend yêu cầu menu từ Backend.
3. Backend lấy dữ liệu menu từ Database.
4. User chọn món/combo.
5. Nếu món lẻ thì chọn size và sauce.
6. User thêm item vào giỏ.
7. Backend cập nhật giỏ hàng.
8. User chọn đặt hàng.
9. Backend kiểm tra giỏ hàng, voucher, khu vực giao hàng.
10. Backend tính tổng tiền.
11. Backend tạo Order trạng thái PENDING_PAYMENT.
12. Frontend hiển thị đơn hàng chờ thanh toán.
```

## 7.3 UC-03: Thanh toán và theo dõi đơn hàng

Các bước tổng quan:

```text
1. User chọn thanh toán ví điện tử.
2. Frontend gửi yêu cầu thanh toán tới Backend.
3. Backend lấy thông tin Order.
4. Backend tạo giao dịch với Payment Gateway.
5. Gateway trả thông tin thanh toán.
6. User thực hiện thanh toán.
7. Gateway gửi kết quả về Backend.
8. Nếu thành công:
     Lưu transactionCode
     Payment = PAID
     Order = PENDING_CONFIRMATION
9. Nếu thất bại:
     Payment = FAILED
     Order = CANCELLED
10. User xem/theo dõi đơn hàng.
11. User hủy đơn nếu đơn đang PENDING_CONFIRMATION.
12. Nếu đã thanh toán, Payment chuyển sang REFUND_PENDING.
13. User đánh giá món/combo sau khi Order = COMPLETED.
```

## 7.4 UC-04: Quản lý menu, voucher và phí giao hàng

Các bước tổng quan:

```text
1. Admin truy cập trang quản trị.
2. Frontend yêu cầu dữ liệu quản lý.
3. Backend lấy menu, voucher, khu vực giao hàng từ Database.
4. Admin thêm/sửa/ẩn hiện menu hoặc combo.
5. Backend lưu Product, ProductVariant, Combo, ComboItem.
6. Admin thêm/sửa/bật tắt voucher.
7. Backend lưu Voucher và điều kiện sử dụng.
8. Admin thêm/sửa/bật tắt khu vực giao hàng.
9. Backend lưu DeliveryZone.
10. Frontend hiển thị kết quả cập nhật.
```

## 7.5 UC-05: Quản lý đơn hàng và user

Các bước tổng quan:

```text
1. Admin truy cập trang quản lý.
2. Frontend yêu cầu danh sách đơn hàng/user.
3. Backend truy vấn Database.
4. Admin chọn đơn hàng.
5. Backend trả chi tiết đơn.
6. Admin cập nhật trạng thái đơn.
7. Backend kiểm tra trạng thái hiện tại.
8. Nếu hợp lệ, Backend cập nhật trạng thái.
9. Nếu hủy đơn đã thanh toán, Backend gửi yêu cầu hoàn tiền.
10. Payment Gateway trả kết quả hoàn tiền.
11. Backend cập nhật Payment = REFUNDED.
12. Admin chọn user.
13. Backend trả thông tin user và lịch sử đơn.
14. Admin khóa/mở khóa user.
15. Backend cập nhật trạng thái user.
```

## 7.6 UC-06: Xem báo cáo

Các bước tổng quan:

```text
1. Admin truy cập trang báo cáo.
2. Frontend gửi yêu cầu lấy báo cáo.
3. Backend lấy đơn hàng đã hoàn thành.
4. Backend lấy payment đã thanh toán.
5. Backend tính doanh thu tuần/tháng.
6. Backend tổng hợp món bán chạy.
7. Backend tổng hợp combo bán chạy.
8. Frontend hiển thị dashboard báo cáo.
9. Nếu đổi bộ lọc thời gian, Backend tính lại báo cáo.
```

---

## 8. Class Diagram tổng quát đã thực hiện

## 8.1 Danh sách lớp chính

Class Diagram tổng quát hiện có các lớp:

```text
User
Category
Product
ProductVariant
Combo
ComboItem
Cart
CartItem
Order
OrderItem
Payment
Voucher
VoucherUsage
DeliveryZone
Rating
```

## 8.2 Quan hệ chính

```text
User sở hữu Cart
User đặt Order
User đánh giá Rating
User sử dụng VoucherUsage

Category phân loại Product
Product có nhiều ProductVariant
Combo bao gồm nhiều ComboItem
Product nằm trong ComboItem

Cart chứa CartItem
CartItem là ProductVariant hoặc Combo

Order gồm OrderItem
OrderItem là ProductVariant hoặc Combo
Order thanh toán bằng Payment
Order áp dụng Voucher
Order giao theo DeliveryZone

Voucher có nhiều VoucherUsage
Order ghi nhận VoucherUsage

Rating thuộc Order hoàn thành
Rating đánh giá Product hoặc Combo
```

## 8.3 Ghi chú về class diagram hiện tại

Class Diagram hiện tại phù hợp cho:

- Hiểu tổng quan hệ thống.
- Làm tài liệu phân tích thiết kế.
- Làm cơ sở để triển khai class/service/module.
- Làm đầu vào cho thiết kế ERD.

Tuy nhiên, nếu mục tiêu là thiết kế database chuẩn hóa cao đến BCNF, cần điều chỉnh thêm ở bước ERD.

---

## 9. Đánh giá chuẩn hóa database và BCNF

## 9.1 Kết luận sơ bộ

Class Diagram hiện tại **chưa đủ để khẳng định database đạt BCNF**.

Lý do:

- Class Diagram chưa thể hiện đầy đủ khóa chính, khóa ngoại, khóa ứng viên.
- Chưa xác định phụ thuộc hàm.
- Một số quan hệ đang dùng dạng đa hình.
- Một số thuộc tính là thuộc tính suy diễn hoặc cache.

## 9.2 Các điểm cần chú ý khi thiết kế CSDL

### 9.2.1 CartItem và OrderItem có quan hệ đa hình

Hiện tại:

```text
CartItem có thể trỏ đến ProductVariant hoặc Combo
OrderItem có thể trỏ đến ProductVariant hoặc Combo
```

Nếu thiết kế bảng bằng cách để cả hai cột nullable:

```text
cart_items(
  id,
  cart_id,
  item_type,
  product_variant_id,
  combo_id,
  quantity
)
```

và:

```text
order_items(
  id,
  order_id,
  item_type,
  product_variant_id,
  combo_id,
  quantity,
  price
)
```

thì cần constraint:

```text
Nếu item_type = PRODUCT_VARIANT:
  product_variant_id NOT NULL
  combo_id NULL

Nếu item_type = COMBO:
  combo_id NOT NULL
  product_variant_id NULL
```

Cách này triển khai được nhưng chưa tối ưu về chuẩn hóa.

### 9.2.2 Rating dùng targetType/targetId

Rating hiện tại có thể đánh giá Product hoặc Combo:

```text
ratings(
  id,
  user_id,
  order_id,
  target_type,
  target_id,
  star,
  created_at
)
```

Cách này dễ code nhưng DB khó enforce foreign key vì `target_id` có thể trỏ đến nhiều bảng.

### 9.2.3 avgRating là thuộc tính suy diễn

Trong class diagram có:

```text
Product.avgRating
Combo.avgRating
```

Điểm trung bình có thể tính từ bảng Rating, nên nếu muốn chuẩn hóa chặt thì không nên lưu trực tiếp trong bảng chính.

Nếu lưu, nên xem đây là cache/denormalized field.

### 9.2.4 Voucher.usedCount là thuộc tính suy diễn

`Voucher.usedCount` có thể tính từ `VoucherUsage`, nên không nên lưu nếu mục tiêu là chuẩn hóa chặt.

Nếu lưu để tối ưu hiệu năng, cần cơ chế đồng bộ.

### 9.2.5 Order lưu snapshot tiền

Các trường:

```text
subtotal
discountAmount
shippingFee
finalAmount
```

có thể tính từ OrderItem/Voucher/DeliveryZone, nhưng được phép lưu vì đây là snapshot nghiệp vụ tại thời điểm đặt hàng.

Việc lưu snapshot giúp đơn hàng cũ không bị thay đổi khi giá món, voucher hoặc phí giao hàng thay đổi.

---

## 10. Đề xuất mô hình database chuẩn hóa hơn cho Technical Architecture

## 10.1 Thêm bảng SellableItem

Để giảm quan hệ đa hình và thiết kế gần BCNF hơn, đề xuất thêm bảng:

```text
sellable_items
- id
- item_type
```

Trong đó:

```text
item_type = PRODUCT_VARIANT | COMBO
```

Ý nghĩa:

- ProductVariant là một loại item có thể bán.
- Combo cũng là một loại item có thể bán.
- CartItem, OrderItem và Rating có thể tham chiếu đến `sellable_items` thay vì phải trỏ riêng đến ProductVariant hoặc Combo.

## 10.2 ProductVariant sau khi chuẩn hóa

```text
product_variants
- id
- sellable_item_id
- product_id
- size
- sauce
- price
- is_available
- created_at
- updated_at
```

## 10.3 Combo sau khi chuẩn hóa

```text
combos
- id
- sellable_item_id
- name
- description
- price
- image
- is_available
- created_at
- updated_at
```

## 10.4 CartItem sau khi chuẩn hóa

```text
cart_items
- id
- cart_id
- sellable_item_id
- quantity
- created_at
- updated_at
```

Ưu điểm:

- Không cần `product_variant_id` và `combo_id` nullable.
- Không cần `item_type` trong CartItem.
- Foreign key rõ ràng.

## 10.5 OrderItem sau khi chuẩn hóa

```text
order_items
- id
- order_id
- sellable_item_id
- item_name_snapshot
- item_type_snapshot
- quantity
- unit_price_snapshot
- created_at
```

Ghi chú:

- `sellable_item_id` dùng để truy vết item gốc.
- Các trường snapshot giữ lịch sử đơn hàng.
- `item_type_snapshot` và `item_name_snapshot` giúp đơn hàng cũ vẫn đọc được nếu item gốc bị ẩn hoặc đổi tên.

## 10.6 Rating sau khi chuẩn hóa

```text
ratings
- id
- user_id
- order_id
- sellable_item_id
- star
- created_at
```

Ưu điểm:

- Không cần `targetType/targetId`.
- Có thể enforce foreign key rõ ràng.
- Đánh giá được cả ProductVariant và Combo qua cùng một bảng.

## 10.7 VoucherUsage

```text
voucher_usages
- id
- voucher_id
- user_id
- order_id
- used_at
```

Gợi ý constraint:

```text
UNIQUE(voucher_id, user_id, order_id)
```

Nếu mỗi user chỉ dùng một voucher tối đa N lần thì kiểm tra bằng query hoặc trigger/business logic.

---

## 11. Entity/table đề xuất cho bước thiết kế database

## 11.1 Nhóm tài khoản

```text
users
```

Gợi ý cột:

```text
id
name
email
password_hash
phone
address
role
status
created_at
updated_at
deleted_at
```

Constraint:

```text
UNIQUE(email)
role IN ('USER', 'ADMIN')
status IN ('ACTIVE', 'LOCKED')
```

## 11.2 Nhóm menu

```text
categories
products
product_variants
combos
combo_items
sellable_items
```

Gợi ý:

```text
categories(id, name, description, is_active, created_at, updated_at)

products(id, category_id, name, description, image, is_available, created_at, updated_at)

sellable_items(id, item_type, created_at)

product_variants(id, sellable_item_id, product_id, size, sauce, price, is_available, created_at, updated_at)

combos(id, sellable_item_id, name, description, price, image, is_available, created_at, updated_at)

combo_items(id, combo_id, product_id, quantity)
```

Lưu ý:

- Không lưu `avg_rating` nếu ưu tiên chuẩn hóa.
- Có thể tính rating bằng query hoặc materialized view/cache riêng.

## 11.3 Nhóm giỏ hàng

```text
carts
cart_items
```

Gợi ý:

```text
carts(id, user_id, created_at, updated_at)

cart_items(id, cart_id, sellable_item_id, quantity, created_at, updated_at)
```

Constraint:

```text
UNIQUE(cart_id, sellable_item_id)
quantity > 0
```

## 11.4 Nhóm đơn hàng

```text
orders
order_items
```

Gợi ý:

```text
orders(
  id,
  user_id,
  status,
  order_type,
  subtotal,
  discount_amount,
  shipping_fee,
  final_amount,
  delivery_zone_id,
  address,
  voucher_id,
  cancel_reason,
  cancelled_by,
  cancelled_at,
  created_at,
  updated_at
)
```

```text
order_items(
  id,
  order_id,
  sellable_item_id,
  item_name_snapshot,
  item_type_snapshot,
  quantity,
  unit_price_snapshot,
  created_at
)
```

Constraint:

```text
status IN ('PENDING_PAYMENT', 'PENDING_CONFIRMATION', 'PREPARING', 'COMPLETED', 'CANCELLED')
order_type IN ('DELIVERY', 'PICKUP')
cancelled_by IN ('USER', 'ADMIN', 'SYSTEM')
quantity > 0
unit_price_snapshot >= 0
```

## 11.5 Nhóm thanh toán

```text
payments
```

Gợi ý:

```text
payments(
  id,
  order_id,
  method,
  amount,
  status,
  transaction_code,
  paid_at,
  created_at,
  updated_at
)
```

Constraint:

```text
UNIQUE(order_id)
UNIQUE(transaction_code)
method IN ('MOMO', 'ZALOPAY')
status IN ('PENDING', 'PAID', 'FAILED', 'REFUND_PENDING', 'REFUNDED')
```

## 11.6 Nhóm voucher

```text
vouchers
voucher_usages
```

Gợi ý:

```text
vouchers(
  id,
  code,
  discount_percent,
  min_order_amount,
  start_date,
  end_date,
  usage_limit,
  usage_limit_per_user,
  status,
  created_at,
  updated_at
)
```

```text
voucher_usages(
  id,
  voucher_id,
  user_id,
  order_id,
  used_at
)
```

Constraint:

```text
UNIQUE(code)
discount_percent > 0
discount_percent <= 100
min_order_amount >= 0
```

Không nên lưu `used_count` nếu ưu tiên chuẩn hóa. Nếu cần hiệu năng, có thể cache trong bảng riêng hoặc materialized view.

## 11.7 Nhóm giao hàng

```text
delivery_zones
```

Gợi ý:

```text
delivery_zones(
  id,
  name,
  shipping_fee,
  is_active,
  created_at,
  updated_at
)
```

Constraint:

```text
shipping_fee >= 0
```

## 11.8 Nhóm đánh giá

```text
ratings
```

Gợi ý:

```text
ratings(
  id,
  user_id,
  order_id,
  sellable_item_id,
  star,
  created_at
)
```

Constraint:

```text
star BETWEEN 1 AND 5
UNIQUE(user_id, order_id, sellable_item_id)
```

Business rule:

```text
Chỉ cho insert Rating nếu:
- order.user_id = user_id
- order.status = COMPLETED
- sellable_item_id có trong order_items của order đó
```

---

## 12. Enum chuẩn đã chốt

## 12.1 Role

```text
USER
ADMIN
```

## 12.2 UserStatus

```text
ACTIVE
LOCKED
```

## 12.3 OrderType

```text
DELIVERY
PICKUP
```

## 12.4 OrderStatus

```text
PENDING_PAYMENT
PENDING_CONFIRMATION
PREPARING
COMPLETED
CANCELLED
```

## 12.5 PaymentMethod

```text
MOMO
ZALOPAY
```

## 12.6 PaymentStatus

```text
PENDING
PAID
FAILED
REFUND_PENDING
REFUNDED
```

## 12.7 ItemType / SellableItemType

```text
PRODUCT_VARIANT
COMBO
```

## 12.8 CancelledBy

```text
USER
ADMIN
SYSTEM
```

---

## 13. Ràng buộc nghiệp vụ quan trọng cho database

## 13.1 Tài khoản

```text
Email phải unique.
Password phải lưu dạng hash.
User bị khóa không được đăng nhập.
Không xóa cứng user đã có đơn.
```

## 13.2 Menu

```text
Product có nhiều ProductVariant.
ProductVariant mới là item món lẻ được bán.
Combo không có biến thể.
Combo có giá riêng do Admin nhập.
Combo gồm nhiều Product qua ComboItem.
Không xóa cứng Product/Combo đã phát sinh OrderItem.
```

## 13.3 Giỏ hàng

```text
Mỗi User có một Cart đang hoạt động.
CartItem phải có quantity > 0.
Nếu thêm cùng item, cộng dồn số lượng.
Backend tự tính tiền, không tin frontend.
```

## 13.4 Đặt hàng

```text
Chỉ user đã đăng nhập và active mới đặt được.
Giỏ hàng không được rỗng.
Delivery bắt buộc có deliveryZone và address.
Pickup có shippingFee = 0.
OrderItem phải lưu snapshot giá.
```

## 13.5 Voucher

```text
Một đơn chỉ dùng một voucher.
Voucher giảm theo phần trăm.
Voucher có thời hạn.
Voucher có minOrderAmount.
Voucher có usageLimit và usageLimitPerUser.
Voucher chỉ áp dụng trên subtotal, không áp dụng phí giao hàng.
```

## 13.6 Thanh toán

```text
Chỉ hỗ trợ MOMO và ZALOPAY.
Payment transactionCode cần unique.
Payment callback cần idempotent.
Thanh toán thành công:
  Payment = PAID
  Order = PENDING_CONFIRMATION
Thanh toán thất bại:
  Payment = FAILED
  Order = CANCELLED
```

## 13.7 Hủy đơn và hoàn tiền

```text
User chỉ hủy được đơn PENDING_CONFIRMATION.
Admin hủy được đơn PENDING_CONFIRMATION hoặc PREPARING.
Nếu đơn đã PAID bị hủy:
  Payment = REFUND_PENDING
Sau khi hoàn tiền:
  Payment = REFUNDED
Cần lưu cancelReason, cancelledBy, cancelledAt.
```

## 13.8 Đánh giá

```text
Chỉ đánh giá sau khi Order = COMPLETED.
Chỉ đánh giá item đã mua trong đơn.
Star từ 1 đến 5.
Mỗi user chỉ đánh giá mỗi item trong một đơn một lần.
```

## 13.9 Báo cáo

```text
Doanh thu chỉ tính:
  OrderStatus = COMPLETED
  PaymentStatus = PAID

Top bán chạy tính theo:
  SUM(order_items.quantity)

Tách riêng:
  Top ProductVariant/Product
  Top Combo
```

---

## 14. Gợi ý index cho Database Designer

```text
users.email

products.category_id
product_variants.product_id
product_variants.sellable_item_id
combos.sellable_item_id
combo_items.combo_id
combo_items.product_id

carts.user_id
cart_items.cart_id
cart_items.sellable_item_id

orders.user_id
orders.status
orders.order_type
orders.created_at
orders.voucher_id
orders.delivery_zone_id

order_items.order_id
order_items.sellable_item_id

payments.order_id
payments.transaction_code
payments.status

vouchers.code
vouchers.status
voucher_usages.voucher_id
voucher_usages.user_id
voucher_usages.order_id

delivery_zones.is_active

ratings.user_id
ratings.order_id
ratings.sellable_item_id
```

---

## 15. Checklist bàn giao cho Technical Architecture

Technical Architecture nên tiếp tục xử lý các việc sau:

```text
1. Chọn chiến lược authentication: JWT hoặc session.
2. Thiết kế RBAC với USER và ADMIN.
3. Chuyển class diagram sang ERD.
4. Quyết định có dùng sellable_items hay giữ polymorphic product_variant_id/combo_id.
5. Nếu ưu tiên BCNF, nên dùng sellable_items.
6. Xác định đầy đủ PK, FK, unique constraints.
7. Xác định check constraints cho enum và số tiền.
8. Quyết định dùng soft delete hay isAvailable/isActive.
9. Thiết kế flow payment callback idempotency.
10. Thiết kế refund flow.
11. Thiết kế snapshot dữ liệu trong OrderItem.
12. Thiết kế VoucherUsage để kiểm soát usageLimitPerUser.
13. Thiết kế query/report cho doanh thu tuần/tháng.
14. Thiết kế query/report cho top món/combo bán chạy.
15. Quyết định có cache avgRating/usedCount hay tính động.
```

---

## 16. Khuyến nghị cuối cho thiết kế CSDL

Để database dễ chuẩn hóa và dễ mở rộng, khuyến nghị Technical Architecture dùng hướng sau:

```text
Dùng sellable_items làm bảng trung gian cho các item có thể bán.
ProductVariant và Combo tham chiếu sellable_items.
CartItem, OrderItem và Rating tham chiếu sellable_items.
Không lưu avgRating và usedCount trong bảng chính nếu ưu tiên chuẩn hóa.
Lưu snapshot giá và tên item trong OrderItem để bảo toàn lịch sử đơn hàng.
Tách OrderStatus và PaymentStatus.
Dùng VoucherUsage để kiểm soát lượt dùng voucher.
Không xóa cứng dữ liệu đã phát sinh giao dịch.
```

Mô hình này giúp giảm nullable foreign key, tránh polymorphic association khó kiểm soát, và phù hợp hơn cho thiết kế ERD hướng tới BCNF.

---

## 17. Bộ tài liệu bàn giao đề xuất

Khi gửi cho Technical Architecture, nên gửi kèm 3 file:

```text
1. nghiep-vu-chi-tiet-he-thong-ban-ga-ran.md
2. tong-quan-he-thong-ban-ga-ran-cho-technical-architecture.md
3. tong-hop-thiet-ke-da-thuc-hien-he-thong-ban-ga-ran.md
```

Vai trò từng file:

```text
File 1: Chi tiết nghiệp vụ và business rules.
File 2: Tổng quan hệ thống, module, API gợi ý và entity chính.
File 3: Tổng hợp các sơ đồ đã làm, đánh giá BCNF và đề xuất mô hình database chuẩn hóa.
```
