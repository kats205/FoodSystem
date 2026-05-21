using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs;
using FriedChicken.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public interface ICheckoutService
{
    Task<OrderDto> CheckoutAsync(long userId, CreateOrderRequest request);
}

public class CheckoutService : ICheckoutService
{
    private readonly FriedChickenDbContext _context;
    private readonly IVoucherService _voucherService;

    public CheckoutService(FriedChickenDbContext context, IVoucherService voucherService)
    {
        _context = context;
        _voucherService = voucherService;
    }

    public async Task<OrderDto> CheckoutAsync(long userId, CreateOrderRequest request)
    {
        using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null || user.Status != "ACTIVE")
                throw new InvalidOperationException("Tài khoản không hợp lệ hoặc đã bị khóa.");

            var cart = await _context.Carts
                .Include(c => c.CartItems)
                .FirstOrDefaultAsync(c => c.UserId == userId);

            if (cart == null || !cart.CartItems.Any())
                throw new InvalidOperationException("Giỏ hàng của bạn đang trống.");

            var sellableIds = cart.CartItems.Select(ci => ci.SellableItemId).ToList();
            
            var variants = await _context.ProductVariants
                .Include(v => v.Product)
                .Where(v => sellableIds.Contains(v.SellableItemId))
                .ToDictionaryAsync(v => v.SellableItemId);

            var combos = await _context.Combos
                .Where(c => sellableIds.Contains(c.SellableItemId))
                .ToDictionaryAsync(c => c.SellableItemId);

            decimal subtotal = 0;
            var orderItems = new List<OrderItem>();

            foreach (var item in cart.CartItems)
            {
                if (variants.TryGetValue(item.SellableItemId, out var variant))
                {
                    subtotal += variant.Price * item.Quantity;
                    orderItems.Add(new OrderItem
                    {
                        SellableItemId = item.SellableItemId,
                        ItemNameSnapshot = variant.Product.Name + (string.IsNullOrEmpty(variant.Size) ? "" : $" ({variant.Size})"),
                        ItemTypeSnapshot = "PRODUCT_VARIANT",
                        UnitPriceSnapshot = variant.Price,
                        Quantity = item.Quantity
                    });
                }
                else if (combos.TryGetValue(item.SellableItemId, out var combo))
                {
                    subtotal += combo.Price * item.Quantity;
                    orderItems.Add(new OrderItem
                    {
                        SellableItemId = item.SellableItemId,
                        ItemNameSnapshot = combo.Name,
                        ItemTypeSnapshot = "COMBO",
                        UnitPriceSnapshot = combo.Price,
                        Quantity = item.Quantity
                    });
                }
                else
                {
                    throw new InvalidOperationException("Có sản phẩm trong giỏ hàng không tồn tại hoặc đã bị xóa.");
                }
            }

            decimal discountAmount = 0;
            long? voucherId = null;

            if (!string.IsNullOrEmpty(request.VoucherCode))
            {
                var validationResult = await _voucherService.ValidateVoucherAsync(userId, request.VoucherCode, subtotal);
                discountAmount = validationResult.DiscountAmount;
                voucherId = validationResult.VoucherId;
            }

            decimal shippingFee = 0;
            string? zoneName = null;

            if (request.OrderType == "DELIVERY")
            {
                if (!request.DeliveryZoneId.HasValue)
                    throw new InvalidOperationException("Vui lòng chọn khu vực giao hàng.");
                if (string.IsNullOrEmpty(request.DeliveryAddress))
                    throw new InvalidOperationException("Vui lòng nhập địa chỉ giao hàng.");

                var zone = await _context.DeliveryZones.FindAsync(request.DeliveryZoneId.Value);
                if (zone == null || !zone.IsActive)
                    throw new InvalidOperationException("Khu vực giao hàng không hợp lệ.");

                shippingFee = zone.ShippingFee;
                zoneName = zone.Name;
            }

            var order = new Order
            {
                UserId = userId,
                Status = "PENDING_PAYMENT",
                OrderType = request.OrderType,
                Subtotal = subtotal,
                DiscountAmount = discountAmount,
                ShippingFee = shippingFee,
                DeliveryZoneId = request.DeliveryZoneId,
                DeliveryZoneNameSnapshot = zoneName,
                DeliveryAddress = request.OrderType == "DELIVERY" ? request.DeliveryAddress : null,
                VoucherId = voucherId
            };

            _context.Orders.Add(order);
            await _context.SaveChangesAsync(); // Cần save để lấy Order.Id và FinalAmount computed

            foreach (var item in orderItems)
            {
                item.OrderId = order.Id;
                _context.OrderItems.Add(item);
            }
            
            // Log history
            _context.OrderStatusHistories.Add(new OrderStatusHistory
            {
                OrderId = order.Id,
                OldStatus = null,
                NewStatus = "PENDING_PAYMENT",
                ChangedByUserId = userId,
                ChangedByRole = "USER",
                Reason = "Tạo đơn hàng mới"
            });

            if (voucherId.HasValue)
            {
                _context.VoucherUsages.Add(new VoucherUsage
                {
                    VoucherId = voucherId.Value,
                    UserId = userId,
                    OrderId = order.Id,
                    UsedAt = DateTime.UtcNow
                });
            }

            // Xóa cart items
            _context.CartItems.RemoveRange(cart.CartItems);

            await _context.SaveChangesAsync();

            // Refresh order từ DB để lấy computed FinalAmount
            await _context.Entry(order).ReloadAsync();

            var payment = new Payment
            {
                OrderId = order.Id,
                Method = "VIETQR",
                Status = "PENDING",
                Amount = order.FinalAmount ?? 0
            };
            
            _context.Payments.Add(payment);
            await _context.SaveChangesAsync();
            
            await transaction.CommitAsync();

            return await MapToDtoAsync(order.Id);
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    private async Task<OrderDto> MapToDtoAsync(long orderId)
    {
        var order = await _context.Orders
            .Include(o => o.OrderItems)
            .Include(o => o.Voucher)
            .FirstAsync(o => o.Id == orderId);

        return new OrderDto
        {
            Id = order.Id,
            UserId = order.UserId,
            Status = order.Status,
            OrderType = order.OrderType,
            Subtotal = order.Subtotal,
            DiscountAmount = order.DiscountAmount,
            ShippingFee = order.ShippingFee,
            FinalAmount = order.FinalAmount,
            DeliveryZoneNameSnapshot = order.DeliveryZoneNameSnapshot,
            DeliveryAddress = order.DeliveryAddress,
            VoucherCode = order.Voucher?.Code,
            CreatedAt = order.CreatedAt,
            Items = order.OrderItems.Select(i => new OrderItemDto
            {
                Id = i.Id,
                SellableItemId = i.SellableItemId,
                ItemNameSnapshot = i.ItemNameSnapshot,
                ItemTypeSnapshot = i.ItemTypeSnapshot,
                UnitPriceSnapshot = i.UnitPriceSnapshot,
                Quantity = i.Quantity,
                LineTotal = i.LineTotal
            }).ToList()
        };
    }
}
