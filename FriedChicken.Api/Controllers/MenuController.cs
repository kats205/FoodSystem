using FriedChicken.Api.DTOs;
using FriedChicken.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace FriedChicken.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MenuController : ControllerBase
{
    private readonly IMenuService _menuService;

    public MenuController(IMenuService menuService)
    {
        _menuService = menuService;
    }

    [HttpGet("categories")]
    public async Task<ActionResult<List<CategoryDto>>> GetCategories()
    {
        return Ok(await _menuService.GetActiveCategoriesAsync());
    }

    [HttpGet("categories/{categoryId}/products")]
    public async Task<ActionResult<List<ProductDto>>> GetProductsByCategory(long categoryId)
    {
        return Ok(await _menuService.GetActiveProductsByCategoryAsync(categoryId));
    }

    [HttpGet("combos")]
    public async Task<ActionResult<List<ComboDto>>> GetCombos()
    {
        return Ok(await _menuService.GetActiveCombosAsync());
    }

    [HttpGet("products/{id}")]
    public async Task<ActionResult<ProductDto>> GetProduct(long id)
    {
        var product = await _menuService.GetProductByIdAsync(id);
        if (product == null) return NotFound("Món ăn không tồn tại hoặc đã bị xóa.");
        return Ok(product);
    }

    [HttpGet("combos/{id}")]
    public async Task<ActionResult<ComboDto>> GetCombo(long id)
    {
        var combo = await _menuService.GetComboByIdAsync(id);
        if (combo == null) return NotFound("Combo không tồn tại hoặc đã bị xóa.");
        return Ok(combo);
    }
}
