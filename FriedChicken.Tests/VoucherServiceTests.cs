using FluentAssertions;
using FriedChicken.Api.Data;
using FriedChicken.Api.Models;
using FriedChicken.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Tests;

public class VoucherServiceTests
{
    private static DbContextOptions<FriedChickenDbContext> GetInMemoryDbOptions()
    {
        return new DbContextOptionsBuilder<FriedChickenDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
    }

    [Fact]
    public async Task ValidateVoucherAsync_WithValidVoucher_ReturnsCorrectDiscount()
    {
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.Vouchers.Add(new Voucher
            {
                Id = 1,
                Code = "HAPPY20",
                DiscountPercent = 20,
                MinOrderAmount = 100000,
                StartsAt = DateTime.UtcNow.AddDays(-1),
                EndsAt = DateTime.UtcNow.AddDays(1),
                Status = "ACTIVE"
            });
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var voucherService = new VoucherService(context);

        var result = await voucherService.ValidateVoucherAsync(99, "HAPPY20", "PICKUP", null, 150000);

        result.VoucherId.Should().Be(1);
        result.DiscountPercent.Should().Be(20);
        result.DiscountAmount.Should().Be(30000);
        result.FinalAmount.Should().Be(120000);
    }

    [Fact]
    public async Task ValidateVoucherAsync_WithMaxDiscount_CapsDiscount()
    {
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.Vouchers.Add(new Voucher
            {
                Id = 2,
                Code = "GARAN20",
                DiscountPercent = 20,
                MaxDiscountAmount = 50000,
                MinOrderAmount = 200000,
                StartsAt = DateTime.UtcNow.AddDays(-1),
                EndsAt = DateTime.UtcNow.AddDays(1),
                Status = "ACTIVE"
            });
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var voucherService = new VoucherService(context);

        var result = await voucherService.ValidateVoucherAsync(99, "GARAN20", "PICKUP", null, 500000);

        result.DiscountAmount.Should().Be(50000);
    }

    [Fact]
    public async Task ValidateVoucherAsync_WithFreeShip_ReducesShippingToZero()
    {
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.DeliveryZones.Add(new DeliveryZone { Id = 10, Name = "Zone A", ShippingFee = 30000, IsActive = true });
            contextSetup.Vouchers.Add(new Voucher
            {
                Id = 3,
                Code = "FREESHIP",
                DiscountPercent = 0,
                ShippingDiscountPercent = 100,
                MinOrderAmount = 100000,
                StartsAt = DateTime.UtcNow.AddDays(-1),
                EndsAt = DateTime.UtcNow.AddDays(1),
                Status = "ACTIVE"
            });
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var voucherService = new VoucherService(context);

        var result = await voucherService.ValidateVoucherAsync(99, "FREESHIP", "DELIVERY", 10, 150000);

        result.ShippingFeeBeforeDiscount.Should().Be(30000);
        result.ShippingFeeAfterDiscount.Should().Be(0);
        result.FinalAmount.Should().Be(150000);
    }

    [Fact]
    public async Task ValidateVoucherAsync_WithInactiveVoucher_ThrowsInvalidOperationException()
    {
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

        Func<Task> act = async () => await voucherService.ValidateVoucherAsync(99, "INACTIVEVOUCHER", "PICKUP", null, 100000);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Voucher đang tắt.");
    }

    [Fact]
    public async Task ValidateVoucherAsync_WithExpiredVoucher_ThrowsInvalidOperationException()
    {
        var options = GetInMemoryDbOptions();
        using (var contextSetup = new FriedChickenDbContext(options))
        {
            contextSetup.Vouchers.Add(new Voucher
            {
                Code = "EXPIRED",
                DiscountPercent = 10,
                MinOrderAmount = 50000,
                StartsAt = DateTime.UtcNow.AddDays(-10),
                EndsAt = DateTime.UtcNow.AddDays(-1),
                Status = "ACTIVE"
            });
            await contextSetup.SaveChangesAsync();
        }

        using var context = new FriedChickenDbContext(options);
        var voucherService = new VoucherService(context);

        Func<Task> act = async () => await voucherService.ValidateVoucherAsync(99, "EXPIRED", "PICKUP", null, 100000);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Voucher đã hết hạn hoặc chưa tới thời gian sử dụng.");
    }

    [Fact]
    public async Task ValidateVoucherAsync_WithLowOrderAmount_ThrowsInvalidOperationException()
    {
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

        Func<Task> act = async () => await voucherService.ValidateVoucherAsync(99, "BIGMIN", "PICKUP", null, 150000);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Giá trị đơn hàng tối thiểu để dùng voucher là 200,000đ.");
    }
}
