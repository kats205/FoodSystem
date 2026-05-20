using System;
using System.Collections.Generic;

namespace FriedChicken.Api.Models;

public partial class Payment
{
    public long Id { get; set; }

    public long OrderId { get; set; }

    public string Method { get; set; } = null!;

    public decimal Amount { get; set; }

    public string Status { get; set; } = null!;

    public string? TransactionCode { get; set; }

    public DateTime? PaidAt { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public virtual Order Order { get; set; } = null!;

    public virtual ICollection<PaymentEvent> PaymentEvents { get; set; } = new List<PaymentEvent>();

    public virtual ICollection<RefundLog> RefundLogs { get; set; } = new List<RefundLog>();
}
