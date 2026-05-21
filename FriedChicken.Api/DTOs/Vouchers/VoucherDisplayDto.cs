namespace FriedChicken.Api.DTOs.Vouchers;

public class VoucherDisplayDto
{
    public long Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public decimal DiscountPercent { get; set; }
    public decimal? MaxDiscountAmount { get; set; }
    public decimal ShippingDiscountPercent { get; set; }
    public decimal MinOrderAmount { get; set; }
    public int? UsageLimit { get; set; }
    public int? UsageLimitPerUser { get; set; }
    public int? RemainingUsage { get; set; }
    public string ConditionText { get; set; } = string.Empty;
    public bool CanCopy { get; set; }
    public string? DisabledReason { get; set; }
    public DateTime EndsAt { get; set; }
}
