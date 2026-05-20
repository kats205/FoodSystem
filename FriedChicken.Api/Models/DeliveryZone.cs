using System;
using System.Collections.Generic;

namespace FriedChicken.Api.Models;

public partial class DeliveryZone
{
    public long Id { get; set; }

    public string Name { get; set; } = null!;

    public decimal ShippingFee { get; set; }

    public bool IsActive { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public DateTime? DeletedAt { get; set; }

    public virtual ICollection<Order> Orders { get; set; } = new List<Order>();
}
