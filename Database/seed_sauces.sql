USE FoodSystem;
GO

DECLARE @CatSide INT = 4;

IF NOT EXISTS (SELECT * FROM products WHERE name = N'Sốt Chấm')
BEGIN
    INSERT INTO products(category_id, name, description, image_url, is_available, created_at, updated_at) 
    VALUES (@CatSide, N'Sốt Chấm', N'Các loại sốt chấm thêm', 'https://images.unsplash.com/photo-1585032824635-c8bc9118c7ea?q=80&w=800&auto=format&fit=crop', 1, GETDATE(), GETDATE());
END

DECLARE @P_Sot INT = (SELECT TOP 1 Id FROM products WHERE Name = N'Sốt Chấm' ORDER BY Id DESC);

DECLARE @Variants TABLE (size NVARCHAR(50), sauce NVARCHAR(50), price DECIMAL(18,2));
INSERT INTO @Variants VALUES
(N'2 Gói', N'Tương Ớt', 5000), (N'4 Gói', N'Tương Ớt', 10000), (N'6 Gói', N'Tương Ớt', 15000),
(N'2 Gói', N'Tương Cà', 5000), (N'4 Gói', N'Tương Cà', 10000), (N'6 Gói', N'Tương Cà', 15000);

DECLARE @sz NVARCHAR(50), @sc NVARCHAR(50), @pr DECIMAL(18,2);
DECLARE cur CURSOR FOR SELECT size, sauce, price FROM @Variants;
OPEN cur;
FETCH NEXT FROM cur INTO @sz, @sc, @pr;
WHILE @@FETCH_STATUS = 0
BEGIN
    IF NOT EXISTS (SELECT * FROM product_variants WHERE product_id = @P_Sot AND size = @sz AND sauce = @sc)
    BEGIN
        DECLARE @SellableId INT;
        INSERT INTO sellable_items(item_type) VALUES ('PRODUCT_VARIANT');
        SET @SellableId = SCOPE_IDENTITY();
        
        INSERT INTO product_variants(sellable_item_id, product_id, size, sauce, price, created_at, updated_at)
        VALUES (@SellableId, @P_Sot, @sz, @sc, @pr, GETDATE(), GETDATE());
    END
    FETCH NEXT FROM cur INTO @sz, @sc, @pr;
END;
CLOSE cur;
DEALLOCATE cur;
GO
