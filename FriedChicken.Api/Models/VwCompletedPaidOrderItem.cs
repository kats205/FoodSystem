using System;
using System.Collections.Generic;

namespace FriedChicken.Api.Models;

public partial class VwCompletedPaidOrderItem
{
    public long OrderItemId { get; set; }

    public long OrderId { get; set; }

    public long SellableItemId { get; set; }

    public string ItemTypeSnapshot { get; set; } = null!;

    public string ItemNameSnapshot { get; set; } = null!;

    public decimal UnitPriceSnapshot { get; set; }

    public int Quantity { get; set; }

    public decimal? LineTotal { get; set; }

    public DateTime OrderCreatedAt { get; set; }
}
