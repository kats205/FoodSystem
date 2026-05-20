using System;
using System.Collections.Generic;

namespace FriedChicken.Api.Models;

public partial class Order
{
    public long Id { get; set; }

    public long UserId { get; set; }

    public string Status { get; set; } = null!;

    public string OrderType { get; set; } = null!;

    public decimal Subtotal { get; set; }

    public decimal DiscountAmount { get; set; }

    public decimal ShippingFee { get; set; }

    public decimal? FinalAmount { get; set; }

    public long? DeliveryZoneId { get; set; }

    public string? DeliveryZoneNameSnapshot { get; set; }

    public string? DeliveryAddress { get; set; }

    public long? VoucherId { get; set; }

    public string? CancelReason { get; set; }

    public string? CancelledBy { get; set; }

    public DateTime? CancelledAt { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public virtual DeliveryZone? DeliveryZone { get; set; }

    public virtual ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();

    public virtual ICollection<OrderStatusHistory> OrderStatusHistories { get; set; } = new List<OrderStatusHistory>();

    public virtual Payment? Payment { get; set; }

    public virtual ICollection<RefundLog> RefundLogs { get; set; } = new List<RefundLog>();

    public virtual User User { get; set; } = null!;

    public virtual Voucher? Voucher { get; set; }

    public virtual VoucherUsage? VoucherUsage { get; set; }
}
