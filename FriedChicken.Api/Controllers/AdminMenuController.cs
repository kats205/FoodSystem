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

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories() => Ok(await _adminService.GetCategoriesAsync());

    [HttpGet("products")]
    public async Task<IActionResult> GetProducts() => Ok(await _adminService.GetProductsAsync());

    [HttpGet("product-variants")]
    public async Task<IActionResult> GetProductVariants([FromQuery] long? productId) => Ok(await _adminService.GetProductVariantsAsync(productId));

    [HttpGet("combos")]
    public async Task<IActionResult> GetCombos() => Ok(await _adminService.GetCombosAsync());

    [HttpGet("delivery-zones")]
    public async Task<IActionResult> GetDeliveryZones() => Ok(await _adminService.GetDeliveryZonesAsync());

    [HttpGet("vouchers")]
    public async Task<IActionResult> GetVouchers() => Ok(await _adminService.GetVouchersAsync());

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

    [HttpDelete("categories/{id}")]
    public async Task<IActionResult> DeleteCategory(long id)
    {
        await _adminService.DeleteCategoryAsync(id);
        return Ok(new { message = "Category deleted." });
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

    [HttpDelete("products/{id}")]
    public async Task<IActionResult> DeleteProduct(long id)
    {
        await _adminService.DeleteProductAsync(id);
        return Ok(new { message = "Product deleted." });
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

    [HttpDelete("product-variants/{id}")]
    public async Task<IActionResult> DeleteProductVariant(long id)
    {
        await _adminService.DeleteProductVariantAsync(id);
        return Ok(new { message = "Product variant deleted." });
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

    [HttpPut("combos/{id}/availability")]
    public async Task<IActionResult> SetComboAvailability(long id, [FromBody] SetAvailabilityRequest request)
    {
        await _adminService.SetComboAvailabilityAsync(id, request.IsAvailable);
        return Ok(new { message = "Combo availability updated." });
    }

    [HttpDelete("combos/{id}")]
    public async Task<IActionResult> DeleteCombo(long id)
    {
        await _adminService.DeleteComboAsync(id);
        return Ok(new { message = "Combo deleted." });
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

    [HttpDelete("delivery-zones/{id}")]
    public async Task<IActionResult> DeleteDeliveryZone(long id)
    {
        await _adminService.DeleteDeliveryZoneAsync(id);
        return Ok(new { message = "Delivery zone deleted." });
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

    [HttpDelete("vouchers/{id}")]
    public async Task<IActionResult> DeleteVoucher(long id)
    {
        await _adminService.DeleteVoucherAsync(id);
        return Ok(new { message = "Voucher deleted." });
    }
}
