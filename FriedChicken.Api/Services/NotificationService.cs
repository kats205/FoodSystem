using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs.Notifications;
using FriedChicken.Api.Hubs;
using FriedChicken.Api.Models;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public interface INotificationService
{
    Task<NotificationDto> CreateAsync(long userId, string title, string message, string type, string? referenceType = null, long? referenceId = null, CancellationToken cancellationToken = default);
    Task NotifyAdminsAsync(string title, string message, string type, string? referenceType = null, long? referenceId = null, CancellationToken cancellationToken = default);
    Task<List<NotificationDto>> GetNotificationsAsync(long userId, int take = 30);
    Task<int> GetUnreadCountAsync(long userId);
    Task MarkAsReadAsync(long userId, long notificationId);
    Task MarkAllAsReadAsync(long userId);
}

public class NotificationService : INotificationService
{
    private readonly FriedChickenDbContext _context;
    private readonly IHubContext<NotificationHub> _hubContext;

    public NotificationService(FriedChickenDbContext context, IHubContext<NotificationHub> hubContext)
    {
        _context = context;
        _hubContext = hubContext;
    }

    public async Task<NotificationDto> CreateAsync(long userId, string title, string message, string type, string? referenceType = null, long? referenceId = null, CancellationToken cancellationToken = default)
    {
        var notification = new Notification
        {
            UserId = userId,
            Title = title,
            Message = message,
            Type = type,
            ReferenceType = referenceType,
            ReferenceId = referenceId,
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        };

        _context.Notifications.Add(notification);
        await _context.SaveChangesAsync(cancellationToken);

        var dto = Map(notification);
        await _hubContext.Clients.Group($"user_{userId}").SendAsync("notificationReceived", dto, cancellationToken);
        return dto;
    }

    public async Task NotifyAdminsAsync(string title, string message, string type, string? referenceType = null, long? referenceId = null, CancellationToken cancellationToken = default)
    {
        var adminIds = await _context.Users
            .Where(u => u.Role == "ADMIN" && u.Status == "ACTIVE" && u.DeletedAt == null)
            .Select(u => u.Id)
            .ToListAsync(cancellationToken);

        foreach (var adminId in adminIds)
        {
            await CreateAsync(adminId, title, message, type, referenceType, referenceId, cancellationToken);
        }
    }

    public async Task<List<NotificationDto>> GetNotificationsAsync(long userId, int take = 30)
    {
        return await _context.Notifications
            .Where(n => n.UserId == userId)
            .OrderByDescending(n => n.CreatedAt)
            .Take(Math.Clamp(take, 1, 100))
            .Select(n => new NotificationDto
            {
                Id = n.Id,
                Title = n.Title,
                Message = n.Message,
                Type = n.Type,
                ReferenceType = n.ReferenceType,
                ReferenceId = n.ReferenceId,
                IsRead = n.IsRead,
                CreatedAt = AsUtc(n.CreatedAt)
            })
            .ToListAsync();
    }

    public Task<int> GetUnreadCountAsync(long userId)
    {
        return _context.Notifications.CountAsync(n => n.UserId == userId && !n.IsRead);
    }

    public async Task MarkAsReadAsync(long userId, long notificationId)
    {
        var notification = await _context.Notifications.FirstOrDefaultAsync(n => n.Id == notificationId && n.UserId == userId);
        if (notification == null)
        {
            throw new KeyNotFoundException("Notification not found.");
        }

        notification.IsRead = true;
        await _context.SaveChangesAsync();
    }

    public async Task MarkAllAsReadAsync(long userId)
    {
        var notifications = await _context.Notifications
            .Where(n => n.UserId == userId && !n.IsRead)
            .ToListAsync();

        foreach (var notification in notifications)
        {
            notification.IsRead = true;
        }

        await _context.SaveChangesAsync();
    }

    private static NotificationDto Map(Notification notification) => new()
    {
        Id = notification.Id,
        Title = notification.Title,
        Message = notification.Message,
        Type = notification.Type,
        ReferenceType = notification.ReferenceType,
        ReferenceId = notification.ReferenceId,
        IsRead = notification.IsRead,
        CreatedAt = AsUtc(notification.CreatedAt)
    };

    private static DateTime AsUtc(DateTime value) =>
        value.Kind == DateTimeKind.Utc ? value : DateTime.SpecifyKind(value, DateTimeKind.Utc);
}
