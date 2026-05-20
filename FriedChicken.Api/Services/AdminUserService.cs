using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs.Admin;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public interface IAdminUserService
{
    Task<List<AdminUserDto>> GetUsersAsync();
    Task<bool> LockUserAsync(long userId);
    Task<bool> UnlockUserAsync(long userId);
}

public class AdminUserService : IAdminUserService
{
    private readonly FriedChickenDbContext _context;

    public AdminUserService(FriedChickenDbContext context)
    {
        _context = context;
    }

    public async Task<List<AdminUserDto>> GetUsersAsync()
    {
        var users = await _context.Users.OrderByDescending(u => u.CreatedAt).ToListAsync();
        return users.Select(u => new AdminUserDto
        {
            Id = u.Id,
            Email = u.Email,
            FullName = u.FullName,
            Phone = u.Phone,
            Role = u.Role,
            Status = u.Status,
            CreatedAt = u.CreatedAt
        }).ToList();
    }

    public async Task<bool> LockUserAsync(long userId)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null) throw new KeyNotFoundException("Không tìm thấy User.");
        
        user.Status = "LOCKED";
        user.UpdatedAt = DateTime.UtcNow;
        
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> UnlockUserAsync(long userId)
    {
        var user = await _context.Users.FindAsync(userId);
        if (user == null) throw new KeyNotFoundException("Không tìm thấy User.");
        
        user.Status = "ACTIVE";
        user.UpdatedAt = DateTime.UtcNow;
        
        await _context.SaveChangesAsync();
        return true;
    }
}
