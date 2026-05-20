using FriedChicken.Api.DTOs;
using FriedChicken.Api.DTOs.Admin;
using FriedChicken.Api.Helpers;
using FriedChicken.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FriedChicken.Api.Controllers;

[ApiController]
[Route("api/admin/orders")]
[Authorize(Roles = "ADMIN")]
public class AdminOrdersController : ControllerBase
{
    private readonly IAdminOrderService _adminOrderService;

    public AdminOrdersController(IAdminOrderService adminOrderService)
    {
        _adminOrderService = adminOrderService;
    }

    [HttpGet]
    public async Task<ActionResult<List<OrderDto>>> GetOrders(
        [FromQuery] string? status, 
        [FromQuery] string? orderType, 
        [FromQuery] DateTime? fromDate, 
        [FromQuery] DateTime? toDate)
    {
        return Ok(await _adminOrderService.GetOrdersAsync(status, orderType, fromDate, toDate));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<OrderDto>> GetOrder(long id)
    {
        var order = await _adminOrderService.GetOrderByIdAsync(id);
        if (order == null) return NotFound("Không tìm thấy đơn hàng.");
        return Ok(order);
    }

    [HttpPut("{id}/status")]
    public async Task<IActionResult> UpdateOrderStatus(long id, [FromBody] UpdateOrderStatusRequest request)
    {
        var adminUserId = CurrentUserHelper.GetUserId(User);
        try
        {
            await _adminOrderService.UpdateOrderStatusAsync(adminUserId, id, request.Status);
            return Ok(new { message = "Cập nhật trạng thái thành công." });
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

    [HttpPost("{id}/cancel")]
    public async Task<IActionResult> CancelOrder(long id, [FromBody] CancelOrderAdminRequest request)
    {
        var adminUserId = CurrentUserHelper.GetUserId(User);
        try
        {
            await _adminOrderService.CancelOrderAsync(adminUserId, id, request.Reason);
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
