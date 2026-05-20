using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public interface IVoucherService
{
    Task<ValidateVoucherResponse> ValidateVoucherAsync(long userId, string code, decimal subtotal);
}

public class VoucherService : IVoucherService
{
    private readonly FriedChickenDbContext _context;

    public VoucherService(FriedChickenDbContext context)
    {
        _context = context;
    }

    public async Task<ValidateVoucherResponse> ValidateVoucherAsync(long userId, string code, decimal subtotal)
    {
        var voucher = await _context.Vouchers
            .FirstOrDefaultAsync(v => v.Code == code && v.DeletedAt == null);

        if (voucher == null)
            throw new InvalidOperationException("Mã giảm giá không tồn tại.");

        if (voucher.Status != "ACTIVE")
            throw new InvalidOperationException("Mã giảm giá không còn hoạt động.");

        var now = DateTime.UtcNow;
        if (now < voucher.StartsAt || now > voucher.EndsAt)
            throw new InvalidOperationException("Mã giảm giá đã hết hạn hoặc chưa đến thời gian sử dụng.");

        if (subtotal < voucher.MinOrderAmount)
            throw new InvalidOperationException($"Đơn hàng chưa đạt giá trị tối thiểu {voucher.MinOrderAmount:N0}đ để sử dụng mã này.");

        if (voucher.UsageLimit.HasValue)
        {
            var totalUsages = await _context.VoucherUsages.CountAsync(vu => vu.VoucherId == voucher.Id);
            if (totalUsages >= voucher.UsageLimit.Value)
                throw new InvalidOperationException("Mã giảm giá đã hết lượt sử dụng.");
        }

        if (voucher.UsageLimitPerUser.HasValue)
        {
            var userUsages = await _context.VoucherUsages
                .CountAsync(vu => vu.VoucherId == voucher.Id && vu.UserId == userId);
            
            if (userUsages >= voucher.UsageLimitPerUser.Value)
                throw new InvalidOperationException("Bạn đã sử dụng hết số lượt cho phép của mã này.");
        }

        // Calculate discount amount
        var discountAmount = subtotal * (voucher.DiscountPercent / 100m);
        // Round to 2 decimal places to match schema
        discountAmount = Math.Round(discountAmount, 2);

        return new ValidateVoucherResponse
        {
            VoucherId = voucher.Id,
            DiscountPercent = voucher.DiscountPercent,
            DiscountAmount = discountAmount
        };
    }
}
