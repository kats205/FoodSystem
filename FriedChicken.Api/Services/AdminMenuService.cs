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

    Task<DeliveryZone> CreateDeliveryZoneAsync(CreateDeliveryZoneRequest request);
    Task<DeliveryZone> UpdateDeliveryZoneAsync(long id, CreateDeliveryZoneRequest request);

    Task<Voucher> CreateVoucherAsync(CreateVoucherRequest request);
    Task<Voucher> UpdateVoucherAsync(long id, CreateVoucherRequest request);

    Task<List<Category>> GetCategoriesAsync();
    Task<List<Product>> GetProductsAsync();
    Task<List<ProductVariant>> GetProductVariantsAsync(long? productId);
    Task<List<Combo>> GetCombosAsync();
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
        var category = await _context.Categories.FindAsync(id);
        if (category == null) throw new KeyNotFoundException("Category not found.");
        
        category.Name = request.Name;
        category.Description = request.Description;
        category.IsActive = request.IsActive;
        category.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return category;
    }

    public async Task<Product> CreateProductAsync(CreateProductRequest request)
    {
        var product = new Product
        {
            CategoryId = request.CategoryId,
            Name = request.Name,
            Description = request.Description,
            ImageUrl = request.ImageUrl,
            IsAvailable = request.IsAvailable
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

            foreach (var item in request.Items)
            {
                _context.ComboItems.Add(new ComboItem
                {
                    ComboId = combo.Id,
                    ProductId = item.ProductId,
                    Quantity = item.Quantity
                });
            }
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
            
            foreach (var item in request.Items)
            {
                _context.ComboItems.Add(new ComboItem
                {
                    ComboId = combo.Id,
                    ProductId = item.ProductId,
                    Quantity = item.Quantity
                });
            }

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

    public Task<List<Category>> GetCategoriesAsync() => _context.Categories.ToListAsync();
    
    public Task<List<Product>> GetProductsAsync() => _context.Products.ToListAsync();
    
    public Task<List<ProductVariant>> GetProductVariantsAsync(long? productId)
    {
        var query = _context.ProductVariants.AsQueryable();
        if (productId.HasValue) query = query.Where(v => v.ProductId == productId.Value);
        return query.ToListAsync();
    }
    
    public Task<List<Combo>> GetCombosAsync() => _context.Combos.Include(c => c.ComboItems).ToListAsync();
    
    public Task<List<DeliveryZone>> GetDeliveryZonesAsync() => _context.DeliveryZones.ToListAsync();
    
    public Task<List<Voucher>> GetVouchersAsync() => _context.Vouchers.ToListAsync();
}
