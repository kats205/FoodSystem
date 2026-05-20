using FriedChicken.Api.DTOs;
using FriedChicken.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FriedChicken.Api.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = "ADMIN")]
public class AdminMenuController : ControllerBase
{
    private readonly IAdminMenuService _adminService;

    public AdminMenuController(IAdminMenuService adminService)
    {
        _adminService = adminService;
    }

    [HttpPost("categories")]
    public async Task<IActionResult> CreateCategory([FromBody] CreateCategoryRequest request)
    {
        var result = await _adminService.CreateCategoryAsync(request);
        return Ok(result);
    }

    [HttpPut("categories/{id}")]
    public async Task<IActionResult> UpdateCategory(long id, [FromBody] CreateCategoryRequest request)
    {
        var result = await _adminService.UpdateCategoryAsync(id, request);
        return Ok(result);
    }

    [HttpPost("products")]
    public async Task<IActionResult> CreateProduct([FromBody] CreateProductRequest request)
    {
        var result = await _adminService.CreateProductAsync(request);
        return Ok(result);
    }

    [HttpPut("products/{id}")]
    public async Task<IActionResult> UpdateProduct(long id, [FromBody] CreateProductRequest request)
    {
        var result = await _adminService.UpdateProductAsync(id, request);
        return Ok(result);
    }

    [HttpPost("product-variants")]
    public async Task<IActionResult> CreateProductVariant([FromBody] CreateProductVariantRequest request)
    {
        var result = await _adminService.CreateProductVariantAsync(request);
        return Ok(result);
    }

    [HttpPut("product-variants/{id}")]
    public async Task<IActionResult> UpdateProductVariant(long id, [FromBody] UpdateProductVariantRequest request)
    {
        var result = await _adminService.UpdateProductVariantAsync(id, request);
        return Ok(result);
    }

    [HttpPost("combos")]
    public async Task<IActionResult> CreateCombo([FromBody] CreateComboRequest request)
    {
        var result = await _adminService.CreateComboAsync(request);
        return Ok(result);
    }

    [HttpPut("combos/{id}")]
    public async Task<IActionResult> UpdateCombo(long id, [FromBody] CreateComboRequest request)
    {
        var result = await _adminService.UpdateComboAsync(id, request);
        return Ok(result);
    }

    [HttpPost("delivery-zones")]
    public async Task<IActionResult> CreateDeliveryZone([FromBody] CreateDeliveryZoneRequest request)
    {
        var result = await _adminService.CreateDeliveryZoneAsync(request);
        return Ok(result);
    }

    [HttpPut("delivery-zones/{id}")]
    public async Task<IActionResult> UpdateDeliveryZone(long id, [FromBody] CreateDeliveryZoneRequest request)
    {
        var result = await _adminService.UpdateDeliveryZoneAsync(id, request);
        return Ok(result);
    }

    [HttpPost("vouchers")]
    public async Task<IActionResult> CreateVoucher([FromBody] CreateVoucherRequest request)
    {
        var result = await _adminService.CreateVoucherAsync(request);
        return Ok(result);
    }

    [HttpPut("vouchers/{id}")]
    public async Task<IActionResult> UpdateVoucher(long id, [FromBody] CreateVoucherRequest request)
    {
        var result = await _adminService.UpdateVoucherAsync(id, request);
        return Ok(result);
    }
}
