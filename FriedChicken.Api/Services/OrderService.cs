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
    private readonly IRefundService _refundService;
    private readonly INotificationService _notificationService;

    public OrderService(FriedChickenDbContext context, IRefundService refundService, INotificationService notificationService)
    {
        _context = context;
        _refundService = refundService;
        _notificationService = notificationService;
    }

    public async Task<List<OrderDto>> GetMyOrdersAsync(long userId)
    {
        var orders = await _context.Orders
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Rating)
            .Include(o => o.Voucher)
            .Include(o => o.Payment)
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        return orders.Select(MapToDto).ToList();
    }

    public async Task<OrderDto?> GetOrderByIdAsync(long userId, long orderId)
    {
        var order = await _context.Orders
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Rating)
            .Include(o => o.Voucher)
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId);

        return order == null ? null : MapToDto(order);
    }

    public async Task<bool> CancelOrderAsync(long userId, long orderId, string reason)
    {
        var order = await _context.Orders
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId);

        if (order == null)
            throw new KeyNotFoundException("Order not found.");

        var oldStatus = order.Status;
        if (oldStatus != "PENDING_PAYMENT" && oldStatus != "PENDING_CONFIRMATION")
            throw new InvalidOperationException("Cannot cancel this order in its current status.");

        order.Status = "CANCELLED";
        order.CancelReason = reason;
        order.CancelledBy = "USER";
        order.CancelledAt = DateTime.UtcNow;
        order.UpdatedAt = DateTime.UtcNow;

        var refundCreated = await _refundService.ApplyCancelPaymentRulesAsync(order, userId, reason);

        _context.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = order.Id,
            OldStatus = oldStatus,
            NewStatus = "CANCELLED",
            ChangedByUserId = userId,
            ChangedByRole = "USER",
            Reason = reason
        });

        await _context.SaveChangesAsync();

        if (refundCreated)
        {
            await _notificationService.CreateAsync(userId, "Đang chờ hoàn tiền", $"Yêu cầu hoàn tiền cho đơn #{order.Id} đang chờ xử lý.", "REFUND_PENDING", "ORDER", order.Id);
        }

        return true;
    }

    private static OrderDto MapToDto(Order order)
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
            PaymentId = order.Payment?.Id,
            CreatedAt = AsUtc(order.CreatedAt),
            Items = order.OrderItems.Select(i => new OrderItemDto
            {
                Id = i.Id,
                SellableItemId = i.SellableItemId,
                ItemNameSnapshot = i.ItemNameSnapshot,
                ItemTypeSnapshot = i.ItemTypeSnapshot,
                UnitPriceSnapshot = i.UnitPriceSnapshot,
                Quantity = i.Quantity,
                LineTotal = i.LineTotal,
                Rating = i.Rating?.Star
            }).ToList()
        };
    }

    private static DateTime AsUtc(DateTime value) =>
        value.Kind == DateTimeKind.Utc ? value : DateTime.SpecifyKind(value, DateTimeKind.Utc);
}
