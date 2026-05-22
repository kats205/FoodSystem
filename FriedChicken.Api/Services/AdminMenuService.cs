using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs;
using FriedChicken.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public interface IAdminMenuService
{
    Task<Category> CreateCategoryAsync(CreateCategoryRequest request);
    Task<Category> UpdateCategoryAsync(long id, CreateCategoryRequest request);

    Task<Product> CreateProductAsync(CreateProductRequest request);
    Task<Product> UpdateProductAsync(long id, CreateProductRequest request);

    Task<ProductVariant> CreateProductVariantAsync(CreateProductVariantRequest request);
    Task<ProductVariant> UpdateProductVariantAsync(long id, UpdateProductVariantRequest request);

    Task<Combo> CreateComboAsync(CreateComboRequest request);
    Task<Combo> UpdateComboAsync(long id, CreateComboRequest request);
    Task<bool> SetComboAvailabilityAsync(long id, bool isAvailable);

    Task<DeliveryZone> CreateDeliveryZoneAsync(CreateDeliveryZoneRequest request);
    Task<DeliveryZone> UpdateDeliveryZoneAsync(long id, CreateDeliveryZoneRequest request);

    Task<Voucher> CreateVoucherAsync(CreateVoucherRequest request);
    Task<Voucher> UpdateVoucherAsync(long id, CreateVoucherRequest request);
    Task<bool> DeleteCategoryAsync(long id);
    Task<bool> DeleteProductAsync(long id);
    Task<bool> DeleteProductVariantAsync(long id);
    Task<bool> DeleteComboAsync(long id);
    Task<bool> DeleteDeliveryZoneAsync(long id);
    Task<bool> DeleteVoucherAsync(long id);

    Task<List<Category>> GetCategoriesAsync();
    Task<List<Product>> GetProductsAsync();
    Task<List<ProductVariant>> GetProductVariantsAsync(long? productId);
    Task<List<ComboDto>> GetCombosAsync();
    Task<List<DeliveryZone>> GetDeliveryZonesAsync();
    Task<List<Voucher>> GetVouchersAsync();
}

public class AdminMenuService : IAdminMenuService
{
    private readonly FriedChickenDbContext _context;

    public AdminMenuService(FriedChickenDbContext context)
    {
        _context = context;
    }

    public async Task<Category> CreateCategoryAsync(CreateCategoryRequest request)
    {
        var existing = await _context.Categories
            .IgnoreQueryFilters()
            .Include(c => c.Products)
                .ThenInclude(p => p.ProductVariants)
                    .ThenInclude(v => v.SellableItem)
            .FirstOrDefaultAsync(c => c.Name == request.Name);

        if (existing != null)
        {
            if (existing.DeletedAt != null)
            {
                var now = DateTime.UtcNow;
                existing.DeletedAt = null;
                existing.Description = request.Description;
                existing.IsActive = request.IsActive;
                existing.UpdatedAt = now;

                // Khôi phục các sản phẩm và biến thể đã bị ẩn cùng category
                foreach (var product in existing.Products.Where(p => p.DeletedAt != null))
                    RestoreProduct(product, now);

                await _context.SaveChangesAsync();
                return existing;
            }
            throw new InvalidOperationException("Tên danh mục này đã tồn tại.");
        }

        var category = new Category
        {
            Name = request.Name,
            Description = request.Description,
            IsActive = request.IsActive
        };
        _context.Categories.Add(category);
        await _context.SaveChangesAsync();
        return category;
    }

    public async Task<Category> UpdateCategoryAsync(long id, CreateCategoryRequest request)
    {
        var category = await _context.Categories
            .Include(c => c.Products)
                .ThenInclude(p => p.ProductVariants)
                    .ThenInclude(v => v.SellableItem)
            .FirstOrDefaultAsync(c => c.Id == id && c.DeletedAt == null);
        if (category == null) throw new KeyNotFoundException("Category not found.");

        var now = DateTime.UtcNow;
        var wasActive = category.IsActive;
        category.Name = request.Name;
        category.Description = request.Description;
        category.IsActive = request.IsActive;
        category.UpdatedAt = now;

        // Nếu danh mục bị ẩn → tự động ẩn tất cả sản phẩm đang hoạt động
        if (wasActive && !request.IsActive)
        {
            foreach (var product in category.Products.Where(p => p.DeletedAt == null && p.IsAvailable))
            {
                product.IsAvailable = false;
                product.UpdatedAt = now;
                foreach (var variant in product.ProductVariants.Where(v => v.DeletedAt == null))
                {
                    if (variant.SellableItem != null)
                    {
                        variant.SellableItem.IsActive = false;
                        variant.SellableItem.UpdatedAt = now;
                    }
                }
            }
        }
        // Nếu danh mục được bật lại → khôi phục tất cả sản phẩm và biến thể
        else if (!wasActive && request.IsActive)
        {
            foreach (var product in category.Products.Where(p => p.DeletedAt == null))
                RestoreProduct(product, now);
        }

        await _context.SaveChangesAsync();
        return category;
    }

    public async Task<Product> CreateProductAsync(CreateProductRequest request)
    {
        // Nếu danh mục đang ẩn, tự động set sản phẩm về ẨN
        var category = await _context.Categories.FindAsync(request.CategoryId);
        var isAvailable = request.IsAvailable;
        if (category != null && !category.IsActive)
            isAvailable = false;

        var product = new Product
        {
            CategoryId = request.CategoryId,
            Name = request.Name,
            Description = request.Description,
            ImageUrl = request.ImageUrl,
            IsAvailable = isAvailable
        };
        _context.Products.Add(product);
        await _context.SaveChangesAsync();
        return product;
    }

    public async Task<Product> UpdateProductAsync(long id, CreateProductRequest request)
    {
        var product = await _context.Products.FindAsync(id);
        if (product == null) throw new KeyNotFoundException("Product not found.");

        product.CategoryId = request.CategoryId;
        product.Name = request.Name;
        product.Description = request.Description;
        product.ImageUrl = request.ImageUrl;
        product.IsAvailable = request.IsAvailable;
        product.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return product;
    }

    public async Task<ProductVariant> CreateProductVariantAsync(CreateProductVariantRequest request)
    {
        using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            var sellableItem = new SellableItem
            {
                ItemType = "PRODUCT_VARIANT",
                IsActive = true
            };
            _context.SellableItems.Add(sellableItem);
            await _context.SaveChangesAsync();

            var variant = new ProductVariant
            {
                SellableItemId = sellableItem.Id,
                ProductId = request.ProductId,
                Size = request.Size,
                Sauce = request.Sauce,
                Price = request.Price
            };
            _context.ProductVariants.Add(variant);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
            return variant;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    public async Task<ProductVariant> UpdateProductVariantAsync(long id, UpdateProductVariantRequest request)
    {
        var variant = await _context.ProductVariants.FindAsync(id);
        if (variant == null) throw new KeyNotFoundException("ProductVariant not found.");

        variant.Size = request.Size;
        variant.Sauce = request.Sauce;
        variant.Price = request.Price;
        variant.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return variant;
    }

    public async Task<Combo> CreateComboAsync(CreateComboRequest request)
    {
        using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            var sellableItem = new SellableItem
            {
                ItemType = "COMBO",
                IsActive = true
            };
            _context.SellableItems.Add(sellableItem);
            await _context.SaveChangesAsync();

            var combo = new Combo
            {
                SellableItemId = sellableItem.Id,
                Name = request.Name,
                Description = request.Description,
                Price = request.Price,
                ImageUrl = request.ImageUrl
            };
            _context.Combos.Add(combo);
            await _context.SaveChangesAsync();

            await AddComboItemsAsync(combo.Id, request.Items);
            await _context.SaveChangesAsync();
            
            await transaction.CommitAsync();
            return combo;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    public async Task<Combo> UpdateComboAsync(long id, CreateComboRequest request)
    {
        using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            var combo = await _context.Combos
                .Include(c => c.ComboItems)
                .FirstOrDefaultAsync(c => c.Id == id);
            
            if (combo == null) throw new KeyNotFoundException("Combo not found.");

            combo.Name = request.Name;
            combo.Description = request.Description;
            combo.Price = request.Price;
            combo.ImageUrl = request.ImageUrl;
            combo.UpdatedAt = DateTime.UtcNow;

            _context.ComboItems.RemoveRange(combo.ComboItems);
            
            await AddComboItemsAsync(combo.Id, request.Items);

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
            return combo;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    public async Task<bool> SetComboAvailabilityAsync(long id, bool isAvailable)
    {
        var combo = await _context.Combos
            .Include(c => c.SellableItem)
            .FirstOrDefaultAsync(c => c.Id == id && c.DeletedAt == null);

        if (combo == null) throw new KeyNotFoundException("Combo not found.");

        combo.SellableItem.IsActive = isAvailable;
        combo.SellableItem.UpdatedAt = DateTime.UtcNow;
        combo.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<DeliveryZone> CreateDeliveryZoneAsync(CreateDeliveryZoneRequest request)
    {
        var zone = new DeliveryZone
        {
            Name = request.Name,
            ShippingFee = request.ShippingFee,
            IsActive = request.IsActive
        };
        _context.DeliveryZones.Add(zone);
        await _context.SaveChangesAsync();
        return zone;
    }

    public async Task<DeliveryZone> UpdateDeliveryZoneAsync(long id, CreateDeliveryZoneRequest request)
    {
        var zone = await _context.DeliveryZones.FindAsync(id);
        if (zone == null) throw new KeyNotFoundException("DeliveryZone not found.");

        zone.Name = request.Name;
        zone.ShippingFee = request.ShippingFee;
        zone.IsActive = request.IsActive;
        zone.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return zone;
    }

    public async Task<Voucher> CreateVoucherAsync(CreateVoucherRequest request)
    {
        var voucher = new Voucher
        {
            Code = request.Code,
            DiscountPercent = request.DiscountPercent,
            MinOrderAmount = request.MinOrderAmount,
            StartsAt = request.StartsAt,
            EndsAt = request.EndsAt,
            UsageLimit = request.UsageLimit,
            UsageLimitPerUser = request.UsageLimitPerUser,
            Status = request.Status
        };
        _context.Vouchers.Add(voucher);
        await _context.SaveChangesAsync();
        return voucher;
    }

    public async Task<Voucher> UpdateVoucherAsync(long id, CreateVoucherRequest request)
    {
        var voucher = await _context.Vouchers.FindAsync(id);
        if (voucher == null) throw new KeyNotFoundException("Voucher not found.");

        voucher.Code = request.Code;
        voucher.DiscountPercent = request.DiscountPercent;
        voucher.MinOrderAmount = request.MinOrderAmount;
        voucher.StartsAt = request.StartsAt;
        voucher.EndsAt = request.EndsAt;
        voucher.UsageLimit = request.UsageLimit;
        voucher.UsageLimitPerUser = request.UsageLimitPerUser;
        voucher.Status = request.Status;
        voucher.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return voucher;
    }

    public Task<List<Category>> GetCategoriesAsync() => _context.Categories
        .Where(c => c.DeletedAt == null)
        .OrderByDescending(c => c.CreatedAt)
        .ToListAsync();
    
    public Task<List<Product>> GetProductsAsync() => _context.Products
        .Where(p => p.DeletedAt == null)
        .OrderByDescending(p => p.CreatedAt)
        .ToListAsync();
    
    public Task<List<ProductVariant>> GetProductVariantsAsync(long? productId)
    {
        var query = _context.ProductVariants
            .Where(v => v.DeletedAt == null)
            .AsQueryable();
        if (productId.HasValue) query = query.Where(v => v.ProductId == productId.Value);
        return query.OrderByDescending(v => v.CreatedAt).ToListAsync();
    }
    
    public async Task<List<ComboDto>> GetCombosAsync()
    {
        var combos = await _context.Combos
            .Include(c => c.SellableItem)
            .Include(c => c.ComboItems)
                .ThenInclude(ci => ci.Product)
            .Include(c => c.ComboItems)
                .ThenInclude(ci => ci.ProductVariant)
            .Where(c => c.DeletedAt == null)
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync();

        return combos.Select(c => new ComboDto
        {
            Id = c.Id,
            SellableItemId = c.SellableItemId,
            Name = c.Name,
            Description = c.Description,
            Price = c.Price,
            ImageUrl = c.ImageUrl,
            IsAvailable = c.DeletedAt == null && c.SellableItem.IsActive,
            Items = c.ComboItems.Select(ci => new ComboItemDto
            {
                ProductId = ci.ProductId,
                ProductName = ci.Product.Name,
                ProductVariantId = ci.ProductVariantId,
                Size = ci.ProductVariant?.Size,
                Sauce = ci.ProductVariant?.Sauce,
                Quantity = ci.Quantity
            }).ToList()
        }).ToList();
    }
    
    public Task<List<DeliveryZone>> GetDeliveryZonesAsync() => _context.DeliveryZones
        .Where(z => z.DeletedAt == null)
        .OrderByDescending(z => z.CreatedAt)
        .ToListAsync();
    
    public Task<List<Voucher>> GetVouchersAsync() => _context.Vouchers
        .Where(v => v.DeletedAt == null)
        .OrderByDescending(v => v.CreatedAt)
        .ToListAsync();

    public async Task<bool> DeleteCategoryAsync(long id)
    {
        var category = await _context.Categories
            .Include(c => c.Products)
                .ThenInclude(p => p.ProductVariants)
                    .ThenInclude(v => v.SellableItem)
            .FirstOrDefaultAsync(c => c.Id == id && c.DeletedAt == null);

        if (category == null) throw new KeyNotFoundException("Category not found.");

        var now = DateTime.UtcNow;
        category.IsActive = false;
        category.DeletedAt = now;
        category.UpdatedAt = now;

        foreach (var product in category.Products.Where(p => p.DeletedAt == null))
            SoftDeleteProduct(product, now);

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteProductAsync(long id)
    {
        var product = await _context.Products
            .Include(p => p.ProductVariants)
                .ThenInclude(v => v.SellableItem)
            .FirstOrDefaultAsync(p => p.Id == id && p.DeletedAt == null);

        if (product == null) throw new KeyNotFoundException("Product not found.");

        SoftDeleteProduct(product, DateTime.UtcNow);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteProductVariantAsync(long id)
    {
        var variant = await _context.ProductVariants
            .Include(v => v.SellableItem)
            .FirstOrDefaultAsync(v => v.Id == id && v.DeletedAt == null);

        if (variant == null) throw new KeyNotFoundException("ProductVariant not found.");

        SoftDeleteVariant(variant, DateTime.UtcNow);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteComboAsync(long id)
    {
        var combo = await _context.Combos
            .Include(c => c.SellableItem)
            .FirstOrDefaultAsync(c => c.Id == id && c.DeletedAt == null);

        if (combo == null) throw new KeyNotFoundException("Combo not found.");

        var now = DateTime.UtcNow;
        combo.DeletedAt = now;
        combo.UpdatedAt = now;
        combo.SellableItem.IsActive = false;
        combo.SellableItem.DeletedAt = now;
        combo.SellableItem.UpdatedAt = now;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteDeliveryZoneAsync(long id)
    {
        var zone = await _context.DeliveryZones.FirstOrDefaultAsync(z => z.Id == id && z.DeletedAt == null);
        if (zone == null) throw new KeyNotFoundException("DeliveryZone not found.");

        zone.IsActive = false;
        zone.DeletedAt = DateTime.UtcNow;
        zone.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteVoucherAsync(long id)
    {
        var voucher = await _context.Vouchers.FirstOrDefaultAsync(v => v.Id == id && v.DeletedAt == null);
        if (voucher == null) throw new KeyNotFoundException("Voucher not found.");

        voucher.Status = "INACTIVE";
        voucher.DeletedAt = DateTime.UtcNow;
        voucher.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return true;
    }

    private async Task AddComboItemsAsync(long comboId, List<ComboItemRequest> items)
    {
        if (items.Count == 0)
            throw new InvalidOperationException("Combo must contain at least one item.");

        foreach (var item in items)
        {
            if (item.Quantity <= 0)
                throw new InvalidOperationException("Combo item quantity must be greater than zero.");

            long productId = item.ProductId;
            if (item.ProductVariantId.HasValue)
            {
                var variant = await _context.ProductVariants
                    .FirstOrDefaultAsync(v => v.Id == item.ProductVariantId.Value && v.DeletedAt == null);
                if (variant == null)
                    throw new KeyNotFoundException("ProductVariant not found.");

                productId = variant.ProductId;
            }
            else if (productId <= 0 || !await _context.Products.AnyAsync(p => p.Id == productId && p.DeletedAt == null))
            {
                throw new KeyNotFoundException("Product not found.");
            }

            _context.ComboItems.Add(new ComboItem
            {
                ComboId = comboId,
                ProductId = productId,
                ProductVariantId = item.ProductVariantId,
                Quantity = item.Quantity
            });
        }
    }

    private static void SoftDeleteProduct(Product product, DateTime now)
    {
        product.IsAvailable = false;
        product.DeletedAt = now;
        product.UpdatedAt = now;

        foreach (var variant in product.ProductVariants.Where(v => v.DeletedAt == null))
            SoftDeleteVariant(variant, now);
    }

    private static void SoftDeleteVariant(ProductVariant variant, DateTime now)
    {
        variant.DeletedAt = now;
        variant.UpdatedAt = now;
        variant.SellableItem.IsActive = false;
        variant.SellableItem.DeletedAt = now;
        variant.SellableItem.UpdatedAt = now;
    }

    private static void RestoreProduct(Product product, DateTime now)
    {
        product.IsAvailable = true;
        product.DeletedAt = null;
        product.UpdatedAt = now;

        foreach (var variant in product.ProductVariants.Where(v => v.DeletedAt != null))
            RestoreVariant(variant, now);
    }

    private static void RestoreVariant(ProductVariant variant, DateTime now)
    {
        variant.DeletedAt = null;
        variant.UpdatedAt = now;
        if (variant.SellableItem != null)
        {
            variant.SellableItem.IsActive = true;
            variant.SellableItem.DeletedAt = null;
            variant.SellableItem.UpdatedAt = now;
        }
    }
}
