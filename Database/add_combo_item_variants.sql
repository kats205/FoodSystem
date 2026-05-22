IF COL_LENGTH('dbo.combo_items', 'product_variant_id') IS NULL
BEGIN
    ALTER TABLE dbo.combo_items
        ADD product_variant_id BIGINT NULL;
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.foreign_keys
    WHERE name = 'fk_combo_items_product_variants'
      AND parent_object_id = OBJECT_ID('dbo.combo_items')
)
BEGIN
    ALTER TABLE dbo.combo_items
        ADD CONSTRAINT fk_combo_items_product_variants
            FOREIGN KEY (product_variant_id) REFERENCES dbo.product_variants(id);
END;
GO

IF NOT EXISTS (
    SELECT 1
    FROM sys.indexes
    WHERE name = 'ix_combo_items_product_variant_id'
      AND object_id = OBJECT_ID('dbo.combo_items')
)
BEGIN
    CREATE INDEX ix_combo_items_product_variant_id
        ON dbo.combo_items(product_variant_id);
END;
GO

IF EXISTS (
    SELECT 1
    FROM sys.key_constraints
    WHERE name = 'uq_combo_items_combo_product'
      AND parent_object_id = OBJECT_ID('dbo.combo_items')
)
BEGIN
    ALTER TABLE dbo.combo_items
        DROP CONSTRAINT uq_combo_items_combo_product;
END;
GO
