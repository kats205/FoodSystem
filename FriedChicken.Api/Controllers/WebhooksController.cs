using FriedChicken.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Text.Json;

namespace FriedChicken.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class WebhooksController : ControllerBase
{
    private readonly IPaymentService _paymentService;
    private readonly IConfiguration _configuration;
    private readonly ILogger<WebhooksController> _logger;

    public WebhooksController(IPaymentService paymentService, IConfiguration configuration, ILogger<WebhooksController> logger)
    {
        _paymentService = paymentService;
        _configuration = configuration;
        _logger = logger;
    }

    [AllowAnonymous]
    [HttpPost("sepay")]
    public async Task<IActionResult> SePayWebhook()
    {
        // 1. Đọc raw body để log và parse thủ công (tránh 400 do field null/missing)
        string rawBody;
        using (var reader = new StreamReader(Request.Body))
        {
            rawBody = await reader.ReadToEndAsync();
        }

        _logger.LogInformation("[SePay Webhook] Headers: {Headers}", 
            string.Join(", ", Request.Headers.Select(h => $"{h.Key}={h.Value}")));
        _logger.LogInformation("[SePay Webhook] Raw body: {Body}", rawBody);

        // 2. Kiểm tra API Key
        var expectedToken = _configuration["SePay:WebhookToken"];
        if (!string.IsNullOrEmpty(expectedToken))
        {
            if (!Request.Headers.TryGetValue("Authorization", out var authHeader) ||
                authHeader != $"Apikey {expectedToken}")
            {
                _logger.LogWarning("[SePay Webhook] Unauthorized. Auth header: {Auth}", 
                    Request.Headers["Authorization"].ToString());
                return Unauthorized("Invalid webhook token");
            }
        }

        // 3. Parse JSON thủ công (tolerant parsing)
        JsonDocument doc;
        try
        {
            doc = JsonDocument.Parse(rawBody);
        }
        catch (JsonException ex)
        {
            _logger.LogError("[SePay Webhook] Invalid JSON: {Error}", ex.Message);
            return Ok(new { success = false, message = "Invalid JSON body" });
        }

        var root = doc.RootElement;

        string transferType = GetString(root, "transferType") ?? "";
        string content      = GetString(root, "content") ?? "";
        string referenceCode = GetString(root, "referenceCode") ?? "";
        decimal transferAmount = GetDecimal(root, "transferAmount");

        _logger.LogInformation("[SePay Webhook] Parsed → transferType={Type} content={Content} amount={Amount} ref={Ref}",
            transferType, content, transferAmount, referenceCode);

        // 4. Chỉ xử lý tiền VÀO
        if (transferType != "in")
        {
            return Ok(new { success = true, message = "Ignored non-in transfer" });
        }

        // 5. Tự động xác nhận thanh toán
        try
        {
            bool confirmed = await _paymentService.AutoConfirmPaymentAsync(
                content: content,
                amount: transferAmount,
                transactionCode: referenceCode
            );

            if (confirmed)
            {
                _logger.LogInformation("[SePay Webhook] Payment auto-confirmed for content: {Content}", content);
                return Ok(new { success = true, message = "Payment auto-confirmed successfully" });
            }
            else
            {
                _logger.LogInformation("[SePay Webhook] Payment not matched or ignored for content: {Content}", content);
                return Ok(new { success = true, message = "Payment not matched or ignored" });
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "[SePay Webhook] EXCEPTION in AutoConfirmPaymentAsync. Content={Content}", content);
            // Trả 200 để SePay không retry liên tục; log lỗi để debug
            return Ok(new { success = false, message = "Internal error", error = ex.Message, innerError = ex.InnerException?.Message });
        }
    }

    // Helper: lấy string từ JSON element, tolerant với null
    private static string? GetString(JsonElement el, string key)
    {
        if (el.TryGetProperty(key, out var prop) && prop.ValueKind == JsonValueKind.String)
            return prop.GetString();
        return null;
    }

    // Helper: lấy decimal từ JSON element
    private static decimal GetDecimal(JsonElement el, string key)
    {
        if (el.TryGetProperty(key, out var prop))
        {
            if (prop.ValueKind == JsonValueKind.Number && prop.TryGetDecimal(out var val))
                return val;
        }
        return 0;
    }
}
