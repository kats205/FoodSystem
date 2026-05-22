/* Trigger-only patch: run this if tables already exist but trigger creation failed. */
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF OBJECT_ID(N'dbo.trg_product_variants_validate_sellable_type', N'TR') IS NOT NULL
    DROP TRIGGER dbo.trg_product_variants_validate_sellable_type;
GO

IF OBJECT_ID(N'dbo.trg_combos_validate_sellable_type', N'TR') IS NOT NULL
    DROP TRIGGER dbo.trg_combos_validate_sellable_type;
GO

IF OBJECT_ID(N'dbo.trg_cart_items_validate_sellable_active', N'TR') IS NOT NULL
    DROP TRIGGER dbo.trg_cart_items_validate_sellable_active;
GO

IF OBJECT_ID(N'dbo.trg_order_items_validate_snapshot_type', N'TR') IS NOT NULL
    DROP TRIGGER dbo.trg_order_items_validate_snapshot_type;
GO

IF OBJECT_ID(N'dbo.trg_orders_validate_status_transition', N'TR') IS NOT NULL
    DROP TRIGGER dbo.trg_orders_validate_status_transition;
GO

IF OBJECT_ID(N'dbo.trg_payments_validate_status_transition', N'TR') IS NOT NULL
    DROP TRIGGER dbo.trg_payments_validate_status_transition;
GO

IF OBJECT_ID(N'dbo.trg_payments_validate_amount_matches_order', N'TR') IS NOT NULL
    DROP TRIGGER dbo.trg_payments_validate_amount_matches_order;
GO

IF OBJECT_ID(N'dbo.trg_voucher_usages_validate_rules', N'TR') IS NOT NULL
    DROP TRIGGER dbo.trg_voucher_usages_validate_rules;
GO

IF OBJECT_ID(N'dbo.trg_ratings_validate_completed_paid_order', N'TR') IS NOT NULL
    DROP TRIGGER dbo.trg_ratings_validate_completed_paid_order;
GO

/* ============================================================================
   CHECK CONSTRAINTS PATCH
   Thêm đầy đủ các status: CONFIRMED, READY, DELIVERING
   (Chạy 1 lần nếu DB đã tồn tại với constraints cũ)
============================================================================ */

-- Cập nhật constraint status trên bảng orders
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'ck_orders_status' AND parent_object_id = OBJECT_ID('orders'))
    ALTER TABLE dbo.orders DROP CONSTRAINT ck_orders_status;
GO
ALTER TABLE dbo.orders ADD CONSTRAINT ck_orders_status
    CHECK (status IN (
        'PENDING_PAYMENT', 'PENDING_CONFIRMATION', 'CONFIRMED',
        'PREPARING', 'READY', 'DELIVERING', 'COMPLETED', 'CANCELLED'
    ));
GO

-- Cập nhật constraint new_status trên bảng order_status_histories
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'ck_order_status_histories_new_status' AND parent_object_id = OBJECT_ID('order_status_histories'))
    ALTER TABLE dbo.order_status_histories DROP CONSTRAINT ck_order_status_histories_new_status;
GO
ALTER TABLE dbo.order_status_histories ADD CONSTRAINT ck_order_status_histories_new_status
    CHECK (new_status IN (
        'PENDING_PAYMENT', 'PENDING_CONFIRMATION', 'CONFIRMED',
        'PREPARING', 'READY', 'DELIVERING', 'COMPLETED', 'CANCELLED'
    ));
GO

-- Cập nhật constraint old_status trên bảng order_status_histories
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'ck_order_status_histories_old_status' AND parent_object_id = OBJECT_ID('order_status_histories'))
    ALTER TABLE dbo.order_status_histories DROP CONSTRAINT ck_order_status_histories_old_status;
GO
ALTER TABLE dbo.order_status_histories ADD CONSTRAINT ck_order_status_histories_old_status
    CHECK (old_status IS NULL OR old_status IN (
        'PENDING_PAYMENT', 'PENDING_CONFIRMATION', 'CONFIRMED',
        'PREPARING', 'READY', 'DELIVERING', 'COMPLETED', 'CANCELLED'
    ));
GO

/* ============================================================================
   DATA QUALITY TRIGGERS
============================================================================ */

CREATE TRIGGER dbo.trg_product_variants_validate_sellable_type
ON dbo.product_variants
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM inserted i
        JOIN dbo.sellable_items si ON si.id = i.sellable_item_id
        WHERE si.item_type <> 'PRODUCT_VARIANT'
    )
    BEGIN
        RAISERROR(N'[51001] product_variants.sellable_item_id must reference a sellable_items row with item_type = PRODUCT_VARIANT.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END
END;
GO

CREATE TRIGGER dbo.trg_combos_validate_sellable_type
ON dbo.combos
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM inserted i
        JOIN dbo.sellable_items si ON si.id = i.sellable_item_id
        WHERE si.item_type <> 'COMBO'
    )
    BEGIN
        RAISERROR(N'[51002] combos.sellable_item_id must reference a sellable_items row with item_type = COMBO.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END
END;
GO

CREATE TRIGGER dbo.trg_cart_items_validate_sellable_active
ON dbo.cart_items
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM inserted i
        JOIN dbo.sellable_items si ON si.id = i.sellable_item_id
        WHERE si.is_active = 0 OR si.deleted_at IS NOT NULL
    )
    BEGIN
        RAISERROR(N'[51003] Cannot add inactive or deleted sellable item to cart.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END
END;
GO

CREATE TRIGGER dbo.trg_order_items_validate_snapshot_type
ON dbo.order_items
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM inserted i
        JOIN dbo.sellable_items si ON si.id = i.sellable_item_id
        WHERE si.item_type <> i.item_type_snapshot
    )
    BEGIN
        RAISERROR(N'[51004] order_items.item_type_snapshot must match sellable_items.item_type at order creation time.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END
END;
GO

CREATE TRIGGER dbo.trg_orders_validate_status_transition
ON dbo.orders
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF UPDATE(status)
    BEGIN
        IF EXISTS (
            SELECT 1
            FROM inserted i
            JOIN deleted d ON d.id = i.id
            WHERE i.status <> d.status
              AND NOT (
                -- DELIVERY flow (SePay webhook -> auto CONFIRMED)
                    (d.status = 'PENDING_PAYMENT'      AND i.status IN ('CONFIRMED', 'PENDING_CONFIRMATION', 'CANCELLED'))
                 OR (d.status = 'CONFIRMED'            AND i.status IN ('PREPARING', 'COMPLETED', 'CANCELLED'))
                 OR (d.status = 'PREPARING'            AND i.status IN ('READY', 'DELIVERING', 'COMPLETED', 'CANCELLED'))
                 OR (d.status = 'DELIVERING'           AND i.status IN ('COMPLETED', 'CANCELLED'))
                -- DINE_IN flow (admin confirms manually)
                 OR (d.status = 'PENDING_CONFIRMATION' AND i.status IN ('CONFIRMED', 'PREPARING', 'CANCELLED'))
                 OR (d.status = 'READY'                AND i.status IN ('COMPLETED', 'CANCELLED'))
              )
        )
        BEGIN
            RAISERROR(N'[51005] Invalid order status transition.', 16, 1);
            ROLLBACK TRANSACTION;
            RETURN;
        END
    END
END;
GO

CREATE TRIGGER dbo.trg_payments_validate_status_transition
ON dbo.payments
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF UPDATE(status)
    BEGIN
        IF EXISTS (
            SELECT 1
            FROM inserted i
            JOIN deleted d ON d.id = i.id
            WHERE i.status <> d.status
              AND NOT (
                    (d.status = 'PENDING' AND i.status IN ('PAID', 'FAILED'))
                 OR (d.status = 'PAID' AND i.status = 'REFUND_PENDING')
                 OR (d.status = 'REFUND_PENDING' AND i.status = 'REFUNDED')
              )
        )
        BEGIN
            RAISERROR(N'[51006] Invalid payment status transition.', 16, 1);
            ROLLBACK TRANSACTION;
            RETURN;
        END
    END
END;
GO

CREATE TRIGGER dbo.trg_payments_validate_amount_matches_order
ON dbo.payments
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM inserted i
        JOIN dbo.orders o ON o.id = i.order_id
        WHERE i.amount <> o.final_amount
    )
    BEGIN
        RAISERROR(N'[51007] Payment amount must match order final_amount.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END
END;
GO

CREATE TRIGGER dbo.trg_voucher_usages_validate_rules
ON dbo.voucher_usages
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM inserted i
        JOIN dbo.orders o ON o.id = i.order_id
        WHERE o.user_id <> i.user_id
           OR o.voucher_id IS NULL
           OR o.voucher_id <> i.voucher_id
    )
    BEGIN
        RAISERROR(N'[51008] Voucher usage must match order user_id and order voucher_id.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;

    IF EXISTS (
        SELECT 1
        FROM dbo.vouchers v
        JOIN (
            SELECT voucher_id, COUNT(*) AS usage_count
            FROM dbo.voucher_usages
            GROUP BY voucher_id
        ) u ON u.voucher_id = v.id
        WHERE v.usage_limit IS NOT NULL
          AND u.usage_count > v.usage_limit
    )
    BEGIN
        RAISERROR(N'[51009] Voucher total usage_limit exceeded.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;

    IF EXISTS (
        SELECT 1
        FROM dbo.vouchers v
        JOIN (
            SELECT voucher_id, user_id, COUNT(*) AS usage_count
            FROM dbo.voucher_usages
            GROUP BY voucher_id, user_id
        ) u ON u.voucher_id = v.id
        WHERE v.usage_limit_per_user IS NOT NULL
          AND u.usage_count > v.usage_limit_per_user
    )
    BEGIN
        RAISERROR(N'[51010] Voucher usage_limit_per_user exceeded.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END;
END;
GO

CREATE TRIGGER dbo.trg_ratings_validate_completed_paid_order
ON dbo.ratings
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM inserted i
        JOIN dbo.order_items oi ON oi.id = i.order_item_id
        JOIN dbo.orders o ON o.id = oi.order_id
        LEFT JOIN dbo.payments p ON p.order_id = o.id
        WHERE o.status <> 'COMPLETED'
           OR p.id IS NULL
           OR p.status <> 'PAID'
    )
    BEGIN
        RAISERROR(N'[51011] Ratings are allowed only for order items in COMPLETED orders with PAID payment.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END
END;
GO
