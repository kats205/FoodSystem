using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public interface IMenuService
{
    Task<List<CategoryDto>> GetActiveCategoriesAsync();
    Task<List<ProductDto>> GetActiveProductsByCategoryAsync(long categoryId);
    Task<List<ComboDto>> GetActiveCombosAsync();
    Task<ProductDto?> GetProductByIdAsync(long id);
    Task<ComboDto?> GetComboByIdAsync(long id);
}

public class MenuService : IMenuService
{
    private readonly FriedChickenDbContext _context;

    public MenuService(FriedChickenDbContext context)
    {
        _context = context;
    }

    public async Task<List<CategoryDto>> GetActiveCategoriesAsync()
    {
        return await _context.Categories
            .Where(c => c.IsActive && c.DeletedAt == null)
            .OrderBy(c => c.Name)
            .Select(c => new CategoryDto
            {
                Id = c.Id,
                Name = c.Name,
                Description = c.Description,
                IsActive = c.IsActive
            })
            .ToListAsync();
    }

    public async Task<List<ProductDto>> GetActiveProductsByCategoryAsync(long categoryId)
    {
        var products = await _context.Products
            .Include(p => p.ProductVariants)
            .Where(p => p.CategoryId == categoryId && p.IsAvailable && p.DeletedAt == null)
            .ToListAsync();

        var productIds = products.Select(p => p.Id).ToList();
        var ratings = await GetProductAverageRatingsAsync(productIds);

        return products.Select(p => new ProductDto
        {
            Id = p.Id,
            CategoryId = p.CategoryId,
            Name = p.Name,
            Description = p.Description,
            ImageUrl = p.ImageUrl,
            IsAvailable = p.IsAvailable,
            AvgRating = ratings.GetValueOrDefault(p.Id),
            Variants = p.ProductVariants
                .Where(v => v.DeletedAt == null)
                .Select(v => new ProductVariantDto
                {
                    Id = v.Id,
                    SellableItemId = v.SellableItemId,
                    ProductId = v.ProductId,
                    Size = v.Size,
                    Sauce = v.Sauce,
                    Price = v.Price
                }).ToList()
        }).ToList();
    }

    public async Task<List<ComboDto>> GetActiveCombosAsync()
    {
        var combos = await _context.Combos
            .Include(c => c.SellableItem)
            .Include(c => c.ComboItems)
                .ThenInclude(ci => ci.Product)
            .Include(c => c.ComboItems)
                .ThenInclude(ci => ci.ProductVariant)
            .Where(c => c.DeletedAt == null && c.SellableItem.IsActive && c.SellableItem.DeletedAt == null)
            .ToListAsync();

        // Note: Combos use SellableItemId for rating view
        var sellableItemIds = combos.Select(c => c.SellableItemId).ToList();
        var ratings = await GetComboAverageRatingsAsync(sellableItemIds);

        return combos.Select(c => new ComboDto
        {
            Id = c.Id,
            SellableItemId = c.SellableItemId,
            Name = c.Name,
            Description = c.Description,
            Price = c.Price,
            ImageUrl = c.ImageUrl,
            IsAvailable = true,
            AvgRating = ratings.GetValueOrDefault(c.SellableItemId),
            Items = c.ComboItems.Select(ci => new ComboItemDto
            {
                ProductId = ci.ProductId,
                ProductVariantId = ci.ProductVariantId,
                ProductName = ci.Product.Name,
                Size = ci.ProductVariant?.Size,
                Sauce = ci.ProductVariant?.Sauce,
                Quantity = ci.Quantity
            }).ToList()
        }).ToList();
    }

    public async Task<ProductDto?> GetProductByIdAsync(long id)
    {
        var product = await _context.Products
            .Include(p => p.ProductVariants)
            .FirstOrDefaultAsync(p => p.Id == id && p.DeletedAt == null);

        if (product == null) return null;

        var ratings = await GetProductAverageRatingsAsync(new List<long> { product.Id });

        return new ProductDto
        {
            Id = product.Id,
            CategoryId = product.CategoryId,
            Name = product.Name,
            Description = product.Description,
            ImageUrl = product.ImageUrl,
            IsAvailable = product.IsAvailable,
            AvgRating = ratings.GetValueOrDefault(product.Id),
            Variants = product.ProductVariants
                .Where(v => v.DeletedAt == null)
                .Select(v => new ProductVariantDto
                {
                    Id = v.Id,
                    SellableItemId = v.SellableItemId,
                    ProductId = v.ProductId,
                    Size = v.Size,
                    Sauce = v.Sauce,
                    Price = v.Price
                }).ToList()
        };
    }

    public async Task<ComboDto?> GetComboByIdAsync(long id)
    {
        var c = await _context.Combos
            .Include(c => c.SellableItem)
            .Include(c => c.ComboItems)
                .ThenInclude(ci => ci.Product)
            .Include(c => c.ComboItems)
                .ThenInclude(ci => ci.ProductVariant)
            .FirstOrDefaultAsync(c => c.Id == id && c.DeletedAt == null && c.SellableItem.IsActive && c.SellableItem.DeletedAt == null);

        if (c == null) return null;

        var ratings = await GetComboAverageRatingsAsync(new List<long> { c.SellableItemId });

        return new ComboDto
        {
            Id = c.Id,
            SellableItemId = c.SellableItemId,
            Name = c.Name,
            Description = c.Description,
            Price = c.Price,
            ImageUrl = c.ImageUrl,
            IsAvailable = true,
            AvgRating = ratings.GetValueOrDefault(c.SellableItemId),
            Items = c.ComboItems.Select(ci => new ComboItemDto
            {
                ProductId = ci.ProductId,
                ProductVariantId = ci.ProductVariantId,
                ProductName = ci.Product.Name,
                Size = ci.ProductVariant?.Size,
                Sauce = ci.ProductVariant?.Sauce,
                Quantity = ci.Quantity
            }).ToList()
        };
    }

    private async Task<Dictionary<long, double>> GetProductAverageRatingsAsync(List<long> productIds)
    {
        var ratings = await _context.ProductVariants
            .Where(pv => productIds.Contains(pv.ProductId))
            .Join(_context.VwSellableItemAverageRatings,
                pv => pv.SellableItemId,
                v => v.SellableItemId,
                (pv, v) => new { pv.ProductId, v.AvgRating })
            .GroupBy(x => x.ProductId)
            .Select(g => new { ProductId = g.Key, Avg = g.Average(x => x.AvgRating) })
            .ToDictionaryAsync(x => x.ProductId, x => (double)(x.Avg ?? 0));

        return ratings;
    }

    private async Task<Dictionary<long, double>> GetComboAverageRatingsAsync(List<long> sellableItemIds)
    {
        var ratings = await _context.VwSellableItemAverageRatings
            .Where(v => sellableItemIds.Contains(v.SellableItemId))
            .ToDictionaryAsync(x => x.SellableItemId, x => (double)(x.AvgRating ?? 0));

        return ratings;
    }
}
