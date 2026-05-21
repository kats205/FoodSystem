using FriedChicken.Api.DTOs.Vouchers;
using FriedChicken.Api.Helpers;
using FriedChicken.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FriedChicken.Api.Controllers;

[ApiController]
[Route("api/vouchers")]
[Authorize]
public class VouchersPublicController : ControllerBase
{
    private readonly IVoucherPublicService _voucherPublicService;

    public VouchersPublicController(IVoucherPublicService voucherPublicService)
    {
        _voucherPublicService = voucherPublicService;
    }

    [HttpGet("active")]
    public async Task<ActionResult<List<VoucherDisplayDto>>> GetActiveVouchers()
    {
        var userId = CurrentUserHelper.GetUserId(User);
        return Ok(await _voucherPublicService.GetActiveVouchersForDisplayAsync(userId));
    }
}
