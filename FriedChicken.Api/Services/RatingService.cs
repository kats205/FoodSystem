using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs.Ratings;
using FriedChicken.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public interface IRatingService
{
    Task<bool> CreateRatingAsync(long userId, CreateRatingRequest request);
    Task<RatingSummaryDto?> GetRatingSummaryAsync(long sellableItemId);
}

public class RatingService : IRatingService
{
    private readonly FriedChickenDbContext _context;

    public RatingService(FriedChickenDbContext context)
    {
        _context = context;
    }

    public async Task<bool> CreateRatingAsync(long userId, CreateRatingRequest request)
    {
        var orderId = request.OrderId;
        if (!orderId.HasValue && request.OrderItemId.HasValue)
        {
            orderId = await _context.OrderItems
                .Where(oi => oi.Id == request.OrderItemId.Value)
                .Select(oi => (long?)oi.OrderId)
                .FirstOrDefaultAsync();
        }

        if (!orderId.HasValue)
            throw new KeyNotFoundException("Không tìm thấy đơn hàng cần đánh giá.");

        var order = await _context.Orders
            .Include(o => o.Payment)
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Rating)
            .FirstOrDefaultAsync(o => o.Id == orderId.Value);

        if (order == null)
            throw new KeyNotFoundException("Không tìm thấy đơn hàng cần đánh giá.");

        if (order.UserId != userId)
            throw new UnauthorizedAccessException("Bạn không có quyền đánh giá đơn hàng này.");

        if (order.Status != "COMPLETED")
            throw new InvalidOperationException("Chỉ có thể đánh giá khi đơn hàng đã hoàn tất (COMPLETED).");

        if (order.Payment == null || order.Payment.Status != "PAID")
            throw new InvalidOperationException("Đơn hàng chưa được thanh toán thành công.");

        if (order.OrderItems.Count == 0)
            throw new InvalidOperationException("Đơn hàng không có sản phẩm để đánh giá.");

        var unratedItems = order.OrderItems.Where(oi => oi.Rating == null).ToList();
        if (unratedItems.Count == 0)
            throw new InvalidOperationException("Đơn hàng này đã được đánh giá.");

        foreach (var item in unratedItems)
        {
            _context.Ratings.Add(new Rating
            {
                OrderItemId = item.Id,
                Star = request.Star
            });
        }

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<RatingSummaryDto?> GetRatingSummaryAsync(long sellableItemId)
    {
        var summary = await _context.VwSellableItemAverageRatings
            .FirstOrDefaultAsync(v => v.SellableItemId == sellableItemId);

        if (summary == null)
        {
            return new RatingSummaryDto
            {
                SellableItemId = sellableItemId,
                AvgRating = 0,
                TotalRatings = 0
            };
        }

        return new RatingSummaryDto
        {
            SellableItemId = summary.SellableItemId,
            AvgRating = summary.AvgRating ?? 0,
            TotalRatings = summary.RatingCount ?? 0
        };
    }
}
