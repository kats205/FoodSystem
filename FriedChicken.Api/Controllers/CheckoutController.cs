using FriedChicken.Api.DTOs;
using FriedChicken.Api.Helpers;
using FriedChicken.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CheckoutController : ControllerBase
{
    private readonly IVoucherService _voucherService;
    private readonly ICheckoutService _checkoutService;

    public CheckoutController(IVoucherService voucherService, ICheckoutService checkoutService)
    {
        _voucherService = voucherService;
        _checkoutService = checkoutService;
    }

    [HttpGet("/api/delivery-zones")]
    [AllowAnonymous]
    public async Task<IActionResult> GetDeliveryZones([FromServices] FriedChicken.Api.Data.FriedChickenDbContext context)
    {
        var zones = await context.DeliveryZones
            .Where(z => z.IsActive)
            .OrderBy(z => z.ShippingFee).ThenBy(z => z.Name)
            .Select(z => new { z.Id, z.Name, z.ShippingFee, z.IsActive })
            .ToListAsync();
        return Ok(zones);
    }

    [HttpPost("validate-voucher")]
    public async Task<ActionResult<ValidateVoucherResponse>> ValidateVoucher([FromBody] ValidateVoucherRequest request)
    {
        var userId = CurrentUserHelper.GetUserId(User);
        try
        {
            var result = await _voucherService.ValidateVoucherAsync(userId, request.Code, request.OrderType, request.DeliveryZoneId);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpPost]
    public async Task<ActionResult<OrderDto>> Checkout([FromBody] CreateOrderRequest request)
    {
        var userId = CurrentUserHelper.GetUserId(User);
        try
        {
            var order = await _checkoutService.CheckoutAsync(userId, request);
            return Ok(order);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Microsoft.EntityFrameworkCore.DbUpdateException ex)
        {
            // Unwrap SQL trigger errors (e.g. [51004] item_type_snapshot mismatch)
            var inner = ex.InnerException?.Message ?? ex.Message;
            return BadRequest(inner);
        }
        catch (Exception ex)
        {
            return StatusCode(500, ex.InnerException?.Message ?? ex.Message);
        }
    }
}
