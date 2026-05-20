using System;
using System.Collections.Generic;

namespace FriedChicken.Api.Models;

public partial class RefundLog
{
    public long Id { get; set; }

    public long PaymentId { get; set; }

    public long OrderId { get; set; }

    public decimal RefundAmount { get; set; }

    public string Status { get; set; } = null!;

    public string? RefundTransactionCode { get; set; }

    public string? Reason { get; set; }

    public long? RequestedByUserId { get; set; }

    public DateTime RequestedAt { get; set; }

    public DateTime? ProcessedAt { get; set; }

    public virtual Order Order { get; set; } = null!;

    public virtual Payment Payment { get; set; } = null!;

    public virtual User? RequestedByUser { get; set; }
}
