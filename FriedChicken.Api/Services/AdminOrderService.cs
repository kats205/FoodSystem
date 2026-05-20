using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs;
using FriedChicken.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public interface IAdminOrderService
{
    Task<List<OrderDto>> GetOrdersAsync(string? status, string? orderType, DateTime? fromDate, DateTime? toDate);
    Task<OrderDto?> GetOrderByIdAsync(long orderId);
    Task<bool> UpdateOrderStatusAsync(long adminUserId, long orderId, string newStatus);
    Task<bool> CancelOrderAsync(long adminUserId, long orderId, string reason);
}

public class AdminOrderService : IAdminOrderService
{
    private readonly FriedChickenDbContext _context;

    public AdminOrderService(FriedChickenDbContext context)
    {
        _context = context;
    }

    public async Task<List<OrderDto>> GetOrdersAsync(string? status, string? orderType, DateTime? fromDate, DateTime? toDate)
    {
        var query = _context.Orders
            .Include(o => o.OrderItems)
            .Include(o => o.Voucher)
            .AsQueryable();

        if (!string.IsNullOrEmpty(status))
            query = query.Where(o => o.Status == status);

        if (!string.IsNullOrEmpty(orderType))
            query = query.Where(o => o.OrderType == orderType);

        if (fromDate.HasValue)
            query = query.Where(o => o.CreatedAt >= fromDate.Value);

        if (toDate.HasValue)
            query = query.Where(o => o.CreatedAt <= toDate.Value);

        var orders = await query.OrderByDescending(o => o.CreatedAt).ToListAsync();

        return orders.Select(MapToDto).ToList();
    }

    public async Task<OrderDto?> GetOrderByIdAsync(long orderId)
    {
        var order = await _context.Orders
            .Include(o => o.OrderItems)
            .Include(o => o.Voucher)
            .FirstOrDefaultAsync(o => o.Id == orderId);

        if (order == null) return null;
        return MapToDto(order);
    }

    public async Task<bool> UpdateOrderStatusAsync(long adminUserId, long orderId, string newStatus)
    {
        var order = await _context.Orders.FindAsync(orderId);
        if (order == null) throw new KeyNotFoundException("Không tìm thấy đơn hàng.");

        var oldStatus = order.Status;

        // Rule validation
        bool isValidTransition = false;
        if (oldStatus == "PENDING_CONFIRMATION" && newStatus == "PREPARING") isValidTransition = true;
        if (oldStatus == "PREPARING" && newStatus == "COMPLETED") isValidTransition = true;

        if (!isValidTransition)
            throw new InvalidOperationException($"Không thể chuyển trạng thái từ {oldStatus} sang {newStatus}.");

        order.Status = newStatus;
        order.UpdatedAt = DateTime.UtcNow;

        _context.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = order.Id,
            OldStatus = oldStatus,
            NewStatus = newStatus,
            ChangedByUserId = adminUserId,
            ChangedByRole = "ADMIN",
            Reason = $"Admin cập nhật trạng thái lên {newStatus}"
        });

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> CancelOrderAsync(long adminUserId, long orderId, string reason)
    {
        var order = await _context.Orders
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.Id == orderId);

        if (order == null) throw new KeyNotFoundException("Không tìm thấy đơn hàng.");

        var oldStatus = order.Status;

        if (oldStatus != "PENDING_CONFIRMATION" && oldStatus != "PREPARING")
            throw new InvalidOperationException($"Không thể hủy đơn hàng ở trạng thái {oldStatus}.");

        order.Status = "CANCELLED";
        order.CancelReason = reason;
        order.CancelledBy = "ADMIN";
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
            OldStatus = oldStatus,
            NewStatus = "CANCELLED",
            ChangedByUserId = adminUserId,
            ChangedByRole = "ADMIN",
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
