-- ====================================================================
-- KỊCH BẢN THÊM DỮ LIỆU MẪU (SEED DATA) CHO FOOD SYSTEM (SQL SERVER)
-- Bấm [Execute] hoặc (F5) trong SQL Server Management Studio để chạy.
-- ====================================================================

BEGIN TRANSACTION;

-- 1. XÓA DỮ LIỆU CŨ (Tuỳ chọn: Nếu bạn muốn xoá sạch menu cũ thì xoá 2 dấu gạch ngang ở đầu các dòng dưới)
-- DELETE FROM ProductVariants;
-- DELETE FROM Products;
-- DELETE FROM Categories;
-- DELETE FROM DeliveryZones;
-- DELETE FROM SellableItems WHERE ItemType = 'PRODUCT_VARIANT';

-- ====================================================================
-- 2. THÊM KHU VỰC GIAO HÀNG (TP.HCM THEO KHOẢNG CÁCH THỰC TẾ)
-- ====================================================================
INSERT INTO delivery_zones(name, shipping_fee, is_active, created_at, updated_at) VALUES
-- Cực gần (Cùng khu vực cửa hàng)
(N'Thủ Đức', 10000, 1, GETDATE(), GETDATE()),
(N'Dĩ An (Bình Dương)', 10000, 1, GETDATE(), GETDATE()),

-- Gần (Lân cận Thủ Đức/Dĩ An)
(N'Quận 9', 15000, 1, GETDATE(), GETDATE()),
(N'Quận 2', 15000, 1, GETDATE(), GETDATE()),
(N'Bình Thạnh', 20000, 1, GETDATE(), GETDATE()),
(N'Thuận An (Bình Dương)', 20000, 1, GETDATE(), GETDATE()),

-- Trung bình (Khu vực trung tâm)
(N'Quận 1', 25000, 1, GETDATE(), GETDATE()),
(N'Phú Nhuận', 25000, 1, GETDATE(), GETDATE()),
(N'Gò Vấp', 25000, 1, GETDATE(), GETDATE()),
(N'Quận 3', 30000, 1, GETDATE(), GETDATE()),
(N'Quận 4', 30000, 1, GETDATE(), GETDATE()),

-- Xa (Phía Tây/Nam trung tâm)
(N'Quận 10', 35000, 1, GETDATE(), GETDATE()),
(N'Tân Bình', 35000, 1, GETDATE(), GETDATE()),
(N'Quận 5', 40000, 1, GETDATE(), GETDATE()),
(N'Quận 11', 40000, 1, GETDATE(), GETDATE()),
(N'Quận 12', 40000, 1, GETDATE(), GETDATE()),
(N'Biên Hòa (Đồng Nai)', 40000, 1, GETDATE(), GETDATE()),

-- Rất xa
(N'Quận 7', 45000, 1, GETDATE(), GETDATE()),
(N'Quận 8', 45000, 1, GETDATE(), GETDATE()),
(N'Tân Phú', 45000, 1, GETDATE(), GETDATE()),
(N'Quận 6', 50000, 1, GETDATE(), GETDATE()),
(N'Bình Tân', 50000, 1, GETDATE(), GETDATE()),

-- Ngoại thành
(N'Bình Chánh', 60000, 1, GETDATE(), GETDATE()),
(N'Nhà Bè', 60000, 1, GETDATE(), GETDATE()),
(N'Hóc Môn', 60000, 1, GETDATE(), GETDATE()),
(N'Củ Chi', 70000, 1, GETDATE(), GETDATE());

-- ====================================================================
-- 3. THÊM DANH MỤC (CATEGORIES) CLONE TỪ TEXAS CHICKEN
-- ====================================================================
PRINT N'Đang thêm danh mục...';
INSERT INTO categories(name, description, is_active, created_at, updated_at) VALUES
(N'Gà Rán Có Xương', N'Gà rán giòn rụm với hương vị độc bản', 1, GETDATE(), GETDATE()),
(N'Gà Không Xương', N'Gà Tenders không xương mềm mọng nước', 1, GETDATE(), GETDATE()),
(N'Burger & Wrap', N'Burger gà nguyên miếng chuẩn vị', 1, GETDATE(), GETDATE()),
(N'Món Ăn Kèm', N'Các món ăn kèm đặc trưng', 1, GETDATE(), GETDATE()),
(N'Sốt Chấm', N'Các loại sốt thêm', 1, GETDATE(), GETDATE()),
(N'Thức Uống', N'Giải khát sảng khoái', 1, GETDATE(), GETDATE());

DECLARE @CatGaCoXuong INT = (SELECT TOP 1 Id FROM categories WHERE Name = N'Gà Rán Có Xương' ORDER BY Id DESC);
DECLARE @CatGaKhongXuong INT = (SELECT TOP 1 Id FROM categories WHERE Name = N'Gà Không Xương' ORDER BY Id DESC);
DECLARE @CatBurger INT = (SELECT TOP 1 Id FROM categories WHERE Name = N'Burger & Wrap' ORDER BY Id DESC);
DECLARE @CatSide INT = (SELECT TOP 1 Id FROM categories WHERE Name = N'Món Ăn Kèm' ORDER BY Id DESC);
DECLARE @CatSauce INT = (SELECT TOP 1 Id FROM categories WHERE Name = N'Sốt Chấm' ORDER BY Id DESC);
DECLARE @CatDrink INT = (SELECT TOP 1 Id FROM categories WHERE Name = N'Thức Uống' ORDER BY Id DESC);

-- ====================================================================
-- 4. THÊM MÓN ĂN (PRODUCTS)
-- ====================================================================
PRINT N'Đang thêm món ăn...';
INSERT INTO products(category_id, name, description, image_url, is_available, created_at, updated_at) VALUES
(@CatGaCoXuong, N'1 Miếng Gà Giòn', N'1 Miếng gà rán tẩm bột chiên giòn, thịt mọng nước', 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?q=80&w=800&auto=format&fit=crop', 1, GETDATE(), GETDATE()),
(@CatGaCoXuong, N'2 Miếng Gà Giòn', N'Phần 2 miếng gà rán', 'https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?q=80&w=800&auto=format&fit=crop', 1, GETDATE(), GETDATE()),
(@CatGaCoXuong, N'Gà Sốt Bơ Tỏi', N'Gà chiên giòn rụm phủ sốt bơ tỏi và thảo mộc', 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?q=80&w=800&auto=format&fit=crop', 1, GETDATE(), GETDATE()),

(@CatGaKhongXuong, N'3 Miếng Gà Tenders', N'3 miếng gà không xương mềm ngon', 'https://images.unsplash.com/photo-1562967914-01efa7e87832?q=80&w=800&auto=format&fit=crop', 1, GETDATE(), GETDATE()),
(@CatGaKhongXuong, N'6 Miếng Gà Tenders', N'Phần lớn 6 miếng gà không xương', 'https://images.unsplash.com/photo-1562967914-01efa7e87832?q=80&w=800&auto=format&fit=crop', 1, GETDATE(), GETDATE()),

(@CatBurger, N'Burger Gà Giòn Cay', N'Vỏ bánh mềm, nhân gà giòn phủ sốt cay và xà lách', 'https://images.unsplash.com/photo-1615719413546-198b25453f85?q=80&w=800&auto=format&fit=crop', 1, GETDATE(), GETDATE()),
(@CatBurger, N'Burger Gà Cổ Điển', N'Burger gà truyền thống béo ngậy', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=800&auto=format&fit=crop', 1, GETDATE(), GETDATE()),

(@CatSide, N'Bánh Quy Bơ Mật Ong', N'Bánh nướng xốp xốp, phủ mật ong ngọt ngào đặc trưng', 'https://images.unsplash.com/photo-1590080874088-eec64895b423?q=80&w=800&auto=format&fit=crop', 1, GETDATE(), GETDATE()),
(@CatSide, N'Khoai Tây Chiên', N'Khoai tây chiên giòn rụm', 'https://images.unsplash.com/photo-1576107232684-1279f390859f?q=80&w=800&auto=format&fit=crop', 1, GETDATE(), GETDATE()),
(@CatSide, N'Bắp Cải Trộn (Coleslaw)', N'Salad bắp cải trộn mayonnaise thanh mát', 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?q=80&w=800&auto=format&fit=crop', 1, GETDATE(), GETDATE()),

(@CatSauce, N'Sốt Chấm', N'Các loại sốt chấm thêm', 'https://images.unsplash.com/photo-1585032824635-c8bc9118c7ea?q=80&w=800&auto=format&fit=crop', 1, GETDATE(), GETDATE()),

(@CatDrink, N'Nước Ngọt', N'Nước giải khát có gas mát lạnh', 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=800&auto=format&fit=crop', 1, GETDATE(), GETDATE());

-- Lưu ID món ăn
DECLARE @P_1Mieng INT = (SELECT TOP 1 Id FROM products WHERE Name = N'1 Miếng Gà Giòn' ORDER BY Id DESC);
DECLARE @P_2Mieng INT = (SELECT TOP 1 Id FROM products WHERE Name = N'2 Miếng Gà Giòn' ORDER BY Id DESC);
DECLARE @P_BoToi INT = (SELECT TOP 1 Id FROM products WHERE Name = N'Gà Sốt Bơ Tỏi' ORDER BY Id DESC);
DECLARE @P_Ten3 INT = (SELECT TOP 1 Id FROM products WHERE Name = N'3 Miếng Gà Tenders' ORDER BY Id DESC);
DECLARE @P_Ten6 INT = (SELECT TOP 1 Id FROM products WHERE Name = N'6 Miếng Gà Tenders' ORDER BY Id DESC);
DECLARE @P_BurCay INT = (SELECT TOP 1 Id FROM products WHERE Name = N'Burger Gà Giòn Cay' ORDER BY Id DESC);
DECLARE @P_BurCd INT = (SELECT TOP 1 Id FROM products WHERE Name = N'Burger Gà Cổ Điển' ORDER BY Id DESC);
DECLARE @P_BanhQuy INT = (SELECT TOP 1 Id FROM products WHERE Name = N'Bánh Quy Bơ Mật Ong' ORDER BY Id DESC);
DECLARE @P_Khoai INT = (SELECT TOP 1 Id FROM products WHERE Name = N'Khoai Tây Chiên' ORDER BY Id DESC);
DECLARE @P_Coleslaw INT = (SELECT TOP 1 Id FROM products WHERE Name = N'Bắp Cải Trộn (Coleslaw)' ORDER BY Id DESC);
DECLARE @P_Sot INT = (SELECT TOP 1 Id FROM products WHERE Name = N'Sốt Chấm' ORDER BY Id DESC);
DECLARE @P_Nuoc INT = (SELECT TOP 1 Id FROM products WHERE Name = N'Nước Ngọt' ORDER BY Id DESC);

-- ====================================================================
-- 5. THÊM BIẾN THỂ (VARIANTS) + SELLABLE ITEMS
-- Do EF Core chia bảng SellableItem và ProductVariant, ta cần tạo SellableItem trước
-- ====================================================================
PRINT N'Đang thêm các biến thể món ăn...';
DECLARE @SellableId INT;

-- Hàm tiện ích chèn biến thể
-- Dùng con trỏ hoặc vòng lặp là chuẩn xác nhất, nhưng ta viết dạng batch execution
DECLARE @Variants TABLE (product_id INT, size NVARCHAR(50), sauce NVARCHAR(50), price DECIMAL(18,2));

INSERT INTO @Variants VALUES
(@P_1Mieng, N'Tiêu chuẩn', N'Giòn Cay', 45000), (@P_1Mieng, N'Tiêu chuẩn', N'Không Cay', 45000),
(@P_2Mieng, N'Tiêu chuẩn', N'Giòn Cay', 85000), (@P_2Mieng, N'Tiêu chuẩn', N'Không Cay', 85000),
(@P_BoToi, N'Tiêu chuẩn', N'Bơ Tỏi', 49000),

(@P_Ten3, N'Tiêu chuẩn', N'Cay', 60000), (@P_Ten3, N'Tiêu chuẩn', N'Không Cay', 60000),
(@P_Ten6, N'Tiêu chuẩn', N'Cay', 115000), (@P_Ten6, N'Tiêu chuẩn', N'Không Cay', 115000),

(@P_BurCay, N'Tiêu chuẩn', N'Mặc định', 55000),
(@P_BurCd, N'Tiêu chuẩn', N'Mặc định', 49000),

(@P_BanhQuy, N'1 Cái', N'Mặc định', 19000), (@P_BanhQuy, N'3 Cái', N'Mặc định', 49000),
(@P_Khoai, N'Vừa (M)', N'Mặc định', 25000), (@P_Khoai, N'Lớn (L)', N'Mặc định', 35000),
(@P_Coleslaw, N'Vừa (M)', N'Mặc định', 25000), (@P_Coleslaw, N'Lớn (L)', N'Mặc định', 39000),

(@P_Sot, N'2 Gói', N'Tương Ớt', 5000), (@P_Sot, N'4 Gói', N'Tương Ớt', 10000), (@P_Sot, N'6 Gói', N'Tương Ớt', 15000),
(@P_Sot, N'2 Gói', N'Tương Cà', 5000), (@P_Sot, N'4 Gói', N'Tương Cà', 10000), (@P_Sot, N'6 Gói', N'Tương Cà', 15000),

(@P_Nuoc, N'Vừa (M)', N'Coca Cola', 18000), (@P_Nuoc, N'Vừa (M)', N'Sprite', 18000), (@P_Nuoc, N'Vừa (M)', N'Fanta', 18000),
(@P_Nuoc, N'Lớn (L)', N'Coca Cola', 25000), (@P_Nuoc, N'Lớn (L)', N'Sprite', 25000), (@P_Nuoc, N'Lớn (L)', N'Fanta', 25000);

-- Vòng lặp insert
DECLARE @pId INT, @sz NVARCHAR(50), @sc NVARCHAR(50), @pr DECIMAL(18,2);
DECLARE cur CURSOR FOR SELECT product_id, Size, Sauce, Price FROM @Variants;
OPEN cur;
FETCH NEXT FROM cur INTO @pId, @sz, @sc, @pr;
WHILE @@FETCH_STATUS = 0
BEGIN
    INSERT INTO sellable_items(item_type) VALUES ('PRODUCT_VARIANT');
    SET @SellableId = SCOPE_IDENTITY();
    
    INSERT INTO product_variants(sellable_item_id, product_id, size, sauce, price, created_at, updated_at)
    VALUES (@SellableId, @pId, @sz, @sc, @pr, GETDATE(), GETDATE());
    
    FETCH NEXT FROM cur INTO @pId, @sz, @sc, @pr;
END;
CLOSE cur;
DEALLOCATE cur;

COMMIT TRANSACTION;
PRINT N'Thêm dữ liệu thành công! Hãy tải lại trang web để xem thành quả.';
