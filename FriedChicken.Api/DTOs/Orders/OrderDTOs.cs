using System.ComponentModel.DataAnnotations;

namespace FriedChicken.Api.DTOs;

public class CreateOrderRequest
{
    [Required] public string OrderType { get; set; } = string.Empty; // DELIVERY or PICKUP
    public long? DeliveryZoneId { get; set; }
    public string? DeliveryAddress { get; set; }
    public string? VoucherCode { get; set; }
}

public class OrderItemDto
{
    public long Id { get; set; }
    public long SellableItemId { get; set; }
    public string ItemNameSnapshot { get; set; } = string.Empty;
    public string ItemTypeSnapshot { get; set; } = string.Empty;
    public decimal UnitPriceSnapshot { get; set; }
    public int Quantity { get; set; }
    public decimal? LineTotal { get; set; }
    public byte? Rating { get; set; }
}

public class OrderDto
{
    public long Id { get; set; }
    public long UserId { get; set; }
    public string Status { get; set; } = string.Empty;
    public string OrderType { get; set; } = string.Empty;
    public decimal Subtotal { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal ShippingFee { get; set; }
    public decimal? FinalAmount { get; set; }
    public string? DeliveryZoneNameSnapshot { get; set; }
    public string? DeliveryAddress { get; set; }
    public string? VoucherCode { get; set; }
    public long? PaymentId { get; set; }
    public string? PaymentStatus { get; set; }
    public DateTime CreatedAt { get; set; }
    
    public List<OrderItemDto> Items { get; set; } = new();
}
