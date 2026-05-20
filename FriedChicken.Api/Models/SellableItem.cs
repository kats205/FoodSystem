using System;
using System.Collections.Generic;

namespace FriedChicken.Api.Models;

public partial class SellableItem
{
    public long Id { get; set; }

    public string ItemType { get; set; } = null!;

    public bool IsActive { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public DateTime? DeletedAt { get; set; }

    public virtual ICollection<CartItem> CartItems { get; set; } = new List<CartItem>();

    public virtual Combo? Combo { get; set; }

    public virtual ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();

    public virtual ProductVariant? ProductVariant { get; set; }
}
