using System;
using System.Collections.Generic;

namespace FriedChicken.Api.Models;

public partial class Combo
{
    public long Id { get; set; }

    public long SellableItemId { get; set; }

    public string Name { get; set; } = null!;

    public string? Description { get; set; }

    public decimal Price { get; set; }

    public string? ImageUrl { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public DateTime? DeletedAt { get; set; }

    public virtual ICollection<ComboItem> ComboItems { get; set; } = new List<ComboItem>();

    public virtual SellableItem SellableItem { get; set; } = null!;
}
