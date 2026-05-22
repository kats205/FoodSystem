/*
================================================================================
SQL Server Database Schema
Project: Online Fried Chicken Ordering System
Target DBMS: Microsoft SQL Server
Design goal: 3NF-oriented relational schema with normalized sellable_items model.

Important assumptions:
1. Payment method is VIETQR, replacing earlier MoMo/ZaloPay references in legacy docs.
2. SQL Server does not support native enum types; enums are implemented by VARCHAR + CHECK.
3. ProductVariant and Combo are both sellable entities through sellable_items.
4. ratings reference order_items, not target_type + target_id. sellable_item_id is derived
   through order_items to keep stronger normalization and prove that the item was purchased.
5. Monetary fields use DECIMAL(18,2).
6. Timestamp defaults use SYSUTCDATETIME(); application can convert/display Vietnam time.
================================================================================
*/

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

/* ============================================================================
   1. MASTER / USER TABLES
============================================================================ */

CREATE TABLE dbo.users (
    id BIGINT IDENTITY(1,1) NOT NULL,
    full_name NVARCHAR(150) NOT NULL,
    email NVARCHAR(255) NOT NULL,
    password_hash NVARCHAR(255) NOT NULL,
    phone NVARCHAR(30) NULL,
    default_address NVARCHAR(500) NULL,
    role VARCHAR(20) NOT NULL CONSTRAINT df_users_role DEFAULT ('USER'),
    status VARCHAR(20) NOT NULL CONSTRAINT df_users_status DEFAULT ('ACTIVE'),
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_users_created_at DEFAULT (SYSUTCDATETIME()),
    updated_at DATETIME2(0) NOT NULL CONSTRAINT df_users_updated_at DEFAULT (SYSUTCDATETIME()),
    deleted_at DATETIME2(0) NULL,

    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT ck_users_role CHECK (role IN ('USER', 'ADMIN')),
    CONSTRAINT ck_users_status CHECK (status IN ('ACTIVE', 'LOCKED'))
);
GO

/* ============================================================================
   2. MENU TABLES
============================================================================ */

CREATE TABLE dbo.categories (
    id BIGINT IDENTITY(1,1) NOT NULL,
    name NVARCHAR(150) NOT NULL,
    description NVARCHAR(1000) NULL,
    is_active BIT NOT NULL CONSTRAINT df_categories_is_active DEFAULT (1),
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_categories_created_at DEFAULT (SYSUTCDATETIME()),
    updated_at DATETIME2(0) NOT NULL CONSTRAINT df_categories_updated_at DEFAULT (SYSUTCDATETIME()),
    deleted_at DATETIME2(0) NULL,

    CONSTRAINT pk_categories PRIMARY KEY (id),
    CONSTRAINT uq_categories_name UNIQUE (name)
);
GO

CREATE TABLE dbo.products (
    id BIGINT IDENTITY(1,1) NOT NULL,
    category_id BIGINT NOT NULL,
    name NVARCHAR(200) NOT NULL,
    description NVARCHAR(2000) NULL,
    image_url NVARCHAR(1000) NULL,
    is_available BIT NOT NULL CONSTRAINT df_products_is_available DEFAULT (1),
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_products_created_at DEFAULT (SYSUTCDATETIME()),
    updated_at DATETIME2(0) NOT NULL CONSTRAINT df_products_updated_at DEFAULT (SYSUTCDATETIME()),
    deleted_at DATETIME2(0) NULL,

    CONSTRAINT pk_products PRIMARY KEY (id),
    CONSTRAINT fk_products_categories FOREIGN KEY (category_id) REFERENCES dbo.categories(id),
    CONSTRAINT uq_products_category_name UNIQUE (category_id, name)
);
GO

CREATE TABLE dbo.sellable_items (
    id BIGINT IDENTITY(1,1) NOT NULL,
    item_type VARCHAR(30) NOT NULL,
    is_active BIT NOT NULL CONSTRAINT df_sellable_items_is_active DEFAULT (1),
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_sellable_items_created_at DEFAULT (SYSUTCDATETIME()),
    updated_at DATETIME2(0) NOT NULL CONSTRAINT df_sellable_items_updated_at DEFAULT (SYSUTCDATETIME()),
    deleted_at DATETIME2(0) NULL,

    CONSTRAINT pk_sellable_items PRIMARY KEY (id),
    CONSTRAINT ck_sellable_items_item_type CHECK (item_type IN ('PRODUCT_VARIANT', 'COMBO'))
);
GO

CREATE TABLE dbo.product_variants (
    id BIGINT IDENTITY(1,1) NOT NULL,
    sellable_item_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    size NVARCHAR(50) NOT NULL,
    sauce NVARCHAR(100) NOT NULL,
    price DECIMAL(18,2) NOT NULL,
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_product_variants_created_at DEFAULT (SYSUTCDATETIME()),
    updated_at DATETIME2(0) NOT NULL CONSTRAINT df_product_variants_updated_at DEFAULT (SYSUTCDATETIME()),
    deleted_at DATETIME2(0) NULL,

    CONSTRAINT pk_product_variants PRIMARY KEY (id),
    CONSTRAINT fk_product_variants_sellable_items FOREIGN KEY (sellable_item_id) REFERENCES dbo.sellable_items(id),
    CONSTRAINT fk_product_variants_products FOREIGN KEY (product_id) REFERENCES dbo.products(id),
    CONSTRAINT uq_product_variants_sellable_item UNIQUE (sellable_item_id),
    CONSTRAINT uq_product_variants_product_size_sauce UNIQUE (product_id, size, sauce),
    CONSTRAINT ck_product_variants_price CHECK (price >= 0)
);
GO

CREATE TABLE dbo.combos (
    id BIGINT IDENTITY(1,1) NOT NULL,
    sellable_item_id BIGINT NOT NULL,
    name NVARCHAR(200) NOT NULL,
    description NVARCHAR(2000) NULL,
    price DECIMAL(18,2) NOT NULL,
    image_url NVARCHAR(1000) NULL,
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_combos_created_at DEFAULT (SYSUTCDATETIME()),
    updated_at DATETIME2(0) NOT NULL CONSTRAINT df_combos_updated_at DEFAULT (SYSUTCDATETIME()),
    deleted_at DATETIME2(0) NULL,

    CONSTRAINT pk_combos PRIMARY KEY (id),
    CONSTRAINT fk_combos_sellable_items FOREIGN KEY (sellable_item_id) REFERENCES dbo.sellable_items(id),
    CONSTRAINT uq_combos_sellable_item UNIQUE (sellable_item_id),
    CONSTRAINT uq_combos_name UNIQUE (name),
    CONSTRAINT ck_combos_price CHECK (price >= 0)
);
GO

CREATE TABLE dbo.combo_items (
    id BIGINT IDENTITY(1,1) NOT NULL,
    combo_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    product_variant_id BIGINT NULL,
    quantity INT NOT NULL,
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_combo_items_created_at DEFAULT (SYSUTCDATETIME()),
    updated_at DATETIME2(0) NOT NULL CONSTRAINT df_combo_items_updated_at DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT pk_combo_items PRIMARY KEY (id),
    CONSTRAINT fk_combo_items_combos FOREIGN KEY (combo_id) REFERENCES dbo.combos(id),
    CONSTRAINT fk_combo_items_products FOREIGN KEY (product_id) REFERENCES dbo.products(id),
    CONSTRAINT fk_combo_items_product_variants FOREIGN KEY (product_variant_id) REFERENCES dbo.product_variants(id),
    CONSTRAINT ck_combo_items_quantity CHECK (quantity > 0)
);
GO

/* ============================================================================
   3. CART TABLES
============================================================================ */

CREATE TABLE dbo.carts (
    id BIGINT IDENTITY(1,1) NOT NULL,
    user_id BIGINT NOT NULL,
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_carts_created_at DEFAULT (SYSUTCDATETIME()),
    updated_at DATETIME2(0) NOT NULL CONSTRAINT df_carts_updated_at DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT pk_carts PRIMARY KEY (id),
    CONSTRAINT fk_carts_users FOREIGN KEY (user_id) REFERENCES dbo.users(id),
    CONSTRAINT uq_carts_user UNIQUE (user_id)
);
GO

CREATE TABLE dbo.cart_items (
    id BIGINT IDENTITY(1,1) NOT NULL,
    cart_id BIGINT NOT NULL,
    sellable_item_id BIGINT NOT NULL,
    quantity INT NOT NULL,
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_cart_items_created_at DEFAULT (SYSUTCDATETIME()),
    updated_at DATETIME2(0) NOT NULL CONSTRAINT df_cart_items_updated_at DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT pk_cart_items PRIMARY KEY (id),
    CONSTRAINT fk_cart_items_carts FOREIGN KEY (cart_id) REFERENCES dbo.carts(id),
    CONSTRAINT fk_cart_items_sellable_items FOREIGN KEY (sellable_item_id) REFERENCES dbo.sellable_items(id),
    CONSTRAINT uq_cart_items_cart_sellable UNIQUE (cart_id, sellable_item_id),
    CONSTRAINT ck_cart_items_quantity CHECK (quantity > 0)
);
GO

/* ============================================================================
   4. DELIVERY AND VOUCHER TABLES
============================================================================ */

CREATE TABLE dbo.delivery_zones (
    id BIGINT IDENTITY(1,1) NOT NULL,
    name NVARCHAR(150) NOT NULL,
    shipping_fee DECIMAL(18,2) NOT NULL,
    is_active BIT NOT NULL CONSTRAINT df_delivery_zones_is_active DEFAULT (1),
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_delivery_zones_created_at DEFAULT (SYSUTCDATETIME()),
    updated_at DATETIME2(0) NOT NULL CONSTRAINT df_delivery_zones_updated_at DEFAULT (SYSUTCDATETIME()),
    deleted_at DATETIME2(0) NULL,

    CONSTRAINT pk_delivery_zones PRIMARY KEY (id),
    CONSTRAINT uq_delivery_zones_name UNIQUE (name),
    CONSTRAINT ck_delivery_zones_shipping_fee CHECK (shipping_fee >= 0)
);
GO

CREATE TABLE dbo.vouchers (
    id BIGINT IDENTITY(1,1) NOT NULL,
    code NVARCHAR(50) NOT NULL,
    discount_percent DECIMAL(5,2) NOT NULL,
    min_order_amount DECIMAL(18,2) NOT NULL CONSTRAINT df_vouchers_min_order_amount DEFAULT (0),
    starts_at DATETIME2(0) NOT NULL,
    ends_at DATETIME2(0) NOT NULL,
    usage_limit INT NULL,
    usage_limit_per_user INT NULL,
    status VARCHAR(20) NOT NULL CONSTRAINT df_vouchers_status DEFAULT ('ACTIVE'),
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_vouchers_created_at DEFAULT (SYSUTCDATETIME()),
    updated_at DATETIME2(0) NOT NULL CONSTRAINT df_vouchers_updated_at DEFAULT (SYSUTCDATETIME()),
    deleted_at DATETIME2(0) NULL,

    CONSTRAINT pk_vouchers PRIMARY KEY (id),
    CONSTRAINT uq_vouchers_code UNIQUE (code),
    CONSTRAINT ck_vouchers_discount_percent CHECK (discount_percent > 0 AND discount_percent <= 100),
    CONSTRAINT ck_vouchers_min_order_amount CHECK (min_order_amount >= 0),
    CONSTRAINT ck_vouchers_usage_limit CHECK (usage_limit IS NULL OR usage_limit > 0),
    CONSTRAINT ck_vouchers_usage_limit_per_user CHECK (usage_limit_per_user IS NULL OR usage_limit_per_user > 0),
    CONSTRAINT ck_vouchers_status CHECK (status IN ('ACTIVE', 'INACTIVE')),
    CONSTRAINT ck_vouchers_date_range CHECK (ends_at > starts_at)
);
GO

/* ============================================================================
   5. ORDER AND PAYMENT TABLES
============================================================================ */

CREATE TABLE dbo.orders (
    id BIGINT IDENTITY(1,1) NOT NULL,
    user_id BIGINT NOT NULL,
    status VARCHAR(30) NOT NULL CONSTRAINT df_orders_status DEFAULT ('PENDING_PAYMENT'),
    order_type VARCHAR(20) NOT NULL,
    subtotal DECIMAL(18,2) NOT NULL,
    discount_amount DECIMAL(18,2) NOT NULL CONSTRAINT df_orders_discount_amount DEFAULT (0),
    shipping_fee DECIMAL(18,2) NOT NULL CONSTRAINT df_orders_shipping_fee DEFAULT (0),
    final_amount AS (CONVERT(DECIMAL(18,2), subtotal - discount_amount + shipping_fee)) PERSISTED,
    delivery_zone_id BIGINT NULL,
    delivery_zone_name_snapshot NVARCHAR(150) NULL,
    delivery_address NVARCHAR(500) NULL,
    voucher_id BIGINT NULL,
    cancel_reason NVARCHAR(1000) NULL,
    cancelled_by VARCHAR(20) NULL,
    cancelled_at DATETIME2(0) NULL,
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_orders_created_at DEFAULT (SYSUTCDATETIME()),
    updated_at DATETIME2(0) NOT NULL CONSTRAINT df_orders_updated_at DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT pk_orders PRIMARY KEY (id),
    CONSTRAINT fk_orders_users FOREIGN KEY (user_id) REFERENCES dbo.users(id),
    CONSTRAINT fk_orders_delivery_zones FOREIGN KEY (delivery_zone_id) REFERENCES dbo.delivery_zones(id),
    CONSTRAINT fk_orders_vouchers FOREIGN KEY (voucher_id) REFERENCES dbo.vouchers(id),
    CONSTRAINT ck_orders_status CHECK (status IN ('PENDING_PAYMENT', 'PENDING_CONFIRMATION', 'PREPARING', 'COMPLETED', 'CANCELLED')),
    CONSTRAINT ck_orders_order_type CHECK (order_type IN ('DELIVERY', 'PICKUP')),
    CONSTRAINT ck_orders_cancelled_by CHECK (cancelled_by IS NULL OR cancelled_by IN ('USER', 'ADMIN', 'SYSTEM')),
    CONSTRAINT ck_orders_money CHECK (
        subtotal >= 0
        AND discount_amount >= 0
        AND shipping_fee >= 0
        AND discount_amount <= subtotal
    ),
    CONSTRAINT ck_orders_delivery_rule CHECK (
        (
            order_type = 'DELIVERY'
            AND delivery_zone_id IS NOT NULL
            AND delivery_zone_name_snapshot IS NOT NULL
            AND delivery_address IS NOT NULL
            AND shipping_fee >= 0
        )
        OR
        (
            order_type = 'PICKUP'
            AND delivery_zone_id IS NULL
            AND delivery_zone_name_snapshot IS NULL
            AND delivery_address IS NULL
            AND shipping_fee = 0
        )
    ),
    CONSTRAINT ck_orders_cancel_fields CHECK (
        (status = 'CANCELLED' AND cancelled_by IS NOT NULL AND cancelled_at IS NOT NULL)
        OR
        (status <> 'CANCELLED')
    )
);
GO

CREATE TABLE dbo.order_items (
    id BIGINT IDENTITY(1,1) NOT NULL,
    order_id BIGINT NOT NULL,
    sellable_item_id BIGINT NOT NULL,
    item_name_snapshot NVARCHAR(250) NOT NULL,
    item_type_snapshot VARCHAR(30) NOT NULL,
    unit_price_snapshot DECIMAL(18,2) NOT NULL,
    quantity INT NOT NULL,
    line_total AS (CONVERT(DECIMAL(18,2), unit_price_snapshot * quantity)) PERSISTED,
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_order_items_created_at DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT pk_order_items PRIMARY KEY (id),
    CONSTRAINT fk_order_items_orders FOREIGN KEY (order_id) REFERENCES dbo.orders(id),
    CONSTRAINT fk_order_items_sellable_items FOREIGN KEY (sellable_item_id) REFERENCES dbo.sellable_items(id),
    CONSTRAINT uq_order_items_order_sellable UNIQUE (order_id, sellable_item_id),
    CONSTRAINT ck_order_items_item_type CHECK (item_type_snapshot IN ('PRODUCT_VARIANT', 'COMBO')),
    CONSTRAINT ck_order_items_quantity CHECK (quantity > 0),
    CONSTRAINT ck_order_items_unit_price CHECK (unit_price_snapshot >= 0)
);
GO

CREATE TABLE dbo.payments (
    id BIGINT IDENTITY(1,1) NOT NULL,
    order_id BIGINT NOT NULL,
    method VARCHAR(20) NOT NULL CONSTRAINT df_payments_method DEFAULT ('VIETQR'),
    amount DECIMAL(18,2) NOT NULL,
    status VARCHAR(30) NOT NULL CONSTRAINT df_payments_status DEFAULT ('PENDING'),
    transaction_code NVARCHAR(100) NULL,
    paid_at DATETIME2(0) NULL,
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_payments_created_at DEFAULT (SYSUTCDATETIME()),
    updated_at DATETIME2(0) NOT NULL CONSTRAINT df_payments_updated_at DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT pk_payments PRIMARY KEY (id),
    CONSTRAINT fk_payments_orders FOREIGN KEY (order_id) REFERENCES dbo.orders(id),
    CONSTRAINT uq_payments_order UNIQUE (order_id),
    CONSTRAINT ck_payments_method CHECK (method IN ('VIETQR')),
    CONSTRAINT ck_payments_status CHECK (status IN ('PENDING', 'PAID', 'FAILED', 'REFUND_PENDING', 'REFUNDED')),
    CONSTRAINT ck_payments_amount CHECK (amount >= 0),
    CONSTRAINT ck_payments_paid_fields CHECK (
        status IN ('PENDING', 'FAILED')
        OR
        (status IN ('PAID', 'REFUND_PENDING', 'REFUNDED') AND transaction_code IS NOT NULL AND paid_at IS NOT NULL)
    )
);
GO

CREATE TABLE dbo.voucher_usages (
    id BIGINT IDENTITY(1,1) NOT NULL,
    voucher_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    order_id BIGINT NOT NULL,
    used_at DATETIME2(0) NOT NULL CONSTRAINT df_voucher_usages_used_at DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT pk_voucher_usages PRIMARY KEY (id),
    CONSTRAINT fk_voucher_usages_vouchers FOREIGN KEY (voucher_id) REFERENCES dbo.vouchers(id),
    CONSTRAINT fk_voucher_usages_users FOREIGN KEY (user_id) REFERENCES dbo.users(id),
    CONSTRAINT fk_voucher_usages_orders FOREIGN KEY (order_id) REFERENCES dbo.orders(id),
    CONSTRAINT uq_voucher_usages_order UNIQUE (order_id),
    CONSTRAINT uq_voucher_usages_voucher_user_order UNIQUE (voucher_id, user_id, order_id)
);
GO

/* ============================================================================
   6. RECOMMENDED HISTORY / EVENT TABLES
============================================================================ */

CREATE TABLE dbo.order_status_histories (
    id BIGINT IDENTITY(1,1) NOT NULL,
    order_id BIGINT NOT NULL,
    old_status VARCHAR(30) NULL,
    new_status VARCHAR(30) NOT NULL,
    changed_by_user_id BIGINT NULL,
    changed_by_role VARCHAR(20) NULL,
    reason NVARCHAR(1000) NULL,
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_order_status_histories_created_at DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT pk_order_status_histories PRIMARY KEY (id),
    CONSTRAINT fk_order_status_histories_orders FOREIGN KEY (order_id) REFERENCES dbo.orders(id),
    CONSTRAINT fk_order_status_histories_users FOREIGN KEY (changed_by_user_id) REFERENCES dbo.users(id),
    CONSTRAINT ck_order_status_histories_old_status CHECK (
        old_status IS NULL OR old_status IN ('PENDING_PAYMENT', 'PENDING_CONFIRMATION', 'PREPARING', 'COMPLETED', 'CANCELLED')
    ),
    CONSTRAINT ck_order_status_histories_new_status CHECK (
        new_status IN ('PENDING_PAYMENT', 'PENDING_CONFIRMATION', 'PREPARING', 'COMPLETED', 'CANCELLED')
    ),
    CONSTRAINT ck_order_status_histories_role CHECK (
        changed_by_role IS NULL OR changed_by_role IN ('USER', 'ADMIN', 'SYSTEM')
    )
);
GO

CREATE TABLE dbo.payment_events (
    id BIGINT IDENTITY(1,1) NOT NULL,
    payment_id BIGINT NOT NULL,
    event_type VARCHAR(50) NOT NULL,
    event_key NVARCHAR(150) NULL,
    transaction_code NVARCHAR(100) NULL,
    status_before VARCHAR(30) NULL,
    status_after VARCHAR(30) NULL,
    event_payload NVARCHAR(MAX) NULL,
    received_at DATETIME2(0) NOT NULL CONSTRAINT df_payment_events_received_at DEFAULT (SYSUTCDATETIME()),
    processed_at DATETIME2(0) NULL,

    CONSTRAINT pk_payment_events PRIMARY KEY (id),
    CONSTRAINT fk_payment_events_payments FOREIGN KEY (payment_id) REFERENCES dbo.payments(id),
    CONSTRAINT ck_payment_events_event_type CHECK (
        event_type IN (
            'PAYMENT_CREATED',
            'CALLBACK_RECEIVED',
            'PAYMENT_CONFIRMED',
            'PAYMENT_FAILED',
            'REFUND_REQUESTED',
            'REFUND_CONFIRMED',
            'REFUND_FAILED'
        )
    ),
    CONSTRAINT ck_payment_events_status_before CHECK (
        status_before IS NULL OR status_before IN ('PENDING', 'PAID', 'FAILED', 'REFUND_PENDING', 'REFUNDED')
    ),
    CONSTRAINT ck_payment_events_status_after CHECK (
        status_after IS NULL OR status_after IN ('PENDING', 'PAID', 'FAILED', 'REFUND_PENDING', 'REFUNDED')
    )
);
GO

CREATE TABLE dbo.refund_logs (
    id BIGINT IDENTITY(1,1) NOT NULL,
    payment_id BIGINT NOT NULL,
    order_id BIGINT NOT NULL,
    refund_amount DECIMAL(18,2) NOT NULL,
    status VARCHAR(30) NOT NULL CONSTRAINT df_refund_logs_status DEFAULT ('PENDING'),
    refund_transaction_code NVARCHAR(100) NULL,
    reason NVARCHAR(1000) NULL,
    requested_by_user_id BIGINT NULL,
    requested_at DATETIME2(0) NOT NULL CONSTRAINT df_refund_logs_requested_at DEFAULT (SYSUTCDATETIME()),
    processed_at DATETIME2(0) NULL,

    CONSTRAINT pk_refund_logs PRIMARY KEY (id),
    CONSTRAINT fk_refund_logs_payments FOREIGN KEY (payment_id) REFERENCES dbo.payments(id),
    CONSTRAINT fk_refund_logs_orders FOREIGN KEY (order_id) REFERENCES dbo.orders(id),
    CONSTRAINT fk_refund_logs_users FOREIGN KEY (requested_by_user_id) REFERENCES dbo.users(id),
    CONSTRAINT ck_refund_logs_amount CHECK (refund_amount > 0),
    CONSTRAINT ck_refund_logs_status CHECK (status IN ('PENDING', 'SUCCEEDED', 'FAILED'))
);
GO

CREATE TABLE dbo.audit_logs (
    id BIGINT IDENTITY(1,1) NOT NULL,
    actor_user_id BIGINT NULL,
    action NVARCHAR(150) NOT NULL,
    entity_name NVARCHAR(150) NOT NULL,
    entity_id BIGINT NULL,
    details_json NVARCHAR(MAX) NULL,
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_audit_logs_created_at DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT pk_audit_logs PRIMARY KEY (id),
    CONSTRAINT fk_audit_logs_users FOREIGN KEY (actor_user_id) REFERENCES dbo.users(id)
);
GO

/* ============================================================================
   7. RATING TABLE
============================================================================ */

CREATE TABLE dbo.ratings (
    id BIGINT IDENTITY(1,1) NOT NULL,
    order_item_id BIGINT NOT NULL,
    star TINYINT NOT NULL,
    created_at DATETIME2(0) NOT NULL CONSTRAINT df_ratings_created_at DEFAULT (SYSUTCDATETIME()),
    updated_at DATETIME2(0) NOT NULL CONSTRAINT df_ratings_updated_at DEFAULT (SYSUTCDATETIME()),

    CONSTRAINT pk_ratings PRIMARY KEY (id),
    CONSTRAINT fk_ratings_order_items FOREIGN KEY (order_item_id) REFERENCES dbo.order_items(id),
    CONSTRAINT uq_ratings_order_item UNIQUE (order_item_id),
    CONSTRAINT ck_ratings_star CHECK (star BETWEEN 1 AND 5)
);
GO

/* ============================================================================
   8. INDEXES
============================================================================ */

CREATE INDEX ix_categories_is_active ON dbo.categories(is_active);

CREATE INDEX ix_products_category_id ON dbo.products(category_id);
CREATE INDEX ix_products_category_available ON dbo.products(category_id, is_available, deleted_at);

CREATE INDEX ix_sellable_items_type_active ON dbo.sellable_items(item_type, is_active, deleted_at);

CREATE INDEX ix_product_variants_product_id ON dbo.product_variants(product_id);
CREATE INDEX ix_product_variants_sellable_item_id ON dbo.product_variants(sellable_item_id);

CREATE INDEX ix_combos_sellable_item_id ON dbo.combos(sellable_item_id);

CREATE INDEX ix_combo_items_combo_id ON dbo.combo_items(combo_id);
CREATE INDEX ix_combo_items_product_id ON dbo.combo_items(product_id);
CREATE INDEX ix_combo_items_product_variant_id ON dbo.combo_items(product_variant_id);

CREATE INDEX ix_cart_items_cart_id ON dbo.cart_items(cart_id);
CREATE INDEX ix_cart_items_sellable_item_id ON dbo.cart_items(sellable_item_id);

CREATE INDEX ix_orders_user_created_at ON dbo.orders(user_id, created_at DESC);
CREATE INDEX ix_orders_status_created_at ON dbo.orders(status, created_at DESC);
CREATE INDEX ix_orders_status_type_created_at ON dbo.orders(status, order_type, created_at DESC);
CREATE INDEX ix_orders_report_status_created_at ON dbo.orders(status, created_at) INCLUDE (final_amount, subtotal, discount_amount, shipping_fee);

CREATE INDEX ix_order_items_order_id ON dbo.order_items(order_id);
CREATE INDEX ix_order_items_sellable_item_id ON dbo.order_items(sellable_item_id);
CREATE INDEX ix_order_items_item_type_snapshot ON dbo.order_items(item_type_snapshot);

CREATE INDEX ix_payments_order_id ON dbo.payments(order_id);
CREATE INDEX ix_payments_status_order_id ON dbo.payments(status, order_id);
CREATE UNIQUE INDEX ux_payments_transaction_code_not_null
    ON dbo.payments(transaction_code)
    WHERE transaction_code IS NOT NULL;

CREATE INDEX ix_vouchers_status_date ON dbo.vouchers(status, starts_at, ends_at);
CREATE INDEX ix_voucher_usages_voucher_user ON dbo.voucher_usages(voucher_id, user_id);
CREATE INDEX ix_voucher_usages_user ON dbo.voucher_usages(user_id);

CREATE INDEX ix_delivery_zones_is_active ON dbo.delivery_zones(is_active);

CREATE INDEX ix_order_status_histories_order_id_created_at ON dbo.order_status_histories(order_id, created_at DESC);

CREATE INDEX ix_payment_events_payment_id_received_at ON dbo.payment_events(payment_id, received_at DESC);
CREATE UNIQUE INDEX ux_payment_events_event_key_not_null
    ON dbo.payment_events(event_key)
    WHERE event_key IS NOT NULL;

CREATE INDEX ix_refund_logs_payment_id ON dbo.refund_logs(payment_id);
CREATE INDEX ix_refund_logs_order_id ON dbo.refund_logs(order_id);

CREATE INDEX ix_audit_logs_actor_created_at ON dbo.audit_logs(actor_user_id, created_at DESC);
CREATE INDEX ix_audit_logs_entity ON dbo.audit_logs(entity_name, entity_id);

CREATE INDEX ix_ratings_order_item_id ON dbo.ratings(order_item_id);
GO

/* ============================================================================
   9. DATA QUALITY TRIGGERS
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
                    (d.status = 'PENDING_PAYMENT' AND i.status IN ('PENDING_CONFIRMATION', 'CANCELLED'))
                 OR (d.status = 'PENDING_CONFIRMATION' AND i.status IN ('PREPARING', 'CANCELLED'))
                 OR (d.status = 'PREPARING' AND i.status IN ('COMPLETED', 'CANCELLED'))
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

/* ============================================================================
   10. REPORTING VIEWS
============================================================================ */

CREATE VIEW dbo.vw_completed_paid_orders
AS
SELECT
    o.id AS order_id,
    o.user_id,
    o.order_type,
    o.subtotal,
    o.discount_amount,
    o.shipping_fee,
    o.final_amount,
    o.created_at,
    p.id AS payment_id,
    p.status AS payment_status,
    p.paid_at
FROM dbo.orders o
JOIN dbo.payments p ON p.order_id = o.id
WHERE o.status = 'COMPLETED'
  AND p.status = 'PAID';
GO

CREATE VIEW dbo.vw_sellable_item_average_ratings
AS
SELECT
    oi.sellable_item_id,
    COUNT(r.id) AS rating_count,
    CAST(AVG(CAST(r.star AS DECIMAL(5,2))) AS DECIMAL(5,2)) AS avg_rating
FROM dbo.ratings r
JOIN dbo.order_items oi ON oi.id = r.order_item_id
GROUP BY oi.sellable_item_id;
GO

CREATE VIEW dbo.vw_completed_paid_order_items
AS
SELECT
    oi.id AS order_item_id,
    oi.order_id,
    oi.sellable_item_id,
    oi.item_type_snapshot,
    oi.item_name_snapshot,
    oi.unit_price_snapshot,
    oi.quantity,
    oi.line_total,
    o.created_at AS order_created_at
FROM dbo.order_items oi
JOIN dbo.orders o ON o.id = oi.order_id
JOIN dbo.payments p ON p.order_id = o.id
WHERE o.status = 'COMPLETED'
  AND p.status = 'PAID';
GO

/* ============================================================================
   11. OPTIONAL SEED TEMPLATE
   Replace password_hash with a real bcrypt/argon2 hash generated by the app.
============================================================================ */

/*
INSERT INTO dbo.users (
    full_name,
    email,
    password_hash,
    phone,
    role,
    status
)
VALUES (
    N'System Admin',
    N'admin@example.com',
    N'REPLACE_WITH_REAL_PASSWORD_HASH',
    NULL,
    'ADMIN',
    'ACTIVE'
);
GO
*/

/* ============================================================================
   12. SAMPLE QUERIES
============================================================================ */

/*
-- Revenue by week
DECLARE @from_date DATETIME2(0) = '2026-01-01';
DECLARE @to_date   DATETIME2(0) = '2026-12-31';

SELECT
    DATEPART(YEAR, created_at) AS revenue_year,
    DATEPART(ISO_WEEK, created_at) AS revenue_week,
    SUM(final_amount) AS revenue
FROM dbo.vw_completed_paid_orders
WHERE created_at >= @from_date
  AND created_at <  @to_date
GROUP BY DATEPART(YEAR, created_at), DATEPART(ISO_WEEK, created_at)
ORDER BY revenue_year, revenue_week;

-- Revenue by month
SELECT
    YEAR(created_at) AS revenue_year,
    MONTH(created_at) AS revenue_month,
    SUM(final_amount) AS revenue
FROM dbo.vw_completed_paid_orders
GROUP BY YEAR(created_at), MONTH(created_at)
ORDER BY revenue_year, revenue_month;

-- Top product variants
SELECT TOP (10)
    oi.sellable_item_id,
    oi.item_name_snapshot,
    SUM(oi.quantity) AS total_quantity,
    SUM(oi.line_total) AS total_sales
FROM dbo.vw_completed_paid_order_items oi
WHERE oi.item_type_snapshot = 'PRODUCT_VARIANT'
GROUP BY oi.sellable_item_id, oi.item_name_snapshot
ORDER BY total_quantity DESC, total_sales DESC;

-- Top combos
SELECT TOP (10)
    oi.sellable_item_id,
    oi.item_name_snapshot,
    SUM(oi.quantity) AS total_quantity,
    SUM(oi.line_total) AS total_sales
FROM dbo.vw_completed_paid_order_items oi
WHERE oi.item_type_snapshot = 'COMBO'
GROUP BY oi.sellable_item_id, oi.item_name_snapshot
ORDER BY total_quantity DESC, total_sales DESC;

-- Check voucher eligibility for a user/order subtotal
DECLARE @voucher_code NVARCHAR(50) = N'SALE10';
DECLARE @user_id BIGINT = 1;
DECLARE @subtotal DECIMAL(18,2) = 200000;
DECLARE @now DATETIME2(0) = SYSUTCDATETIME();

SELECT
    v.id,
    v.code,
    v.discount_percent,
    CASE
        WHEN v.status <> 'ACTIVE' THEN 0
        WHEN @now < v.starts_at OR @now > v.ends_at THEN 0
        WHEN @subtotal < v.min_order_amount THEN 0
        WHEN v.usage_limit IS NOT NULL
             AND (SELECT COUNT(*) FROM dbo.voucher_usages vu WHERE vu.voucher_id = v.id) >= v.usage_limit THEN 0
        WHEN v.usage_limit_per_user IS NOT NULL
             AND (SELECT COUNT(*) FROM dbo.voucher_usages vu WHERE vu.voucher_id = v.id AND vu.user_id = @user_id) >= v.usage_limit_per_user THEN 0
        ELSE 1
    END AS is_eligible
FROM dbo.vouchers v
WHERE v.code = @voucher_code;

-- User order history
DECLARE @history_user_id BIGINT = 1;

SELECT
    o.id AS order_id,
    o.status,
    o.order_type,
    o.final_amount,
    p.status AS payment_status,
    o.created_at
FROM dbo.orders o
LEFT JOIN dbo.payments p ON p.order_id = o.id
WHERE o.user_id = @history_user_id
ORDER BY o.created_at DESC;

-- Average rating for a sellable item
DECLARE @sellable_item_id BIGINT = 1;

SELECT
    si.id AS sellable_item_id,
    si.item_type,
    ar.rating_count,
    ar.avg_rating
FROM dbo.sellable_items si
LEFT JOIN dbo.vw_sellable_item_average_ratings ar ON ar.sellable_item_id = si.id
WHERE si.id = @sellable_item_id;
*/
