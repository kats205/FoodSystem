using FriedChicken.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public class RefundBackgroundService : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<RefundBackgroundService> _logger;

    public RefundBackgroundService(IServiceProvider serviceProvider, ILogger<RefundBackgroundService> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await NotifyStaleRefundsAsync(stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
            catch (Exception ex)
            {
                try { _logger.LogError(ex, "Error while checking pending refunds."); }
                catch (ObjectDisposedException) { /* Logger disposed khi shutdown */ }
            }

            try
            {
                await Task.Delay(TimeSpan.FromHours(1), stoppingToken);
            }
            catch (OperationCanceledException) { break; }
        }
    }

    private async Task NotifyStaleRefundsAsync(CancellationToken cancellationToken)
    {
        using var scope = _serviceProvider.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<FriedChickenDbContext>();
        var notifications = scope.ServiceProvider.GetRequiredService<INotificationService>();

        var threshold = DateTime.UtcNow.AddHours(-24);
        var staleRefunds = await context.RefundLogs
            .Where(r => r.Status == "PENDING" && r.RequestedAt <= threshold)
            .OrderBy(r => r.RequestedAt)
            .Take(20)
            .ToListAsync(cancellationToken);

        foreach (var refund in staleRefunds)
        {
            var alreadyNotified = await context.Notifications.AnyAsync(n =>
                n.Type == "REFUND_FAILED"
                && n.ReferenceType == "ORDER"
                && n.ReferenceId == refund.OrderId
                && n.CreatedAt >= DateTime.UtcNow.AddHours(-23),
                cancellationToken);

            if (alreadyNotified)
                continue;

            await notifications.NotifyAdminsAsync(
                "Cần xử lý hoàn tiền",
                $"Yêu cầu hoàn tiền #{refund.Id} của đơn #{refund.OrderId} đã chờ quá 24 giờ.",
                "REFUND_FAILED",
                "ORDER",
                refund.OrderId,
                cancellationToken);
        }
    }
}
