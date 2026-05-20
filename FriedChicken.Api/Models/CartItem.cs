using System;
using System.Collections.Generic;

namespace FriedChicken.Api.Models;

public partial class CartItem
{
    public long Id { get; set; }

    public long CartId { get; set; }

    public long SellableItemId { get; set; }

    public int Quantity { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public virtual Cart Cart { get; set; } = null!;

    public virtual SellableItem SellableItem { get; set; } = null!;
}
