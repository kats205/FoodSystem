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
    private readonly IRefundService _refundService;
    private readonly INotificationService _notificationService;

    public AdminOrderService(FriedChickenDbContext context, IRefundService refundService, INotificationService notificationService)
    {
        _context = context;
        _refundService = refundService;
        _notificationService = notificationService;
    }

    public async Task<List<OrderDto>> GetOrdersAsync(string? status, string? orderType, DateTime? fromDate, DateTime? toDate)
    {
        var query = _context.Orders
            .Include(o => o.OrderItems)
            .Include(o => o.Voucher)
            .Include(o => o.Payment)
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
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.Id == orderId);

        return order == null ? null : MapToDto(order);
    }

    public async Task<bool> UpdateOrderStatusAsync(long adminUserId, long orderId, string newStatus)
    {
        var order = await _context.Orders
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.Id == orderId);
        if (order == null)
            throw new KeyNotFoundException("Order not found.");

        var oldStatus = order.Status;
        if (!IsValidTransition(order.OrderType, oldStatus, newStatus))
            throw new InvalidOperationException($"Cannot move order from {oldStatus} to {newStatus}.");

        order.Status = newStatus;
        order.UpdatedAt = DateTime.UtcNow;

        MarkPickupPaymentPaidWhenCompleted(order);

        _context.OrderStatusHistories.Add(new OrderStatusHistory
        {
            OrderId = order.Id,
            OldStatus = oldStatus,
            NewStatus = newStatus,
            ChangedByUserId = adminUserId,
            ChangedByRole = "ADMIN",
            Reason = $"Admin updated order status to {newStatus}"
        });

        await _context.SaveChangesAsync();
        await _notificationService.CreateAsync(order.UserId, "Cập nhật đơn hàng", $"Đơn #{order.Id} đã chuyển sang trạng thái {FormatStatus(newStatus)}.", "ORDER_STATUS", "ORDER", order.Id);
        return true;
    }

    public async Task<bool> CancelOrderAsync(long adminUserId, long orderId, string reason)
    {
        var order = await _context.Orders
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.Id == orderId);

        if (order == null)
            throw new KeyNotFoundException("Order not found.");

        var oldStatus = order.Status;
        if (oldStatus != "PENDING_CONFIRMATION" && oldStatus != "CONFIRMED"
            && oldStatus != "PREPARING" && oldStatus != "DELIVERING")
            throw new InvalidOperationException($"Cannot cancel order in status {oldStatus}.");


        order.Status = "CANCELLED";
        order.CancelReason = reason;
        order.CancelledBy = "ADMIN";
        order.CancelledAt = DateTime.UtcNow;
        order.UpdatedAt = DateTime.UtcNow;

        var refundCreated = await _refundService.ApplyCancelPaymentRulesAsync(order, adminUserId, reason);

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

        if (refundCreated)
        {
            await _notificationService.CreateAsync(order.UserId, "Đang chờ hoàn tiền", $"Yêu cầu hoàn tiền cho đơn #{order.Id} đang chờ xử lý.", "REFUND_PENDING", "ORDER", order.Id);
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
            PaymentStatus = order.Payment?.Status,

            CreatedAt = AsUtc(order.CreatedAt),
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

    private static DateTime AsUtc(DateTime value) =>
        value.Kind == DateTimeKind.Utc ? value : DateTime.SpecifyKind(value, DateTimeKind.Utc);

    private static bool IsValidTransition(string orderType, string oldStatus, string newStatus)
    {
        if (orderType == "PICKUP")
        {
            return oldStatus == "PENDING_CONFIRMATION" && newStatus == "CONFIRMED"
                || oldStatus == "CONFIRMED" && newStatus == "COMPLETED";
        }

        if (orderType == "DELIVERY")
        {
            return oldStatus == "CONFIRMED" && newStatus == "PREPARING"
                || oldStatus == "PREPARING" && newStatus == "DELIVERING"
                || oldStatus == "DELIVERING" && newStatus == "COMPLETED";
        }

        return false;
    }

    private static void MarkPickupPaymentPaidWhenCompleted(Order order)
    {
        if (order.OrderType != "PICKUP" || order.Status != "COMPLETED")
            return;

        if (order.Payment == null || order.Payment.Status == "PAID")
            return;

        var oldPaymentStatus = order.Payment.Status;
        var transactionCode = $"PAY_AT_STORE-{order.Payment.Id}-{DateTime.UtcNow:yyyyMMddHHmmss}";

        order.Payment.Status = "PAID";
        order.Payment.TransactionCode = transactionCode;
        order.Payment.PaidAt = DateTime.UtcNow;
        order.Payment.UpdatedAt = DateTime.UtcNow;

        order.Payment.PaymentEvents ??= new List<PaymentEvent>();
        order.Payment.PaymentEvents.Add(new PaymentEvent
        {
            PaymentId = order.Payment.Id,
            EventType = "PAYMENT_CONFIRMED",
            EventKey = transactionCode,
            TransactionCode = transactionCode,
            StatusBefore = oldPaymentStatus,
            StatusAfter = "PAID",
            EventPayload = """{"source":"pickup_completed"}""",
            ReceivedAt = DateTime.UtcNow,
            ProcessedAt = DateTime.UtcNow
        });
    }

    private static string FormatStatus(string status) => status switch
    {
        "PENDING_PAYMENT" => "chờ thanh toán",
        "PENDING_CONFIRMATION" => "chờ xác nhận",
        "CONFIRMED" => "đã xác nhận",
        "PREPARING" => "đang chuẩn bị",
        "DELIVERING" => "đang giao",
        "COMPLETED" => "hoàn thành",
        "CANCELLED" => "đã hủy",
        _ => status
    };
}
