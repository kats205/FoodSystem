namespace FriedChicken.Api.DTOs;

public class VietQRConfig
{
    public string BankCode { get; set; } = string.Empty;
    public string AccountNumber { get; set; } = string.Empty;
    public string AccountName { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string AddInfo { get; set; } = string.Empty;
    public string Template { get; set; } = string.Empty;
}

public class PaymentDto
{
    public long Id { get; set; }
    public long OrderId { get; set; }
    public string Method { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? TransactionCode { get; set; }
    public DateTime? PaidAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }

    public VietQRConfig? VietQR { get; set; }
}

public class AdminConfirmPaymentRequest
{
    public string? TransactionCode { get; set; }
}
