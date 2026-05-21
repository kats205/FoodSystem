using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using FriedChicken.Api.Data;
using FriedChicken.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace FriedChicken.Api.Services;

public class OrderCleanupBackgroundService : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<OrderCleanupBackgroundService> _logger;

    public OrderCleanupBackgroundService(IServiceProvider serviceProvider, ILogger<OrderCleanupBackgroundService> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("OrderCleanupBackgroundService is starting.");

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await CleanupExpiredOrdersAsync(stoppingToken);
            }
            catch (OperationCanceledException)
            {
                // App shutdown — bình thường, thoát vòng lặp
                break;
            }
            catch (Exception ex)
            {
                try { _logger.LogError(ex, "Error occurred executing order cleanup."); }
                catch (ObjectDisposedException) { /* Logger disposed khi shutdown */ }
            }

            try
            {
                await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken);
            }
            catch (OperationCanceledException) { break; }

        }

        _logger.LogInformation("OrderCleanupBackgroundService is stopping.");
    }

    private async Task CleanupExpiredOrdersAsync(CancellationToken cancellationToken)
    {
        using var scope = _serviceProvider.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<FriedChickenDbContext>();
        var notificationService = scope.ServiceProvider.GetRequiredService<INotificationService>();

        var expiryTime = DateTime.UtcNow.AddMinutes(-10);

        var expiredOrders = await context.Orders
            .Include(o => o.Payment)
            .Where(o => o.Status == "PENDING_PAYMENT"
                && o.OrderType == "DELIVERY"
                && o.CreatedAt <= expiryTime
                && o.Payment != null
                && o.Payment.Method == "VIETQR"
                && o.Payment.Status == "PENDING")
            .ToListAsync(cancellationToken);

        if (!expiredOrders.Any())
            return;

        _logger.LogInformation($"Found {expiredOrders.Count} expired orders to cancel.");

        foreach (var order in expiredOrders)
        {
            var oldStatus = order.Status;
            order.Status = "CANCELLED";
            order.CancelReason = "Hệ thống tự động huỷ do quá 10 phút chưa thanh toán";
            order.CancelledBy = "SYSTEM";
            order.CancelledAt = DateTime.UtcNow;

            context.OrderStatusHistories.Add(new OrderStatusHistory
            {
                OrderId = order.Id,
                OldStatus = oldStatus,
                NewStatus = "CANCELLED",
                ChangedByRole = "SYSTEM",
                Reason = order.CancelReason
            });

            if (order.Payment != null && order.Payment.Status == "PENDING")
            {
                order.Payment.Status = "FAILED";
            }
        }

        await context.SaveChangesAsync(cancellationToken);

        foreach (var order in expiredOrders)
        {
            await notificationService.CreateAsync(order.UserId, "Thanh toán quá hạn", $"Đơn #{order.Id} đã bị hủy vì quá thời gian chờ thanh toán.", "PAYMENT_EXPIRED", "ORDER", order.Id, cancellationToken);
        }

        _logger.LogInformation($"Successfully cancelled {expiredOrders.Count} expired orders.");
    }
}
