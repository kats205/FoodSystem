using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs.Admin;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public interface IAdminReportService
{
    Task<List<RevenueReportDto>> GetRevenueReportAsync(DateTime startDate, DateTime endDate, string groupBy);
    Task<List<TopSellingItemDto>> GetTopSellingItemsAsync(string? itemType, int topN);
}

public class AdminReportService : IAdminReportService
{
    private readonly FriedChickenDbContext _context;

    public AdminReportService(FriedChickenDbContext context)
    {
        _context = context;
    }

    public async Task<List<RevenueReportDto>> GetRevenueReportAsync(DateTime startDate, DateTime endDate, string groupBy)
    {
        // Sử dụng view vw_completed_paid_orders
        var query = _context.VwCompletedPaidOrders
            .Where(o => o.CreatedAt >= startDate && o.CreatedAt <= endDate);

        var data = await query.ToListAsync();

        IEnumerable<IGrouping<string, Models.VwCompletedPaidOrder>> groupedData;

        if (groupBy.ToLower() == "month")
        {
            groupedData = data.GroupBy(o => o.CreatedAt.ToString("yyyy-MM"));
        }
        else // default "day"
        {
            groupedData = data.GroupBy(o => o.CreatedAt.ToString("yyyy-MM-dd"));
        }

        return groupedData
            .Select(g => new RevenueReportDto
            {
                Period = g.Key,
                TotalRevenue = g.Sum(o => o.FinalAmount ?? 0),
                TotalOrders = g.Count()
            })
            .OrderBy(r => r.Period)
            .ToList();
    }

    public async Task<List<TopSellingItemDto>> GetTopSellingItemsAsync(string? itemType, int topN)
    {
        // Sử dụng view vw_completed_paid_order_items
        var query = _context.VwCompletedPaidOrderItems.AsQueryable();

        if (!string.IsNullOrEmpty(itemType))
        {
            query = query.Where(i => i.ItemTypeSnapshot == itemType);
        }

        var data = await query.ToListAsync();

        var grouped = data
            .GroupBy(i => new { i.SellableItemId, i.ItemNameSnapshot, i.ItemTypeSnapshot })
            .Select(g => new TopSellingItemDto
            {
                SellableItemId = g.Key.SellableItemId,
                ItemName = g.Key.ItemNameSnapshot,
                ItemType = g.Key.ItemTypeSnapshot,
                TotalQuantitySold = g.Sum(i => i.Quantity),
                TotalRevenue = g.Sum(i => i.LineTotal ?? 0)
            })
            .OrderByDescending(r => r.TotalQuantitySold)
            .Take(topN)
            .ToList();

        return grouped;
    }
}
