using System.ComponentModel.DataAnnotations;

namespace FriedChicken.Api.DTOs;

public class ValidateVoucherRequest
{
    [Required] public string Code { get; set; } = string.Empty;
    [Required] public string OrderType { get; set; } = "DELIVERY";
    public long? DeliveryZoneId { get; set; }

    [Range(0, double.MaxValue)]
    public decimal? Subtotal { get; set; }
}

public class ValidateVoucherResponse
{
    public long VoucherId { get; set; }
    public string Code { get; set; } = string.Empty;
    public decimal DiscountPercent { get; set; }
    public decimal? MaxDiscountAmount { get; set; }
    public decimal ShippingDiscountPercent { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal ShippingFeeBeforeDiscount { get; set; }
    public decimal ShippingFeeAfterDiscount { get; set; }
    public decimal Subtotal { get; set; }
    public decimal FinalAmount { get; set; }
}
