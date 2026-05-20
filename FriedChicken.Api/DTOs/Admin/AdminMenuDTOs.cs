using System.ComponentModel.DataAnnotations;

namespace FriedChicken.Api.DTOs;

public class CreateCategoryRequest
{
    [Required] public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
}

public class CreateProductRequest
{
    [Required] public long CategoryId { get; set; }
    [Required] public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? ImageUrl { get; set; }
    public bool IsAvailable { get; set; } = true;
}

public class CreateProductVariantRequest
{
    [Required] public long ProductId { get; set; }
    [Required] public string Size { get; set; } = string.Empty;
    [Required] public string Sauce { get; set; } = string.Empty;
    [Required] public decimal Price { get; set; }
}

public class UpdateProductVariantRequest
{
    [Required] public string Size { get; set; } = string.Empty;
    [Required] public string Sauce { get; set; } = string.Empty;
    [Required] public decimal Price { get; set; }
}

public class ComboItemRequest
{
    [Required] public long ProductId { get; set; }
    [Required] public int Quantity { get; set; }
}

public class CreateComboRequest
{
    [Required] public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    [Required] public decimal Price { get; set; }
    public string? ImageUrl { get; set; }
    public List<ComboItemRequest> Items { get; set; } = new();
}

public class CreateDeliveryZoneRequest
{
    [Required] public string Name { get; set; } = string.Empty;
    [Required] public decimal ShippingFee { get; set; }
    public bool IsActive { get; set; } = true;
}

public class CreateVoucherRequest
{
    [Required] public string Code { get; set; } = string.Empty;
    [Required] public decimal DiscountPercent { get; set; }
    [Required] public decimal MinOrderAmount { get; set; }
    [Required] public DateTime StartsAt { get; set; }
    [Required] public DateTime EndsAt { get; set; }
    public int? UsageLimit { get; set; }
    public int? UsageLimitPerUser { get; set; }
    [Required] public string Status { get; set; } = "ACTIVE";
}
