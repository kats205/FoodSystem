using FriedChicken.Api.DTOs.Notifications;
using FriedChicken.Api.Helpers;
using FriedChicken.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FriedChicken.Api.Controllers;

[ApiController]
[Route("api/notifications")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private readonly INotificationService _notificationService;

    public NotificationsController(INotificationService notificationService)
    {
        _notificationService = notificationService;
    }

    [HttpGet]
    public async Task<ActionResult<List<NotificationDto>>> GetNotifications([FromQuery] int take = 30)
    {
        var userId = CurrentUserHelper.GetUserId(User);
        return Ok(await _notificationService.GetNotificationsAsync(userId, take));
    }

    [HttpGet("unread-count")]
    public async Task<ActionResult<UnreadCountDto>> GetUnreadCount()
    {
        var userId = CurrentUserHelper.GetUserId(User);
        return Ok(new UnreadCountDto { Count = await _notificationService.GetUnreadCountAsync(userId) });
    }

    [HttpPut("{id}/read")]
    public async Task<IActionResult> MarkAsRead(long id)
    {
        var userId = CurrentUserHelper.GetUserId(User);
        await _notificationService.MarkAsReadAsync(userId, id);
        return Ok(new { message = "Notification marked as read." });
    }

    [HttpPut("read-all")]
    public async Task<IActionResult> MarkAllAsRead()
    {
        var userId = CurrentUserHelper.GetUserId(User);
        await _notificationService.MarkAllAsReadAsync(userId);
        return Ok(new { message = "All notifications marked as read." });
    }
}
