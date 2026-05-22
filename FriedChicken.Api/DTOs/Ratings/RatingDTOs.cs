using System.ComponentModel.DataAnnotations;

namespace FriedChicken.Api.DTOs.Ratings;

public class CreateRatingRequest
{
    public long? OrderId { get; set; }
    public long? OrderItemId { get; set; }
    [Required] [Range(1, 5)] public byte Star { get; set; }
}

public class RatingSummaryDto
{
    public long SellableItemId { get; set; }
    public decimal AvgRating { get; set; }
    public int TotalRatings { get; set; }
}
