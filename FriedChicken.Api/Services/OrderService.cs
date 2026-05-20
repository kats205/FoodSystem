using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs;
using FriedChicken.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public interface IOrderService
{
    Task<List<OrderDto>> GetMyOrdersAsync(long userId);
    Task<OrderDto?> GetOrderByIdAsync(long userId, long orderId);
    Task<bool> CancelOrderAsync(long userId, long orderId, string reason);
}

public class OrderService : IOrderService
{
    private readonly FriedChickenDbContext _context;

    public OrderService(FriedChickenDbContext context)
    {
        _context = context;
    }

    public async Task<List<OrderDto>> GetMyOrdersAsync(long userId)
    {
        var orders = await _context.Orders
            .Include(o => o.OrderItems)
            .Include(o => o.Voucher)
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        return orders.Select(MapToDto).ToList();
    }

    public async Task<OrderDto?> GetOrderByIdAsync(long userId, long orderId)
    {
        var order = await _context.Orders
            .Include(o => o.OrderItems)
            .Include(o => o.Voucher)
            .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId);

        if (order == null) return null;

        return MapToDto(order);
    }

    public async Task<bool> CancelOrderAsync(long userId, long orderId, string reason)
    {
        var order = await _context.Orders
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId);

        if (order == null) throw new KeyNotFoundException("Không tìm thấy đơn hàng.");

        if (order.Status != "PENDING_PAYMENT" && order.Status != "PENDING_CONFIRMATION")
            throw new InvalidOperationException("Không thể hủy đơn hàng ở trạng thái hiện tại.");

        order.Status = "CANCELLED";
        order.CancelReason = reason;
        order.CancelledBy = "USER";
        order.CancelledAt = DateTime.UtcNow;
        order.UpdatedAt = DateTime.UtcNow;

        if (order.Payment != null)
        {
            order.Payment.Status = "CANCELLED";
            order.Payment.UpdatedAt = DateTime.UtcNow;
        }

        _context.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = order.Id,
            OldStatus = order.Status, // Actually old status
            NewStatus = "CANCELLED",
            ChangedByUserId = userId,
            ChangedByRole = "USER",
            Reason = reason
        });

        await _context.SaveChangesAsync();
        return true;
    }

    private OrderDto MapToDto(Order order)
    {
        return new OrderDto
        {
            Id = order.Id,
            UserId = order.UserId,
            Status = order.Status,
            OrderType = order.OrderType,
            Subtotal = order.Subtotal,
            DiscountAmount = order.DiscountAmount,
            ShippingFee = order.ShippingFee,
            FinalAmount = order.FinalAmount,
            DeliveryZoneNameSnapshot = order.DeliveryZoneNameSnapshot,
            DeliveryAddress = order.DeliveryAddress,
            VoucherCode = order.Voucher?.Code,
            CreatedAt = order.CreatedAt,
            Items = order.OrderItems.Select(i => new OrderItemDto
            {
                Id = i.Id,
                SellableItemId = i.SellableItemId,
                ItemNameSnapshot = i.ItemNameSnapshot,
                ItemTypeSnapshot = i.ItemTypeSnapshot,
                UnitPriceSnapshot = i.UnitPriceSnapshot,
                Quantity = i.Quantity,
                LineTotal = i.LineTotal
            }).ToList()
        };
    }
}
