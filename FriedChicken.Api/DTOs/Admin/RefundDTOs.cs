using System.ComponentModel.DataAnnotations;

namespace FriedChicken.Api.DTOs.Admin;

public class MarkRefundSucceededRequest
{
    [Required] public string TransactionCode { get; set; } = string.Empty;
}

public class MarkRefundFailedRequest
{
    [Required] public string Reason { get; set; } = string.Empty;
}
