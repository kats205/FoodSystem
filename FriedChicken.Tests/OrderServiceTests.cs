using FluentAssertions;
using FriedChicken.Api.Data;
using FriedChicken.Api.Models;
using FriedChicken.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Tests;

public class OrderServiceTests
{
    private DbContextOptions<FriedChickenDbContext> GetInMemoryDbOptions()
    {
        return new DbContextOptionsBuilder<FriedChickenDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
    }

    [Fact]
    public async Task GetMyOrdersAsync_ReturnsOrdersForSpecificUser()
    {
        // Arrange
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.Orders.AddRange(
                new Order { Id = 1, UserId = 10, Status = "PENDING_PAYMENT", OrderType = "TAKEAWAY", CreatedAt = DateTime.UtcNow },
                new Order { Id = 2, UserId = 10, Status = "COMPLETED", OrderType = "DELIVERY", CreatedAt = DateTime.UtcNow.AddHours(-1) },
                new Order { Id = 3, UserId = 20, Status = "PENDING_PAYMENT", OrderType = "TAKEAWAY", CreatedAt = DateTime.UtcNow } // Other user
            );
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var orderService = new OrderService(context);

        // Act
        var result = await orderService.GetMyOrdersAsync(10);

        // Assert
        result.Should().HaveCount(2);
        result.Select(o => o.Id).Should().Contain(new long[] { 1, 2 });
        result.Select(o => o.Id).Should().NotContain(3);
    }

    [Fact]
    public async Task CancelOrderAsync_TransitionFromPendingPayment_CancelsOrderAndAssociatedPayment()
    {
        // Arrange
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            var order = new Order 
            { 
                Id = 5, 
                UserId = 10, 
                Status = "PENDING_PAYMENT", 
                OrderType = "TAKEAWAY", 
                CreatedAt = DateTime.UtcNow 
            };
            var payment = new Payment 
            { 
                Id = 50, 
                OrderId = 5, 
                Method = "VIETQR", 
                Status = "PENDING", 
                Amount = 100000 
            };

            contextSetup.Orders.Add(order);
            contextSetup.Payments.Add(payment);
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var orderService = new OrderService(context);

        // Act
        var success = await orderService.CancelOrderAsync(10, 5, "Khách hàng muốn thay đổi món");

        // Assert
        success.Should().BeTrue();

        var updatedOrder = await context.Orders.Include(o => o.Payment).FirstOrDefaultAsync(o => o.Id == 5);
        updatedOrder.Should().NotBeNull();
        updatedOrder!.Status.Should().Be("CANCELLED");
        updatedOrder.CancelReason.Should().Be("Khách hàng muốn thay đổi món");
        updatedOrder.CancelledBy.Should().Be("USER");

        updatedOrder.Payment.Should().NotBeNull();
        updatedOrder.Payment!.Status.Should().Be("CANCELLED");

        var statusHistory = await context.OrderStatusHistories.FirstOrDefaultAsync(h => h.OrderId == 5);
        statusHistory.Should().NotBeNull();
        statusHistory!.NewStatus.Should().Be("CANCELLED");
    }

    [Fact]
    public async Task CancelOrderAsync_TransitionFromCompleted_ThrowsInvalidOperationException()
    {
        // Arrange
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            var order = new Order 
            { 
                Id = 6, 
                UserId = 10, 
                Status = "COMPLETED", 
                OrderType = "TAKEAWAY", 
                CreatedAt = DateTime.UtcNow 
            };
            contextSetup.Orders.Add(order);
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var orderService = new OrderService(context);

        // Act
        Func<Task> act = async () => await orderService.CancelOrderAsync(10, 6, "Hủy");

        // Assert
        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Không thể hủy đơn hàng ở trạng thái hiện tại.");
    }
}
