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
        try
        {
            var result = await _adminService.CreateCategoryAsync(request);
            return Ok(new { id = result.Id });
        }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpPut("categories/{id}")]
    public async Task<IActionResult> UpdateCategory(long id, [FromBody] CreateCategoryRequest request)
    {
        try
        {
            var result = await _adminService.UpdateCategoryAsync(id, request);
            return Ok(new { id = result.Id });
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpDelete("categories/{id}")]
    public async Task<IActionResult> DeleteCategory(long id)
    {
        try
        {
            await _adminService.DeleteCategoryAsync(id);
            return Ok(new { message = "Category deleted." });
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpPost("products")]
    public async Task<IActionResult> CreateProduct([FromBody] CreateProductRequest request)
    {
        try
        {
            var result = await _adminService.CreateProductAsync(request);
            return Ok(new { id = result.Id });
        }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpPut("products/{id}")]
    public async Task<IActionResult> UpdateProduct(long id, [FromBody] CreateProductRequest request)
    {
        try
        {
            var result = await _adminService.UpdateProductAsync(id, request);
            return Ok(new { id = result.Id });
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpDelete("products/{id}")]
    public async Task<IActionResult> DeleteProduct(long id)
    {
        try
        {
            await _adminService.DeleteProductAsync(id);
            return Ok(new { message = "Product deleted." });
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpPost("product-variants")]
    public async Task<IActionResult> CreateProductVariant([FromBody] CreateProductVariantRequest request)
    {
        try
        {
            var result = await _adminService.CreateProductVariantAsync(request);
            return Ok(new { id = result.Id });
        }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpPut("product-variants/{id}")]
    public async Task<IActionResult> UpdateProductVariant(long id, [FromBody] UpdateProductVariantRequest request)
    {
        try
        {
            var result = await _adminService.UpdateProductVariantAsync(id, request);
            return Ok(new { id = result.Id });
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpDelete("product-variants/{id}")]
    public async Task<IActionResult> DeleteProductVariant(long id)
    {
        try
        {
            await _adminService.DeleteProductVariantAsync(id);
            return Ok(new { message = "Product variant deleted." });
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpPost("combos")]
    public async Task<IActionResult> CreateCombo([FromBody] CreateComboRequest request)
    {
        try
        {
            var result = await _adminService.CreateComboAsync(request);
            return Ok(new { id = result.Id });
        }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpPut("combos/{id}")]
    public async Task<IActionResult> UpdateCombo(long id, [FromBody] CreateComboRequest request)
    {
        try
        {
            var result = await _adminService.UpdateComboAsync(id, request);
            return Ok(new { id = result.Id });
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpPut("combos/{id}/availability")]
    public async Task<IActionResult> SetComboAvailability(long id, [FromBody] SetAvailabilityRequest request)
    {
        try
        {
            await _adminService.SetComboAvailabilityAsync(id, request.IsAvailable);
            return Ok(new { message = "Combo availability updated." });
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpDelete("combos/{id}")]
    public async Task<IActionResult> DeleteCombo(long id)
    {
        try
        {
            await _adminService.DeleteComboAsync(id);
            return Ok(new { message = "Combo deleted." });
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpPost("delivery-zones")]
    public async Task<IActionResult> CreateDeliveryZone([FromBody] CreateDeliveryZoneRequest request)
    {
        try
        {
            var result = await _adminService.CreateDeliveryZoneAsync(request);
            return Ok(new { id = result.Id });
        }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpPut("delivery-zones/{id}")]
    public async Task<IActionResult> UpdateDeliveryZone(long id, [FromBody] CreateDeliveryZoneRequest request)
    {
        try
        {
            var result = await _adminService.UpdateDeliveryZoneAsync(id, request);
            return Ok(new { id = result.Id });
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpDelete("delivery-zones/{id}")]
    public async Task<IActionResult> DeleteDeliveryZone(long id)
    {
        try
        {
            await _adminService.DeleteDeliveryZoneAsync(id);
            return Ok(new { message = "Delivery zone deleted." });
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpPost("vouchers")]
    public async Task<IActionResult> CreateVoucher([FromBody] CreateVoucherRequest request)
    {
        try
        {
            var result = await _adminService.CreateVoucherAsync(request);
            return Ok(new { id = result.Id });
        }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpPut("vouchers/{id}")]
    public async Task<IActionResult> UpdateVoucher(long id, [FromBody] CreateVoucherRequest request)
    {
        try
        {
            var result = await _adminService.UpdateVoucherAsync(id, request);
            return Ok(new { id = result.Id });
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }

    [HttpDelete("vouchers/{id}")]
    public async Task<IActionResult> DeleteVoucher(long id)
    {
        try
        {
            await _adminService.DeleteVoucherAsync(id);
            return Ok(new { message = "Voucher deleted." });
        }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
    }
}
