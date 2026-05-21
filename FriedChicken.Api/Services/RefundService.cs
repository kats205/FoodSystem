using FriedChicken.Api.Data;
using FriedChicken.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public interface IRefundService
{
    Task<bool> ApplyCancelPaymentRulesAsync(Order order, long? requestedByUserId, string reason);
    Task MarkRefundSucceededAsync(long adminUserId, long refundId, string transactionCode);
    Task MarkRefundFailedAsync(long adminUserId, long refundId, string reason);
}

public class RefundService : IRefundService
{
    private readonly FriedChickenDbContext _context;
    private readonly INotificationService _notificationService;

    public RefundService(FriedChickenDbContext context, INotificationService notificationService)
    {
        _context = context;
        _notificationService = notificationService;
    }

    public Task<bool> ApplyCancelPaymentRulesAsync(Order order, long? requestedByUserId, string reason)
    {
        if (order.Payment == null)
            return Task.FromResult(false);

        if (order.Payment.Status == "PENDING")
        {
            order.Payment.Status = "FAILED";
            order.Payment.UpdatedAt = DateTime.UtcNow;
            return Task.FromResult(false);
        }

        var shouldRefund = order.OrderType == "DELIVERY"
            && order.Payment.Method == "VIETQR"
            && order.Payment.Status == "PAID";

        if (!shouldRefund)
            return Task.FromResult(false);

        var oldPaymentStatus = order.Payment.Status;
        order.Payment.Status = "REFUND_PENDING";
        order.Payment.UpdatedAt = DateTime.UtcNow;

        _context.RefundLogs.Add(new RefundLog
        {
            OrderId = order.Id,
            PaymentId = order.Payment.Id,
            RefundAmount = order.Payment.Amount,
            Status = "PENDING",
            Reason = reason,
            RequestedByUserId = requestedByUserId,
            RequestedAt = DateTime.UtcNow
        });

        _context.PaymentEvents.Add(new PaymentEvent
        {
            PaymentId = order.Payment.Id,
            EventType = "REFUND_REQUESTED",
            StatusBefore = oldPaymentStatus,
            StatusAfter = "REFUND_PENDING",
            EventPayload = "{}",
            ReceivedAt = DateTime.UtcNow,
            ProcessedAt = DateTime.UtcNow
        });

        return Task.FromResult(true);
    }

    public async Task MarkRefundSucceededAsync(long adminUserId, long refundId, string transactionCode)
    {
        var refund = await _context.RefundLogs
            .Include(r => r.Payment)
            .Include(r => r.Order)
            .FirstOrDefaultAsync(r => r.Id == refundId);

        if (refund == null)
            throw new KeyNotFoundException("Refund not found.");

        if (refund.Status == "SUCCEEDED")
            return;

        if (refund.Status != "PENDING")
            throw new InvalidOperationException("Only pending refunds can be marked as succeeded.");

        var oldPaymentStatus = refund.Payment.Status;
        refund.Status = "SUCCEEDED";
        refund.RefundTransactionCode = transactionCode;
        refund.ProcessedAt = DateTime.UtcNow;

        refund.Payment.Status = "REFUNDED";
        refund.Payment.UpdatedAt = DateTime.UtcNow;

        _context.PaymentEvents.Add(new PaymentEvent
        {
            PaymentId = refund.PaymentId,
            EventType = "REFUND_CONFIRMED",
            EventKey = transactionCode,
            TransactionCode = transactionCode,
            StatusBefore = oldPaymentStatus,
            StatusAfter = "REFUNDED",
            EventPayload = "{}",
            ReceivedAt = DateTime.UtcNow,
            ProcessedAt = DateTime.UtcNow
        });

        await _context.SaveChangesAsync();
        await _notificationService.CreateAsync(refund.Order.UserId, "Hoàn tiền thành công", $"Đơn #{refund.OrderId} đã hoàn tiền thành công.", "REFUND_SUCCESS", "ORDER", refund.OrderId);
    }

    public async Task MarkRefundFailedAsync(long adminUserId, long refundId, string reason)
    {
        var refund = await _context.RefundLogs
            .Include(r => r.Payment)
            .Include(r => r.Order)
            .FirstOrDefaultAsync(r => r.Id == refundId);

        if (refund == null)
            throw new KeyNotFoundException("Refund not found.");

        if (refund.Status != "PENDING")
            throw new InvalidOperationException("Only pending refunds can be marked as failed.");

        refund.Status = "FAILED";
        refund.Reason = reason;
        refund.ProcessedAt = DateTime.UtcNow;

        _context.PaymentEvents.Add(new PaymentEvent
        {
            PaymentId = refund.PaymentId,
            EventType = "REFUND_FAILED",
            StatusBefore = refund.Payment.Status,
            StatusAfter = refund.Payment.Status,
            EventPayload = "{}",
            ReceivedAt = DateTime.UtcNow,
            ProcessedAt = DateTime.UtcNow
        });

        await _context.SaveChangesAsync();
        await _notificationService.NotifyAdminsAsync("Hoàn tiền thất bại", $"Yêu cầu hoàn tiền #{refund.Id} của đơn #{refund.OrderId} thất bại: {reason}", "REFUND_FAILED", "ORDER", refund.OrderId);
    }
}
