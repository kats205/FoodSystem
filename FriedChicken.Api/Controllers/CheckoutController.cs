using FriedChicken.Api.DTOs;
using FriedChicken.Api.Helpers;
using FriedChicken.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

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

    [HttpPost("validate-voucher")]
    public async Task<ActionResult<ValidateVoucherResponse>> ValidateVoucher([FromBody] ValidateVoucherRequest request)
    {
        var userId = CurrentUserHelper.GetUserId(User);
        try
        {
            var result = await _voucherService.ValidateVoucherAsync(userId, request.Code, request.Subtotal);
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
    }
}
