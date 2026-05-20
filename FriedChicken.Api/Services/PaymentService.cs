using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs;
using FriedChicken.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public interface IPaymentService
{
    Task<PaymentDto?> GetPaymentByOrderIdAsync(long userId, long orderId);
    Task<bool> AdminConfirmPaymentAsync(long adminUserId, long paymentId, AdminConfirmPaymentRequest request);
}

public class PaymentService : IPaymentService
{
    private readonly FriedChickenDbContext _context;
    private readonly IConfiguration _configuration;

    public PaymentService(FriedChickenDbContext context, IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }

    public async Task<PaymentDto?> GetPaymentByOrderIdAsync(long userId, long orderId)
    {
        var order = await _context.Orders
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId);

        if (order == null || order.Payment == null) return null;

        var payment = order.Payment;

        var dto = new PaymentDto
        {
            Id = payment.Id,
            OrderId = payment.OrderId,
            Method = payment.Method,
            Amount = payment.Amount,
            Status = payment.Status,
            TransactionCode = payment.TransactionCode,
            PaidAt = payment.PaidAt,
            CreatedAt = payment.CreatedAt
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

    public async Task<bool> AdminConfirmPaymentAsync(long adminUserId, long paymentId, AdminConfirmPaymentRequest request)
    {
        using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            var payment = await _context.Payments
                .Include(p => p.Order)
                .FirstOrDefaultAsync(p => p.Id == paymentId);

            if (payment == null) throw new KeyNotFoundException("Không tìm thấy thông tin thanh toán.");
            
            if (payment.Status == "PAID") 
                return true; // Idempotent: nếu đã xác nhận thì coi như thành công, không báo lỗi

            var oldStatus = payment.Status;
            
            payment.Status = "PAID";
            payment.TransactionCode = request.TransactionCode;
            payment.PaidAt = DateTime.UtcNow;
            payment.UpdatedAt = DateTime.UtcNow;

            var oldOrderStatus = payment.Order.Status;
            payment.Order.Status = "PENDING_CONFIRMATION";
            payment.Order.UpdatedAt = DateTime.UtcNow;

            _context.OrderStatusHistories.Add(new OrderStatusHistory
            {
                OrderId = payment.Order.Id,
                OldStatus = oldOrderStatus,
                NewStatus = "PENDING_CONFIRMATION",
                ChangedByUserId = adminUserId,
                ChangedByRole = "ADMIN",
                Reason = "Admin xác nhận thanh toán VietQR thủ công"
            });

            _context.PaymentEvents.Add(new PaymentEvent
            {
                PaymentId = payment.Id,
                EventType = "ADMIN_CONFIRM",
                EventKey = request.TransactionCode,
                StatusBefore = oldStatus,
                StatusAfter = "PAID",
                EventPayload = "{}",
                ReceivedAt = DateTime.UtcNow,
                ProcessedAt = DateTime.UtcNow
            });

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return true;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }
}
