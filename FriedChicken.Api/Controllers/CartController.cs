using FriedChicken.Api.DTOs;
using FriedChicken.Api.Helpers;
using FriedChicken.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FriedChicken.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CartController : ControllerBase
{
    private readonly ICartService _cartService;

    public CartController(ICartService cartService)
    {
        _cartService = cartService;
    }

    [HttpGet]
    public async Task<ActionResult<CartDto>> GetCart()
    {
        var userId = CurrentUserHelper.GetUserId(User);
        return Ok(await _cartService.GetCartAsync(userId));
    }

    [HttpPost("items")]
    public async Task<ActionResult<CartDto>> AddItem([FromBody] AddCartItemRequest request)
    {
        var userId = CurrentUserHelper.GetUserId(User);
        try
        {
            return Ok(await _cartService.AddItemAsync(userId, request));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpPut("items/{id}")]
    public async Task<ActionResult<CartDto>> UpdateItem(long id, [FromBody] UpdateCartItemRequest request)
    {
        var userId = CurrentUserHelper.GetUserId(User);
        try
        {
            return Ok(await _cartService.UpdateItemAsync(userId, id, request));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
    }

    [HttpDelete("items/{id}")]
    public async Task<ActionResult<CartDto>> RemoveItem(long id)
    {
        var userId = CurrentUserHelper.GetUserId(User);
        return Ok(await _cartService.RemoveItemAsync(userId, id));
    }

    [HttpDelete]
    public async Task<ActionResult<CartDto>> ClearCart()
    {
        var userId = CurrentUserHelper.GetUserId(User);
        return Ok(await _cartService.ClearCartAsync(userId));
    }
}
