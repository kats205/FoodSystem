using FriedChicken.Api.DTOs;
using FriedChicken.Api.Helpers;
using FriedChicken.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FriedChicken.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PaymentsController : ControllerBase
{
    private readonly IPaymentService _paymentService;

    public PaymentsController(IPaymentService paymentService)
    {
        _paymentService = paymentService;
    }

    [HttpGet("order/{orderId}")]
    [Authorize]
    public async Task<ActionResult<PaymentDto>> GetPaymentByOrderId(long orderId)
    {
        var userId = CurrentUserHelper.GetUserId(User);
        var payment = await _paymentService.GetPaymentByOrderIdAsync(userId, orderId);
        
        if (payment == null) return NotFound("Không tìm thấy thông tin thanh toán cho đơn hàng này.");
        
        return Ok(payment);
    }

    [HttpPost("{id}/admin-confirm")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> AdminConfirmPayment(long id, [FromBody] AdminConfirmPaymentRequest request)
    {
        var adminUserId = CurrentUserHelper.GetUserId(User);
        try
        {
            var success = await _paymentService.AdminConfirmPaymentAsync(adminUserId, id, request);
            return Ok(new { message = "Xác nhận thanh toán thành công." });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
    }
}
