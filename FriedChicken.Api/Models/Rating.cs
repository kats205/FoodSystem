using System;
using System.Collections.Generic;

namespace FriedChicken.Api.Models;

public partial class Rating
{
    public long Id { get; set; }

    public long OrderItemId { get; set; }

    public byte Star { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public virtual OrderItem OrderItem { get; set; } = null!;
}
