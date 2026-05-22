using FluentAssertions;
using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs.Ratings;
using FriedChicken.Api.Models;
using FriedChicken.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Tests;

public class RatingServiceTests
{
    private static DbContextOptions<FriedChickenDbContext> GetInMemoryDbOptions()
    {
        return new DbContextOptionsBuilder<FriedChickenDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
    }

    [Fact]
    public async Task CreateRatingAsync_WithOrderId_RatesEveryUnratedItemInOrder()
    {
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.Orders.Add(new Order
            {
                Id = 10,
                UserId = 7,
                Status = "COMPLETED",
                OrderType = "PICKUP",
                CreatedAt = DateTime.UtcNow
            });
            contextSetup.Payments.Add(new Payment
            {
                Id = 20,
                OrderId = 10,
                Method = "PAY_AT_STORE",
                Status = "PAID",
                Amount = 120000
            });
            contextSetup.OrderItems.AddRange(
                new OrderItem
                {
                    Id = 101,
                    OrderId = 10,
                    SellableItemId = 1001,
                    ItemNameSnapshot = "Burger",
                    ItemTypeSnapshot = "PRODUCT_VARIANT",
                    UnitPriceSnapshot = 55000,
                    Quantity = 1
                },
                new OrderItem
                {
                    Id = 102,
                    OrderId = 10,
                    SellableItemId = 1002,
                    ItemNameSnapshot = "Chicken",
                    ItemTypeSnapshot = "PRODUCT_VARIANT",
                    UnitPriceSnapshot = 65000,
                    Quantity = 1
                });
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var service = new RatingService(context);

        await service.CreateRatingAsync(7, new CreateRatingRequest { OrderId = 10, Star = 5 });

        var ratings = await context.Ratings.OrderBy(r => r.OrderItemId).ToListAsync();
        ratings.Should().HaveCount(2);
        ratings.Select(r => r.OrderItemId).Should().Equal(101, 102);
        ratings.Select(r => r.Star).Should().Equal((byte)5, (byte)5);
    }

    [Fact]
    public async Task CreateRatingAsync_WhenOrderAlreadyRated_ThrowsInvalidOperationException()
    {
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.Orders.Add(new Order
            {
                Id = 11,
                UserId = 7,
                Status = "COMPLETED",
                OrderType = "PICKUP",
                CreatedAt = DateTime.UtcNow
            });
            contextSetup.Payments.Add(new Payment
            {
                Id = 21,
                OrderId = 11,
                Method = "PAY_AT_STORE",
                Status = "PAID",
                Amount = 55000
            });
            contextSetup.OrderItems.Add(new OrderItem
            {
                Id = 111,
                OrderId = 11,
                SellableItemId = 1001,
                ItemNameSnapshot = "Burger",
                ItemTypeSnapshot = "PRODUCT_VARIANT",
                UnitPriceSnapshot = 55000,
                Quantity = 1
            });
            contextSetup.Ratings.Add(new Rating { Id = 1, OrderItemId = 111, Star = 4 });
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var service = new RatingService(context);

        Func<Task> act = async () => await service.CreateRatingAsync(7, new CreateRatingRequest { OrderId = 11, Star = 5 });

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Đơn hàng này đã được đánh giá.");
    }
}
