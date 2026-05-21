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
    private readonly INotificationService _notificationService;

    public CheckoutService(FriedChickenDbContext context, IVoucherService voucherService, INotificationService notificationService)
    {
        _context = context;
        _voucherService = voucherService;
        _notificationService = notificationService;
    }

    public async Task<OrderDto> CheckoutAsync(long userId, CreateOrderRequest request)
    {
        using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            if (request.OrderType != "DELIVERY" && request.OrderType != "PICKUP")
                throw new InvalidOperationException("Invalid order type.");

            var user = await _context.Users.FindAsync(userId);
            if (user == null || user.Status != "ACTIVE")
                throw new InvalidOperationException("User is inactive or invalid.");

            var cart = await _context.Carts
                .Include(c => c.CartItems)
                .FirstOrDefaultAsync(c => c.UserId == userId);

            if (cart == null || !cart.CartItems.Any())
                throw new InvalidOperationException("Cart is empty.");

            var sellableIds = cart.CartItems.Select(ci => ci.SellableItemId).ToList();
            var variants = await _context.ProductVariants
                .Include(v => v.Product)
                .Where(v => sellableIds.Contains(v.SellableItemId) && v.DeletedAt == null)
                .ToDictionaryAsync(v => v.SellableItemId);
            var combos = await _context.Combos
                .Where(c => sellableIds.Contains(c.SellableItemId) && c.DeletedAt == null)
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
                    throw new InvalidOperationException("Cart contains an unavailable item.");
                }
            }

            decimal discountAmount = 0;
            decimal? discountedShippingFee = null;
            long? voucherId = null;

            if (!string.IsNullOrWhiteSpace(request.VoucherCode))
            {
                var validationResult = await _voucherService.ValidateVoucherAsync(userId, request.VoucherCode, request.OrderType, request.DeliveryZoneId, subtotal);
                discountAmount = validationResult.DiscountAmount;
                discountedShippingFee = validationResult.ShippingFeeAfterDiscount;
                voucherId = validationResult.VoucherId;
            }

            decimal shippingFee = 0;
            string? zoneName = null;

            if (request.OrderType == "DELIVERY")
            {
                if (!request.DeliveryZoneId.HasValue)
                    throw new InvalidOperationException("Delivery zone is required.");
                if (string.IsNullOrWhiteSpace(request.DeliveryAddress))
                    throw new InvalidOperationException("Delivery address is required.");

                var zone = await _context.DeliveryZones.FindAsync(request.DeliveryZoneId.Value);
                if (zone == null || !zone.IsActive)
                    throw new InvalidOperationException("Delivery zone is invalid.");

                shippingFee = discountedShippingFee ?? zone.ShippingFee;
                zoneName = zone.Name;
            }

            var order = new Order
            {
                UserId = userId,
                Status = request.OrderType == "DELIVERY" ? "PENDING_PAYMENT" : "PENDING_CONFIRMATION",
                OrderType = request.OrderType,
                Subtotal = subtotal,
                DiscountAmount = discountAmount,
                ShippingFee = shippingFee,
                DeliveryZoneId = request.OrderType == "DELIVERY" ? request.DeliveryZoneId : null,
                DeliveryZoneNameSnapshot = zoneName,
                DeliveryAddress = request.OrderType == "DELIVERY" ? request.DeliveryAddress : null,
                VoucherId = voucherId
            };

            _context.Orders.Add(order);
            await _context.SaveChangesAsync();

            foreach (var item in orderItems)
            {
                item.OrderId = order.Id;
                _context.OrderItems.Add(item);
            }

            _context.OrderStatusHistories.Add(new OrderStatusHistory
            {
                OrderId = order.Id,
                OldStatus = null,
                NewStatus = order.Status,
                ChangedByUserId = userId,
                ChangedByRole = "USER",
                Reason = "Order created"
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

            _context.CartItems.RemoveRange(cart.CartItems);
            await _context.SaveChangesAsync();

            await _context.Entry(order).ReloadAsync();

            var payment = new Payment
            {
                OrderId = order.Id,
                Method = request.OrderType == "DELIVERY" ? "VIETQR" : "PAY_AT_STORE",
                Status = "PENDING",
                Amount = order.FinalAmount ?? 0
            };

            _context.Payments.Add(payment);
            await _context.SaveChangesAsync();

            await transaction.CommitAsync();

            if (request.OrderType == "DELIVERY")
            {
                await _notificationService.CreateAsync(userId, "Chờ thanh toán", $"Đơn #{order.Id} đang chờ thanh toán VietQR.", "PAYMENT_PENDING", "ORDER", order.Id);
            }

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
            .Include(o => o.Payment)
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
            PaymentId = order.Payment?.Id,
            CreatedAt = AsUtc(order.CreatedAt),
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

    private static DateTime AsUtc(DateTime value) =>
        value.Kind == DateTimeKind.Utc ? value : DateTime.SpecifyKind(value, DateTimeKind.Utc);
}
