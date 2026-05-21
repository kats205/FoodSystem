using FriedChicken.Api.DTOs.Admin;
using FriedChicken.Api.Helpers;
using FriedChicken.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FriedChicken.Api.Controllers;

[ApiController]
[Route("api/admin/refunds")]
[Authorize(Roles = "ADMIN")]
public class AdminRefundsController : ControllerBase
{
    private readonly IRefundService _refundService;

    public AdminRefundsController(IRefundService refundService)
    {
        _refundService = refundService;
    }

    [HttpPut("{id}/succeed")]
    public async Task<IActionResult> MarkSucceeded(long id, [FromBody] MarkRefundSucceededRequest request)
    {
        var adminUserId = CurrentUserHelper.GetUserId(User);
        await _refundService.MarkRefundSucceededAsync(adminUserId, id, request.TransactionCode);
        return Ok(new { message = "Refund marked as succeeded." });
    }

    [HttpPut("{id}/fail")]
    public async Task<IActionResult> MarkFailed(long id, [FromBody] MarkRefundFailedRequest request)
    {
        var adminUserId = CurrentUserHelper.GetUserId(User);
        await _refundService.MarkRefundFailedAsync(adminUserId, id, request.Reason);
        return Ok(new { message = "Refund marked as failed." });
    }
}
