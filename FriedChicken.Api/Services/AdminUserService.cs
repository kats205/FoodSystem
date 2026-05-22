using FriedChicken.Api.Data;
using FriedChicken.Api.DTOs.Admin;
using FriedChicken.Api.Helpers;
using FriedChicken.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FriedChicken.Api.Services;

public interface IAdminUserService
{
    Task<List<AdminUserDto>> GetUsersAsync();
    Task<AdminUserDto> CreateUserAsync(CreateAdminUserRequest request);
    Task<bool> LockUserAsync(long userId);
    Task<bool> UnlockUserAsync(long userId);
    Task<bool> DeleteUserAsync(long userId);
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
        var users = await _context.Users
            .Where(u => u.DeletedAt == null)
            .OrderByDescending(u => u.CreatedAt)
            .ToListAsync();
        return users.Select(MapToDto).ToList();
    }

    public async Task<AdminUserDto> CreateUserAsync(CreateAdminUserRequest request)
    {
        var email = request.Email.Trim();
        if (await _context.Users.AnyAsync(u => u.Email == email))
            throw new InvalidOperationException("Email này đã được đăng ký.");

        var role = request.Role.Trim().ToUpperInvariant();
        if (role != "USER" && role != "ADMIN")
            throw new InvalidOperationException("Vai trò người dùng không hợp lệ.");

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = email,
            PasswordHash = PasswordHasher.Hash(request.Password),
            Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim(),
            DefaultAddress = string.IsNullOrWhiteSpace(request.DefaultAddress) ? null : request.DefaultAddress.Trim(),
            Role = role,
            Status = "ACTIVE"
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        if (role == "USER")
        {
            _context.Carts.Add(new Cart { UserId = user.Id });
            await _context.SaveChangesAsync();
        }

        return MapToDto(user);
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

    public async Task<bool> DeleteUserAsync(long userId)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId && u.DeletedAt == null);
        if (user == null) throw new KeyNotFoundException("KhÃ´ng tÃ¬m tháº¥y User.");

        user.Status = "LOCKED";
        user.DeletedAt = DateTime.UtcNow;
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return true;
    }

    private static AdminUserDto MapToDto(User user) => new()
    {
        Id = user.Id,
        Email = user.Email,
        FullName = user.FullName,
        Phone = user.Phone,
        Role = user.Role,
        Status = user.Status,
        CreatedAt = user.CreatedAt
    };
}
