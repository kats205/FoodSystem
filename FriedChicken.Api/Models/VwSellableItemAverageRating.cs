using System;
using System.Collections.Generic;

namespace FriedChicken.Api.Models;

public partial class VwSellableItemAverageRating
{
    public long SellableItemId { get; set; }

    public int? RatingCount { get; set; }

    public decimal? AvgRating { get; set; }
}
