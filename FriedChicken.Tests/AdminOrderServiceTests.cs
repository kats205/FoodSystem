using FluentAssertions;
using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs.Notifications;
using FriedChicken.Api.Models;
using FriedChicken.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Tests;

public class AdminOrderServiceTests
{
    private static DbContextOptions<FriedChickenDbContext> GetInMemoryDbOptions()
    {
        return new DbContextOptionsBuilder<FriedChickenDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
    }

    [Fact]
    public async Task UpdateOrderStatusAsync_ForPickup_AllowsConfirmationThenCompletion()
    {
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.Orders.Add(new Order
            {
                Id = 101,
                UserId = 10,
                Status = "PENDING_CONFIRMATION",
                OrderType = "PICKUP",
                CreatedAt = DateTime.UtcNow
            });
            contextSetup.Payments.Add(new Payment
            {
                Id = 201,
                OrderId = 101,
                Method = "PAY_AT_STORE",
                Status = "PENDING",
                Amount = 100000
            });
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var service = new AdminOrderService(context, new TestRefundService(), new TestNotificationService());

        await service.UpdateOrderStatusAsync(1, 101, "CONFIRMED");
        await service.UpdateOrderStatusAsync(1, 101, "COMPLETED");

        var order = await context.Orders.Include(o => o.Payment).FirstOrDefaultAsync(o => o.Id == 101);
        order!.Status.Should().Be("COMPLETED");
        order.Payment!.Status.Should().Be("PAID");
        order.Payment.PaidAt.Should().NotBeNull();
        order.Payment.TransactionCode.Should().StartWith("PAY_AT_STORE-201-");

        var histories = await context.OrderStatusHistories
            .Where(h => h.OrderId == 101)
            .OrderBy(h => h.Id)
            .ToListAsync();

        histories.Select(h => h.NewStatus).Should().Equal("CONFIRMED", "COMPLETED");

        var paymentEvent = await context.PaymentEvents.FirstOrDefaultAsync(e => e.PaymentId == 201);
        paymentEvent.Should().NotBeNull();
        paymentEvent!.StatusBefore.Should().Be("PENDING");
        paymentEvent.StatusAfter.Should().Be("PAID");
    }

    [Fact]
    public async Task UpdateOrderStatusAsync_ForPickup_RejectsPreparingTransition()
    {
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.Orders.Add(new Order
            {
                Id = 102,
                UserId = 10,
                Status = "PENDING_CONFIRMATION",
                OrderType = "PICKUP",
                CreatedAt = DateTime.UtcNow
            });
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var service = new AdminOrderService(context, new TestRefundService(), new TestNotificationService());

        Func<Task> act = async () => await service.UpdateOrderStatusAsync(1, 102, "PREPARING");

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Cannot move order from PENDING_CONFIRMATION to PREPARING.");
    }

    private class TestRefundService : IRefundService
    {
        public Task<bool> ApplyCancelPaymentRulesAsync(Order order, long? requestedByUserId, string reason)
            => Task.FromResult(false);

        public Task MarkRefundSucceededAsync(long adminUserId, long refundId, string transactionCode) => Task.CompletedTask;

        public Task MarkRefundFailedAsync(long adminUserId, long refundId, string reason) => Task.CompletedTask;
    }

    private class TestNotificationService : INotificationService
    {
        public Task<NotificationDto> CreateAsync(long userId, string title, string message, string type, string? referenceType = null, long? referenceId = null, CancellationToken cancellationToken = default)
            => Task.FromResult(new NotificationDto());

        public Task NotifyAdminsAsync(string title, string message, string type, string? referenceType = null, long? referenceId = null, CancellationToken cancellationToken = default)
            => Task.CompletedTask;

        public Task<List<NotificationDto>> GetNotificationsAsync(long userId, int take = 30)
            => Task.FromResult(new List<NotificationDto>());

        public Task<int> GetUnreadCountAsync(long userId) => Task.FromResult(0);

        public Task MarkAsReadAsync(long userId, long notificationId) => Task.CompletedTask;

        public Task MarkAllAsReadAsync(long userId) => Task.CompletedTask;
    }
}
