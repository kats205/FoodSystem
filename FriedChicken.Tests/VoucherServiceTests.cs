using FluentAssertions;
using FriedChicken.Api.Data;
using FriedChicken.Api.Models;
using FriedChicken.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Tests;

public class VoucherServiceTests
{
    private DbContextOptions<FriedChickenDbContext> GetInMemoryDbOptions()
    {
        return new DbContextOptionsBuilder<FriedChickenDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
    }

    [Fact]
    public async Task ValidateVoucherAsync_WithValidVoucher_ReturnsCorrectDiscount()
    {
        // Arrange
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.Vouchers.Add(new Voucher
            {
                Id = 1,
                Code = "HAPPY20",
                DiscountPercent = 20, // 20% discount
                MinOrderAmount = 100000,
                StartsAt = DateTime.UtcNow.AddDays(-1),
                EndsAt = DateTime.UtcNow.AddDays(1),
                Status = "ACTIVE"
            });
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var voucherService = new VoucherService(context);

        // Act
        var result = await voucherService.ValidateVoucherAsync(99, "HAPPY20", 150000);

        // Assert
        result.Should().NotBeNull();
        result.VoucherId.Should().Be(1);
        result.DiscountPercent.Should().Be(20);
        result.DiscountAmount.Should().Be(30000); // 150000 * 20% = 30000
    }

    [Fact]
    public async Task ValidateVoucherAsync_WithInactiveVoucher_ThrowsInvalidOperationException()
    {
        // Arrange
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.Vouchers.Add(new Voucher
            {
                Code = "INACTIVEVOUCHER",
                DiscountPercent = 10,
                MinOrderAmount = 50000,
                StartsAt = DateTime.UtcNow.AddDays(-1),
                EndsAt = DateTime.UtcNow.AddDays(1),
                Status = "INACTIVE"
            });
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var voucherService = new VoucherService(context);

        // Act
        Func<Task> act = async () => await voucherService.ValidateVoucherAsync(99, "INACTIVEVOUCHER", 100000);

        // Assert
        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Mã giảm giá không còn hoạt động.");
    }

    [Fact]
    public async Task ValidateVoucherAsync_WithExpiredVoucher_ThrowsInvalidOperationException()
    {
        // Arrange
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.Vouchers.Add(new Voucher
            {
                Code = "EXPIRED",
                DiscountPercent = 10,
                MinOrderAmount = 50000,
                StartsAt = DateTime.UtcNow.AddDays(-10),
                EndsAt = DateTime.UtcNow.AddDays(-1), // expired yesterday
                Status = "ACTIVE"
            });
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var voucherService = new VoucherService(context);

        // Act
        Func<Task> act = async () => await voucherService.ValidateVoucherAsync(99, "EXPIRED", 100000);

        // Assert
        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Mã giảm giá đã hết hạn hoặc chưa đến thời gian sử dụng.");
    }

    [Fact]
    public async Task ValidateVoucherAsync_WithLowOrderAmount_ThrowsInvalidOperationException()
    {
        // Arrange
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.Vouchers.Add(new Voucher
            {
                Code = "BIGMIN",
                DiscountPercent = 10,
                MinOrderAmount = 200000,
                StartsAt = DateTime.UtcNow.AddDays(-1),
                EndsAt = DateTime.UtcNow.AddDays(1),
                Status = "ACTIVE"
            });
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var voucherService = new VoucherService(context);

        // Act
        Func<Task> act = async () => await voucherService.ValidateVoucherAsync(99, "BIGMIN", 150000);

        // Assert
        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Đơn hàng chưa đạt giá trị tối thiểu 200,000đ để sử dụng mã này.");
    }
}
