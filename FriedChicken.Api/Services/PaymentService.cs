using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs;
using FriedChicken.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public interface IPaymentService
{
    Task<PaymentDto?> GetPaymentByOrderIdAsync(long userId, long orderId);
    Task<bool> AdminConfirmPaymentAsync(long adminUserId, long paymentId, AdminConfirmPaymentRequest request);
    Task<bool> AutoConfirmPaymentAsync(string content, decimal amount, string transactionCode);
}

public class PaymentService : IPaymentService
{
    private readonly FriedChickenDbContext _context;
    private readonly IConfiguration _configuration;
    private readonly INotificationService _notificationService;

    public PaymentService(FriedChickenDbContext context, IConfiguration configuration, INotificationService notificationService)
    {
        _context = context;
        _configuration = configuration;
        _notificationService = notificationService;
    }

    public async Task<PaymentDto?> GetPaymentByOrderIdAsync(long userId, long orderId)
    {
        var order = await _context.Orders
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId);

        if (order == null || order.Payment == null)
            return null;

        var payment = order.Payment;
        var dto = new PaymentDto
        {
            Id = payment.Id,
            OrderId = payment.OrderId,
            Method = payment.Method,
            Amount = payment.Amount,
            Status = payment.Status,
            TransactionCode = payment.TransactionCode,
            PaidAt = payment.PaidAt.HasValue ? AsUtc(payment.PaidAt.Value) : null,
            CreatedAt = AsUtc(payment.CreatedAt),
            ExpiresAt = payment.Method == "VIETQR" && payment.Status == "PENDING"
                ? AsUtc(payment.CreatedAt).AddMinutes(10)
                : null
        };

        if (payment.Method == "VIETQR" && payment.Status == "PENDING")
        {
            var vietQrConfig = _configuration.GetSection("VietQr");
            dto.VietQR = new VietQRConfig
            {
                BankCode = vietQrConfig["BankCode"] ?? "ACB",
                AccountNumber = vietQrConfig["AccountNumber"] ?? "0",
                AccountName = vietQrConfig["AccountName"] ?? "UNKNOWN",
                Template = vietQrConfig["Template"] ?? "compact2",
                Amount = payment.Amount,
                AddInfo = $"ORDER-{orderId}"
            };
        }

        return dto;
    }

    private static DateTime AsUtc(DateTime value) =>
        value.Kind == DateTimeKind.Utc ? value : DateTime.SpecifyKind(value, DateTimeKind.Utc);

    public async Task<bool> AdminConfirmPaymentAsync(long adminUserId, long paymentId, AdminConfirmPaymentRequest request)
    {
        using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            var payment = await _context.Payments
                .Include(p => p.Order)
                .FirstOrDefaultAsync(p => p.Id == paymentId);

            if (payment == null)
                throw new KeyNotFoundException("Payment not found.");

            if (payment.Status == "PAID")
                return true;

            if (payment.Status != "PENDING")
                throw new InvalidOperationException($"Cannot confirm payment in status {payment.Status}.");

            var oldStatus = payment.Status;
            var transactionCode = string.IsNullOrWhiteSpace(request.TransactionCode)
                ? $"{payment.Method}-{payment.Id}-{DateTime.UtcNow:yyyyMMddHHmmss}"
                : request.TransactionCode.Trim();

            payment.Status = "PAID";
            payment.TransactionCode = transactionCode;
            payment.PaidAt = DateTime.UtcNow;
            payment.UpdatedAt = DateTime.UtcNow;

            var oldOrderStatus = payment.Order.Status;
            if (payment.Order.Status == "PENDING_PAYMENT")
            {
                payment.Order.Status = "PENDING_CONFIRMATION";
                payment.Order.UpdatedAt = DateTime.UtcNow;

                _context.OrderStatusHistories.Add(new OrderStatusHistory
                {
                    OrderId = payment.Order.Id,
                    OldStatus = oldOrderStatus,
                    NewStatus = "PENDING_CONFIRMATION",
                    ChangedByUserId = adminUserId,
                    ChangedByRole = "ADMIN",
                    Reason = "Payment confirmed"
                });
            }

            _context.PaymentEvents.Add(new PaymentEvent
            {
                PaymentId = payment.Id,
                EventType = "PAYMENT_CONFIRMED",
                EventKey = transactionCode,
                TransactionCode = transactionCode,
                StatusBefore = oldStatus,
                StatusAfter = "PAID",
                EventPayload = "{}",
                ReceivedAt = DateTime.UtcNow,
                ProcessedAt = DateTime.UtcNow
            });

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            await _notificationService.CreateAsync(payment.Order.UserId, "Thanh toán thành công", $"Đơn #{payment.OrderId} đã được xác nhận thanh toán.", "PAYMENT_SUCCESS", "ORDER", payment.OrderId);
            return true;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    public async Task<bool> AutoConfirmPaymentAsync(string content, decimal amount, string transactionCode)
    {
        // 1. Tìm mã đơn hàng trong nội dung chuyển khoản
        // Ngân hàng/MoMo thường bỏ ký tự đặc biệt: "ORDER-1" → "ORDER1"
        // Regex dùng -? để match cả hai: ORDER-1 và ORDER1
        var match = System.Text.RegularExpressions.Regex.Match(content, @"ORDER-?(\d+)", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
        if (!match.Success)
            return false; // Không tìm thấy mã đơn hàng hợp lệ

        long orderId = long.Parse(match.Groups[1].Value);

        // Idempotency: Nếu transactionCode này đã được xử lý rồi thì bỏ qua
        bool alreadyProcessed = await _context.PaymentEvents
            .AnyAsync(e => e.EventKey == transactionCode && e.EventType == "PAYMENT_CONFIRMED");
        if (alreadyProcessed)
            return true;

        using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            // 2. Lấy payment của order đang chờ thanh toán
            var payment = await _context.Payments
                .Include(p => p.Order)
                .FirstOrDefaultAsync(p => p.OrderId == orderId && p.Status == "PENDING" && p.Method == "VIETQR");

            if (payment == null)
                return false; // Không có thanh toán nào đang chờ cho order này

            // 3. Kiểm tra số tiền chuyển có đủ không (có thể cho phép dư hoặc thiếu 1 chút tuỳ business, ở đây check >= )
            if (amount < payment.Amount)
                return false; // Chuyển thiếu tiền

            // 4. Cập nhật trạng thái
            payment.Status = "PAID";
            payment.TransactionCode = transactionCode;
            payment.PaidAt = DateTime.UtcNow;
            payment.UpdatedAt = DateTime.UtcNow;

            var oldOrderStatus = payment.Order.Status;
            if (payment.Order.Status == "PENDING_PAYMENT")
            {
                // Giao hàng tận nơi đã thanh toán online → auto CONFIRMED luôn
                // (Tại chỗ → vẫn cần bếp xác nhận thủ công)
                var newOrderStatus = payment.Order.OrderType == "DELIVERY"
                    ? "CONFIRMED"
                    : "PENDING_CONFIRMATION";

                payment.Order.Status = newOrderStatus;
                payment.Order.UpdatedAt = DateTime.UtcNow;

                _context.OrderStatusHistories.Add(new OrderStatusHistory
                {
                    OrderId = payment.Order.Id,
                    OldStatus = oldOrderStatus,
                    NewStatus = newOrderStatus,
                    ChangedByRole = "SYSTEM",
                    Reason = "Auto-confirmed via SePay Webhook"
                });
            }

            _context.PaymentEvents.Add(new PaymentEvent
            {
                PaymentId = payment.Id,
                EventType = "PAYMENT_CONFIRMED",
                EventKey = transactionCode,
                TransactionCode = transactionCode,
                StatusBefore = "PENDING",
                StatusAfter = "PAID",
                EventPayload = System.Text.Json.JsonSerializer.Serialize(new { content, amount }),
                ReceivedAt = DateTime.UtcNow,
                ProcessedAt = DateTime.UtcNow
            });

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            // Push notification cho user
            await _notificationService.CreateAsync(payment.Order.UserId, "Thanh toán tự động thành công", $"Hệ thống đã nhận được {amount:N0}đ cho đơn hàng #{payment.OrderId}.", "PAYMENT_SUCCESS", "ORDER", payment.OrderId);
            
            return true;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }
}
