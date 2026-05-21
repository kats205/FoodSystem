using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs;
using FriedChicken.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public interface ICartService
{
    Task<CartDto> GetCartAsync(long userId);
    Task<CartDto> AddItemAsync(long userId, AddCartItemRequest request);
    Task<CartDto> UpdateItemAsync(long userId, long cartItemId, UpdateCartItemRequest request);
    Task<CartDto> RemoveItemAsync(long userId, long cartItemId);
    Task<CartDto> ClearCartAsync(long userId);
}

public class CartService : ICartService
{
    private readonly FriedChickenDbContext _context;

    public CartService(FriedChickenDbContext context)
    {
        _context = context;
    }

    public async Task<CartDto> GetCartAsync(long userId)
    {
        var cart = await GetOrCreateCartAsync(userId);
        return await MapToDtoAsync(cart);
    }

    public async Task<CartDto> AddItemAsync(long userId, AddCartItemRequest request)
    {
        var cart = await GetOrCreateCartAsync(userId);
        
        // Validate sellable item
        var sellableItem = await _context.SellableItems
            .FirstOrDefaultAsync(s => s.Id == request.SellableItemId && s.IsActive && s.DeletedAt == null);
            
        if (sellableItem == null) 
            throw new InvalidOperationException("Sản phẩm không tồn tại hoặc đã ngừng bán.");

        var existingItem = cart.CartItems.FirstOrDefault(ci => ci.SellableItemId == request.SellableItemId);
        
        if (existingItem != null)
        {
            existingItem.Quantity += request.Quantity;
            existingItem.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            _context.CartItems.Add(new CartItem
            {
                CartId = cart.Id,
                SellableItemId = request.SellableItemId,
                Quantity = request.Quantity
            });
        }

        await _context.SaveChangesAsync();
        
        // Refresh cart to map DTO
        cart = await GetCartEntityAsync(userId);
        return await MapToDtoAsync(cart);
    }

    public async Task<CartDto> UpdateItemAsync(long userId, long cartItemId, UpdateCartItemRequest request)
    {
        var cart = await GetCartEntityAsync(userId);
        var item = cart.CartItems.FirstOrDefault(ci => ci.Id == cartItemId);
        
        if (item == null)
            throw new KeyNotFoundException("Không tìm thấy sản phẩm trong giỏ hàng.");

        item.Quantity = request.Quantity;
        item.UpdatedAt = DateTime.UtcNow;
        
        await _context.SaveChangesAsync();
        return await MapToDtoAsync(cart);
    }

    public async Task<CartDto> RemoveItemAsync(long userId, long cartItemId)
    {
        var cart = await GetCartEntityAsync(userId);
        var item = cart.CartItems.FirstOrDefault(ci => ci.Id == cartItemId);
        
        if (item != null)
        {
            _context.CartItems.Remove(item);
            await _context.SaveChangesAsync();
            cart.CartItems.Remove(item);
        }

        return await MapToDtoAsync(cart);
    }

    public async Task<CartDto> ClearCartAsync(long userId)
    {
        var cart = await GetCartEntityAsync(userId);
        if (cart.CartItems.Any())
        {
            _context.CartItems.RemoveRange(cart.CartItems);
            await _context.SaveChangesAsync();
            cart.CartItems.Clear();
        }
        return await MapToDtoAsync(cart);
    }

    private async Task<Cart> GetCartEntityAsync(long userId)
    {
        return await _context.Carts
            .Include(c => c.CartItems)
            .FirstAsync(c => c.UserId == userId);
    }

    private async Task<Cart> GetOrCreateCartAsync(long userId)
    {
        var cart = await _context.Carts
            .Include(c => c.CartItems)
            .FirstOrDefaultAsync(c => c.UserId == userId);

        if (cart == null)
        {
            cart = new Cart { UserId = userId };
            _context.Carts.Add(cart);
            await _context.SaveChangesAsync();
        }

        return cart;
    }

    private async Task<CartDto> MapToDtoAsync(Cart cart)
    {
        var dto = new CartDto
        {
            Id = cart.Id,
            UserId = cart.UserId
        };

        if (!cart.CartItems.Any()) return dto;

        var sellableIds = cart.CartItems.Select(ci => ci.SellableItemId).ToList();

        // Get Product Variants
        var variants = await _context.ProductVariants
            .Include(v => v.Product)
            .Where(v => sellableIds.Contains(v.SellableItemId))
            .ToDictionaryAsync(v => v.SellableItemId);

        // Get Combos
        var combos = await _context.Combos
            .Where(c => sellableIds.Contains(c.SellableItemId))
            .ToDictionaryAsync(c => c.SellableItemId);

        decimal subtotal = 0;

        foreach (var item in cart.CartItems)
        {
            var itemDto = new CartItemDto
            {
                Id = item.Id,
                SellableItemId = item.SellableItemId,
                Quantity = item.Quantity
            };

            if (variants.TryGetValue(item.SellableItemId, out var variant))
            {
                itemDto.ItemType = "PRODUCT_VARIANT";
                itemDto.ItemName = variant.Product.Name;
                itemDto.Size = variant.Size;
                itemDto.Sauce = variant.Sauce;
                itemDto.UnitPrice = variant.Price;
                itemDto.ImageUrl = variant.Product.ImageUrl;
            }
            else if (combos.TryGetValue(item.SellableItemId, out var combo))
            {
                itemDto.ItemType = "COMBO";
                itemDto.ItemName = combo.Name;
                itemDto.UnitPrice = combo.Price;
                itemDto.ImageUrl = combo.ImageUrl;
            }

            dto.Items.Add(itemDto);
            subtotal += itemDto.LineTotal;
        }

        dto.Subtotal = subtotal;
        return dto;
    }
}
