using FriedChicken.Api.DTOs;
using FriedChicken.Api.Helpers;
using FriedChicken.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FriedChicken.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orderService;

    public OrdersController(IOrderService orderService)
    {
        _orderService = orderService;
    }

    [HttpGet]
    public async Task<ActionResult<List<OrderDto>>> GetMyOrders()
    {
        var userId = CurrentUserHelper.GetUserId(User);
        return Ok(await _orderService.GetMyOrdersAsync(userId));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<OrderDto>> GetOrder(long id)
    {
        var userId = CurrentUserHelper.GetUserId(User);
        var order = await _orderService.GetOrderByIdAsync(userId, id);
        
        if (order == null) return NotFound("Không tìm thấy đơn hàng.");
        
        return Ok(order);
    }

    public class CancelOrderBody
    {
        public string Reason { get; set; } = string.Empty;
    }

    [HttpPost("{id}/cancel")]
    public async Task<IActionResult> CancelOrder(long id, [FromBody] CancelOrderBody body)
    {
        var userId = CurrentUserHelper.GetUserId(User);
        try
        {
            await _orderService.CancelOrderAsync(userId, id, body.Reason);
            return Ok(new { message = "Hủy đơn hàng thành công." });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
    }
}
