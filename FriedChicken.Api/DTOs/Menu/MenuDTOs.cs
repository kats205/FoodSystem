namespace FriedChicken.Api.DTOs;

public class CategoryDto
{
    public long Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; }
}

public class ProductDto
{
    public long Id { get; set; }
    public long CategoryId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? ImageUrl { get; set; }
    public bool IsAvailable { get; set; }
    public double? AvgRating { get; set; }
    
    // We can embed variants so frontend doesn't have to make multiple calls
    public List<ProductVariantDto> Variants { get; set; } = new();
}

public class ProductVariantDto
{
    public long Id { get; set; }
    public long SellableItemId { get; set; }
    public long ProductId { get; set; }
    public string Size { get; set; } = string.Empty;
    public string Sauce { get; set; } = string.Empty;
    public decimal Price { get; set; }
}

public class ComboDto
{
    public long Id { get; set; }
    public long SellableItemId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public string? ImageUrl { get; set; }
    public bool IsAvailable { get; set; }
    public double? AvgRating { get; set; }
    public List<ComboItemDto> Items { get; set; } = new();
}

public class ComboItemDto
{
    public long ProductId { get; set; }
    public long? ProductVariantId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string? Size { get; set; }
    public string? Sauce { get; set; }
    public int Quantity { get; set; }
}
