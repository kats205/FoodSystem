using System.ComponentModel.DataAnnotations;

namespace FriedChicken.Api.DTOs;

public class ValidateVoucherRequest
{
    [Required] public string Code { get; set; } = string.Empty;
    [Required] [Range(0, double.MaxValue)] public decimal Subtotal { get; set; }
}

public class ValidateVoucherResponse
{
    public long VoucherId { get; set; }
    public decimal DiscountPercent { get; set; }
    public decimal DiscountAmount { get; set; }
}
