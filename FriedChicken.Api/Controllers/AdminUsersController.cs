using FriedChicken.Api.DTOs.Admin;
using FriedChicken.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FriedChicken.Api.Controllers;

[ApiController]
[Route("api/admin/users")]
[Authorize(Roles = "ADMIN")]
public class AdminUsersController : ControllerBase
{
    private readonly IAdminUserService _adminUserService;

    public AdminUsersController(IAdminUserService adminUserService)
    {
        _adminUserService = adminUserService;
    }

    [HttpGet]
    public async Task<ActionResult<List<AdminUserDto>>> GetUsers()
    {
        return Ok(await _adminUserService.GetUsersAsync());
    }

    [HttpPut("{id}/lock")]
    public async Task<IActionResult> LockUser(long id)
    {
        try
        {
            await _adminUserService.LockUserAsync(id);
            return Ok(new { message = "Đã khóa người dùng." });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
    }

    [HttpPut("{id}/unlock")]
    public async Task<IActionResult> UnlockUser(long id)
    {
        try
        {
            await _adminUserService.UnlockUserAsync(id);
            return Ok(new { message = "Đã mở khóa người dùng." });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(ex.Message);
        }
    }
}
