using System.ComponentModel.DataAnnotations;

namespace FriedChicken.Api.DTOs;

public class CartDto
{
    public long Id { get; set; }
    public long UserId { get; set; }
    public decimal Subtotal { get; set; }
    public List<CartItemDto> Items { get; set; } = new();
}

public class CartItemDto
{
    public long Id { get; set; }
    public long SellableItemId { get; set; }
    public string ItemName { get; set; } = string.Empty;
    public string ItemType { get; set; } = string.Empty;
    public string? Size { get; set; }
    public string? Sauce { get; set; }
    public string? ImageUrl { get; set; }
    public decimal UnitPrice { get; set; }
    public int Quantity { get; set; }
    public decimal LineTotal => UnitPrice * Quantity;
}

public class AddCartItemRequest
{
    [Required] public long SellableItemId { get; set; }
    [Required] [Range(1, 100)] public int Quantity { get; set; }
}

public class UpdateCartItemRequest
{
    [Required] [Range(1, 100)] public int Quantity { get; set; }
}
