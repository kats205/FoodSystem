using System;
using System.Collections.Generic;
using FriedChicken.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Data;

public partial class FriedChickenDbContext : DbContext
{
    public FriedChickenDbContext()
    {
    }

    public FriedChickenDbContext(DbContextOptions<FriedChickenDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<AuditLog> AuditLogs { get; set; }

    public virtual DbSet<Cart> Carts { get; set; }

    public virtual DbSet<CartItem> CartItems { get; set; }

    public virtual DbSet<Category> Categories { get; set; }

    public virtual DbSet<Combo> Combos { get; set; }

    public virtual DbSet<ComboItem> ComboItems { get; set; }

    public virtual DbSet<DeliveryZone> DeliveryZones { get; set; }

    public virtual DbSet<Order> Orders { get; set; }

    public virtual DbSet<OrderItem> OrderItems { get; set; }

    public virtual DbSet<Notification> Notifications { get; set; }

    public virtual DbSet<OrderStatusHistory> OrderStatusHistories { get; set; }

    public virtual DbSet<Payment> Payments { get; set; }

    public virtual DbSet<PaymentEvent> PaymentEvents { get; set; }

    public virtual DbSet<Product> Products { get; set; }

    public virtual DbSet<ProductVariant> ProductVariants { get; set; }

    public virtual DbSet<Rating> Ratings { get; set; }

    public virtual DbSet<RefundLog> RefundLogs { get; set; }

    public virtual DbSet<SellableItem> SellableItems { get; set; }

    public virtual DbSet<User> Users { get; set; }

    public virtual DbSet<Voucher> Vouchers { get; set; }

    public virtual DbSet<VoucherUsage> VoucherUsages { get; set; }

    public virtual DbSet<VwCompletedPaidOrder> VwCompletedPaidOrders { get; set; }

    public virtual DbSet<VwCompletedPaidOrderItem> VwCompletedPaidOrderItems { get; set; }

    public virtual DbSet<VwSellableItemAverageRating> VwSellableItemAverageRatings { get; set; }



    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<AuditLog>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_audit_logs");

            entity.ToTable("audit_logs");

            entity.HasIndex(e => new { e.ActorUserId, e.CreatedAt }, "ix_audit_logs_actor_created_at").IsDescending(false, true);

            entity.HasIndex(e => new { e.EntityName, e.EntityId }, "ix_audit_logs_entity");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Action)
                .HasMaxLength(150)
                .HasColumnName("action");
            entity.Property(e => e.ActorUserId).HasColumnName("actor_user_id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DetailsJson).HasColumnName("details_json");
            entity.Property(e => e.EntityId).HasColumnName("entity_id");
            entity.Property(e => e.EntityName)
                .HasMaxLength(150)
                .HasColumnName("entity_name");

            entity.HasOne(d => d.ActorUser).WithMany(p => p.AuditLogs)
                .HasForeignKey(d => d.ActorUserId)
                .HasConstraintName("fk_audit_logs_users");
        });

        modelBuilder.Entity<Cart>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_carts");

            entity.ToTable("carts");

            entity.HasIndex(e => e.UserId, "uq_carts_user").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("updated_at");
            entity.Property(e => e.UserId).HasColumnName("user_id");

            entity.HasOne(d => d.User).WithOne(p => p.Cart)
                .HasForeignKey<Cart>(d => d.UserId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_carts_users");
        });

        modelBuilder.Entity<CartItem>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_cart_items");

            entity.ToTable("cart_items", tb => tb.HasTrigger("trg_cart_items_validate_sellable_active"));

            entity.HasIndex(e => e.CartId, "ix_cart_items_cart_id");

            entity.HasIndex(e => e.SellableItemId, "ix_cart_items_sellable_item_id");

            entity.HasIndex(e => new { e.CartId, e.SellableItemId }, "uq_cart_items_cart_sellable").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CartId).HasColumnName("cart_id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.Quantity).HasColumnName("quantity");
            entity.Property(e => e.SellableItemId).HasColumnName("sellable_item_id");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("updated_at");

            entity.HasOne(d => d.Cart).WithMany(p => p.CartItems)
                .HasForeignKey(d => d.CartId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_cart_items_carts");

            entity.HasOne(d => d.SellableItem).WithMany(p => p.CartItems)
                .HasForeignKey(d => d.SellableItemId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_cart_items_sellable_items");
        });

        modelBuilder.Entity<Category>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_categories");

            entity.ToTable("categories");

            entity.HasIndex(e => e.IsActive, "ix_categories_is_active");

            entity.HasIndex(e => e.Name, "uq_categories_name").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DeletedAt)
                .HasPrecision(0)
                .HasColumnName("deleted_at");
            entity.Property(e => e.Description)
                .HasMaxLength(1000)
                .HasColumnName("description");
            entity.Property(e => e.IsActive)
                .HasDefaultValue(true)
                .HasColumnName("is_active");
            entity.Property(e => e.Name)
                .HasMaxLength(150)
                .HasColumnName("name");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("updated_at");
        });

        modelBuilder.Entity<Combo>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_combos");

            entity.ToTable("combos", tb => tb.HasTrigger("trg_combos_validate_sellable_type"));

            entity.HasIndex(e => e.SellableItemId, "ix_combos_sellable_item_id");

            entity.HasIndex(e => e.Name, "uq_combos_name").IsUnique();

            entity.HasIndex(e => e.SellableItemId, "uq_combos_sellable_item").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DeletedAt)
                .HasPrecision(0)
                .HasColumnName("deleted_at");
            entity.Property(e => e.Description)
                .HasMaxLength(2000)
                .HasColumnName("description");
            entity.Property(e => e.ImageUrl)
                .HasMaxLength(1000)
                .HasColumnName("image_url");
            entity.Property(e => e.Name)
                .HasMaxLength(200)
                .HasColumnName("name");
            entity.Property(e => e.Price)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("price");
            entity.Property(e => e.SellableItemId).HasColumnName("sellable_item_id");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("updated_at");

            entity.HasOne(d => d.SellableItem).WithOne(p => p.Combo)
                .HasForeignKey<Combo>(d => d.SellableItemId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_combos_sellable_items");
        });

        modelBuilder.Entity<ComboItem>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_combo_items");

            entity.ToTable("combo_items");

            entity.HasIndex(e => e.ComboId, "ix_combo_items_combo_id");

            entity.HasIndex(e => e.ProductId, "ix_combo_items_product_id");

            entity.HasIndex(e => e.ProductVariantId, "ix_combo_items_product_variant_id");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ComboId).HasColumnName("combo_id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.ProductId).HasColumnName("product_id");
            entity.Property(e => e.ProductVariantId).HasColumnName("product_variant_id");
            entity.Property(e => e.Quantity).HasColumnName("quantity");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("updated_at");

            entity.HasOne(d => d.Combo).WithMany(p => p.ComboItems)
                .HasForeignKey(d => d.ComboId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_combo_items_combos");

            entity.HasOne(d => d.Product).WithMany(p => p.ComboItems)
                .HasForeignKey(d => d.ProductId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_combo_items_products");

            entity.HasOne(d => d.ProductVariant).WithMany(p => p.ComboItems)
                .HasForeignKey(d => d.ProductVariantId)
                .HasConstraintName("fk_combo_items_product_variants");
        });

        modelBuilder.Entity<DeliveryZone>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_delivery_zones");

            entity.ToTable("delivery_zones");

            entity.HasIndex(e => e.IsActive, "ix_delivery_zones_is_active");

            entity.HasIndex(e => e.Name, "uq_delivery_zones_name").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DeletedAt)
                .HasPrecision(0)
                .HasColumnName("deleted_at");
            entity.Property(e => e.IsActive)
                .HasDefaultValue(true)
                .HasColumnName("is_active");
            entity.Property(e => e.Name)
                .HasMaxLength(150)
                .HasColumnName("name");
            entity.Property(e => e.ShippingFee)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("shipping_fee");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("updated_at");
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_orders");

            entity.ToTable("orders", tb => tb.HasTrigger("trg_orders_validate_status_transition"));

            entity.HasIndex(e => new { e.Status, e.CreatedAt }, "ix_orders_report_status_created_at");

            entity.HasIndex(e => new { e.Status, e.CreatedAt }, "ix_orders_status_created_at").IsDescending(false, true);

            entity.HasIndex(e => new { e.Status, e.OrderType, e.CreatedAt }, "ix_orders_status_type_created_at").IsDescending(false, false, true);

            entity.HasIndex(e => new { e.UserId, e.CreatedAt }, "ix_orders_user_created_at").IsDescending(false, true);

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CancelReason)
                .HasMaxLength(1000)
                .HasColumnName("cancel_reason");
            entity.Property(e => e.CancelledAt)
                .HasPrecision(0)
                .HasColumnName("cancelled_at");
            entity.Property(e => e.CancelledBy)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasColumnName("cancelled_by");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DeliveryAddress)
                .HasMaxLength(500)
                .HasColumnName("delivery_address");
            entity.Property(e => e.DeliveryZoneId).HasColumnName("delivery_zone_id");
            entity.Property(e => e.DeliveryZoneNameSnapshot)
                .HasMaxLength(150)
                .HasColumnName("delivery_zone_name_snapshot");
            entity.Property(e => e.DiscountAmount)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("discount_amount");
            entity.Property(e => e.FinalAmount)
                .HasComputedColumnSql("(CONVERT([decimal](18,2),([subtotal]-[discount_amount])+[shipping_fee]))", true)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("final_amount");
            entity.Property(e => e.OrderType)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasColumnName("order_type");
            entity.Property(e => e.ShippingFee)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("shipping_fee");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .IsUnicode(false)
                .HasDefaultValue("PENDING_PAYMENT")
                .HasColumnName("status");
            entity.Property(e => e.Subtotal)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("subtotal");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("updated_at");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.VoucherId).HasColumnName("voucher_id");

            entity.HasOne(d => d.DeliveryZone).WithMany(p => p.Orders)
                .HasForeignKey(d => d.DeliveryZoneId)
                .HasConstraintName("fk_orders_delivery_zones");

            entity.HasOne(d => d.User).WithMany(p => p.Orders)
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_orders_users");

            entity.HasOne(d => d.Voucher).WithMany(p => p.Orders)
                .HasForeignKey(d => d.VoucherId)
                .HasConstraintName("fk_orders_vouchers");
        });

        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_order_items");

            entity.ToTable("order_items", tb => tb.HasTrigger("trg_order_items_validate_snapshot_type"));

            entity.HasIndex(e => e.ItemTypeSnapshot, "ix_order_items_item_type_snapshot");

            entity.HasIndex(e => e.OrderId, "ix_order_items_order_id");

            entity.HasIndex(e => e.SellableItemId, "ix_order_items_sellable_item_id");

            entity.HasIndex(e => new { e.OrderId, e.SellableItemId }, "uq_order_items_order_sellable").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.ItemNameSnapshot)
                .HasMaxLength(250)
                .HasColumnName("item_name_snapshot");
            entity.Property(e => e.ItemTypeSnapshot)
                .HasMaxLength(30)
                .IsUnicode(false)
                .HasColumnName("item_type_snapshot");
            entity.Property(e => e.LineTotal)
                .HasComputedColumnSql("(CONVERT([decimal](18,2),[unit_price_snapshot]*[quantity]))", true)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("line_total");
            entity.Property(e => e.OrderId).HasColumnName("order_id");
            entity.Property(e => e.Quantity).HasColumnName("quantity");
            entity.Property(e => e.SellableItemId).HasColumnName("sellable_item_id");
            entity.Property(e => e.UnitPriceSnapshot)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("unit_price_snapshot");

            entity.HasOne(d => d.Order).WithMany(p => p.OrderItems)
                .HasForeignKey(d => d.OrderId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_order_items_orders");

            entity.HasOne(d => d.SellableItem).WithMany(p => p.OrderItems)
                .HasForeignKey(d => d.SellableItemId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_order_items_sellable_items");
        });

        modelBuilder.Entity<Notification>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_notifications");

            entity.ToTable("notifications");

            entity.HasIndex(e => new { e.UserId, e.IsRead, e.CreatedAt }, "ix_notifications_user_unread").IsDescending(false, false, true);

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.IsRead)
                .HasDefaultValue(false)
                .HasColumnName("is_read");
            entity.Property(e => e.Message)
                .HasMaxLength(1000)
                .HasColumnName("message");
            entity.Property(e => e.ReferenceId).HasColumnName("reference_id");
            entity.Property(e => e.ReferenceType)
                .HasMaxLength(30)
                .IsUnicode(false)
                .HasColumnName("reference_type");
            entity.Property(e => e.Title)
                .HasMaxLength(200)
                .HasColumnName("title");
            entity.Property(e => e.Type)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("type");
            entity.Property(e => e.UserId).HasColumnName("user_id");

            entity.HasOne(d => d.User).WithMany(p => p.Notifications)
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_notifications_users");
        });

        modelBuilder.Entity<OrderStatusHistory>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_order_status_histories");

            entity.ToTable("order_status_histories");

            entity.HasIndex(e => new { e.OrderId, e.CreatedAt }, "ix_order_status_histories_order_id_created_at").IsDescending(false, true);

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ChangedByRole)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasColumnName("changed_by_role");
            entity.Property(e => e.ChangedByUserId).HasColumnName("changed_by_user_id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.NewStatus)
                .HasMaxLength(30)
                .IsUnicode(false)
                .HasColumnName("new_status");
            entity.Property(e => e.OldStatus)
                .HasMaxLength(30)
                .IsUnicode(false)
                .HasColumnName("old_status");
            entity.Property(e => e.OrderId).HasColumnName("order_id");
            entity.Property(e => e.Reason)
                .HasMaxLength(1000)
                .HasColumnName("reason");

            entity.HasOne(d => d.ChangedByUser).WithMany(p => p.OrderStatusHistories)
                .HasForeignKey(d => d.ChangedByUserId)
                .HasConstraintName("fk_order_status_histories_users");

            entity.HasOne(d => d.Order).WithMany(p => p.OrderStatusHistories)
                .HasForeignKey(d => d.OrderId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_order_status_histories_orders");
        });

        modelBuilder.Entity<Payment>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_payments");

            entity.ToTable("payments", tb =>
                {
                    tb.HasTrigger("trg_payments_validate_amount_matches_order");
                    tb.HasTrigger("trg_payments_validate_status_transition");
                });

            entity.HasIndex(e => e.OrderId, "ix_payments_order_id");

            entity.HasIndex(e => new { e.Status, e.OrderId }, "ix_payments_status_order_id");

            entity.HasIndex(e => e.OrderId, "uq_payments_order").IsUnique();

            entity.HasIndex(e => e.TransactionCode, "ux_payments_transaction_code_not_null")
                .IsUnique()
                .HasFilter("([transaction_code] IS NOT NULL)");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Amount)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("amount");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.Method)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("VIETQR")
                .HasColumnName("method");
            entity.Property(e => e.OrderId).HasColumnName("order_id");
            entity.Property(e => e.PaidAt)
                .HasPrecision(0)
                .HasColumnName("paid_at");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .IsUnicode(false)
                .HasDefaultValue("PENDING")
                .HasColumnName("status");
            entity.Property(e => e.TransactionCode)
                .HasMaxLength(100)
                .HasColumnName("transaction_code");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("updated_at");

            entity.HasOne(d => d.Order).WithOne(p => p.Payment)
                .HasForeignKey<Payment>(d => d.OrderId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_payments_orders");
        });

        modelBuilder.Entity<PaymentEvent>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_payment_events");

            entity.ToTable("payment_events");

            entity.HasIndex(e => new { e.PaymentId, e.ReceivedAt }, "ix_payment_events_payment_id_received_at").IsDescending(false, true);

            entity.HasIndex(e => e.EventKey, "ux_payment_events_event_key_not_null")
                .IsUnique()
                .HasFilter("([event_key] IS NOT NULL)");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.EventKey)
                .HasMaxLength(150)
                .HasColumnName("event_key");
            entity.Property(e => e.EventPayload).HasColumnName("event_payload");
            entity.Property(e => e.EventType)
                .HasMaxLength(50)
                .IsUnicode(false)
                .HasColumnName("event_type");
            entity.Property(e => e.PaymentId).HasColumnName("payment_id");
            entity.Property(e => e.ProcessedAt)
                .HasPrecision(0)
                .HasColumnName("processed_at");
            entity.Property(e => e.ReceivedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("received_at");
            entity.Property(e => e.StatusAfter)
                .HasMaxLength(30)
                .IsUnicode(false)
                .HasColumnName("status_after");
            entity.Property(e => e.StatusBefore)
                .HasMaxLength(30)
                .IsUnicode(false)
                .HasColumnName("status_before");
            entity.Property(e => e.TransactionCode)
                .HasMaxLength(100)
                .HasColumnName("transaction_code");

            entity.HasOne(d => d.Payment).WithMany(p => p.PaymentEvents)
                .HasForeignKey(d => d.PaymentId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_payment_events_payments");
        });

        modelBuilder.Entity<Product>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_products");

            entity.ToTable("products");

            entity.HasIndex(e => new { e.CategoryId, e.IsAvailable, e.DeletedAt }, "ix_products_category_available");

            entity.HasIndex(e => e.CategoryId, "ix_products_category_id");

            entity.HasIndex(e => new { e.CategoryId, e.Name }, "uq_products_category_name").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CategoryId).HasColumnName("category_id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DeletedAt)
                .HasPrecision(0)
                .HasColumnName("deleted_at");
            entity.Property(e => e.Description)
                .HasMaxLength(2000)
                .HasColumnName("description");
            entity.Property(e => e.ImageUrl)
                .HasMaxLength(1000)
                .HasColumnName("image_url");
            entity.Property(e => e.IsAvailable)
                .HasDefaultValue(true)
                .HasColumnName("is_available");
            entity.Property(e => e.Name)
                .HasMaxLength(200)
                .HasColumnName("name");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("updated_at");

            entity.HasOne(d => d.Category).WithMany(p => p.Products)
                .HasForeignKey(d => d.CategoryId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_products_categories");
        });

        modelBuilder.Entity<ProductVariant>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_product_variants");

            entity.ToTable("product_variants", tb => tb.HasTrigger("trg_product_variants_validate_sellable_type"));

            entity.HasIndex(e => e.ProductId, "ix_product_variants_product_id");

            entity.HasIndex(e => e.SellableItemId, "ix_product_variants_sellable_item_id");

            entity.HasIndex(e => new { e.ProductId, e.Size, e.Sauce }, "uq_product_variants_product_size_sauce").IsUnique();

            entity.HasIndex(e => e.SellableItemId, "uq_product_variants_sellable_item").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DeletedAt)
                .HasPrecision(0)
                .HasColumnName("deleted_at");
            entity.Property(e => e.Price)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("price");
            entity.Property(e => e.ProductId).HasColumnName("product_id");
            entity.Property(e => e.Sauce)
                .HasMaxLength(100)
                .HasColumnName("sauce");
            entity.Property(e => e.SellableItemId).HasColumnName("sellable_item_id");
            entity.Property(e => e.Size)
                .HasMaxLength(50)
                .HasColumnName("size");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("updated_at");

            entity.HasOne(d => d.Product).WithMany(p => p.ProductVariants)
                .HasForeignKey(d => d.ProductId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_product_variants_products");

            entity.HasOne(d => d.SellableItem).WithOne(p => p.ProductVariant)
                .HasForeignKey<ProductVariant>(d => d.SellableItemId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_product_variants_sellable_items");
        });

        modelBuilder.Entity<Rating>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_ratings");

            entity.ToTable("ratings", tb => tb.HasTrigger("trg_ratings_validate_completed_paid_order"));

            entity.HasIndex(e => e.OrderItemId, "ix_ratings_order_item_id");

            entity.HasIndex(e => e.OrderItemId, "uq_ratings_order_item").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.OrderItemId).HasColumnName("order_item_id");
            entity.Property(e => e.Star).HasColumnName("star");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("updated_at");

            entity.HasOne(d => d.OrderItem).WithOne(p => p.Rating)
                .HasForeignKey<Rating>(d => d.OrderItemId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_ratings_order_items");
        });

        modelBuilder.Entity<RefundLog>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_refund_logs");

            entity.ToTable("refund_logs");

            entity.HasIndex(e => e.OrderId, "ix_refund_logs_order_id");

            entity.HasIndex(e => e.PaymentId, "ix_refund_logs_payment_id");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.OrderId).HasColumnName("order_id");
            entity.Property(e => e.PaymentId).HasColumnName("payment_id");
            entity.Property(e => e.ProcessedAt)
                .HasPrecision(0)
                .HasColumnName("processed_at");
            entity.Property(e => e.Reason)
                .HasMaxLength(1000)
                .HasColumnName("reason");
            entity.Property(e => e.RefundAmount)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("refund_amount");
            entity.Property(e => e.RefundTransactionCode)
                .HasMaxLength(100)
                .HasColumnName("refund_transaction_code");
            entity.Property(e => e.RequestedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("requested_at");
            entity.Property(e => e.RequestedByUserId).HasColumnName("requested_by_user_id");
            entity.Property(e => e.Status)
                .HasMaxLength(30)
                .IsUnicode(false)
                .HasDefaultValue("PENDING")
                .HasColumnName("status");

            entity.HasOne(d => d.Order).WithMany(p => p.RefundLogs)
                .HasForeignKey(d => d.OrderId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_refund_logs_orders");

            entity.HasOne(d => d.Payment).WithMany(p => p.RefundLogs)
                .HasForeignKey(d => d.PaymentId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_refund_logs_payments");

            entity.HasOne(d => d.RequestedByUser).WithMany(p => p.RefundLogs)
                .HasForeignKey(d => d.RequestedByUserId)
                .HasConstraintName("fk_refund_logs_users");
        });

        modelBuilder.Entity<SellableItem>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_sellable_items");

            entity.ToTable("sellable_items");

            entity.HasIndex(e => new { e.ItemType, e.IsActive, e.DeletedAt }, "ix_sellable_items_type_active");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DeletedAt)
                .HasPrecision(0)
                .HasColumnName("deleted_at");
            entity.Property(e => e.IsActive)
                .HasDefaultValue(true)
                .HasColumnName("is_active");
            entity.Property(e => e.ItemType)
                .HasMaxLength(30)
                .IsUnicode(false)
                .HasColumnName("item_type");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("updated_at");
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_users");

            entity.ToTable("users");

            entity.HasIndex(e => e.Email, "uq_users_email").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DefaultAddress)
                .HasMaxLength(500)
                .HasColumnName("default_address");
            entity.Property(e => e.DeletedAt)
                .HasPrecision(0)
                .HasColumnName("deleted_at");
            entity.Property(e => e.Email)
                .HasMaxLength(255)
                .HasColumnName("email");
            entity.Property(e => e.FullName)
                .HasMaxLength(150)
                .HasColumnName("full_name");
            entity.Property(e => e.PasswordHash)
                .HasMaxLength(255)
                .HasColumnName("password_hash");
            entity.Property(e => e.Phone)
                .HasMaxLength(30)
                .HasColumnName("phone");
            entity.Property(e => e.Role)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("USER")
                .HasColumnName("role");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("ACTIVE")
                .HasColumnName("status");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("updated_at");
        });

        modelBuilder.Entity<Voucher>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_vouchers");

            entity.ToTable("vouchers");

            entity.HasIndex(e => new { e.Status, e.StartsAt, e.EndsAt }, "ix_vouchers_status_date");

            entity.HasIndex(e => e.Code, "uq_vouchers_code").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Code)
                .HasMaxLength(50)
                .HasColumnName("code");
            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("created_at");
            entity.Property(e => e.DeletedAt)
                .HasPrecision(0)
                .HasColumnName("deleted_at");
            entity.Property(e => e.DiscountPercent)
                .HasColumnType("decimal(5, 2)")
                .HasColumnName("discount_percent");
            entity.Property(e => e.EndsAt)
                .HasPrecision(0)
                .HasColumnName("ends_at");
            entity.Property(e => e.MaxDiscountAmount)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("max_discount_amount");
            entity.Property(e => e.MinOrderAmount)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("min_order_amount");
            entity.Property(e => e.ShippingDiscountPercent)
                .HasColumnType("decimal(5, 2)")
                .HasDefaultValue(0m)
                .HasColumnName("shipping_discount_percent");
            entity.Property(e => e.StartsAt)
                .HasPrecision(0)
                .HasColumnName("starts_at");
            entity.Property(e => e.Status)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasDefaultValue("ACTIVE")
                .HasColumnName("status");
            entity.Property(e => e.UpdatedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("updated_at");
            entity.Property(e => e.UsageLimit).HasColumnName("usage_limit");
            entity.Property(e => e.UsageLimitPerUser).HasColumnName("usage_limit_per_user");
        });

        modelBuilder.Entity<VoucherUsage>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("pk_voucher_usages");

            entity.ToTable("voucher_usages", tb => tb.HasTrigger("trg_voucher_usages_validate_rules"));

            entity.HasIndex(e => e.UserId, "ix_voucher_usages_user");

            entity.HasIndex(e => new { e.VoucherId, e.UserId }, "ix_voucher_usages_voucher_user");

            entity.HasIndex(e => e.OrderId, "uq_voucher_usages_order").IsUnique();

            entity.HasIndex(e => new { e.VoucherId, e.UserId, e.OrderId }, "uq_voucher_usages_voucher_user_order").IsUnique();

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.OrderId).HasColumnName("order_id");
            entity.Property(e => e.UsedAt)
                .HasPrecision(0)
                .HasDefaultValueSql("(sysutcdatetime())")
                .HasColumnName("used_at");
            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.VoucherId).HasColumnName("voucher_id");

            entity.HasOne(d => d.Order).WithOne(p => p.VoucherUsage)
                .HasForeignKey<VoucherUsage>(d => d.OrderId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_voucher_usages_orders");

            entity.HasOne(d => d.User).WithMany(p => p.VoucherUsages)
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_voucher_usages_users");

            entity.HasOne(d => d.Voucher).WithMany(p => p.VoucherUsages)
                .HasForeignKey(d => d.VoucherId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_voucher_usages_vouchers");
        });

        modelBuilder.Entity<VwCompletedPaidOrder>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("vw_completed_paid_orders");

            entity.Property(e => e.CreatedAt)
                .HasPrecision(0)
                .HasColumnName("created_at");
            entity.Property(e => e.DiscountAmount)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("discount_amount");
            entity.Property(e => e.FinalAmount)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("final_amount");
            entity.Property(e => e.OrderId).HasColumnName("order_id");
            entity.Property(e => e.OrderType)
                .HasMaxLength(20)
                .IsUnicode(false)
                .HasColumnName("order_type");
            entity.Property(e => e.PaidAt)
                .HasPrecision(0)
                .HasColumnName("paid_at");
            entity.Property(e => e.PaymentId).HasColumnName("payment_id");
            entity.Property(e => e.PaymentStatus)
                .HasMaxLength(30)
                .IsUnicode(false)
                .HasColumnName("payment_status");
            entity.Property(e => e.ShippingFee)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("shipping_fee");
            entity.Property(e => e.Subtotal)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("subtotal");
            entity.Property(e => e.UserId).HasColumnName("user_id");
        });

        modelBuilder.Entity<VwCompletedPaidOrderItem>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("vw_completed_paid_order_items");

            entity.Property(e => e.ItemNameSnapshot)
                .HasMaxLength(250)
                .HasColumnName("item_name_snapshot");
            entity.Property(e => e.ItemTypeSnapshot)
                .HasMaxLength(30)
                .IsUnicode(false)
                .HasColumnName("item_type_snapshot");
            entity.Property(e => e.LineTotal)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("line_total");
            entity.Property(e => e.OrderCreatedAt)
                .HasPrecision(0)
                .HasColumnName("order_created_at");
            entity.Property(e => e.OrderId).HasColumnName("order_id");
            entity.Property(e => e.OrderItemId).HasColumnName("order_item_id");
            entity.Property(e => e.Quantity).HasColumnName("quantity");
            entity.Property(e => e.SellableItemId).HasColumnName("sellable_item_id");
            entity.Property(e => e.UnitPriceSnapshot)
                .HasColumnType("decimal(18, 2)")
                .HasColumnName("unit_price_snapshot");
        });

        modelBuilder.Entity<VwSellableItemAverageRating>(entity =>
        {
            entity
                .HasNoKey()
                .ToView("vw_sellable_item_average_ratings");

            entity.Property(e => e.AvgRating)
                .HasColumnType("decimal(5, 2)")
                .HasColumnName("avg_rating");
            entity.Property(e => e.RatingCount).HasColumnName("rating_count");
            entity.Property(e => e.SellableItemId).HasColumnName("sellable_item_id");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
