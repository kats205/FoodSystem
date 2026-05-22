using FluentAssertions;
using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs.Notifications;
using FriedChicken.Api.Models;
using FriedChicken.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Tests;

public class OrderServiceTests
{
    private static DbContextOptions<FriedChickenDbContext> GetInMemoryDbOptions()
    {
        return new DbContextOptionsBuilder<FriedChickenDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
    }

    [Fact]
    public async Task GetMyOrdersAsync_ReturnsOrdersForSpecificUser()
    {
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.Orders.AddRange(
                new Order { Id = 1, UserId = 10, Status = "PENDING_PAYMENT", OrderType = "PICKUP", CreatedAt = DateTime.UtcNow },
                new Order { Id = 2, UserId = 10, Status = "COMPLETED", OrderType = "DELIVERY", CreatedAt = DateTime.UtcNow.AddHours(-1) },
                new Order { Id = 3, UserId = 20, Status = "PENDING_PAYMENT", OrderType = "PICKUP", CreatedAt = DateTime.UtcNow }
            );
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var orderService = new OrderService(context, new TestRefundService(), new TestNotificationService());

        var result = await orderService.GetMyOrdersAsync(10);

        result.Should().HaveCount(2);
        result.Select(o => o.Id).Should().Contain(new long[] { 1, 2 });
        result.Select(o => o.Id).Should().NotContain(3);
    }

    [Fact]
    public async Task CancelOrderAsync_TransitionFromPendingPayment_CancelsOrderAndFailsPendingPayment()
    {
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.Orders.Add(new Order
            {
                Id = 5,
                UserId = 10,
                Status = "PENDING_PAYMENT",
                OrderType = "PICKUP",
                CreatedAt = DateTime.UtcNow
            });
            contextSetup.Payments.Add(new Payment
            {
                Id = 50,
                OrderId = 5,
                Method = "PAY_AT_STORE",
                Status = "PENDING",
                Amount = 100000
            });
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var orderService = new OrderService(context, new TestRefundService(), new TestNotificationService());

        var success = await orderService.CancelOrderAsync(10, 5, "Changed mind");

        success.Should().BeTrue();
        var updatedOrder = await context.Orders.Include(o => o.Payment).FirstOrDefaultAsync(o => o.Id == 5);
        updatedOrder.Should().NotBeNull();
        updatedOrder!.Status.Should().Be("CANCELLED");
        updatedOrder.CancelReason.Should().Be("Changed mind");
        updatedOrder.CancelledBy.Should().Be("USER");
        updatedOrder.Payment!.Status.Should().Be("FAILED");

        var statusHistory = await context.OrderStatusHistories.FirstOrDefaultAsync(h => h.OrderId == 5);
        statusHistory.Should().NotBeNull();
        statusHistory!.OldStatus.Should().Be("PENDING_PAYMENT");
        statusHistory.NewStatus.Should().Be("CANCELLED");
    }

    [Fact]
    public async Task CancelOrderAsync_TransitionFromCompleted_ThrowsInvalidOperationException()
    {
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.Orders.Add(new Order
            {
                Id = 6,
                UserId = 10,
                Status = "COMPLETED",
                OrderType = "PICKUP",
                CreatedAt = DateTime.UtcNow
            });
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var orderService = new OrderService(context, new TestRefundService(), new TestNotificationService());

        Func<Task> act = async () => await orderService.CancelOrderAsync(10, 6, "Cancel");

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Cannot cancel this order in its current status.");
    }

    private class TestRefundService : IRefundService
    {
        public Task<bool> ApplyCancelPaymentRulesAsync(Order order, long? requestedByUserId, string reason)
        {
            if (order.Payment?.Status == "PENDING")
                order.Payment.Status = "FAILED";
            return Task.FromResult(false);
        }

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
