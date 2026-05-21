BEGIN TRANSACTION;

DECLARE @now DATETIME2(0) = SYSUTCDATETIME();
DECLARE @start DATETIME2(0) = DATEADD(day, -1, @now);
DECLARE @end DATETIME2(0) = DATEADD(year, 1, @now);

DECLARE @P_Ga1 BIGINT = (SELECT TOP 1 id FROM dbo.products WHERE name = N'1 Miếng Gà Giòn' AND deleted_at IS NULL ORDER BY id);
DECLARE @P_Ga2 BIGINT = (SELECT TOP 1 id FROM dbo.products WHERE name = N'2 Miếng Gà Giòn' AND deleted_at IS NULL ORDER BY id);
DECLARE @P_Tenders3 BIGINT = (SELECT TOP 1 id FROM dbo.products WHERE name LIKE N'3 Miếng Gà%' AND deleted_at IS NULL ORDER BY id);
DECLARE @P_Tenders6 BIGINT = (SELECT TOP 1 id FROM dbo.products WHERE name LIKE N'6 Miếng Gà%' AND deleted_at IS NULL ORDER BY id);
DECLARE @P_Khoai BIGINT = (SELECT TOP 1 id FROM dbo.products WHERE name = N'Khoai Tây Chiên' AND deleted_at IS NULL ORDER BY id);
DECLARE @P_Coleslaw BIGINT = (SELECT TOP 1 id FROM dbo.products WHERE name LIKE N'Bắp Cải Trộn%' AND deleted_at IS NULL ORDER BY id);
DECLARE @P_Nuoc BIGINT = (SELECT TOP 1 id FROM dbo.products WHERE name = N'Nước Ngọt' AND deleted_at IS NULL ORDER BY id);

IF @P_Ga1 IS NULL OR @P_Ga2 IS NULL OR @P_Tenders3 IS NULL OR @P_Tenders6 IS NULL
    OR @P_Khoai IS NULL OR @P_Coleslaw IS NULL OR @P_Nuoc IS NULL
BEGIN
    THROW 51090, N'Thiếu dữ liệu món ăn bắt buộc. Hãy chạy Database/seed_data.sql trước.', 1;
END;

DECLARE @ComboSeed TABLE (
    name NVARCHAR(200),
    description NVARCHAR(2000),
    price DECIMAL(18,2),
    image_url NVARCHAR(1000)
);

INSERT INTO @ComboSeed(name, description, price, image_url) VALUES
(N'Combo 1 Người', N'1 miếng gà giòn, khoai vừa và nước vừa.', 79000, 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?q=80&w=800&auto=format&fit=crop'),
(N'Combo 2 Người', N'2 miếng gà giòn, khoai lớn và 2 nước vừa.', 149000, 'https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?q=80&w=800&auto=format&fit=crop'),
(N'Combo Gà Không Xương', N'3 miếng gà không xương, khoai vừa và nước vừa.', 89000, 'https://images.unsplash.com/photo-1562967914-01efa7e87832?q=80&w=800&auto=format&fit=crop'),
(N'Combo Gia Đình', N'6 miếng gà không xương, 2 khoai lớn, xà lách trộn lớn và 3 nước vừa.', 269000, 'https://images.unsplash.com/photo-1562967914-01efa7e87832?q=80&w=800&auto=format&fit=crop');

DECLARE @comboName NVARCHAR(200), @comboDesc NVARCHAR(2000), @comboPrice DECIMAL(18,2), @comboImage NVARCHAR(1000), @sellableId BIGINT, @comboId BIGINT;
DECLARE combo_cur CURSOR LOCAL FAST_FORWARD FOR SELECT name, description, price, image_url FROM @ComboSeed;
OPEN combo_cur;
FETCH NEXT FROM combo_cur INTO @comboName, @comboDesc, @comboPrice, @comboImage;
WHILE @@FETCH_STATUS = 0
BEGIN
    IF NOT EXISTS (SELECT 1 FROM dbo.combos WHERE name = @comboName)
    BEGIN
        INSERT INTO dbo.sellable_items(item_type) VALUES ('COMBO');
        SET @sellableId = SCOPE_IDENTITY();

        INSERT INTO dbo.combos(sellable_item_id, name, description, price, image_url, created_at, updated_at)
        VALUES (@sellableId, @comboName, @comboDesc, @comboPrice, @comboImage, @now, @now);
    END;

    SET @comboId = (SELECT id FROM dbo.combos WHERE name = @comboName);

    IF @comboName = N'Combo 1 Người'
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM dbo.combo_items WHERE combo_id = @comboId AND product_id = @P_Ga1) INSERT INTO dbo.combo_items(combo_id, product_id, quantity, created_at, updated_at) VALUES (@comboId, @P_Ga1, 1, @now, @now);
        IF NOT EXISTS (SELECT 1 FROM dbo.combo_items WHERE combo_id = @comboId AND product_id = @P_Khoai) INSERT INTO dbo.combo_items(combo_id, product_id, quantity, created_at, updated_at) VALUES (@comboId, @P_Khoai, 1, @now, @now);
        IF NOT EXISTS (SELECT 1 FROM dbo.combo_items WHERE combo_id = @comboId AND product_id = @P_Nuoc) INSERT INTO dbo.combo_items(combo_id, product_id, quantity, created_at, updated_at) VALUES (@comboId, @P_Nuoc, 1, @now, @now);
    END;
    IF @comboName = N'Combo 2 Người'
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM dbo.combo_items WHERE combo_id = @comboId AND product_id = @P_Ga2) INSERT INTO dbo.combo_items(combo_id, product_id, quantity, created_at, updated_at) VALUES (@comboId, @P_Ga2, 1, @now, @now);
        IF NOT EXISTS (SELECT 1 FROM dbo.combo_items WHERE combo_id = @comboId AND product_id = @P_Khoai) INSERT INTO dbo.combo_items(combo_id, product_id, quantity, created_at, updated_at) VALUES (@comboId, @P_Khoai, 1, @now, @now);
        IF NOT EXISTS (SELECT 1 FROM dbo.combo_items WHERE combo_id = @comboId AND product_id = @P_Nuoc) INSERT INTO dbo.combo_items(combo_id, product_id, quantity, created_at, updated_at) VALUES (@comboId, @P_Nuoc, 2, @now, @now);
    END;
    IF @comboName = N'Combo Gà Không Xương'
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM dbo.combo_items WHERE combo_id = @comboId AND product_id = @P_Tenders3) INSERT INTO dbo.combo_items(combo_id, product_id, quantity, created_at, updated_at) VALUES (@comboId, @P_Tenders3, 1, @now, @now);
        IF NOT EXISTS (SELECT 1 FROM dbo.combo_items WHERE combo_id = @comboId AND product_id = @P_Khoai) INSERT INTO dbo.combo_items(combo_id, product_id, quantity, created_at, updated_at) VALUES (@comboId, @P_Khoai, 1, @now, @now);
        IF NOT EXISTS (SELECT 1 FROM dbo.combo_items WHERE combo_id = @comboId AND product_id = @P_Nuoc) INSERT INTO dbo.combo_items(combo_id, product_id, quantity, created_at, updated_at) VALUES (@comboId, @P_Nuoc, 1, @now, @now);
    END;
    IF @comboName = N'Combo Gia Đình'
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM dbo.combo_items WHERE combo_id = @comboId AND product_id = @P_Tenders6) INSERT INTO dbo.combo_items(combo_id, product_id, quantity, created_at, updated_at) VALUES (@comboId, @P_Tenders6, 1, @now, @now);
        IF NOT EXISTS (SELECT 1 FROM dbo.combo_items WHERE combo_id = @comboId AND product_id = @P_Khoai) INSERT INTO dbo.combo_items(combo_id, product_id, quantity, created_at, updated_at) VALUES (@comboId, @P_Khoai, 2, @now, @now);
        IF NOT EXISTS (SELECT 1 FROM dbo.combo_items WHERE combo_id = @comboId AND product_id = @P_Coleslaw) INSERT INTO dbo.combo_items(combo_id, product_id, quantity, created_at, updated_at) VALUES (@comboId, @P_Coleslaw, 1, @now, @now);
        IF NOT EXISTS (SELECT 1 FROM dbo.combo_items WHERE combo_id = @comboId AND product_id = @P_Nuoc) INSERT INTO dbo.combo_items(combo_id, product_id, quantity, created_at, updated_at) VALUES (@comboId, @P_Nuoc, 3, @now, @now);
    END;

    FETCH NEXT FROM combo_cur INTO @comboName, @comboDesc, @comboPrice, @comboImage;
END;
CLOSE combo_cur;
DEALLOCATE combo_cur;

MERGE dbo.vouchers AS target
USING (VALUES
    (N'WELCOME10', CAST(10 AS DECIMAL(5,2)), CAST(30000 AS DECIMAL(18,2)), CAST(0 AS DECIMAL(5,2)), CAST(100000 AS DECIMAL(18,2)), NULL, 1),
    (N'GARAN20', CAST(20 AS DECIMAL(5,2)), CAST(50000 AS DECIMAL(18,2)), CAST(0 AS DECIMAL(5,2)), CAST(200000 AS DECIMAL(18,2)), 100, 2),
    (N'FREESHIP', CAST(0 AS DECIMAL(5,2)), NULL, CAST(100 AS DECIMAL(5,2)), CAST(150000 AS DECIMAL(18,2)), 200, 3),
    (N'COMBO15', CAST(15 AS DECIMAL(5,2)), CAST(40000 AS DECIMAL(18,2)), CAST(100 AS DECIMAL(5,2)), CAST(250000 AS DECIMAL(18,2)), 50, 1),
    (N'SUMMER25', CAST(25 AS DECIMAL(5,2)), CAST(70000 AS DECIMAL(18,2)), CAST(50 AS DECIMAL(5,2)), CAST(300000 AS DECIMAL(18,2)), 500, 5)
) AS source(code, discount_percent, max_discount_amount, shipping_discount_percent, min_order_amount, usage_limit, usage_limit_per_user)
ON target.code = source.code
WHEN MATCHED THEN UPDATE SET
    discount_percent = source.discount_percent,
    max_discount_amount = source.max_discount_amount,
    shipping_discount_percent = source.shipping_discount_percent,
    min_order_amount = source.min_order_amount,
    usage_limit = source.usage_limit,
    usage_limit_per_user = source.usage_limit_per_user,
    status = 'ACTIVE',
    starts_at = @start,
    ends_at = @end,
    updated_at = @now
WHEN NOT MATCHED THEN INSERT (code, discount_percent, max_discount_amount, shipping_discount_percent, min_order_amount, starts_at, ends_at, usage_limit, usage_limit_per_user, status, created_at, updated_at)
VALUES (source.code, source.discount_percent, source.max_discount_amount, source.shipping_discount_percent, source.min_order_amount, @start, @end, source.usage_limit, source.usage_limit_per_user, 'ACTIVE', @now, @now);

COMMIT TRANSACTION;
