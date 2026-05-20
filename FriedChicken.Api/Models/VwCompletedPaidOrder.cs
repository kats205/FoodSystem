using System;
using System.Collections.Generic;

namespace FriedChicken.Api.Models;

public partial class VwCompletedPaidOrder
{
    public long OrderId { get; set; }

    public long UserId { get; set; }

    public string OrderType { get; set; } = null!;

    public decimal Subtotal { get; set; }

    public decimal DiscountAmount { get; set; }

    public decimal ShippingFee { get; set; }

    public decimal? FinalAmount { get; set; }

    public DateTime CreatedAt { get; set; }

    public long PaymentId { get; set; }

    public string PaymentStatus { get; set; } = null!;

    public DateTime? PaidAt { get; set; }
}
