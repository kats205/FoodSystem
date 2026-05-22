using System;
using System.Collections.Generic;

namespace FriedChicken.Api.Models;

public partial class ProductVariant
{
    public long Id { get; set; }

    public long SellableItemId { get; set; }

    public long ProductId { get; set; }

    public string Size { get; set; } = null!;

    public string Sauce { get; set; } = null!;

    public decimal Price { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public DateTime? DeletedAt { get; set; }

    public virtual ICollection<ComboItem> ComboItems { get; set; } = new List<ComboItem>();

    public virtual Product Product { get; set; } = null!;

    public virtual SellableItem SellableItem { get; set; } = null!;
}
