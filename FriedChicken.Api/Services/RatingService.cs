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
        var orderItem = await _context.OrderItems
            .Include(oi => oi.Order)
            .ThenInclude(o => o.Payment)
            .Include(oi => oi.Rating) // Tải cả rating hiện tại (nếu có)
            .FirstOrDefaultAsync(oi => oi.Id == request.OrderItemId);

        if (orderItem == null)
            throw new KeyNotFoundException("Không tìm thấy sản phẩm trong đơn hàng.");

        if (orderItem.Order.UserId != userId)
            throw new UnauthorizedAccessException("Bạn không có quyền đánh giá đơn hàng này.");

        if (orderItem.Order.Status != "COMPLETED")
            throw new InvalidOperationException("Chỉ có thể đánh giá khi đơn hàng đã hoàn tất (COMPLETED).");

        if (orderItem.Order.Payment == null || orderItem.Order.Payment.Status != "PAID")
            throw new InvalidOperationException("Đơn hàng chưa được thanh toán thành công.");

        if (orderItem.Rating != null)
            throw new InvalidOperationException("Sản phẩm này đã được đánh giá.");

        var rating = new Rating
        {
            OrderItemId = request.OrderItemId,
            Star = request.Star
        };

        _context.Ratings.Add(rating);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<RatingSummaryDto?> GetRatingSummaryAsync(long sellableItemId)
    {
        var summary = await _context.VwSellableItemAverageRatings
            .FirstOrDefaultAsync(v => v.SellableItemId == sellableItemId);

        if (summary == null)
        {
            // Trả về mặc định nếu chưa có đánh giá nào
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
