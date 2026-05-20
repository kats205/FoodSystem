using System;
using System.Collections.Generic;

namespace FriedChicken.Api.Models;

public partial class PaymentEvent
{
    public long Id { get; set; }

    public long PaymentId { get; set; }

    public string EventType { get; set; } = null!;

    public string? EventKey { get; set; }

    public string? TransactionCode { get; set; }

    public string? StatusBefore { get; set; }

    public string? StatusAfter { get; set; }

    public string? EventPayload { get; set; }

    public DateTime ReceivedAt { get; set; }

    public DateTime? ProcessedAt { get; set; }

    public virtual Payment Payment { get; set; } = null!;
}
