using System;
using System.Collections.Generic;

namespace FriedChicken.Api.Models;

public partial class ComboItem
{
    public long Id { get; set; }

    public long ComboId { get; set; }

    public long ProductId { get; set; }

    public long? ProductVariantId { get; set; }

    public int Quantity { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public virtual Combo Combo { get; set; } = null!;

    public virtual Product Product { get; set; } = null!;

    public virtual ProductVariant? ProductVariant { get; set; }
}
