IF COL_LENGTH('dbo.vouchers', 'max_discount_amount') IS NULL
BEGIN
    ALTER TABLE dbo.vouchers ADD max_discount_amount DECIMAL(18,2) NULL;
END;
GO

IF COL_LENGTH('dbo.vouchers', 'shipping_discount_percent') IS NULL
BEGIN
    ALTER TABLE dbo.vouchers ADD shipping_discount_percent DECIMAL(5,2) NOT NULL
        CONSTRAINT df_vouchers_shipping_discount DEFAULT (0);
END;
GO

IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'ck_vouchers_discount_percent')
BEGIN
    ALTER TABLE dbo.vouchers DROP CONSTRAINT ck_vouchers_discount_percent;
END;
GO

ALTER TABLE dbo.vouchers ADD CONSTRAINT ck_vouchers_discount_percent
    CHECK (discount_percent >= 0 AND discount_percent <= 100);
GO

IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'ck_vouchers_shipping_discount_percent')
BEGIN
    ALTER TABLE dbo.vouchers ADD CONSTRAINT ck_vouchers_shipping_discount_percent
        CHECK (shipping_discount_percent >= 0 AND shipping_discount_percent <= 100);
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'ck_vouchers_has_benefit')
BEGIN
    ALTER TABLE dbo.vouchers ADD CONSTRAINT ck_vouchers_has_benefit
        CHECK (discount_percent > 0 OR shipping_discount_percent > 0);
END;
GO

IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'ck_vouchers_max_discount')
BEGIN
    ALTER TABLE dbo.vouchers ADD CONSTRAINT ck_vouchers_max_discount
        CHECK (max_discount_amount IS NULL OR max_discount_amount > 0);
END;
GO

IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'ck_payments_method')
BEGIN
    ALTER TABLE dbo.payments DROP CONSTRAINT ck_payments_method;
END;
GO

ALTER TABLE dbo.payments ADD CONSTRAINT ck_payments_method
    CHECK (method IN ('VIETQR', 'PAY_AT_STORE'));
GO
