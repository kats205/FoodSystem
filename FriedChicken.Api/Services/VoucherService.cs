using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs;
using FriedChicken.Api.DTOs.Vouchers;
using FriedChicken.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public interface IVoucherService
{
    Task<ValidateVoucherResponse> ValidateVoucherAsync(long userId, string code, string orderType, long? deliveryZoneId, decimal? trustedSubtotal = null);
}

public interface IVoucherPublicService
{
    Task<List<VoucherDisplayDto>> GetActiveVouchersForDisplayAsync(long userId);
}

public class VoucherService : IVoucherService
{
    private readonly FriedChickenDbContext _context;

    public VoucherService(FriedChickenDbContext context)
    {
        _context = context;
    }

    public async Task<ValidateVoucherResponse> ValidateVoucherAsync(long userId, string code, string orderType, long? deliveryZoneId, decimal? trustedSubtotal = null)
    {
        var voucher = await _context.Vouchers
            .FirstOrDefaultAsync(v => v.Code == code && v.DeletedAt == null);

        if (voucher == null)
            throw new InvalidOperationException("Mã voucher không tồn tại.");

        await EnsureVoucherCanBeUsedAsync(userId, voucher, trustedSubtotal ?? await CalculateCartSubtotalAsync(userId));

        var subtotal = trustedSubtotal ?? await CalculateCartSubtotalAsync(userId);
        var baseShippingFee = await GetBaseShippingFeeAsync(orderType, deliveryZoneId);
        var discountAmount = CalculateSubtotalDiscount(subtotal, voucher);
        var shippingFeeAfterDiscount = CalculateShippingFee(baseShippingFee, voucher);

        return new ValidateVoucherResponse
        {
            VoucherId = voucher.Id,
            Code = voucher.Code,
            DiscountPercent = voucher.DiscountPercent,
            MaxDiscountAmount = voucher.MaxDiscountAmount,
            ShippingDiscountPercent = voucher.ShippingDiscountPercent,
            DiscountAmount = discountAmount,
            ShippingFeeBeforeDiscount = baseShippingFee,
            ShippingFeeAfterDiscount = shippingFeeAfterDiscount,
            Subtotal = subtotal,
            FinalAmount = subtotal - discountAmount + shippingFeeAfterDiscount
        };
    }

    private async Task EnsureVoucherCanBeUsedAsync(long userId, Voucher voucher, decimal subtotal)
    {
        if (voucher.Status != "ACTIVE")
            throw new InvalidOperationException("Voucher đang tắt.");

        var now = DateTime.UtcNow;
        if (now < voucher.StartsAt || now > voucher.EndsAt)
            throw new InvalidOperationException("Voucher đã hết hạn hoặc chưa tới thời gian sử dụng.");

        if (subtotal < voucher.MinOrderAmount)
            throw new InvalidOperationException($"Giá trị đơn hàng tối thiểu để dùng voucher là {voucher.MinOrderAmount:N0}đ.");

        if (voucher.UsageLimit.HasValue)
        {
            var totalUsages = await _context.VoucherUsages.CountAsync(vu => vu.VoucherId == voucher.Id);
            if (totalUsages >= voucher.UsageLimit.Value)
                throw new InvalidOperationException("Voucher đã hết lượt sử dụng.");
        }

        if (voucher.UsageLimitPerUser.HasValue)
        {
            var userUsages = await _context.VoucherUsages
                .CountAsync(vu => vu.VoucherId == voucher.Id && vu.UserId == userId);

            if (userUsages >= voucher.UsageLimitPerUser.Value)
                throw new InvalidOperationException("Bạn đã dùng hết lượt cho voucher này.");
        }
    }

    private async Task<decimal> CalculateCartSubtotalAsync(long userId)
    {
        var cart = await _context.Carts
            .Include(c => c.CartItems)
            .FirstOrDefaultAsync(c => c.UserId == userId);

        if (cart == null || !cart.CartItems.Any())
            return 0;

        var sellableIds = cart.CartItems.Select(ci => ci.SellableItemId).ToList();
        var variantPrices = await _context.ProductVariants
            .Where(v => sellableIds.Contains(v.SellableItemId) && v.DeletedAt == null)
            .Select(v => new { v.SellableItemId, v.Price })
            .ToDictionaryAsync(v => v.SellableItemId, v => v.Price);
        var comboPrices = await _context.Combos
            .Where(c => sellableIds.Contains(c.SellableItemId) && c.DeletedAt == null)
            .Select(c => new { c.SellableItemId, c.Price })
            .ToDictionaryAsync(c => c.SellableItemId, c => c.Price);

        decimal subtotal = 0;
        foreach (var item in cart.CartItems)
        {
            if (variantPrices.TryGetValue(item.SellableItemId, out var variantPrice))
                subtotal += variantPrice * item.Quantity;
            else if (comboPrices.TryGetValue(item.SellableItemId, out var comboPrice))
                subtotal += comboPrice * item.Quantity;
        }

        return subtotal;
    }

    private async Task<decimal> GetBaseShippingFeeAsync(string orderType, long? deliveryZoneId)
    {
        if (orderType == "PICKUP")
            return 0;

        if (orderType != "DELIVERY")
            throw new InvalidOperationException("Hình thức đặt hàng không hợp lệ.");

        if (!deliveryZoneId.HasValue)
            throw new InvalidOperationException("Vui lòng chọn khu vực giao hàng để kiểm tra voucher.");

        var zone = await _context.DeliveryZones.FindAsync(deliveryZoneId.Value);
        if (zone == null || !zone.IsActive)
            throw new InvalidOperationException("Khu vực giao hàng không hợp lệ.");

        return zone.ShippingFee;
    }

    private static decimal CalculateSubtotalDiscount(decimal subtotal, Voucher voucher)
    {
        var discount = Math.Round(subtotal * (voucher.DiscountPercent / 100m), 2);
        if (voucher.MaxDiscountAmount.HasValue)
            discount = Math.Min(discount, voucher.MaxDiscountAmount.Value);
        return Math.Min(discount, subtotal);
    }

    private static decimal CalculateShippingFee(decimal baseShippingFee, Voucher voucher)
    {
        var shippingDiscount = Math.Round(baseShippingFee * (voucher.ShippingDiscountPercent / 100m), 2);
        return Math.Max(baseShippingFee - shippingDiscount, 0);
    }
}

public class VoucherPublicService : IVoucherPublicService
{
    private readonly FriedChickenDbContext _context;

    public VoucherPublicService(FriedChickenDbContext context)
    {
        _context = context;
    }

    public async Task<List<VoucherDisplayDto>> GetActiveVouchersForDisplayAsync(long userId)
    {
        var now = DateTime.UtcNow;
        var subtotal = await CalculateCartSubtotalAsync(userId);
        var vouchers = await _context.Vouchers
            .Where(v => v.Status == "ACTIVE" && v.DeletedAt == null && v.StartsAt <= now && v.EndsAt >= now)
            .OrderBy(v => v.MinOrderAmount)
            .ThenByDescending(v => v.DiscountPercent + v.ShippingDiscountPercent)
            .ToListAsync();

        var result = new List<VoucherDisplayDto>();
        foreach (var voucher in vouchers)
        {
            var totalUsage = await _context.VoucherUsages.CountAsync(vu => vu.VoucherId == voucher.Id);
            var userUsage = await _context.VoucherUsages.CountAsync(vu => vu.VoucherId == voucher.Id && vu.UserId == userId);
            var remaining = voucher.UsageLimit.HasValue ? Math.Max(voucher.UsageLimit.Value - totalUsage, 0) : (int?)null;
            var disabledReason = GetDisabledReason(voucher, subtotal, totalUsage, userUsage);

            result.Add(new VoucherDisplayDto
            {
                Id = voucher.Id,
                Code = voucher.Code,
                DiscountPercent = voucher.DiscountPercent,
                MaxDiscountAmount = voucher.MaxDiscountAmount,
                ShippingDiscountPercent = voucher.ShippingDiscountPercent,
                MinOrderAmount = voucher.MinOrderAmount,
                UsageLimit = voucher.UsageLimit,
                UsageLimitPerUser = voucher.UsageLimitPerUser,
                RemainingUsage = remaining,
                ConditionText = BuildConditionText(voucher),
                CanCopy = disabledReason == null,
                DisabledReason = disabledReason,
                EndsAt = voucher.EndsAt
            });
        }

        return result;
    }

    private async Task<decimal> CalculateCartSubtotalAsync(long userId)
    {
        var cart = await _context.Carts.Include(c => c.CartItems).FirstOrDefaultAsync(c => c.UserId == userId);
        if (cart == null || !cart.CartItems.Any())
            return 0;

        var sellableIds = cart.CartItems.Select(i => i.SellableItemId).ToList();
        var variants = await _context.ProductVariants
            .Where(v => sellableIds.Contains(v.SellableItemId) && v.DeletedAt == null)
            .Select(v => new { v.SellableItemId, v.Price })
            .ToDictionaryAsync(v => v.SellableItemId, v => v.Price);
        var combos = await _context.Combos
            .Where(c => sellableIds.Contains(c.SellableItemId) && c.DeletedAt == null)
            .Select(c => new { c.SellableItemId, c.Price })
            .ToDictionaryAsync(c => c.SellableItemId, c => c.Price);

        return cart.CartItems.Sum(item =>
        {
            if (variants.TryGetValue(item.SellableItemId, out var variantPrice))
                return variantPrice * item.Quantity;
            if (combos.TryGetValue(item.SellableItemId, out var comboPrice))
                return comboPrice * item.Quantity;
            return 0;
        });
    }

    private static string? GetDisabledReason(Voucher voucher, decimal subtotal, int totalUsage, int userUsage)
    {
        if (subtotal < voucher.MinOrderAmount)
            return $"Cần đơn hàng tối thiểu {voucher.MinOrderAmount:N0}đ.";
        if (voucher.UsageLimit.HasValue && totalUsage >= voucher.UsageLimit.Value)
            return "Voucher đã hết lượt sử dụng.";
        if (voucher.UsageLimitPerUser.HasValue && userUsage >= voucher.UsageLimitPerUser.Value)
            return "Bạn đã dùng hết lượt cho voucher này.";
        return null;
    }

    private static string BuildConditionText(Voucher voucher)
    {
        var parts = new List<string> { $"Đơn tối thiểu {voucher.MinOrderAmount:N0}đ" };
        if (voucher.DiscountPercent > 0)
            parts.Add($"Giảm {voucher.DiscountPercent:0.#}%");
        if (voucher.MaxDiscountAmount.HasValue)
            parts.Add($"Giảm tối đa {voucher.MaxDiscountAmount.Value:N0}đ");
        if (voucher.ShippingDiscountPercent > 0)
            parts.Add(voucher.ShippingDiscountPercent >= 100 ? "Miễn phí giao hàng" : $"Giảm phí giao hàng {voucher.ShippingDiscountPercent:0.#}%");
        return string.Join(" | ", parts);
    }
}
